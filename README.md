# ⚡ TaskForge AI — AI Task Processing Platform

A production-ready, full-stack AI task processing platform built with the **MERN stack**, **Python worker**, **Docker**, **Kubernetes**, and **Argo CD GitOps**.

## 🏗 Architecture

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐
│   Frontend   │────▶│  Backend API  │────▶│    Redis     │
│  React/Vite  │◀────│  Express.js   │     │   (Queue)    │
└─────────────┘     └──────┬───────┘     └──────┬───────┘
                           │                     │
                           ▼                     ▼
                    ┌──────────────┐     ┌──────────────┐
                    │   MongoDB    │◀────│ Python Worker │
                    │  (Database)  │     │  × N replicas │
                    └──────────────┘     └──────────────┘
```

## ✨ Features

- **JWT Authentication** — Register/Login with bcrypt password hashing
- **Task Management** — Create, track, and view AI text processing tasks
- **Async Processing** — BullMQ Redis queue with Python worker consumers
- **Real-time Status** — Auto-polling for task status updates (pending → running → success/failed)
- **4 Operations** — Uppercase, lowercase, reverse string, word count
- **Premium UI** — Dark mode glassmorphism design with micro-animations
- **Production Ready** — Dockerized, Kubernetes manifests, CI/CD, Argo CD

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite, React Router, Axios |
| Backend | Node.js, Express, Mongoose, BullMQ |
| Worker | Python 3.12, BullMQ (Python), PyMongo |
| Database | MongoDB 7 |
| Queue | Redis 7 |
| Containerization | Docker (multi-stage builds) |
| Orchestration | Kubernetes / k3s |
| GitOps | Argo CD |
| CI/CD | GitHub Actions |

## 📋 Prerequisites

- Node.js 20+
- Python 3.12+
- Docker & Docker Compose
- k3s or minikube (for K8s)
- kubectl
- Argo CD CLI (optional)

## 🚀 Quick Start (Docker Compose)

```bash
# 1. Clone the repository
git clone https://github.com/yourusername/ai-task-platform.git
cd ai-task-platform

# 2. Start all services
docker-compose up --build

# 3. Access the application
# Frontend: http://localhost:3000
# Backend API: http://localhost:5000
# MongoDB: localhost:27017
# Redis: localhost:6379
```

## 🔧 Local Development (Without Docker)

### Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

### Worker
```bash
cd worker
cp .env.example .env
pip install -r requirements.txt
cd src && python worker.py
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

> **Note**: You need MongoDB and Redis running locally. Use `docker-compose up mongodb redis` to start just the databases.

## ☸️ Kubernetes Deployment

### 1. Deploy with kubectl
```bash
# Apply base manifests
kubectl apply -k infra/base/

# Or use staging overlay
kubectl apply -k infra/overlays/staging/
```

### 2. Verify deployment
```bash
kubectl get all -n ai-task-platform
```

### 3. Manifest validation (dry-run)
```bash
kubectl apply -k infra/base/ --dry-run=client
```

## 🔄 Argo CD Setup

### 1. Install Argo CD
```bash
kubectl create namespace argocd
kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
```

### 2. Access Argo CD Dashboard
```bash
# Port forward
kubectl port-forward svc/argocd-server -n argocd 8080:443

# Get initial admin password
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d
```

### 3. Deploy the Application
```bash
kubectl apply -f infra/argocd/application.yaml
```

### 4. Verify sync
```bash
argocd app get ai-task-platform
```

## 🔒 Security

| Feature | Implementation |
|---------|---------------|
| Password Hashing | bcryptjs (12 salt rounds) |
| Authentication | JWT tokens (24h expiry) |
| HTTP Security | Helmet middleware |
| Rate Limiting | 20 req/15min (auth), 200 req/15min (API) |
| Secrets | Environment variables / K8s Secrets |
| Containers | Non-root users in all Dockerfiles |
| Validation | express-validator on all endpoints |

## 📡 API Endpoints

| Method | Endpoint | Description | Auth |
|--------|---------|-------------|------|
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/login` | Login & get token | No |
| GET | `/api/health` | Health check | No |
| POST | `/api/tasks` | Create new task | Yes |
| GET | `/api/tasks` | List user's tasks | Yes |
| GET | `/api/tasks/stats` | Task statistics | Yes |
| GET | `/api/tasks/:id` | Get task details | Yes |
| GET | `/api/tasks/:id/status` | Poll task status | Yes |

## 📁 Project Structure

```
├── frontend/              # React + Vite app
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Route pages
│   │   ├── context/       # Auth context
│   │   └── services/      # API layer
│   ├── Dockerfile
│   └── nginx.conf
├── backend/               # Node.js + Express API
│   ├── src/
│   │   ├── config/        # Environment config
│   │   ├── models/        # Mongoose models
│   │   ├── routes/        # Express routes
│   │   ├── middleware/     # Auth middleware
│   │   ├── queues/        # BullMQ queue
│   │   └── utils/         # Logger
│   └── Dockerfile
├── worker/                # Python background worker
│   ├── src/
│   │   ├── worker.py      # Main worker process
│   │   ├── operations.py  # Text operations
│   │   └── config.py      # Config loader
│   └── Dockerfile
├── infra/                 # Kubernetes manifests
│   ├── base/              # Base manifests
│   ├── overlays/          # Staging/Production
│   └── argocd/            # Argo CD application
├── .github/workflows/     # CI/CD pipelines
├── docker-compose.yml     # Local development
├── architecture.md        # Architecture document
└── README.md
```

## 🔄 CI/CD Pipeline

```
Push to main → Lint (ESLint + Flake8) → Build Docker Images
    → Push to Registry → Update image tags → Argo CD auto-sync
```

## 📊 Environment Variables

| Variable | Service | Description |
|----------|---------|-------------|
| `PORT` | Backend | Server port (default: 5000) |
| `MONGO_URI` | Backend/Worker | MongoDB connection string |
| `REDIS_URL` | Backend/Worker | Redis connection string |
| `JWT_SECRET` | Backend | JWT signing secret |
| `JWT_EXPIRES_IN` | Backend | Token expiry (default: 24h) |
| `NODE_ENV` | Backend | Environment (development/production) |
| `WORKER_CONCURRENCY` | Worker | Max concurrent jobs (default: 5) |
| `VITE_API_URL` | Frontend | Backend API URL |

## 📝 License

MIT
