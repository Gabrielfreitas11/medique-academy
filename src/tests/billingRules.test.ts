import { deriveInternalStatus } from '../domain/billingRules';
import { InternalBillingStatus, type NormalizedEvent } from '../types/models';

function baseEvent(eventType: string, status?: string): NormalizedEvent {
  return {
    eventType,
    occurredAt: new Date().toISOString(),
    externalEventId: 'evt_1',
    isPaid: false,
    isOverdue: false,
    rawPayload: {},
    source: 'asaas',
    status,
  };
}

describe('deriveInternalStatus', () => {
  it('returns PAID for received payment', () => {
    expect(deriveInternalStatus(baseEvent('PAYMENT_RECEIVED', 'RECEIVED'))).toBe(
      InternalBillingStatus.PAID,
    );
  });

  it('returns OVERDUE for overdue status', () => {
    expect(deriveInternalStatus(baseEvent('PAYMENT_OVERDUE', 'OVERDUE'))).toBe(
      InternalBillingStatus.OVERDUE,
    );
  });
});
