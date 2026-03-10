export class AsaasClient {
  // TODO(asaas-enrichment): Implementar chamadas em lote e cache local para reduzir custo de API externa.
  async getPaymentById(_paymentId: string): Promise<null> {
    return null;
  }

  async getCustomerById(_customerId: string): Promise<null> {
    return null;
  }

  async getSubscriptionById(_subscriptionId: string): Promise<null> {
    return null;
  }
}
