# Debales Async Webhook Automation Engine

A reliable, multi-tenant webhook processing system built with NestJS, BullMQ, Redis, and MongoDB.

---

## Quick Start

### Option A — Docker (Recommended)
```bash
docker-compose up --build
```
Visit: http://localhost:3000/dashboard

### Option B — Local
```bash
npm install
cp .env.example .env
npm run start:dev
```

---

## Data Model

**Tenant** — a company using the system. All data is scoped per tenant.

**WebhookEvent** — every incoming webhook stored before processing. The `idempotencyKey` (SHA-256 of tenantId+source+eventType+payload) enforces exactly-once delivery via a unique MongoDB index.

**Rule** — tenant-configured automation: when eventType X from source Y with condition Z → run action A.

**JobLog** — one record per rule execution. Used for observability and replay.

---

## Queue Design

1. Webhook arrives → stored in MongoDB → 200 returned immediately
2. Event ID pushed to BullMQ queue in Redis
3. Worker picks it up, evaluates rules, runs actions, logs result
4. On failure: retried 3x with exponential backoff, then marked failed
5. Tenant replays from dashboard

If worker crashes mid-job, BullMQ keeps the job in Redis and re-queues on restart.

---

## Test with curl

```bash
# Create tenant
curl -X POST http://localhost:3000/tenants \
  -H "Content-Type: application/json" \
  -d '{"name": "Acme Corp"}'

# Create rule (replace TENANT_ID)
curl -X POST http://localhost:3000/tenants/TENANT_ID/rules \
  -H "Content-Type: application/json" \
  -d '{"name":"Big Order Alert","source":"shopify","eventType":"order.created","conditions":[{"field":"total_price","operator":"gt","value":500}],"actions":[{"type":"slack_notify","config":{"message":"Big order!","channel":"#sales"}}]}'

# Send webhook
curl -X POST http://localhost:3000/webhooks/TENANT_ID/ingest \
  -H "Content-Type: application/json" \
  -H "x-source: shopify" \
  -H "x-event-type: order.created" \
  -d '{"total_price": 600, "customer": "John Doe"}'

# Send SAME webhook again — returns 409 Conflict (deduplicated)
```

---

## Scaling Answer

**Load:** 500k orders/day × 3 webhooks = ~17/sec avg, 170/sec during flash sales.

**Bottleneck 1 — Redis queue throughput.** At 170/sec, Redis single-instance ops/sec becomes the ceiling. Fix: partition queues by `tenantId % N`, each with its own connection. Measure via Redis `instantaneous_ops_per_sec`.

**Bottleneck 2 — Single worker process.** One NestJS instance at concurrency 5 handles ~50 jobs/sec. Fix: scale worker replicas horizontally. BullMQ supports multiple workers natively with Redis-based distributed locking. Measure via BullMQ `getJobCounts()` — growing `waiting` count = add workers.

**Bottleneck 3 — Rule evaluation DB reads.** Every event queries all active rules. Fix: cache rules in Redis, invalidate on change. Drops rule lookups from 10ms MongoDB reads to sub-millisecond.

**Bottleneck 4 — MongoDB write volume.** At 170/sec, write pressure is manageable with a single replica set, but shard by `tenantId` to isolate the large enterprise tenant's writes.

**Priority order:** horizontal workers → rule caching → queue partitioning → MongoDB sharding.
