import type { APIGatewayProxyEventV2 } from 'aws-lambda';
import { main } from '../handlers/httpHandler';

process.env.TABLE_NAME = 'test';
process.env.ADMIN_API_KEY = 'adm';
process.env.ASAAS_WEBHOOK_TOKEN = 'wh';

describe('httpHandler', () => {
  it('returns unauthorized for admin route without api key', async () => {
    const event = {
      rawPath: '/health',
      headers: {},
      body: null,
      requestContext: {
        requestId: '1',
        http: { method: 'GET' },
      },
    } as unknown as APIGatewayProxyEventV2;

    const response = await main(event);
    expect(response.statusCode).toBe(401);
  });
});
