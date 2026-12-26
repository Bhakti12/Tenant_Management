# Tenant Management

Multi-tenant Support Ticket Management application built with Node.js, Express, MongoDB (Mongoose), React, Vite, and Tailwind CSS.

## Tech Stack

- **Backend:** Node.js (ESM), Express 5, Mongoose 9, dotenv, JWT, bcryptjs, Server-Sent Events (SSE)
- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, oxlint
- **Database:** MongoDB

## Folder Structure

```text
Tenant_Management/
├── .gitignore
├── README.md
├── Backend/
│   ├── config/
│   │   ├── db_connection.js        # MongoDB connection via Mongoose
│   │   ├── env_config.js           # Loads .env and exports configuration
│   │   ├── error_handler.js        # AppError, sendError, and Express errorHandler
│   │   ├── rbac_config.js          # Roles and permissions configuration
│   │   ├── response_handler.js     # Standardized sendResponse helper
│   │   └── ticket_config.js        # Ticket statuses, priorities, and transitions
│   ├── controller/                 # Route controllers
│   ├── middleware/                 # Auth, permission, and audit log middleware
│   ├── model/
│   │   ├── audit_log.model.js
│   │   ├── background_job.model.js
│   │   ├── comment.model.js
│   │   ├── group_permission.model.js
│   │   ├── membership.model.js
│   │   ├── organization.model.js
│   │   ├── permission.model.js
│   │   ├── role.model.js
│   │   ├── role_permission.model.js
│   │   ├── ticket.model.js
│   │   └── user.model.js
│   ├── repository/                 # Data access layer
│   ├── route/                      # API route definitions
│   ├── service/                    # Business logic, SSE, and SLA background worker
│   ├── validation/                 # Request validation schemas
│   ├── .env.example                # Example environment variables template
│   ├── .gitignore
│   ├── index.js                    # Express app entry point & SLA worker startup
│   ├── package.json
│   └── seed.js                     # Demo seed script (2 organizations, 6 users, tickets)
└── Frontend/
    ├── public/
    ├── src/
    │   ├── api/
    │   │   └── client.js           # Backend API client
    │   ├── assets/
    │   ├── components/
    │   │   ├── AppLayout.jsx       # Sidebar navigation & live SLA alert banner
    │   │   └── AuthForm.jsx        # Sign up and log in form
    │   ├── constants/
    │   │   ├── permissions.js      # Role & permission labels
    │   │   └── tickets.js          # Ticket statuses, priorities, transitions
    │   ├── hooks/
    │   │   ├── useOrganizationAssignees.js # Live assignee list subscription
    │   │   ├── useRealtimeEvents.js        # Organization-scoped SSE subscription
    │   │   └── useTimedMessage.js          # Auto-dismiss 5s notification hook
    │   ├── pages/
    │   │   ├── CreateMemberPage.jsx
    │   │   ├── CreateTicketPage.jsx
    │   │   ├── EditMemberPermissionsPage.jsx
    │   │   ├── MembersListPage.jsx
    │   │   ├── MyPermissionsPage.jsx
    │   │   ├── SlaSettingsPage.jsx
    │   │   ├── TicketDetailPage.jsx
    │   │   └── TicketsListPage.jsx
    │   ├── App.jsx
    │   ├── index.css               # Tailwind CSS entry
    │   └── main.jsx
    ├── .gitignore
    ├── .oxlintrc.json
    ├── index.html
    ├── package.json
    └── vite.config.js
```

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended; tested on v22)
- [MongoDB](https://www.mongodb.com/) running locally or a MongoDB connection URI

## Project Setup

### 1. Backend Setup

```bash
cd Backend
npm install
```

Copy `Backend/.env.example` to `Backend/.env` and update values for your environment:

```bash
cp .env.example .env
```

Seed the database with two sample organizations, one user per role (`admin`, `agent`, `viewer`), and sample tickets:

```bash
npm run seed
```

Start the backend server (uses `nodemon index.js` from `Backend/package.json`):

```bash
npm start
```

Or run directly with Node:

```bash
node index.js
```

### 2. Frontend Setup

```bash
cd Frontend
npm install
```

Start the Vite development server:

```bash
npm run dev
```

Other frontend scripts:

```bash
npm run lint     # Run oxlint
npm run build    # Build production bundle into dist/
npm run preview  # Preview production build
```

## Seeded Demo Logins

Run `npm run seed` inside `Backend/` to create the following accounts (all share password `Password123!`):

| Organization | Role | Name | Email | Password |
|---|---|---|---|---|
| **Acme Support** | Admin | Acme Admin | `admin@acme.com` | `Password123!` |
| **Acme Support** | Agent | Acme Agent | `agent@acme.com` | `Password123!` |
| **Acme Support** | Viewer | Acme Viewer | `viewer@acme.com` | `Password123!` |
| **Beta Cloud** | Admin | Beta Admin | `admin@betacloud.com` | `Password123!` |
| **Beta Cloud** | Agent | Beta Agent | `agent@betacloud.com` | `Password123!` |
| **Beta Cloud** | Viewer | Beta Viewer | `viewer@betacloud.com` | `Password123!` |

## Roles & Granular Permissions

Permissions are enforced on the server per organization and customizable per user by an Admin:

- `ticket:view` — View tickets (Admin, Agent, Viewer)
- `comment:view` — View comments (Admin, Agent, Viewer)
- `ticket:create` — Create tickets (Admin, Agent)
- `comment:create` — Add comments (Admin, Agent)
- `ticket:update_status` — Update ticket status (Admin: any ticket; Agent: assigned to them or unassigned)
- `ticket:update_priority` — Update ticket priority (Admin: any ticket; Agent: assigned to them or unassigned)
- `ticket:update_assignee` — Update ticket assignee (Admin: any ticket; Agent: assigned to them or unassigned)
- `member:manage` — Manage members, permissions, and SLA settings (Admin)

## Standard API Response Format

Success responses (`Backend/config/response_handler.js`):

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Request completed successfully",
  "data": {},
  "meta": null
}
```

Error responses (`Backend/config/error_handler.js`):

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
