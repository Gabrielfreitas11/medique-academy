export type SourceSystem = 'asaas';

export enum InternalBillingStatus {
  ACTIVE = 'ACTIVE',
  PENDING = 'PENDING',
  PAID = 'PAID',
  OVERDUE = 'OVERDUE',
  UNPAID = 'UNPAID',
  CANCELED = 'CANCELED',
  REFUNDED = 'REFUNDED',
  CHARGEBACK = 'CHARGEBACK',
  TRIAL = 'TRIAL',
  EXPIRED = 'EXPIRED',
}

export interface NormalizedEvent {
  eventType: string;
  occurredAt: string;
  externalEventId: string;
  customerId?: string;
  customerName?: string;
  customerEmail?: string;
  subscriptionId?: string;
  paymentId?: string;
  invoiceId?: string;
  planCode?: string;
  planName?: string;
  amount?: number;
  netAmount?: number;
  dueDate?: string;
  paymentDate?: string;
  billingType?: string;
  status?: string;
  isPaid: boolean;
  isOverdue: boolean;
  rawPayload: Record<string, unknown>;
  source: SourceSystem;
}

export interface BillingStatusSnapshot {
  customerId: string;
  currentStatus: InternalBillingStatus;
  lastPaymentId?: string;
  lastSubscriptionId?: string;
  lastEventId: string;
  updatedAt: string;
  isOverdue: boolean;
  isPaid: boolean;
  planCode?: string;
  planName?: string;
}
