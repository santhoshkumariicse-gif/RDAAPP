# RDA – Request Driver Application
## Software Requirements Specification (SRS)
### Phase 0 — Product Discovery & Requirements
### Version 1.0.0 | Date: August 2026 | Classification: Internal — Confidential

---

> **This document is the canonical Product Requirements & SRS for the RDA platform. All engineering, design, QA, and product decisions must trace back to this document.**

---

## Table of Contents

1. [Document Control](#1-document-control)
2. [Product Vision & Mission](#2-product-vision--mission)
3. [Market Context](#3-market-context)
4. [Target Audience & User Personas](#4-target-audience--user-personas)
5. [User Roles & Permissions](#5-user-roles--permissions)
6. [Business Rules](#6-business-rules)
7. [Feature Catalogue & Prioritisation](#7-feature-catalogue--prioritisation)
8. [Functional Requirements](#8-functional-requirements)
9. [Non-Functional Requirements](#9-non-functional-requirements)
10. [Application Workflow](#10-application-workflow)
11. [User Journey Maps](#11-user-journey-maps)
12. [Use Case Diagrams](#12-use-case-diagrams)
13. [Progressive Radius Dispatch Engine (PRDE)](#13-progressive-radius-dispatch-engine-prde)
14. [Assumptions & Dependencies](#14-assumptions--dependencies)
15. [Constraints](#15-constraints)
16. [Edge Cases](#16-edge-cases)
17. [Risk Register](#17-risk-register)
18. [Future Expansion Roadmap](#18-future-expansion-roadmap)
19. [Success Metrics & KPIs](#19-success-metrics--kpis)
20. [Glossary](#20-glossary)

---

## 1. Document Control

| Field              | Detail                                       |
|--------------------|----------------------------------------------|
| Document ID        | RDA-SRS-2026-001                             |
| Version            | 1.0.0                                        |
| Status             | Draft — Under Review                         |
| Author             | Principal Architect / Product Team           |
| Created            | August 2026                                  |
| Last Updated       | August 2026                                  |

---

## 2. Product Vision & Mission

### 2.1 Vision Statement

> **"To become the most trusted, intelligent, and efficient freight logistics platform in South Asia — connecting load owners and drivers through technology, transparency, and speed."**

### 2.2 Mission Statement

> **"RDA's mission is to eliminate inefficiency in road freight logistics by providing an automated, radius-based intelligent dispatch engine that instantly connects load owners with the nearest available drivers — reducing wait times, cutting costs, and maximising vehicle utilisation for everyone in the supply chain."**

### 2.3 Problem Statement

- **Phone calls and broker middlemen** adding cost and friction
- **No real-time visibility** into load status or driver location
- **Manual matching** which is slow, error-prone, and biased
- **Zero accountability** — no audit trails
- **Driver underutilisation** — trucks frequently run empty on return trips

### 2.4 Value Proposition

| Stakeholder     | Value Delivered                                                                 |
|-----------------|---------------------------------------------------------------------------------|
| Load Owners     | Instant load posting, automated driver matching, real-time tracking             |
| Drivers         | More earning opportunities, proximity-based job alerts, transparent payments    |
| Admin           | Full fleet visibility, dispute resolution, analytics, platform governance       |
| Investors       | Scalable SaaS model, network effects, data-driven logistics marketplace         |

---

## 3. Market Context

- Road freight logistics globally valued at **$4.2 trillion** (2025)
- South Asian road freight market: **$280 billion**, growing at 8.5% CAGR
- Truck utilisation rate in India/South Asia: **~55–60%**
- RDA's **Progressive Radius Dispatch Engine (PRDE)** is its primary technical differentiator

---

## 4. Target Audience & User Personas

### Persona 1 — The Small Load Owner (Ramesh Gupta, 42)
Furniture manufacturer, Jaipur. Low–Medium tech level. Pain: calls 5–10 transporters manually.
Goal: Post loads quickly, get a driver within the hour, track shipment live.

### Persona 2 — The Independent Truck Driver (Suresh Kumar, 34)
Owner-operator, long-haul. Low tech level. Pain: drives empty on return trips.
Goal: Get load alerts near his location, maximise earnings.

### Persona 3 — The Fleet Operator (Priya Nair, 38)
Fleet manager, 25 trucks. High tech level. Pain: no unified dashboard.
Goal: Assign right truck to right load, monitor all trips in real time.

### Persona 4 — The Platform Administrator (Anjali Sharma, 29)
Operations Manager. Very High tech level.
Goal: Manage all users, monitor dispatch health, intervene in stuck loads.

### Persona 5 — The Freight Broker (Mohammed Farooq, 45)
Independent broker, manages 10+ clients. Medium tech level.
Goal: Post loads on behalf of clients, earn commission, provide tracking links.

---

## 5. User Roles & Permissions

### Role Hierarchy
```
SUPER_ADMIN → ADMIN → LOAD_OWNER / BROKER → DRIVER / FLEET_DRIVER
```

### Permission Matrix (Key Permissions)

| Permission                         | SUPER_ADMIN | ADMIN | LOAD_OWNER | DRIVER |
|------------------------------------|:-----------:|:-----:|:----------:|:------:|
| Post a load                        | ✓           | ✓     | ✓          | ✗      |
| Accept/reject load offer           | ✓           | ✓     | ✗          | ✓      |
| View all loads (platform-wide)     | ✓           | ✓     | ✗          | ✗      |
| Manually assign driver             | ✓           | ✓     | ✗          | ✗      |
| Manage platform configuration      | ✓           | ✗     | ✗          | ✗      |

---

## 6. Business Rules

### Load Rules
- BR-L-01: Load can only be posted by a verified LOAD_OWNER or BROKER
- BR-L-03: Load cannot be edited after a driver has accepted it
- BR-L-06: Only one driver can be assigned to a single load at any time
- BR-L-08: Loads are dispatched exclusively via PRDE
- BR-L-10: POD required before load is marked COMPLETED

### Driver Rules
- BR-D-01: Driver must complete KYC before receiving load notifications
- BR-D-03: Driver can only accept one load at a time
- BR-D-04: Driver who rejects 3 consecutive loads within 24h is deprioritised for 2 hours
- BR-D-07: Driver rating below 2.5 stars triggers account review flag

### PRDE Rules
- BR-P-01: Initial dispatch radius is 10 KM
- BR-P-02: If no driver accepts within 10 minutes, radius expands by 10 KM
- BR-P-05: When a driver accepts, all other pending notifications are cancelled
- BR-P-07: If multiple drivers attempt to accept simultaneously, first response wins

---

## 7. Feature Catalogue & Prioritisation (MoSCoW)

### Must Have (Phase 1)
F-001 Driver Registration & KYC | F-002 Load Owner Registration | F-003 JWT Authentication |
F-004 Load Posting | F-005 PRDE | F-006 Push Notifications (FCM) | F-007 Driver Accept/Reject |
F-008 Real-Time GPS Tracking | F-009 Load Status Tracking | F-010 POD |
F-011 Admin User Management | F-012 Admin Load Management | F-013 Dispatch Monitoring |
F-014 Driver Availability Toggle | F-015 Load History | F-016 In-App Notifications |
F-017 RBAC | F-018 OpenStreetMap Integration

### Should Have (Phase 2)
F-019 Ratings & Reviews | F-020 In-App Messaging | F-021 Driver Earnings Dashboard |
F-022 Invoice Generation | F-023 Advanced Analytics | F-024 Deprioritisation Engine |
F-025 Dispute Resolution | F-026 Multi-Language Support

### Could Have (Phase 3)
F-029 Dynamic Pricing | F-030 Route Optimisation | F-031 Fleet Management Dashboard

### Future (Phase 4+)
F-037 AI-Based Driver Recommendation | F-038 Predictive Demand Forecasting |
F-039 FASTag/Toll Integration | F-043 Blockchain POD

---

## 8. Functional Requirements (Summary)

### FR-AUTH: JWT auth, OTP login, token refresh, account lockout, audit logging
### FR-DRIVER: KYC upload, admin review, availability toggle, GPS every 60s
### FR-LOAD: Full load lifecycle, geocoding, status machine, owner notifications
### FR-PRDE: Automated radius expansion, FCM dispatch, race condition locking, cycle logging
### FR-TRACK: Real-time GPS broadcast, trajectory storage, admin unified map
### FR-POD: 1–5 photo upload, optional signature, secure storage
### FR-ADMIN: User CRUD, KYC review, manual dispatch override, reports, dispute management

---

## 9. Non-Functional Requirements

| Category       | Key Requirements |
|----------------|-----------------|
| Performance    | ≤ 200ms API p95, ≤ 5s PRDE cycle, 10K concurrent users at launch |
| Availability   | 99.9% uptime, automated failover, 6-hour DB backups |
| Security       | TLS 1.3, AES-256 at rest, RS256 JWT, OWASP Top 10, 2FA admin |
| Scalability    | Stateless backend, PostGIS geospatial indexing, read replicas |
| Usability      | One-hand operable, WCAG 2.1 AA, 2G/3G fallback |
| Compliance     | DPDPA 2023, data localisation, right to deletion |

---

## 10. Load Status State Machine

```
DRAFT → POSTED → DISPATCHING → ASSIGNED → IN_TRANSIT → DELIVERED → COMPLETED
DISPATCHING → EXPIRED (max radius, no acceptance)
ASSIGNED → CANCELLED (owner/admin override before pickup)
```

---

## 11. PRDE Configuration

| Parameter             | Default | Configurable By |
|-----------------------|---------|-----------------|
| Initial Radius (KM)   | 10      | SUPER_ADMIN     |
| Radius Increment (KM) | 10      | SUPER_ADMIN     |
| Maximum Radius (KM)   | 100     | SUPER_ADMIN     |
| Cycle Duration (min)  | 10      | SUPER_ADMIN     |

---

## 12. Risk Register (Summary)

| Risk | Probability | Impact | Mitigation |
|------|:-----------:|:------:|------------|
| PRDE race conditions at high concurrency | Medium | High | Redis locking + DB constraints |
| GPS accuracy in rural areas | High | Medium | Last-known fallback + user notification |
| FCM delivery failure | Medium | Critical | Delivery receipts + retry queue + SMS fallback |
| Driver supply insufficient at launch | High | High | Geo-targeted onboarding campaigns |
| Fraudulent KYC documents | High | High | Third-party KYC API (Phase 2) |
| DPDPA non-compliance | Low | Critical | Legal review + data localisation |

---

## 13. Success Metrics

| Metric | Phase 1 Target | Phase 2 Target |
|--------|:--------------:|:--------------:|
| Registered Drivers | 500 | 5,000 |
| Load Acceptance Rate | ≥ 75% | ≥ 85% |
| Avg Time to Assignment | ≤ 15 min | ≤ 10 min |
| API Uptime | ≥ 99.9% | ≥ 99.9% |
| Push Notification Delivery | ≥ 98% | ≥ 99% |

---

## 14. Glossary

| Term | Definition |
|------|-----------|
| PRDE | Progressive Radius Dispatch Engine |
| POD | Proof of Delivery |
| KYC | Know Your Customer |
| FCM | Firebase Cloud Messaging |
| RBAC | Role-Based Access Control |
| PostGIS | PostgreSQL geospatial extension |
| DPDPA | Digital Personal Data Protection Act 2023 |

---

*RDA-SRS-2026-001 v1.0.0 | Phase 0 Complete | Next: Phase 1 — System Architecture*
