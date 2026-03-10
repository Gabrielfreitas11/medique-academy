const required = ['TABLE_NAME', 'ADMIN_API_KEY', 'ASAAS_WEBHOOK_TOKEN'] as const;

type RequiredKey = (typeof required)[number];

function requireEnv(key: RequiredKey): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required env var: ${key}`);
  }
  return value;
}

export const env = {
  stage: process.env.STAGE ?? 'dev',
  tableName: requireEnv('TABLE_NAME'),
  adminApiKey: requireEnv('ADMIN_API_KEY'),
  asaasWebhookToken: requireEnv('ASAAS_WEBHOOK_TOKEN'),
  asaasApiKey: process.env.ASAAS_API_KEY,
  rawEventTtlDays: Number(process.env.RAW_EVENT_TTL_DAYS ?? '30'),
  idempotencyTtlHours: Number(process.env.IDEMPOTENCY_TTL_HOURS ?? '72'),
};
