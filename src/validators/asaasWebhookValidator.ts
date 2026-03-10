import { z } from 'zod';

const asaasEventSchema = z.object({
  event: z.string(),
  payment: z.record(z.unknown()).optional(),
  subscription: z.record(z.unknown()).optional(),
  customer: z.record(z.unknown()).optional(),
  id: z.string().optional(),
  dateCreated: z.string().optional(),
});

export type AsaasWebhookPayload = z.infer<typeof asaasEventSchema>;

export function validateAsaasWebhook(input: unknown): AsaasWebhookPayload {
  return asaasEventSchema.parse(input);
}
