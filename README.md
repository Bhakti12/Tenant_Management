# Tenant Management

Multi-tenant Support Ticket Management application built with Node.js, Express, MongoDB (Mongoose), React, Vite, and Tailwind CSS.

## Tech Stack

- **Backend:** Node.js (ESM), Express 5, Mongoose 9, dotenv
- **Frontend:** React 19, Vite, Tailwind CSS v4, oxlint
- **Database:** MongoDB

## Folder Structure

```text
Tenant_Management/
├── .gitignore
├── README.md
├── Backend/
│   ├── config/
│   │   ├── db_connection.js        # MongoDB connection via Mongoose
│   │   ├── env_config.js           # Loads .env and exports PORT & MONGO_URI
│   │   ├── error_handler.js        # AppError, sendError, and Express errorHandler
│   │   └── response_handler.js     # Standardized sendResponse helper
│   ├── controller/                 # Route controllers
│   ├── middleware/                 # Express middleware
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
│   ├── service/                    # Business logic layer
│   ├── validation/                 # Request validation schemas
│   ├── .env                        # Local environment variables (gitignored)
│   ├── .gitignore
│   ├── index.js                    # Express app entry point
│   └── package.json
└── Frontend/
    ├── public/
    ├── src/
    │   ├── api/
    │   │   └── client.js           # Backend API client
    │   ├── assets/
    │   ├── components/
    │   │   ├── AppLayout.jsx       # Sidebar navigation & layout
    │   │   └── AuthForm.jsx        # Sign up and log in form
    │   ├── constants/
    │   │   └── permissions.js      # Role & permission labels
    │   ├── pages/
    │   │   ├── CreateMemberPage.jsx
    │   │   ├── EditMemberPermissionsPage.jsx
    │   │   ├── MembersListPage.jsx
    │   │   └── MyPermissionsPage.jsx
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

Create a `Backend/.env` file:

```env
PORT=
MONGO_URI=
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
