# DocVault

**Never miss an expiry date again.** DocVault tracks the expiry dates of your
important documents — passports, visas, driving licenses, insurance policies,
warranties — and shows you at a glance what is expiring soon or has already
lapsed.

Built for the public as a free product for year one. A Premium subscription
(unlimited documents + email reminders) can be switched on later without
changing the core design.

---

## Table of contents
1. [What it does](#what-it-does)
2. [Tech stack](#tech-stack)
3. [Project layout](#project-layout)
4. [Prerequisites](#prerequisites)
5. [Step-by-step build & run](#step-by-step-build--run)
6. [API reference](#api-reference)
7. [Free vs Premium](#free-vs-premium)
8. [Running the tests](#running-the-tests)
9. [Deploying](#deploying)
10. [Adding the subscription feature later](#adding-the-subscription-feature-later)

---

## What it does
- Sign up / sign in with email + password (JWT authentication).
- Add a document: name, category, optional reference number, expiry date, notes.
- See all documents sorted by what expires next.
- Colour-coded status: **Expired** (red), **Soon** = within 30 days (amber),
  **Ok** (green).
- Edit and delete documents.
- Free plan caps you at 10 documents; the app shows your usage and prompts an
  upgrade when you hit the limit.

## Tech stack
| Layer     | Technology                          |
|-----------|-------------------------------------|
| Frontend  | React 18 + Vite + React Router      |
| Backend   | ASP.NET Core 8 Web API              |
| Auth      | JWT (Bearer tokens), BCrypt hashing |
| Database  | SQL Server + Entity Framework Core  |
| BE tests  | xUnit + WebApplicationFactory       |
| FE tests  | Vitest + React Testing Library      |

## Project layout
```
docvault/
├── backend/                 ASP.NET Core Web API
│   ├── Controllers/         AuthController, DocumentsController
│   ├── Models/              User, Document
│   ├── Data/                AppDbContext (EF Core)
│   ├── DTOs/                Request/response records
│   ├── Services/            TokenService (JWT)
│   ├── Program.cs           App startup, DI, CORS, auth
│   ├── appsettings.json     Connection string + JWT settings
│   └── schema.sql           Raw SQL schema (reference)
├── frontend/                React + Vite SPA
│   └── src/
│       ├── api/             client.js (fetch wrapper), auth.jsx (context)
│       ├── components/      DocumentForm.jsx
│       ├── pages/           AuthPage.jsx, Dashboard.jsx
│       └── styles.css
├── tests/
│   └── Backend.Tests/       xUnit integration tests
└── docs/                    Blueprint & architecture
```

## Prerequisites
Install these once:
- **.NET 8 SDK** — https://dotnet.microsoft.com/download
- **Node.js 18+** — https://nodejs.org
- **SQL Server** — Express/Developer edition, or LocalDB (ships with Visual
  Studio), or run it in Docker:
  ```
  docker run -e "ACCEPT_EULA=Y" -e "SA_PASSWORD=Your_strong_Pass1" \
    -p 1433:1433 -d mcr.microsoft.com/mssql/server:2022-latest
  ```

## Step-by-step build & run

### 1. Configure the backend
Open `backend/appsettings.json` and set two things:

- **Connection string** to your SQL Server. Examples:
  - LocalDB: `Server=(localdb)\\MSSQLLocalDB;Database=DocVault;Trusted_Connection=True;`
  - Docker/SQL auth: `Server=localhost,1433;Database=DocVault;User Id=sa;Password=Your_strong_Pass1;TrustServerCertificate=True`
- **Jwt:Key** — replace with a long random string (32+ characters). Keep it secret.

### 2. Create the database
EF Core builds the schema for you via a migration.

```bash
cd backend
dotnet tool install --global dotnet-ef      # one time only
dotnet ef migrations add InitialCreate
dotnet ef database update
```
(`Program.cs` also runs `Database.Migrate()` on startup, so the DB is created
automatically the first time you run the API too.)

### 3. Run the backend
```bash
cd backend
dotnet run
```
The API starts on `http://localhost:5000`. Open `http://localhost:5000/swagger`
to explore endpoints interactively.

> If your API starts on a different port, update `BASE` in
> `frontend/src/api/client.js` and the CORS origin in `backend/Program.cs`.

### 4. Run the frontend
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Sign up, then start adding documents.

That's the whole app running end to end.

## API reference
Base URL: `http://localhost:5000/api`

### Auth (no token required)
| Method | Path             | Body                         | Returns |
|--------|------------------|------------------------------|---------|
| POST   | `/auth/register` | `{ email, password }`        | `{ token, email, isPremium }` |
| POST   | `/auth/login`    | `{ email, password }`        | `{ token, email, isPremium }` |

### Documents (require `Authorization: Bearer <token>`)
| Method | Path              | Body | Returns |
|--------|-------------------|------|---------|
| GET    | `/documents`      | —    | array of documents (sorted by expiry) |
| GET    | `/documents/{id}` | —    | single document |
| POST   | `/documents`      | `{ name, category, number?, expiryDate, notes? }` | created document (402 if free limit hit) |
| PUT    | `/documents/{id}` | same as POST | updated document |
| DELETE | `/documents/{id}` | —    | 204 No Content |

A document response includes computed fields `daysUntilExpiry` and `status`
(`Expired` / `Soon` / `Ok`).

## Free vs Premium
The `User.IsPremium` flag drives everything:
- **Free**: up to 10 documents. Creating an 11th returns HTTP 402.
- **Premium**: unlimited documents (and, once you build it, email reminders).

For year one everyone is free. The limit constant lives in
`DocumentsController.FreeTierLimit` and the frontend `FREE_LIMIT` in
`Dashboard.jsx`.

## Running the tests
### Backend
```bash
cd tests/Backend.Tests
dotnet test
```
Tests use an in-memory database, so no SQL Server is needed. They cover
registration, login, auth enforcement, CRUD, status calculation, per-user
isolation, and the free-tier limit.

### Frontend
```bash
cd frontend
npm test
```

## Deploying
- **Backend**: publish with `dotnet publish -c Release` and host on Azure App
  Service, AWS, or any Linux server with the .NET runtime. Point the connection
  string at a managed SQL database and set `Jwt:Key` as an environment secret.
- **Frontend**: `npm run build` produces a static `dist/` folder — host it on
  Netlify, Vercel, Azure Static Web Apps, or any static host. Set the API base
  URL for production.

## Adding the subscription feature later
The groundwork is already in place (`IsPremium` flag + 402 responses). To turn
it on:
1. Integrate a payment provider (Stripe is simplest).
2. Add a `POST /api/billing/checkout` endpoint that creates a Stripe Checkout
   session, and a webhook that flips `User.IsPremium = true` on successful
   payment.
3. Build the email-reminder job: a background service (e.g. a hosted
   `BackgroundService` or a scheduled function) that runs daily, finds Premium
   users' documents expiring in 30/14/7 days, and emails them.
4. Add an "Upgrade" page in the frontend that calls the checkout endpoint.

No schema changes are needed for the basic flag; add a `Subscriptions` table
only if you want billing history.
