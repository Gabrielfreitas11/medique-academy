#!/usr/bin/env bash
API_BASE="http://localhost:3000"

curl -X POST "$API_BASE/webhooks/asaas" \
  -H "Content-Type: application/json" \
  -H "X-Asaas-Access-Token: troque-este-token-webhook" \
  -d @src/fixtures/asaas-payment-received.json

curl "$API_BASE/health" -H "X-Api-Key: troque-este-token-admin"
curl "$API_BASE/customers/cus_001" -H "X-Api-Key: troque-este-token-admin"
curl "$API_BASE/customers/cus_001/history" -H "X-Api-Key: troque-este-token-admin"
curl "$API_BASE/subscriptions/sub_001" -H "X-Api-Key: troque-este-token-admin"
curl "$API_BASE/payments/pay_001" -H "X-Api-Key: troque-este-token-admin"
curl "$API_BASE/plans/PRO" -H "X-Api-Key: troque-este-token-admin"
curl "$API_BASE/billing-status/cus_001" -H "X-Api-Key: troque-este-token-admin"
curl "$API_BASE/events/evt_001" -H "X-Api-Key: troque-este-token-admin"
