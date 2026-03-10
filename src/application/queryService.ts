import { BillingRepository } from '../repositories/billingRepository';

const repository = new BillingRepository();

export const queryService = {
  health: async () => ({ status: 'ok', timestamp: new Date().toISOString() }),
  customer: async (id: string) => repository.getCustomer(id),
  subscription: async (id: string) => repository.getSubscription(id),
  payment: async (id: string) => repository.getPayment(id),
  plan: async (code: string) => repository.getPlan(code),
  billingStatus: async (id: string) => repository.getCustomerBilling(id),
  event: async (id: string) => repository.getEvent(id),
  history: async (id: string) => repository.getCustomerHistory(id),
};
