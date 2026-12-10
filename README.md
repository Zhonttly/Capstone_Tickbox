# Tickbox

Tickbox is a full-stack form builder and response-analytics app. Signed-in users design a form, publish it, share a public link, and then review the results as charts or as individual responses, all in one place.

## Problem Statement

Collecting structured feedback usually means stitching together several tools: one to build the survey, another to distribute it, and a spreadsheet to make sense of the answers. Heavyweight survey platforms add accounts, pricing tiers, and features most small teams never use.

Tickbox covers the core loop in a single lightweight app: **build a form, share it, and see what people said.**

## Goals

- Make form creation fast, with a live preview and several question types.
- Let anyone respond through a public link, with no account and no identity captured.
- Give owners an at-a-glance view of results (charts per question) and a drill-down into each response.
- Keep every management action private to the form's owner behind token-based auth.

## Core Features

**Accounts and auth**

- Register, log in and log out with JWT-based auth (7-day tokens, bcrypt-hashed passwords).
- Protected routes on the client and owner-only endpoints on the server.

**Form editor**

- Six question types: Multiple Choice, Dropdown, Checkbox, Text Input, Calendar and Scale (with min/max and low/high labels).
- Required toggle, reordering, copying and deleting questions.
- Live preview of the form as respondents will see it.

**Public form and submission**

- Shareable public page at `/f/:formId` (published forms only).
- Server-side validation by question type, plus required-question enforcement.

**Collection dashboard**

- Sidebar of your forms with search, edit, "New form" and copy-share-link.
- **Questions** view: per-question charts (choice bars, histograms for Scale and Checkbox, lists for Text and Calendar answers).
- **Responses** view: browse each submission and see its answers.

## Tech Stack

| Layer    | Technology                                                                                   |
| -------- | -------------------------------------------------------------------------------------------- |
| Frontend | React 19, Vite 6 (SWC), React Router, plain CSS (BEM-style naming), CSS-built charts, ESLint |
| Backend  | Node.js 22+, Express 5, `pg`, `bcrypt`, `jsonwebtoken`, `morgan`                             |
| Database | PostgreSQL                                                                                   |
| Testing  | Vitest and Supertest (backend)                                                               |
| Tooling  | `@faker-js/faker` for seed data, Node `--env-file` for config                                |

## System Design

**General System Design: Frontend and backend.** `frontend/src/api/client.js` (`apiFetch`) prefixes requests with `/api` and attaches the token.

**Auth.** `/users/login` and `/users/register` return a JWT as plain text. `getUserFromToken` reads the `Authorization: Bearer` header on every request and sets `req.user`. `requireUser` guards private routes, and each handler checks that the user owns the form (403 if not, 404 if missing).

**Data model** (`backend/db/schema.sql`)

| Table             | Purpose                                                         |
| ----------------- | --------------------------------------------------------------- |
| `users`           | Accounts (email, hashed password, display name)                 |
| `lookup`          | Generic lookup values: question types, form statuses, colors    |
| `form`            | Owned by a user; title, description, status, colors             |
| `question`        | Belongs to a form; type, label, required, order, scale settings |
| `question_option` | Choices for Multiple Choice, Dropdown and Checkbox questions    |
| `response`        | One anonymous submission to a form                              |
| `answer`          | One answer per question (text, number or date value)            |
| `answer_option`   | Links an answer to the option(s) chosen                         |

Most tables carry audit columns (`active`, `created_at/by`, `updated_at/by`). Cascading deletes are done in code, not in the schema.

**API overview**

| Access     | Routes                                                                                                                                                                                                                                                                                                      |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public     | `POST /users/register`, `POST /users/login`, `GET /public/forms/:id`, `POST /public/forms/:id/responses`                                                                                                                                                                                                    |
| Owner-only | `/forms` (list, create, get, update, delete, `PATCH /:id/publish`, `POST /:id/duplicate`), `/forms/:id/questions` (list, create, `PUT /order`), `/forms/:id/results`, `/forms/:id/responses[/:responseId]`, `/questions/:id` (update, delete) and `/questions/:id/options`, `/options/:id` (update, delete) |

## Folder Structure

```
Capstone_Tickbox/
├── backend/
│   ├── api/          # Route handlers
│   ├── db/           # Schema, seed, queries
│   ├── middleware/   # Auth and request checks
│   ├── utils/        # JWT helpers
│   ├── __tests__/    # Vitest + Supertest
│   ├── app.js        # Express app
│   └── server.js     # Entry point
└── frontend/src/
    ├── api/          # API client
    ├── state/        # Auth context
    ├── components/   # layout, form, question, collection (dashboard and charts)
    ├── pages/        # Route-level pages
    ├── styles/       # Global CSS
    ├── App.jsx       # Routes
    └── main.jsx      # Entry point
```

## Getting Started

**Prerequisites:** Node.js 22+, PostgreSQL, and the `psql` CLI on your PATH.

1. Create a Postgres database named `tickbox`.
2. In `backend/`, set `.env` with `DATABASE_URL`, `JWT_SECRET` and `PORT=3000` (the Vite proxy expects port 3000).
3. Backend:
   ```bash
   cd backend
   npm install
   npm run db:reset   # applies schema.sql and seeds data
   npm run dev
   ```
4. Frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
5. Open the Vite URL (usually http://localhost:5173) and sign in with a seeded account.

**Tests:** `npm test` in `backend/` (seeded database is required)
