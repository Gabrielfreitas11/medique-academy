import type { APIGatewayProxyEventV2, APIGatewayProxyResult } from 'aws-lambda';
import { jsonResponse } from '../utils/http';
import { logger } from '../utils/logger';
import { processWebhook } from '../application/webhookProcessor';
import { queryService } from '../application/queryService';
import { isAdminAuthorized, isWebhookAuthorized } from '../services/authService';

function getContext(event: APIGatewayProxyEventV2) {
  return {
    requestId: event.requestContext.requestId,
    correlationId: event.headers['x-correlation-id'] ?? event.requestContext.requestId,
    path: event.rawPath,
  };
}

function routeMatch(path: string, template: RegExp): RegExpExecArray | null {
  return template.exec(path);
}

export async function main(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResult> {
  const context = getContext(event);

  if (event.requestContext.http.method === 'OPTIONS') {
    return jsonResponse(204, {});
  }

  try {
    const method = event.requestContext.http.method;
    const path = event.rawPath;

    if (method === 'POST' && path === '/webhooks/asaas') {
      if (!isWebhookAuthorized(event)) {
        return jsonResponse(401, { success: false, errors: ['unauthorized webhook'] });
      }

      const body = JSON.parse(event.body ?? '{}') as Record<string, unknown>;
      const result = await processWebhook(body);
      logger.info('webhook_processed', context, { duplicated: result.duplicated });
      return jsonResponse(200, {
        success: true,
        data: { duplicated: result.duplicated },
        metadata: { requestId: context.requestId },
      });
    }

    if (!isAdminAuthorized(event)) {
      return jsonResponse(401, { success: false, errors: ['unauthorized admin request'] });
    }

    if (method === 'GET' && path === '/health') {
      return jsonResponse(200, {
        success: true,
        data: await queryService.health(),
        metadata: { requestId: context.requestId },
      });
    }

    const customerMatch = routeMatch(path, /^\/customers\/([^/]+)$/);
    if (method === 'GET' && customerMatch) {
      const data = await queryService.customer(customerMatch[1]);
      return jsonResponse(200, { success: true, data, metadata: {} });
    }

    const customerHistoryMatch = routeMatch(path, /^\/customers\/([^/]+)\/history$/);
    if (method === 'GET' && customerHistoryMatch) {
      const data = await queryService.history(customerHistoryMatch[1]);
      return jsonResponse(200, { success: true, data, metadata: { count: data.length } });
    }

    const subscriptionMatch = routeMatch(path, /^\/subscriptions\/([^/]+)$/);
    if (method === 'GET' && subscriptionMatch) {
      return jsonResponse(200, {
        success: true,
        data: await queryService.subscription(subscriptionMatch[1]),
        metadata: {},
      });
    }

    const paymentMatch = routeMatch(path, /^\/payments\/([^/]+)$/);
    if (method === 'GET' && paymentMatch) {
      return jsonResponse(200, {
        success: true,
        data: await queryService.payment(paymentMatch[1]),
        metadata: {},
      });
    }

    const planMatch = routeMatch(path, /^\/plans\/([^/]+)$/);
    if (method === 'GET' && planMatch) {
      const data = await queryService.plan(planMatch[1]);
      return jsonResponse(200, { success: true, data, metadata: { count: data.length } });
    }

    const billingMatch = routeMatch(path, /^\/billing-status\/([^/]+)$/);
    if (method === 'GET' && billingMatch) {
      return jsonResponse(200, {
        success: true,
        data: await queryService.billingStatus(billingMatch[1]),
        metadata: {},
      });
    }

    const eventMatch = routeMatch(path, /^\/events\/([^/]+)$/);
    if (method === 'GET' && eventMatch) {
      return jsonResponse(200, {
        success: true,
        data: await queryService.event(eventMatch[1]),
        metadata: {},
      });
    }

    return jsonResponse(404, { success: false, errors: ['route not found'] });
  } catch (error) {
    logger.error('request_failed', context, {
      error: error instanceof Error ? error.message : 'unknown',
    });
    return jsonResponse(500, {
      success: false,
      errors: ['internal_error'],
      metadata: { requestId: context.requestId },
    });
  }
}
