# Medique Asaas Integration (AWS Serverless + TypeScript)

Projeto production-ready com foco em **baixo custo**, simplicidade e robustez para receber webhooks do Asaas, persistir eventos e expor APIs de consulta.

## 1) Arquitetura escolhida

- **Compute**: 1 Lambda Node.js 20 (ARM64), roteamento HTTP interno.
- **Entrada HTTP**: **API Gateway HTTP API** (baixo custo, simples, multi-rotas).
- **Banco**: 1 tabela DynamoDB **PAY_PER_REQUEST** (on-demand).
- **Secrets**: SSM Parameter Store Standard (custo menor que Secrets Manager em cenários básicos).
- **Sem VPC/NAT/RDS/Redis/OpenSearch** para eliminar custos fixos.

### Decisão HTTP API vs Lambda Function URL

Foi escolhido **HTTP API** por equilibrar baixo custo e governança de rotas (incluindo `/webhooks/asaas` + endpoints admin) sem criar múltiplas funções. Embora Function URL possa reduzir custo por request, HTTP API mantém routing e evolução futura mais limpa com impacto de custo ainda baixo no início.

## 2) Fluxo de webhook

1. Asaas envia `POST /webhooks/asaas` com token em header.
2. Handler valida autenticação + payload.
3. Evento é normalizado para modelo interno.
4. Verificação de idempotência (`IDEMPOTENCY#...`) com `ConditionExpression`.
5. Persistência:
   - evento bruto (`EVENT#...` + TTL)
   - timeline do cliente (`CUSTOMER#... / EVENT#...`)
   - visões materializadas (`PAYMENT#...`, `SUBSCRIPTION#...`, `BILLING_STATUS`, etc.).
6. Retorno rápido HTTP 200 para retries seguros.

## 3) Modelagem DynamoDB (single-table)

Tabela: `pk` + `sk` (+ `ttl` opcional).

Chaves principais:
- `IDEMPOTENCY#{id}` / `RECORD`
- `EVENT#{externalEventId}` / `RAW`
- `CUSTOMER#{customerId}` / `PROFILE`
- `CUSTOMER#{customerId}` / `BILLING_STATUS`
- `CUSTOMER#{customerId}` / `EVENT#{occurredAt}#{externalEventId}`
- `PAYMENT#{paymentId}` / `SUMMARY`
- `SUBSCRIPTION#{subscriptionId}` / `SUMMARY`
- `PLAN#{planCode}` / `CUSTOMER#{customerId}#{subscriptionId}`

Sem GSIs para manter custo de escrita/armazenamento menor.

## 4) Estrutura de pastas

```txt
.
├── src
│   ├── application
│   ├── config
│   ├── domain
│   ├── fixtures
│   ├── handlers
│   ├── http-examples
│   ├── infrastructure
│   ├── mappers
│   ├── repositories
│   ├── services
│   ├── tests
│   ├── types
│   ├── utils
│   └── validators
├── scripts
├── serverless.yml
└── README.md
```

## 5) Endpoints

### Webhook público
- `POST /webhooks/asaas`
  - Header: `X-Asaas-Access-Token`

### APIs de consulta (protegidas por `X-Api-Key`)
- `GET /health`
- `GET /customers/:customerId`
- `GET /customers/:customerId/history`
- `GET /subscriptions/:subscriptionId`
- `GET /payments/:paymentId`
- `GET /plans/:planCode`
- `GET /billing-status/:customerId`
- `GET /events/:externalEventId`

Formato de resposta:
```json
{
  "success": true,
  "data": {},
  "metadata": {},
  "errors": []
}
```

## 6) Segurança

- Validação de token do webhook com comparação segura (`timingSafeEqual`).
- Rotas admin protegidas por `X-Api-Key`.
- Segredos fora do código (SSM/ENV).
- IAM mínimo (GetItem/PutItem/UpdateItem/Query somente na tabela).
- Logs estruturados sem dump de dados sensíveis completos.

## 7) Setup local

```bash
npm install
cp .env.example .env
npm run build
npm run offline
```

Teste webhook local:
```bash
bash src/http-examples/curls.sh
```

## 8) Deploy

Pré-requisito: parâmetros SSM por stage.

```bash
aws ssm put-parameter --name /medique/dev/adminApiKey --type SecureString --value 'seu-admin-key' --overwrite
aws ssm put-parameter --name /medique/dev/asaasWebhookToken --type SecureString --value 'seu-webhook-token' --overwrite

npm run build
npm run deploy:dev
```

Prod:
```bash
npm run deploy:prod
```

## 9) Custos e práticas para manter barato

- Manter 1 Lambda para reduzir idle complexity.
- DynamoDB on-demand + TTL para payload bruto e idempotência.
- Log retention de 7 dias.
- Evitar chamadas externas no webhook síncrono.
- Enriquecimento Asaas apenas sob demanda (camada `AsaasClient` já preparada).

## 10) Limitações atuais e próximos passos

- TODO objetivo para enriquecimento assíncrono via Asaas API (`src/services/asaasClient.ts`).
- Se tráfego crescer muito, separar Lambda webhook de Lambda query.
- Evoluir autenticação admin para IAM/JWT quando houver necessidade de multi-tenant.
