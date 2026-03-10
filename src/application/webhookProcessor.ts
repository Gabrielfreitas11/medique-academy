import { validateAsaasWebhook } from '../validators/asaasWebhookValidator';
import { mapAsaasEvent } from '../mappers/asaasEventMapper';
import { deriveInternalStatus } from '../domain/billingRules';
import { BillingRepository } from '../repositories/billingRepository';
import type { BillingStatusSnapshot } from '../types/models';

const repository = new BillingRepository();

function idempotencyKeyFromEvent(eventId: string, paymentId?: string, subscriptionId?: string): string {
  return [eventId, paymentId, subscriptionId].filter(Boolean).join('#');
}

export async function processWebhook(rawPayload: Record<string, unknown>): Promise<{ duplicated: boolean }> {
  const validated = validateAsaasWebhook(rawPayload);
  const normalized = mapAsaasEvent(validated, rawPayload);

  const idempotencyKey = idempotencyKeyFromEvent(
    normalized.externalEventId,
    normalized.paymentId,
    normalized.subscriptionId,
  );

  const canProcess = await repository.putIdempotency(idempotencyKey);
  if (!canProcess) return { duplicated: true };

  const internalStatus = deriveInternalStatus(normalized);
  const snapshot: BillingStatusSnapshot = {
    customerId: normalized.customerId ?? 'unknown',
    currentStatus: internalStatus,
    lastPaymentId: normalized.paymentId,
    lastSubscriptionId: normalized.subscriptionId,
    lastEventId: normalized.externalEventId,
    updatedAt: new Date().toISOString(),
    isOverdue: normalized.isOverdue,
    isPaid: normalized.isPaid,
    planCode: normalized.planCode,
    planName: normalized.planName,
  };

  await repository.saveWebhookEvent(normalized);
  await repository.upsertViews(normalized, snapshot);

  return { duplicated: false };
}
