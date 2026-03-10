import crypto from 'node:crypto';
import type { APIGatewayProxyEventV2 } from 'aws-lambda';
import { env } from '../config/env';

function safeEqual(a: string, b: string): boolean {
  const aa = Buffer.from(a);
  const bb = Buffer.from(b);
  if (aa.length !== bb.length) return false;
  return crypto.timingSafeEqual(aa, bb);
}

export function isWebhookAuthorized(event: APIGatewayProxyEventV2): boolean {
  const token =
    event.headers['x-asaas-access-token'] ?? event.headers['X-Asaas-Access-Token'] ?? '';
  return safeEqual(token, env.asaasWebhookToken);
}

export function isAdminAuthorized(event: APIGatewayProxyEventV2): boolean {
  const key = event.headers['x-api-key'] ?? event.headers['X-Api-Key'] ?? '';
  return safeEqual(key, env.adminApiKey);
}
