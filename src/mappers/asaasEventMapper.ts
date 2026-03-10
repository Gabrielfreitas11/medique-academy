import type { AsaasWebhookPayload } from '../validators/asaasWebhookValidator';
import type { NormalizedEvent } from '../types/models';

function getRecord(input: unknown): Record<string, unknown> {
  return typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};
}

function getString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  return typeof value === 'string' ? value : undefined;
}

function getNumber(record: Record<string, unknown>, key: string): number | undefined {
  const value = record[key];
  return typeof value === 'number' ? value : undefined;
}

export function mapAsaasEvent(payload: AsaasWebhookPayload, rawPayload: Record<string, unknown>): NormalizedEvent {
  const payment = getRecord(payload.payment);
  const subscription = getRecord(payload.subscription);
  const customer = getRecord(payload.customer);

  return {
    eventType: payload.event,
    occurredAt: getString(payment, 'dateCreated') ?? payload.dateCreated ?? new Date().toISOString(),
    externalEventId:
      payload.id ??
      getString(payment, 'id') ??
      getString(subscription, 'id') ??
      `${payload.event}-${Date.now()}`,
    customerId: getString(customer, 'id') ?? getString(payment, 'customer') ?? getString(subscription, 'customer'),
    customerName: getString(customer, 'name'),
    customerEmail: getString(customer, 'email'),
    subscriptionId: getString(subscription, 'id') ?? getString(payment, 'subscription'),
    paymentId: getString(payment, 'id'),
    invoiceId: getString(payment, 'invoiceUrl'),
    planCode: getString(subscription, 'plan') ?? getString(payment, 'description'),
    planName: getString(subscription, 'description'),
    amount: getNumber(payment, 'value'),
    netAmount: getNumber(payment, 'netValue'),
    dueDate: getString(payment, 'dueDate'),
    paymentDate: getString(payment, 'paymentDate'),
    billingType: getString(payment, 'billingType'),
    status: getString(payment, 'status'),
    isPaid: ['RECEIVED', 'CONFIRMED'].includes((getString(payment, 'status') ?? '').toUpperCase()),
    isOverdue: ['OVERDUE'].includes((getString(payment, 'status') ?? '').toUpperCase()),
    rawPayload,
    source: 'asaas',
  };
}
