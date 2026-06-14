# DocVault — Project Blueprint

This document is the architectural blueprint: the big-picture design behind the
code. Read this to understand *why* things are shaped the way they are before
diving into the source.

## 1. Goal & scope
A small, genuinely useful public web app that reminds people about expiring
documents. Deliberately simple: one core entity (a document), one supporting
entity (a user). Free for year one; a Premium tier is designed in but dormant.

**Design principle:** ship the smallest thing that is actually useful, and leave
clean seams where monetisation plugs in later.

## 2. System overview
```
┌──────────────┐        HTTPS / JSON        ┌────────────────────┐
│   Browser    │  ───────────────────────▶  │  ASP.NET Core API  │
│  React SPA   │  ◀───────────────────────  │  (Controllers)     │
│ (Vite build) │      JWT in Authorization  └─────────┬──────────┘
└──────────────┘                                      │ EF Core
                                                       ▼
                                            ┌────────────────────┐
                                            │     SQL Server     │
                                            │  Users, Documents  │
                                            └────────────────────┘
```
- The React SPA holds no business rules beyond presentation; it talks to the API.
- The API owns all rules: auth, ownership checks, the free-tier limit, and the
  expiry-status calculation.
- SQL Server stores users and their documents.

## 3. Data model
```
User                          Document
────                          ────────
Id           int  PK          Id          int  PK
Email        nvarchar UNIQUE  Name        nvarchar
PasswordHash nvarchar         Category    nvarchar
IsPremium    bit              Number      nvarchar  NULL
CreatedAt    datetime2        ExpiryDate  datetime2
                              Notes       nvarchar  NULL
   1 ────────────< many       CreatedAt   datetime2
                              UserId      int  FK ─► User.Id  (cascade delete)
```
- One user has many documents. Deleting a user cascades to their documents.
- `Email` is uniquely indexed. `Documents.UserId` and `Documents.ExpiryDate`
  are indexed for fast per-user, sorted reads.

## 4. Key flows

### Registration / login
1. User submits email + password.
2. API validates, hashes the password with BCrypt, stores the user.
3. API issues a signed JWT (7-day expiry) containing the user id, email, and
   premium flag.
4. The SPA stores the token in `localStorage` and sends it on every request.

### Adding a document
1. SPA `POST /api/documents` with the token.
2. API resolves the user from the token claims.
3. If the user is not Premium **and** already has 10 documents → HTTP 402.
4. Otherwise the document is saved against that user.

### Viewing documents
- `GET /api/documents` returns only the caller's documents, ordered by expiry.
- For each, the API computes `daysUntilExpiry` and a `status`:
  - `< 0 days` → **Expired**
  - `0–30 days` → **Soon**
  - `> 30 days` → **Ok**
- The SPA colour-codes cards by status.

## 5. Security decisions
- Passwords are never stored in plain text (BCrypt with per-password salt).
- All document endpoints require a valid JWT (`[Authorize]`).
- Every query is scoped to the authenticated user's id, so one user can never
  read or modify another's documents (covered by a dedicated test).
- The JWT signing key lives in configuration / environment secrets, never in
  source control in production.
- CORS is restricted to the known frontend origin.

## 6. The monetisation seam
A single `IsPremium` boolean is the entire gate today. The free limit is a named
constant, and the API already returns the semantically correct **402 Payment
Required** when it is exceeded. That means:
- Turning on billing = flip the flag after a successful payment.
- Adding reminders = a scheduled job that reads expiring documents.
Neither requires reworking the core schema or API surface.

## 7. Technology rationale
- **ASP.NET Core 8**: matches the requested stack; first-class JWT, EF Core,
  testing support.
- **EF Core + migrations**: schema is code, versioned and reproducible; raw SQL
  is also provided in `schema.sql` for those who prefer it.
- **React + Vite**: fast dev server, tiny production bundle, simple routing.
- **JWT over server sessions**: keeps the API stateless and easy to scale/host.

## 8. Future roadmap (beyond year one)
- Stripe Checkout + webhook to set `IsPremium`.
- Daily email reminder background service (30/14/7-day warnings).
- Optional file attachments per document (scan of the passport, etc.).
- Push / browser notifications.
- Shared "family" vaults.
