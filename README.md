# Freelance Mini Marketplace

A local PERN application for **Module 3 — Project Posting and Management**. A client can publish a brief, find it again by title or skill, update it, close or reopen it, and permanently delete it after confirmation.

## Run locally

Use Node.js 24, npm and PostgreSQL with a running local server. In pgAdmin or psql, create an empty database once.

```sql
CREATE DATABASE marketplace;
```

Open a terminal in the project folder. On Windows PowerShell, run the following.

```powershell
Copy-Item .env.example .env
npm ci
```

On macOS or Linux use `cp .env.example .env` and then `npm ci`. In .env, replace YOUR_PASSWORD with the local PostgreSQL password. Adjust the username, port and database name if needed. URL-encode special characters in credentials. Keep .env private.

```sh
npm run build
npm test
npm start
```

Open [the client workspace](http://127.0.0.1:3000). Startup creates the table if missing. The first visit shows an empty list. Rebuild after editing React or CSS. Set PORT in .env if port 3000 is occupied. Stop the server with Ctrl+C.

## Three-screen demonstration

1. **My projects** — Choose Post project. Enter “Olive storefront redesign”, “Design product pages and a mobile checkout.”, “Figma, UI design”, PKR 85000 and a future deadline.
2. **Project editor** — Try a zero budget to see validation. Restore 85000, submit, refresh and search for Figma. Open the saved record.
3. **Project details** — Edit the budget to 90000. Close the listing, verify the Closed filter, then reopen it. Cancel the first deletion and confirm the second. Refresh to verify removal.

Closing preserves the record. Deleting permanently removes it. The date rule for open projects uses Pakistan time. Budgets are whole rupees from 1 through 100,000,000.

## Implementation and verification

| Request | Effect |
| --- | --- |
| GET /api/projects | List the demo client's projects, newest first |
| GET /api/projects/:id | Retrieve one listing |
| POST /api/projects | Validate and create |
| PUT /api/projects/:id | Replace editable fields, including Open or Closed status |
| DELETE /api/projects/:id | Remove the row and return its ID |

React renders the three views in src/main.jsx. Express serves the Vite build and routes requests to server/app.js. PostgreSQL stores the data defined in server/schema.sql. The server uses parameterized queries and checks the owner on every read and mutation. Invalid input returns HTTP 400. Missing or inaccessible records return 404.

The Node test suite uses a temporary PostgreSQL table on a single connection. It tests invalid fields, duplicate skills, retrieval, updates, closure, owner isolation and deletion. The test table disappears when the connection closes.

## Render deployment

Use the root render.yaml as a Blueprint. Review the free web and PostgreSQL plans before applying. The web service builds React, starts Express on Render’s assigned port and checks database connectivity at /healthz. The internal database URL is provided at deployment time. Never commit database credentials.

**Demo scope** — Each browser profile gets a separate workspace identified by an HTTP-only cookie for 30 days. Clearing cookies or using another browser starts a different workspace. This classroom demo has no account recovery. Use sample data only. Only project posting and management are implemented.
