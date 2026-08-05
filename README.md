# RDA – Request Driver Application

> **Enterprise-grade freight logistics platform with Progressive Radius Dispatch Engine (PRDE)**

[![CI](https://github.com/santhoshkumariicse-gif/RDAAPP/actions/workflows/ci.yml/badge.svg)](https://github.com/santhoshkumariicse-gif/RDAAPP/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## What is RDA?

RDA is a full-stack logistics platform that **automatically connects load owners with the nearest available truck drivers** using the **Progressive Radius Dispatch Engine (PRDE)** — eliminating manual matching, phone calls, and broker friction from road freight logistics.

### Core Dispatch Flow

```
Owner posts load
      ↓
Notify drivers within 10 KM
      ↓
Wait 10 minutes
      ↓
Driver accepts → Assign & notify owner
      ↓
No acceptance → Expand to 20 KM → Wait 10 min
      ↓
Continue expanding (10 → 20 → 30 ... → 100 KM)
      ↓
No driver found → Load marked EXPIRED
```

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Driver App | Flutter |
| Owner App | Flutter |
| Admin Dashboard | React + Vite |
| Backend API | Node.js + Express |
| Database | PostgreSQL + PostGIS |
| ORM | Prisma |
| Maps | OpenStreetMap + Nominatim |
| Push Notifications | Firebase Cloud Messaging |
| Authentication | JWT (RS256) |
| Job Queue | BullMQ + Redis |
| Cache | Redis |

---

## Applications

| App | Platform | Users |
|-----|----------|-------|
| Driver App | Flutter (Android + iOS) | Truck drivers |
| Owner App | Flutter (Android + iOS) | Load owners, brokers |
| Admin Dashboard | React + Vite (Web) | Platform administrators |
| Backend API | Node.js + Express | All clients |

---

## Documentation

All project documentation is in the [`docs/`](./docs/) folder:

| Document | Description |
|----------|-------------|
| [Phase 0 — SRS](./docs/phase0-srs.md) | Software Requirements Specification |
| [Phase 1 — Architecture](./docs/phase1-architecture.md) | Enterprise System Architecture |
| [OpenAPI Spec](./docs/openapi/) | API documentation |
| [ADRs](./docs/adr/) | Architecture Decision Records |

---

## Project Structure

```
rda/
├── backend/           # Node.js + Express API
├── mobile/
│   ├── driver_app/    # Flutter — Driver Application
│   └── owner_app/     # Flutter — Owner Application
├── frontend/          # React + Vite — Admin Dashboard
├── docs/              # All documentation
├── infrastructure/    # Docker, NGINX, K8s configs
└── tests/             # Integration + Load + E2E tests
```

---

## Development Setup

See [`complete_documentation/PROCESS_DOCUMENTATION.md`](./complete_documentation/PROCESS_DOCUMENTATION.md) for full local setup.

### Quick Start

```bash
# Clone repository
git clone https://github.com/santhoshkumariicse-gif/RDAAPP.git
cd RDAAPP

# Backend setup
cd backend
cp .env.example .env
npm install
npx prisma migrate dev
npm run dev

# Admin Dashboard
cd ../frontend
npm install
npm run dev
```

---

## Architecture Overview

The RDA platform follows **Clean Architecture** principles:

```
Controllers → Services → Repositories → Database
     ↑
  Middleware (Auth, RBAC, Validation, Rate Limiting)
```

Key design decisions:
- **Modular Monolith** at MVP — clean service boundaries for future microservice extraction
- **PostGIS** for geospatial driver radius queries (ST_DWithin with GIST indexes)
- **BullMQ + Redis** for PRDE job scheduling and notification delivery
- **RS256 JWT** with refresh token rotation for security
- **OpenStreetMap** for zero-cost map rendering

See [Phase 1 Architecture](./docs/phase1-architecture.md) for full system design.

---

## Development Phases

| Phase | Description | Status |
|-------|-------------|--------|
| Phase 0 | Product Discovery & SRS | ✅ Complete |
| Phase 1 | Enterprise System Architecture (Initial) | ✅ Complete |
| Phase 2 | Enterprise System Architecture (Canonical) | ✅ Complete |
| Phase 3 | Enterprise Database Design Blueprint | ✅ Complete |
| Phase 4 | UI/UX Design System Blueprint | ✅ Complete |
| Phase 5 | Authentication & Authorization Implementation | 🔄 In Progress |
| Phase 5 | Admin Dashboard | ⏳ Planned |
| Phase 6 | Testing & QA | ⏳ Planned |
| Phase 7 | Deployment & DevOps | ⏳ Planned |

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Commit using Conventional Commits: `feat(scope): description`
4. Push and open a Pull Request against `develop`

---

## License

MIT License — see [LICENSE](LICENSE)

---

*RDA — Built for scale. Designed for drivers.*
