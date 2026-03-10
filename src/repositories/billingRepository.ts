import {
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { ddb } from '../infrastructure/dynamoClient';
import { env } from '../config/env';
import type { BillingStatusSnapshot, NormalizedEvent } from '../types/models';

function nowUnixPlusSeconds(seconds: number): number {
  return Math.floor(Date.now() / 1000) + seconds;
}

export class BillingRepository {
  async putIdempotency(key: string): Promise<boolean> {
    try {
      await ddb.send(
        new PutCommand({
          TableName: env.tableName,
          Item: {
            pk: `IDEMPOTENCY#${key}`,
            sk: 'RECORD',
            createdAt: new Date().toISOString(),
            ttl: nowUnixPlusSeconds(env.idempotencyTtlHours * 3600),
          },
          ConditionExpression: 'attribute_not_exists(pk)',
        }),
      );
      return true;
    } catch {
      return false;
    }
  }

  async saveWebhookEvent(event: NormalizedEvent): Promise<void> {
    const ttl = nowUnixPlusSeconds(env.rawEventTtlDays * 24 * 3600);
    await ddb.send(
      new PutCommand({
        TableName: env.tableName,
        Item: {
          pk: `EVENT#${event.externalEventId}`,
          sk: 'RAW',
          entity: 'WebhookEvent',
          ...event,
          ttl,
        },
      }),
    );

    if (event.customerId) {
      await ddb.send(
        new PutCommand({
          TableName: env.tableName,
          Item: {
            pk: `CUSTOMER#${event.customerId}`,
            sk: `EVENT#${event.occurredAt}#${event.externalEventId}`,
            entity: 'CustomerEvent',
            eventType: event.eventType,
            externalEventId: event.externalEventId,
            status: event.status,
            isPaid: event.isPaid,
            isOverdue: event.isOverdue,
            amount: event.amount,
            source: event.source,
          },
        }),
      );
    }
  }

  async upsertViews(event: NormalizedEvent, snapshot: BillingStatusSnapshot): Promise<void> {
    if (event.customerId) {
      await ddb.send(
        new UpdateCommand({
          TableName: env.tableName,
          Key: { pk: `CUSTOMER#${event.customerId}`, sk: 'PROFILE' },
          UpdateExpression:
            'SET #name=:name, email=:email, lastPaymentId=:paymentId, lastSubscriptionId=:subscriptionId, updatedAt=:updatedAt',
          ExpressionAttributeNames: { '#name': 'name' },
          ExpressionAttributeValues: {
            ':name': event.customerName,
            ':email': event.customerEmail,
            ':paymentId': event.paymentId,
            ':subscriptionId': event.subscriptionId,
            ':updatedAt': new Date().toISOString(),
          },
        }),
      );

      await ddb.send(
        new PutCommand({
          TableName: env.tableName,
          Item: {
            pk: `CUSTOMER#${event.customerId}`,
            sk: 'BILLING_STATUS',
            entity: 'BillingStatusSnapshot',
            ...snapshot,
          },
        }),
      );
    }

    if (event.paymentId) {
      await ddb.send(
        new PutCommand({
          TableName: env.tableName,
          Item: {
            pk: `PAYMENT#${event.paymentId}`,
            sk: 'SUMMARY',
            entity: 'Payment',
            ...event,
          },
        }),
      );
    }

    if (event.subscriptionId) {
      await ddb.send(
        new PutCommand({
          TableName: env.tableName,
          Item: {
            pk: `SUBSCRIPTION#${event.subscriptionId}`,
            sk: 'SUMMARY',
            entity: 'Subscription',
            ...event,
          },
        }),
      );
    }

    if (event.planCode && event.customerId) {
      await ddb.send(
        new PutCommand({
          TableName: env.tableName,
          Item: {
            pk: `PLAN#${event.planCode}`,
            sk: `CUSTOMER#${event.customerId}#${event.subscriptionId ?? 'na'}`,
            entity: 'PlanSubscription',
            planName: event.planName,
            status: snapshot.currentStatus,
            updatedAt: snapshot.updatedAt,
          },
        }),
      );
    }
  }

  async getByPk(pk: string, sk = 'SUMMARY'): Promise<Record<string, unknown> | undefined> {
    const result = await ddb.send(
      new GetCommand({
        TableName: env.tableName,
        Key: { pk, sk },
      }),
    );
    return result.Item;
  }

  async getEvent(externalEventId: string): Promise<Record<string, unknown> | undefined> {
    return this.getByPk(`EVENT#${externalEventId}`, 'RAW');
  }

  async getCustomer(customerId: string): Promise<Record<string, unknown> | undefined> {
    return this.getByPk(`CUSTOMER#${customerId}`, 'PROFILE');
  }

  async getCustomerBilling(customerId: string): Promise<Record<string, unknown> | undefined> {
    return this.getByPk(`CUSTOMER#${customerId}`, 'BILLING_STATUS');
  }

  async getSubscription(subscriptionId: string): Promise<Record<string, unknown> | undefined> {
    return this.getByPk(`SUBSCRIPTION#${subscriptionId}`);
  }

  async getPayment(paymentId: string): Promise<Record<string, unknown> | undefined> {
    return this.getByPk(`PAYMENT#${paymentId}`);
  }

  async getPlan(planCode: string): Promise<Record<string, unknown>[]> {
    const out = await ddb.send(
      new QueryCommand({
        TableName: env.tableName,
        KeyConditionExpression: 'pk = :pk',
        ExpressionAttributeValues: { ':pk': `PLAN#${planCode}` },
      }),
    );
    return out.Items ?? [];
  }

  async getCustomerHistory(customerId: string): Promise<Record<string, unknown>[]> {
    const out = await ddb.send(
      new QueryCommand({
        TableName: env.tableName,
        KeyConditionExpression: 'pk = :pk AND begins_with(sk, :eventPrefix)',
        ExpressionAttributeValues: {
          ':pk': `CUSTOMER#${customerId}`,
          ':eventPrefix': 'EVENT#',
        },
        ScanIndexForward: false,
      }),
    );
    return out.Items ?? [];
  }
}
