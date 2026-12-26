# Tenant Management

Multi-tenant Support Ticket Management application built with Node.js, Express, MongoDB (Mongoose), React, Vite, and Tailwind CSS.

---

## 1. Setup

### Prerequisites

- [Docker & Docker Compose](https://docs.docker.com/get-docker/) (for one-command setup), **or**
- [Node.js](https://nodejs.org/) v18+ (tested on v22) and [MongoDB](https://www.mongodb.com/) running locally

### Option A: Run with Docker Compose (recommended, no manual steps)

From a fresh clone:

```bash
docker compose up --build
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:3000`
- **Swagger UI:** `http://localhost:3000/api-docs` (also proxied at `http://localhost:5173/api-docs`)

On first startup against an empty MongoDB volume, the backend automatically seeds the demo organizations, users, and sample tickets. If local ports `3000` or `5173` are already in use, override them with `BACKEND_PORT=3100 FRONTEND_PORT=5174 docker compose up --build`.

### Option B: Run Locally

#### Backend

```bash
cd Backend
npm install
cp .env.example .env
npm run seed
npm start
```

(`npm start` runs `nodemon index.js`; you can also run `node index.js`.)

#### Frontend

```bash
cd Frontend
npm install
npm run dev
```

### Seeded Demo Logins

Seeded automatically in Docker on first boot, or manually via `npm run seed` inside `Backend/`. All demo accounts use password `Password123!`:

| Organization | Role | Name | Email | Password |
|---|---|---|---|---|
| **Acme Support** | Admin | Acme Admin | `admin@acme.com` | `Password123!` |
| **Acme Support** | Agent | Acme Agent | `agent@acme.com` | `Password123!` |
| **Acme Support** | Viewer | Acme Viewer | `viewer@acme.com` | `Password123!` |
| **Beta Cloud** | Admin | Beta Admin | `admin@betacloud.com` | `Password123!` |
| **Beta Cloud** | Agent | Beta Agent | `agent@betacloud.com` | `Password123!` |
| **Beta Cloud** | Viewer | Beta Viewer | `viewer@betacloud.com` | `Password123!` |

### Running Tests, Linting, and Formatting

**Backend (`cd Backend`):**

```bash
npm test           # Run unit tests (Node built-in node:test runner)
npm run lint       # Run oxlint
npm run format:check # Verify Prettier formatting
```

**Frontend (`cd Frontend`):**

```bash
npm run lint       # Run oxlint
npm run format:check # Verify Prettier formatting
npm run build      # Build production bundle into dist/
```

### How to Trigger an SLA Alert

1. Log in as an Admin (e.g., `admin@acme.com` / `Password123!`).
2. Open **SLA Settings** (`/settings`) in the left sidebar and set **SLA Time Limit (minutes)** to `0.5` (30 seconds) or `1` minute, then click **Save SLA Settings**.
3. Open **Tickets** (`/tickets`) -> **+ Create Ticket**, create a ticket with priority **`high`** or **`urgent`**, and do **not** post a comment as an Admin or Agent. *(Viewer comments do not clear the SLA timer.)*
4. Wait for the configured duration (the background worker polls MongoDB every sla poll interval, default `5000` ms).
5. The ticket is marked **Overdue** (`sla.isOverdue: true`) in MongoDB, and all connected members of that organization immediately receive a live **SLA Alert** banner and an updated **Overdue** badge without refreshing.
   - To verify restart resilience: restart the backend (`docker compose restart backend` or restart `node index.js`) before the deadline expires; the persisted `BackgroundJob` record in MongoDB still triggers on schedule (or immediately on startup if the deadline passed while offline).

---

## 2. Architecture

### Big Picture (In Plain English)

Think of **Tenant Management** like a multi-company office building sharing one support platform:

- **Organizations (Tenants):** Every company gets its own isolated workspace. Members of *Acme Support* can never see or change tickets, users, or settings belonging to *Beta Cloud*.
- **Roles & Per-User Permissions (RBAC):** Each company has an **Admin** (manager), **Agents** (support staff), and **Viewers** (read-only observers). Even better, an Admin can turn individual abilities on or off for a specific Agent or Viewer (for example, allowing one Agent to assign tickets while blocking another from changing priority).
- **Tickets & SLA Alerts:** Teams track customer issues from `open` → `in_progress` → `resolved` → `closed`. If a **High** or **Urgent** ticket does not receive a reply from an Admin or Agent within the company's time limit (the **SLA**), a background worker flags it as **Overdue** and immediately flashes a live alert to everyone in that organization.
- **Live Updates & Audit Trail:** Ticket edits, new comments, SLA alerts, and permission changes appear on screen in real time without refreshing the browser, and every important change is recorded in an audit log.

### System Diagram

```text
+-----------------------------------+        HTTP / SSE (/api, /api/events)        +-------------------------------------+
|     Frontend (React + Vite)       | <------------------------------------------> |       Backend (Express 5, ESM)      |
|  Auth, Tickets, Comments, Admin   |       (Proxied via Vite dev / Nginx)         |  Auth / RBAC / Audit Middleware     |
+-----------------------------------+                                              |  Controllers -> Services -> Repos   |
                                                                                   +------------------+------------------+
                                                                                                      |
                                                                          +---------------------------+---------------------------+
                                                                          |                                                       |
                                                                          v                                                       v
                                                           +------------------------------+                       +-------------------------------+
                                                           |    MongoDB (11 Collections)  | <-------------------> |   SLA Background Worker       |
                                                           |  Organization, User, Role,   |  Polls due jobs (5s)  |   (sla_worker.service.js)     |
                                                           |  Permission, GroupPermission,|  & updates overdue    |   Claims BackgroundJob docs,  |
                                                           |  RolePermission, Membership, |  & AuditLog           |   verifies no Admin/Agent     |
                                                           |  Ticket, Comment, AuditLog,  |                       |   comment, emits SSE alerts   |
                                                           |  BackgroundJob               |                       +-------------------------------+
                                                           +------------------------------+
```

### Main Components

- **Frontend (`Frontend/src/`):** React 19 SPA with React Router (`AuthForm`, `TicketsListPage`, `CreateTicketPage`, `TicketDetailPage`, `MyPermissionsPage`, `MembersListPage`, `CreateMemberPage`, `EditMemberPermissionsPage`, `SlaSettingsPage`). Uses `fetch` (`api/client.js`) for REST calls and `EventSource` (`hooks/useRealtimeEvents.js`) for live ticket, comment, member, SLA, and session-revocation updates.
- **API Layer (`Backend/route/`, `controller/`, `validation/`, `middleware/`):** Validates payloads, authenticates JWTs (from `httpOnly` cookie, `Authorization: Bearer`, or `/api/events?token=`), verifies active `Membership` and `sessionVersion`, enforces granular permissions on the server, and records `AuditLog` entries via `auditLog` middleware on response finish.
- **Service & Repository Layer (`Backend/service/`, `repository/`):** Encapsulates organization-scoped queries, RBAC resolution (`GroupPermission` defaults + per-user `RolePermission` `assigned: 0|1`), ticket status transitions, and SSE fan-out (`realtime.service.js`).
- **SLA Background Worker (`Backend/service/sla_worker.service.js`):** Runs inside the backend process outside HTTP request lifecycles, persisting `SLA_ALERT` jobs in MongoDB (`BackgroundJob`) so checks survive server restarts.

### Database Design (11 MongoDB Collections)

Every business record (tickets, comments, memberships, user permissions, background jobs, audit logs) carries an `organizationId`. The server reads `organizationId` **only** from the authenticated user's verified token and active `Membership`—never from client request parameters—so cross-company data access is structurally blocked.

| Collection | Plain-English Purpose | Key Technical Fields & Indexes |
|---|---|---|
| `Organization` | A company workspace and its SLA timer setting | `name`, unique `slug`, `settings.slaTimeLimitMinutes` (default `5`) |
| `User` | A person's login account (`password` hashed with bcrypt, hidden by default) | `name`, unique lowercase `email`, `password` (`select: false`), `roleId`, `groupPermissionId` |
| `Membership` | Links a `User` to an `Organization` with their role and active session version | `organizationId`, `userId`, `roleId`, `groupPermissionId`, `status` (`active / invited / removed`), `sessionVersion`; unique `(organizationId, userId)` |
| `Role` | The 3 system roles: `admin`, `agent`, `viewer` | `name`, `description`, `isSystemRole` |
| `Permission` | The 8 individual actions a user can perform | Unique `key`, `description`, `module` |
| `GroupPermission` | Default permissions bundled for each role (`admin`, `agent`, `viewer`) | Unique `roleId`, `permissions[]` |
| `RolePermission` | Per-user permission switches inside an org (`1` = allowed, `0` = denied) | `organizationId`, `userId`, `roleId`, `permissionId`, `assigned` (`0` or `1`); unique `(organizationId, userId, permissionId)` |
| `Ticket` | Customer support requests and their SLA state | `organizationId`, `title`, `description`, `status`, `priority`, `assigneeId`, `createdBy`, `sla.{isOverdue, dueAt, lastActivityAt}`, `closedAt` |
| `Comment` | Replies on a ticket | `organizationId`, `ticketId`, `userId`, `message` |
| `BackgroundJob` | Scheduled SLA alert tasks stored safely on disk in MongoDB | `organizationId`, `ticketId`, `type` (`SLA_ALERT`), `status` (`pending / processing / completed / failed`), `scheduledAt`, `attempts` |
| `AuditLog` | Immutable activity trail of who changed what and when | `organizationId`, `userId`, `action`, `entity`, `entityId`, `description`, `changes.{before, after}`, `metadata.{ipAddress, userAgent}`, immutable `createdAt` |

### How RBAC (Roles & Permissions) Works

1. **Roles & Default Abilities:**
   - **Admin:** All 8 permissions (view/create tickets & comments, update status/priority/assignee on any ticket, manage members & SLA settings).
   - **Agent:** 7 default permissions (view/create tickets & comments, and update status/priority/assignee on tickets **assigned to them or unassigned**; cannot manage members).
   - **Viewer:** 2 default permissions (`ticket:view`, `comment:view` — read-only).
2. **8 Granular Permissions:** Instead of one coarse "edit" switch, access is split into 8 server-enforced permissions:
   - `ticket:view`, `comment:view`, `ticket:create`, `comment:create`, `ticket:update_status`, `ticket:update_priority`, `ticket:update_assignee`, `member:manage`.
3. **Per-User Customization & Role Guardrails:**
   - When a user joins or is created, `RolePermission` rows (`assigned: 1` or `0`) are initialized from their role's `GroupPermission` defaults.
   - An Admin can customize individual permissions for an Agent or Viewer on `/members/:memberId/permissions`. Admins cannot modify their own role or permissions, an `agent` cannot be promoted to `admin`, and a `viewer` cannot be promoted to `agent` or `admin`.
   - Every API endpoint checks permissions on the server (`authorizePermission` / `authorizeAnyPermission`), and the UI hides controls the user isn't allowed to use.
4. **Instant Session Invalidation (`sessionVersion`):**
   - When an Admin changes a member's permissions or role (or removes them), the backend increments `Membership.sessionVersion` and emits `session:revoked` over SSE. Affected active sessions are immediately logged out and must sign in again so stale permissions never linger.

### How Ticket Lifecycle, SLA Alerts, Real-Time Updates & Audit Logs Work

- **Ticket Status Flow:**
  - Allowed statuses: `open`, `in_progress`, `resolved`, and `closed`.
  - Tickets can move between `open`, `in_progress`, and `resolved`, or transition to `closed`. Once **`closed`**, a ticket is permanently locked (`ALLOWED_STATUS_TRANSITIONS.closed = []`) and rejects all edits.
- **SLA Timer & Background Worker:**
  - **In plain terms:** When someone opens a **High** or **Urgent** ticket (or raises an active ticket to High/Urgent), a countdown starts using the organization's `slaTimeLimitMinutes` (default `5` minutes, configurable by Admin down to fractions like `0.5` min for demos). Only a reply from an **Admin or Agent**—or resolving/closing the ticket—stops the clock. Viewer comments do **not** clear the SLA timer.
  - **Under the hood:** Creating/escalating a `high`/`urgent` ticket writes a `pending` `SLA_ALERT` record into MongoDB's `BackgroundJob` collection (`scheduledAt = dueAt`). Outside the HTTP request lifecycle, `sla_worker.service.js` wakes every `SLA_POLL_INTERVAL_MS` (`5000` ms), atomically claims due jobs via `findOneAndUpdate`, verifies there is still no active Admin/Agent comment, marks `sla.isOverdue = true`, logs `SLA_OVERDUE` to `AuditLog`, and broadcasts `ticket:sla_overdue` + `ticket:updated` over SSE. Because jobs live in MongoDB (and `processing` jobs are recovered on startup), alerts still fire if the API restarts.
- **Real-Time Live Updates (SSE):**
  - Authenticated clients open `GET /api/events`. `realtime.service.js` groups connections by `organizationId` and checks each subscriber's permissions (`canViewTickets`, `canManageMembers`) before pushing `ticket:created`, `ticket:updated`, `ticket:sla_overdue`, `comment:created`, `member:*`, or `session:revoked` events.
- **Audit Log:**
  - `auditLog` middleware automatically writes an `AuditLog` entry on successful signup, login, logout, member addition/role/permission/removal, org SLA update, ticket creation/status change/update, and comment creation (alongside worker-generated `SLA_OVERDUE` entries), capturing before/after snapshots and request IP/User-Agent metadata.

---

## 3. Key Decisions & Trade-offs

| Area | Decision | Trade-off |
|---|---|---|
| **Tenant isolation** | `organizationId` is stored on every tenant-owned collection and derived strictly from the verified JWT + active `Membership` (`req.auth.organization._id`), never from request parameters. Cross-org lookups return `404` or `400 INVALID_ASSIGNEE`. | Every repository query must explicitly filter by `organizationId`, rather than relying on implicit Mongoose middleware plugins, keeping query behavior transparent and predictable. |
| **Data model (RBAC)** | 3 global `Role` docs (`admin`, `agent`, `viewer`), 8 global `Permission` docs, 3 global `GroupPermission` docs (role defaults), and per-user `RolePermission` rows `(organizationId, userId, roleId, permissionId, assigned: 0 or 1)`. | Storing explicit `0`/`1` rows per user makes Admin permission toggles and queries straightforward, at the cost of `O(users * permissions)` rows instead of sparse override rows. |
| **Auth & session invalidation** | JWT signed with `membershipId`, `organizationId`, and `sessionVersion`, stored in both an `httpOnly` cookie and returned for `Bearer` clients. Changing a member's role/permissions or removing them increments `sessionVersion` and sends `session:revoked` over SSE. | Requires one `Membership` lookup per request instead of pure stateless JWT verification, in exchange for immediate server-side session revocation when permissions change. |
| **Real-time updates** | Server-Sent Events (`GET /api/events`) with an in-memory `Map<organizationId, Set<client>>` filtered per connection by `canViewTickets` and `canManageMembers`. | Simpler than WebSockets over HTTP and Nginx (with `proxy_buffering off`), though multi-instance scaling would require Redis Pub/Sub. |
| **Background SLA processing** | Durable `BackgroundJob` documents in MongoDB polled every `SLA_POLL_INTERVAL_MS` (`5s`) via atomic `findOneAndUpdate`, recovering interrupted `processing` jobs on startup. | Introduces up to a 5-second polling delay and periodic DB reads, avoiding an extra Redis/BullMQ dependency while guaranteeing restart survival. |

---

## 4. API

### Explore with Swagger / OpenAPI

- **Interactive Swagger UI:** `http://localhost:3000/api-docs` (or `http://localhost:5173/api-docs`)
- **OpenAPI 3.0.3 JSON:** `http://localhost:3000/api-docs.json`
- Use `POST /api/auth/login` in Swagger UI (sets the `token` cookie automatically) or paste `data.token` into the **Authorize** (`bearerAuth`) modal.

### Endpoint List

| Method | Endpoint | Permission / Auth | Description |
|---|---|---|---|
| `GET` | `/` | Public | Health check |
| `POST` | `/api/auth/signup` | Public | Create organization + Admin user |
| `POST` | `/api/auth/login` | Public | Authenticate user and issue JWT/cookie |
| `POST` | `/api/auth/logout` | Optional auth | Clear cookie and record logout audit |
| `GET` | `/api/auth/me` | Authenticated | Get current user, org, role, permissions |
| `GET` | `/api/members` | `member:manage` | List org members, roles, and permissions |
| `POST` | `/api/members` | `member:manage` | Add member with role (`admin`, `agent`, `viewer`) |
| `PATCH` | `/api/members/:memberId/role` | `member:manage` | Change member role (restricted transitions) |
| `PUT` | `/api/members/:memberId/permissions` | `member:manage` | Update user's assigned (`0`/`1`) permissions |
| `DELETE` | `/api/members/:memberId` | `member:manage` | Remove member (`status: removed`) |
| `GET` | `/api/tickets/assignees` | `ticket:view` | List active members for assignee filter/select |
| `GET` | `/api/tickets` | `ticket:view` | List tickets (`status`, `priority`, `assigneeId`, `page`, `limit`) |
| `POST` | `/api/tickets` | `ticket:create` | Create ticket (`open`, schedules SLA if `high`/`urgent`) |
| `GET` | `/api/tickets/:ticketId` | `ticket:view` | Get ticket details (+ comments if `comment:view`) |
| `PATCH` | `/api/tickets/:ticketId` | Any `ticket:update_*` | Update status/priority/assignee (closed tickets locked) |
| `GET` | `/api/tickets/:ticketId/comments` | `comment:view` | List comments on a ticket |
| `POST` | `/api/tickets/:ticketId/comments` | `comment:create` | Add comment (Admin/Agent clears pending SLA job) |
| `GET` | `/api/organization/settings` | `ticket:view` | Get organization `slaTimeLimitMinutes` |
| `PATCH` | `/api/organization/settings` | `member:manage` | Update organization `slaTimeLimitMinutes` |
| `GET` | `/api/events` | Authenticated | SSE stream (org-isolated, permission-filtered) |

### Standard Response Format

Success (`Backend/config/response_handler.js`):

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Request completed successfully",
  "data": {},
  "meta": null
}
```

Error (`Backend/config/error_handler.js`):

```json
{
  "success": false,
  "statusCode": 404,
  "message": "User not found",
  "error": {
    "code": "USER_NOT_FOUND",
    "details": null
  }
}
```

---

## 5. Implementation Status

| Requirement | Status | Notes |
|---|---|---|
| Signup creates organization + Admin | Done | `POST /api/auth/signup` + Frontend `AuthForm` |
| Log in / Log out | Done | JWT cookie + Bearer token + logout endpoint & UI |
| Member management (add, role change, remove) | Done | Admin-only `/api/members*` + `/members` & `/members/new` pages |
| Server-enforced RBAC & tenant isolation | Done | 8 granular permissions + `GroupPermission` + per-user `RolePermission` (`0`/`1`) + `organizationId` scoping |
| Tickets CRUD & valid status transitions | Done | `open`, `in_progress`, `resolved`, `closed`; closed tickets reject all updates; Agent limited to assigned/unassigned |
| Ticket filtering & pagination | Done | Filter by `status`, `priority`, `assigneeId` (`unassigned`), paginated via `page`/`limit` |
| Ticket comments | Done | `comment:view` / `comment:create` enforced on backend & UI |
| Real-time updates (SSE) | Done | Live ticket, comment, member, SLA, and `session:revoked` events isolated per organization |
| SLA background alert & restart recovery | Done | Persisted `BackgroundJob` + polling worker; configurable `slaTimeLimitMinutes`; triggers live alert |
| Audit logging | Done | `auditLog` middleware logs auth, member, settings, ticket, comment, and SLA events to `AuditLog` |
| Seed data & `.env.example` | Done | `Backend/seed.js` (`npm run seed` + Docker auto-seed) and `Backend/.env.example` |
| API documentation (Swagger / OpenAPI) | Done | OpenAPI 3.0.3 served at `/api-docs` and `/api-docs.json` |
| Docker Compose setup | Done | `docker compose up` starts `mongo`, `backend`, and `frontend` with no manual steps |
| Linting & formatting | Done | `oxlint` and `prettier` configured and passing in both `Backend/` and `Frontend/` |
| Unit tests | Done | 15 unit tests across 4 suites in `Backend/test/` (`npm test` via `node:test`) |
| CI pipeline | Done | GitHub Actions workflow in `.github/workflows/ci.yml` running lint, format checks, unit tests, and build |

---

## 6. Assumptions

- **New member onboarding:** Admins create member accounts directly with `name`, `email`, `password`, and `role` so new members can log in immediately without an external email/SMTP service.
- **Role transition rules:** Admins cannot change their own role/permissions or remove themselves; an `agent` cannot be promoted to `admin`, and a `viewer` cannot be promoted to `agent` or `admin`.
- **Session revocation on permission changes:** Whenever an Admin modifies a member's permissions or role (or removes them), that member's `sessionVersion` is incremented and active SSE sessions receive `session:revoked`, requiring the member to log in again.
- **Granular permissions:** Permissions are split into 8 distinct actions (`ticket:view`, `comment:view`, `ticket:create`, `comment:create`, `ticket:update_status`, `ticket:update_priority`, `ticket:update_assignee`, `member:manage`) rather than grouped permissions.
- **Closed tickets & SLA:** Closed tickets reject all updates (`status`, `priority`, `assignee`, `title`, `description`). Only comments from an `admin` or `agent` satisfy/clear a pending `SLA_ALERT` job; `viewer` comments leave the SLA timer active.
- **SLA limit updates:** Changing `slaTimeLimitMinutes` applies to newly created or newly escalated `high`/`urgent` tickets without retroactively shifting already-scheduled `pending` jobs.

---

## 7. Next Steps

### With More Time

- Add an **Audit Log viewer** page in the Frontend (filtered by action, entity, user, and date range).
- Support email invite tokens and password reset flows instead of Admin-entered member passwords.
- Add automated integration tests against an ephemeral/test MongoDB container in CI and Frontend component tests (Vitest + React Testing Library).
- Add HTTP rate limiting, Helmet security headers, and refresh-token rotation.

### At 100× Load

- **Real-time fan-out:** Move SSE connection state behind a **Redis Pub/Sub** backplane (or dedicated WebSocket gateway) so multiple horizontally scaled backend instances broadcast events across all nodes.
- **Background jobs:** Replace the in-process 5-second MongoDB polling loop with a dedicated worker cluster backed by **BullMQ / Redis** (or delayed job queues) to eliminate polling overhead.
- **Database scaling:** Move `AuditLog` to time-series/TTL-indexed storage or an append-only log store, add MongoDB read replicas for ticket list queries, and enforce cursor-based pagination for deep pages.
- **Edge & caching:** Put a load balancer / API gateway in front of stateless API pods with connection pooling tuning and response caching for static role/permission lookups.

---

## 8. AI Usage

- **Tools used:** Antigravity AI coding assistant.
- **Used for:** Scaffolding the React/Vite + Tailwind frontend, OpenAPI 3.0.3 Swagger configuration, unit tests, readme.
- **Suggestions rejected or corrected:**
  1. **RBAC storage model:** Initially proposed `RolePermission` (org role defaults) + `UserPermission` (`allow`/`deny` overrides); rejected and replaced with global `Role` + `Permission` + `GroupPermission` (role-wise defaults) and per-user `RolePermission` (`assigned: 0 | 1`) rows linked via `roleId` and `groupPermissionId` on `User`.
  2. **Permission granularity:** Split the initially grouped `ticket:update` / `ticket:create` / `ticket:view` permissions into 8 separate permissions (`ticket:view`, `comment:view`, `ticket:create`, `comment:create`, `ticket:update_status`, `ticket:update_priority`, `ticket:update_assignee`, `member:manage`).
  3. **Live permission updates vs forced re-login:** Rejected silently refreshing a modified user's permissions in place in favor of incrementing `sessionVersion` on `Membership` and pushing `session:revoked` over SSE so affected Agents/Viewers are logged out and must re-authenticate.
  4. **Docker MongoDB port binding:** Removed host port `27017:27017` mapping on the `mongo` service in `docker-compose.yml` so `docker compose up` does not collide with a developer's local MongoDB instance.

---

## Folder Structure

```text
Tenant_Management/
├── .github/
│   └── workflows/
│       └── ci.yml                  # GitHub Actions CI (lint, format, tests, build)
├── .gitignore
├── docker-compose.yml
├── README.md
├── Backend/
│   ├── config/
│   │   ├── db_connection.js        # MongoDB connection via Mongoose
│   │   ├── env_config.js           # Loads .env and exports configuration
│   │   ├── error_handler.js        # AppError, sendError, and Express errorHandler
│   │   ├── rbac_config.js          # Roles, permissions, and allowed role transitions
│   │   ├── response_handler.js     # Standardized sendResponse helper
│   │   ├── swagger_config.js       # OpenAPI 3.0.3 Swagger specification
│   │   └── ticket_config.js        # Ticket statuses, priorities, and transitions
│   ├── controller/                 # Route controllers
│   ├── middleware/                 # Auth, permission, and audit log middleware
│   ├── model/                      # 11 Mongoose schemas
│   ├── repository/                 # Organization-scoped data access layer
│   ├── route/                      # API route definitions
│   ├── service/                    # Business logic, SSE, seeding, and SLA worker
│   ├── test/                       # Unit tests (node:test)
│   ├── validation/                 # Request validation middleware
│   ├── .dockerignore
│   ├── .env.example
│   ├── .gitignore
│   ├── .oxlintrc.json
│   ├── .prettierignore
│   ├── .prettierrc
│   ├── Dockerfile
│   ├── index.js                    # Express entry point, Swagger, and SLA worker
│   ├── package.json
│   └── seed.js                     # CLI demo seed script
└── Frontend/
    ├── public/
    ├── src/
    │   ├── api/client.js           # Backend REST & SSE client
    │   ├── components/             # AppLayout (with live SLA alerts) & AuthForm
    │   ├── constants/              # Role, permission, and ticket constants
    │   ├── hooks/                  # useRealtimeEvents, useOrganizationAssignees, useTimedMessage
    │   ├── pages/                  # Tickets, Create/Detail Ticket, My Permissions, Members, SLA Settings
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .dockerignore
    ├── .gitignore
    ├── .oxlintrc.json
    ├── .prettierignore
    ├── .prettierrc
    ├── Dockerfile
    ├── index.html
    ├── nginx.conf                  # SPA + API/SSE/Swagger reverse proxy
    ├── package.json
    └── vite.config.js
```
