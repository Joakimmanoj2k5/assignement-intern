# Architecture Document — AI Task Processing Platform

## 1. System Overview

The AI Task Processing Platform is a distributed system built on the MERN stack (MongoDB, Express, React, Node.js) with a Python background worker. It enables users to create text-processing tasks that are executed asynchronously via a Redis-backed job queue.

### Architecture Diagram

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐
│   Frontend   │────▶│  Backend API  │────▶│    Redis     │
│  (React/Vite)│◀────│ (Express.js)  │     │   (Queue)    │
│   Nginx      │     │  JWT + REST   │     └──────┬───────┘
└─────────────┘     └──────┬───────┘            │
                           │                     │
                           ▼                     ▼
                    ┌──────────────┐     ┌──────────────┐
                    │   MongoDB    │◀────│ Python Worker │
                    │  (Database)  │     │  (BullMQ)    │
                    └──────────────┘     │  × N replicas │
                                         └──────────────┘
```

### Component Responsibilities

| Component | Technology | Responsibility |
|-----------|-----------|---------------|
| **Frontend** | React + Vite + Nginx | User interface, authentication forms, task management dashboard |
| **Backend API** | Node.js + Express | REST API, JWT authentication, task CRUD, job enqueuing |
| **Worker** | Python + BullMQ | Consumes jobs from Redis, executes text operations, updates MongoDB |
| **Database** | MongoDB | Persistent storage for users, tasks, results, and logs |
| **Queue** | Redis + BullMQ | Message broker for async job processing |

---

## 2. Worker Scaling Strategy

### Horizontal Scaling

Workers are stateless consumers — they read jobs from Redis and write results to MongoDB. This makes them ideal candidates for horizontal pod autoscaling (HPA).

**Scaling Approach:**
- **Minimum replicas**: 2 (high availability)
- **Maximum replicas**: 10 (burst capacity)
- **Scale trigger**: CPU utilization > 70% OR memory > 80%
- **Concurrency per worker**: 5 concurrent jobs (configurable via `WORKER_CONCURRENCY`)

**Effective throughput:**
- 2 workers × 5 concurrency = 10 simultaneous jobs (baseline)
- 10 workers × 5 concurrency = 50 simultaneous jobs (peak)

### BullMQ Concurrency Model

BullMQ distributes jobs atomically — each job is claimed by exactly one worker process. This ensures:
- No duplicate processing
- Fair distribution across replicas
- Automatic rebalancing when workers scale up/down

### Kubernetes HPA Configuration

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: worker
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
```

---

## 3. Handling High Task Volume (100k Tasks/Day)

### Throughput Analysis

100,000 tasks/day = ~1.16 tasks/second average, ~5 tasks/second peak (assuming 4× burst).

With each task taking ~2 seconds (including processing + DB writes):
- **2 workers × 5 concurrency** = 2.5 tasks/second → insufficient for peak
- **4 workers × 5 concurrency** = 10 tasks/second → comfortable headroom
- HPA auto-scales to handle bursts

### Optimization Strategies

1. **Queue-Based Decoupling**: The API returns immediately after enqueuing. Users never wait for processing. Response time stays < 100ms regardless of queue depth.

2. **Batch-Optimized MongoDB Writes**: Worker uses `updateOne` with write concern `w:1` for speed. Bulk operations could be added for batch scenarios.

3. **Redis Persistence**: Redis is configured with AOF (Append Only File) to prevent job loss during restarts. BullMQ provides job retry with exponential backoff.

4. **Connection Pooling**: Mongoose connection pool defaults to 100 connections, shared across the backend processes.

---

## 4. Database Indexing Strategy

### Indexes

```javascript
// User model
{ email: 1 }                    // Unique, for login lookups

// Task model
{ user: 1, createdAt: -1 }      // Dashboard: list user's tasks sorted by date
{ status: 1 }                   // Admin: filter by status
{ user: 1, status: 1 }          // Dashboard: filter user's tasks by status
```

### Rationale

- **`{ user, createdAt }`**: The most frequent query — loading a user's task list sorted by creation date. Compound index enables covered query with sort.
- **`{ status }`**: Used for aggregation pipeline (stats endpoint) and worker monitoring.
- **`{ user, status }`**: Enables filtering tasks by status on the dashboard without full collection scan.

### Write Performance

With 100k writes/day (~1.16 writes/sec), index maintenance overhead is negligible. Each document is ~1KB, keeping the working set well within RAM.

---

## 5. Handling Redis Failure

### Failure Scenarios & Mitigations

| Scenario | Impact | Mitigation |
|----------|--------|-----------|
| Redis temporarily unavailable | New tasks can't be enqueued | Backend returns 503; frontend shows retry UI |
| Redis restarts | In-flight jobs may be lost | BullMQ AOF persistence recovers pending jobs |
| Worker loses Redis connection | Worker stops processing | Auto-reconnect with exponential backoff |
| Redis data corruption | Queue state lost | Tasks remain in MongoDB with `pending` status; manual re-enqueue |

### Implementation Details

1. **Health Check Integration**: The `/api/health` endpoint monitors Redis connectivity. Kubernetes readiness probe removes unhealthy backend pods from the service.

2. **BullMQ Retry Policy**: Jobs are configured with 3 retry attempts and exponential backoff (2s, 4s, 8s). Failed jobs go to a dead-letter queue for manual inspection.

3. **IORedis Auto-Reconnect**: The Redis client is configured with `maxRetriesPerRequest: null` and `enableReadyCheck: false`, enabling automatic reconnection without request failures during brief outages.

4. **Graceful Degradation**: If Redis is down, the API can still serve task listing (from MongoDB) — only new task creation is affected.

---

## 6. Staging & Production Deployment

### Environment Separation

Using Kustomize overlays, each environment has its own configuration:

```
infra/
├── base/              # Shared manifests
├── overlays/
│   ├── staging/       # 1 replica, staging images
│   └── production/    # 3 replicas, HPA, production images
```

### Deployment Strategy

| Aspect | Staging | Production |
|--------|---------|-----------|
| Replicas (backend) | 1 | 3 |
| Replicas (frontend) | 1 | 3 |
| Replicas (worker) | 1 | 2-10 (HPA) |
| Image tags | `staging-latest` | Specific commit SHA |
| MongoDB | In-cluster StatefulSet | Managed (Atlas) recommended |
| Redis | In-cluster | Managed (ElastiCache) recommended |
| Secrets | Base64 in K8s | Sealed Secrets / External Secrets |

### Deployment Flow

```
Developer Push → GitHub Actions CI → Build Images → Push to Registry
    → Update image tag in infra repo → Argo CD detects change
    → Auto-sync to K8s cluster → Rolling update with zero downtime
```

### Argo CD GitOps

- **Auto-sync**: Enabled with prune and self-heal
- **Sync waves**: Database → Redis → Backend → Worker → Frontend
- **Drift detection**: Any manual `kubectl` change is automatically reverted
- **Rollback**: Simply revert the Git commit in the infra repo
