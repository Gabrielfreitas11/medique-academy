import { InternalBillingStatus, type NormalizedEvent } from '../types/models';

const paidKeywords = ['RECEIVED', 'CONFIRMED'];
const overdueKeywords = ['OVERDUE'];
const refundedKeywords = ['REFUNDED'];
const canceledKeywords = ['CANCEL'];

export function deriveInternalStatus(event: NormalizedEvent): InternalBillingStatus {
  const normalized = `${event.eventType} ${event.status ?? ''}`.toUpperCase();
  if (paidKeywords.some((k) => normalized.includes(k))) return InternalBillingStatus.PAID;
  if (overdueKeywords.some((k) => normalized.includes(k))) return InternalBillingStatus.OVERDUE;
  if (refundedKeywords.some((k) => normalized.includes(k))) return InternalBillingStatus.REFUNDED;
  if (canceledKeywords.some((k) => normalized.includes(k))) return InternalBillingStatus.CANCELED;
  if (normalized.includes('PENDING') || normalized.includes('CREATED')) return InternalBillingStatus.PENDING;
  return InternalBillingStatus.ACTIVE;
}
