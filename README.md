# Event Ticket Booking System

A full-stack event ticket booking application built for the Incubyte assessment. EVENTRA allows customers to discover events, create bookings, view their bookings, and cancel eligible bookings. Administrators can create, update, delete, and add seats to events.

## Features

### Customer features

- Register and log in with email and password.
- Browse upcoming events.
- Search and filter events by name, venue, category, date range, and price range.
- Book a positive whole number of tickets.
- View only the authenticated user's bookings.
- Cancel a confirmed booking before the event starts.
- Receive clear errors for invalid requests, insufficient seats, started events, and duplicate cancellation.

### Administrator features

- Create events with a unique event code.
- Update event details and seat information.
- Delete events without booking history.
- Add seats to an existing event.
- Manage event capacity without reducing capacity below confirmed bookings.

### Data and business rules

- Passwords are hashed with bcrypt.
- Authentication uses signed JWT tokens.
- Ticket prices are stored as integer paise.
- Booking and cancellation seat changes are transactional.
- Concurrent booking and cancellation requests are protected against overselling and duplicate seat restoration.
- Event codes must be unique.
- Events must have a future date when created or updated.
- Total seats must be greater than zero.
- Available seats cannot exceed total seats or become negative.

## Technology stack

### Backend

- Node.js
- TypeScript
- Express 5
- Prisma ORM
- SQLite
- Zod validation
- JSON Web Tokens
- bcryptjs
- Jest and Supertest

### Frontend

- React 19
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Lucide React

### Architecture

The frontend is a single-page application that communicates with the backend through a JSON REST API. The backend exposes authentication, event-management, and booking routes. Prisma provides typed database access and migrations, while route-level validation and database constraints protect data integrity.

The application is organized as follows:

```text
backend/
  prisma/
    migrations/
    postgres/
      migrations/
      schema.prisma
    schema.prisma
    seed.ts
  src/
    config/
    middleware/
    routes/
    app.ts
    server.ts
  tests/
frontend/
  src/
    components/
    contexts/
    lib/
    pages/
prompts/
  README.md
  chat.json
  claude prompts.pdf
screenshots/
  admin-event-creation.png
  event-booking.png
  homepage.png
  my-bookings.png
```

## Prerequisites

- Node.js 20 or newer
- npm
- A terminal such as PowerShell, Bash, or zsh

## Backend setup

1. Open a terminal in the repository root.
2. Install backend dependencies:

   ```bash
   cd backend
   npm install
   ```

3. Create the local environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell, use:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Update `.env` with your own values.
5. Apply the database migrations:

   ```bash
   npx prisma migrate deploy
   ```

6. Generate the Prisma client if needed:

   ```bash
   npx prisma generate
   ```

7. Seed a development administrator:

   ```bash
   npm run db:seed
   ```

8. Start the backend:

   ```bash
   npm run dev
   ```

The backend listens on `http://localhost:3000` by default.

## Frontend setup

1. In a new terminal, move to the frontend directory:

   ```bash
   cd frontend
   npm install
   ```

2. Create the frontend environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell, use:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Start the frontend:

   ```bash
   npm run dev
   ```

Vite prints the local frontend URL in the terminal. The default API URL is `/api`; when the frontend and backend run on separate origins, set `VITE_API_URL` to the backend API base URL.

## Environment variables

### Backend `.env`

The backend provides `backend/.env.example`:

```dotenv
# Local SQLite development (default)
DATABASE_URL="file:./dev.db"

# Production PostgreSQL (e.g., Neon) - replace placeholders in your deployment environment only
# DATABASE_URL="postgresql://USER:PASSWORD@HOST-pooler.REGION.aws.neon.tech/DBNAME?sslmode=require"
# DIRECT_URL="postgresql://USER:PASSWORD@HOST.REGION.aws.neon.tech/DBNAME?sslmode=require"

JWT_SECRET="replace-with-a-random-secret-at-least-32-characters-long"
ADMIN_NAME="Development Admin"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="replace-with-a-strong-password"
```

- `DATABASE_URL` points Prisma to the local SQLite database (`file:./dev.db`) in development, or to the **Neon pooled connection string** (`postgresql://...`) in production.
- `DIRECT_URL` is used by `backend/prisma/postgres/schema.prisma` for the **Neon direct (non-pooled) connection string** when running PostgreSQL migrations (`prisma migrate deploy`).
- `JWT_SECRET` must contain at least 32 characters.
- `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` are used by the development seed command.
- Never commit a real `.env` file, Neon connection string, or production credentials.

### Frontend `.env`

The frontend provides `frontend/.env.example`:

```dotenv
VITE_API_URL=/api
```

Use a full backend URL only when the frontend and backend are served from different origins.

## Database migration and seed

Apply all committed migrations:

```bash
cd backend
npx prisma migrate deploy
```

Create a new migration while developing schema changes:

```bash
npx prisma migrate dev --name describe_the_change
```

Seed the development administrator:

```bash
npm run db:seed
```

The seed command is disabled when `NODE_ENV=production`. It creates or updates the administrator identified by `ADMIN_EMAIL`.

### Production PostgreSQL (Neon) deployment

Local development and Jest tests use the default SQLite schema (`backend/prisma/schema.prisma` and `backend/prisma/migrations/`), while production PostgreSQL deployments use the dedicated PostgreSQL schema (`backend/prisma/postgres/schema.prisma`) and PostgreSQL-native migrations (`backend/prisma/postgres/migrations/`, including all eight `CHECK` constraints).

1. Set production environment variables (`DATABASE_URL` to your Neon pooled URL, `DIRECT_URL` to your Neon direct URL, and `JWT_SECRET`).
2. Apply PostgreSQL migrations to Neon:

   ```bash
   cd backend
   npm run prisma:migrate:postgres
   ```

3. Generate the PostgreSQL Prisma client and build the backend:

   ```bash
   npm run build:postgres
   npm start
   ```

4. If you run `npm run build:postgres` locally and then want to run local SQLite development or tests again, regenerate the SQLite client:

   ```bash
   npm run prisma:generate:sqlite
   ```

## API reference

All API requests and responses use JSON. Protected endpoints require:

```http
Authorization: Bearer <JWT_TOKEN>
```

The assessment-compatible routes are listed below. Existing routes remain available for the React frontend.

### Health check

```http
GET /api/health
```

Authentication: not required. Returns `200 OK` with `{ "status": "success", "message": "Event Ticket Booking API is running" }`.

### Authentication

#### Register

```http
POST /api/auth/register
```

Request:

```json
{
  "name": "Alex Customer",
  "email": "alex@example.com",
  "password": "strong-password"
}
```

Response: `201 Created` with a JWT token and safe user details.

#### Login

```http
POST /api/auth/login
```

Request:

```json
{
  "email": "alex@example.com",
  "password": "strong-password"
}
```

Response: `200 OK` with a JWT token and safe user details.

### Events

#### Create an event

```http
POST /api/events
```

Authentication: required, administrator only.

Request:

```json
{
  "eventCode": "CITY-JAZZ-01",
  "name": "An Evening of Jazz",
  "description": "Live jazz in an intimate venue.",
  "venue": "The Grand Room",
  "category": "Music",
  "eventDate": "2027-03-15T18:30:00.000Z",
  "price": 2500,
  "totalSeats": 60
}
```

`price` is an integer number of paise. The response initializes `availableSeats` to `totalSeats`.

#### List upcoming events

```http
GET /api/events
```

Authentication: not required.

Optional query parameters:

- `search`
- `dateFrom`
- `dateTo`
- `minPrice`
- `maxPrice`

Example:

```http
GET /api/events?search=jazz&minPrice=1000&maxPrice=5000
```

#### Search and filter events

```http
GET /api/events/search
```

Authentication: not required. This route uses the same search and filter behavior as `GET /api/events`.

Example:

```http
GET /api/events/search?search=music&dateFrom=2027-03-01&dateTo=2027-03-31
```

#### Get event details

```http
GET /api/events/:id
```

Authentication: not required. Returns `200 OK` with the event object, or `404 Not Found` if the event does not exist.

#### Update an event

```http
PUT /api/events/:id
```

Authentication: required, administrator only.

Request example:

```json
{
  "name": "An Evening of Jazz and Soul",
  "totalSeats": 75,
  "availableSeats": 70
}
```

The update is rejected when available seats exceed total seats, become negative, or when capacity is below confirmed bookings.

#### Delete an event

```http
DELETE /api/events/:id
```

Authentication: required, administrator only.

An event with booking history cannot be deleted.

#### Add seats

```http
POST /api/events/:id/add-seats
```

Authentication: required, administrator only.

Request:

```json
{
  "seats": 50
}
```

The existing frontend-compatible route is `POST /api/events/:id/seats` with `{ "quantity": 50 }`.

### Bookings

#### Book tickets

```http
POST /api/events/:id/book
```

Authentication: required.

Request:

```json
{
  "tickets": 2
}
```

The existing frontend-compatible route is `POST /api/events/:id/bookings` with `{ "quantity": 2 }`.

#### View my bookings

```http
GET /api/bookings/me
```

Authentication: required.

Returns only bookings belonging to the authenticated user. The existing frontend-compatible route is `GET /api/bookings/my`.

#### Cancel a booking

```http
POST /api/bookings/:id/cancel
```

Authentication: required, booking owner only.

The booking must be confirmed and the event must not have started. Cancellation changes the booking status to `CANCELLED` and restores its tickets. The existing frontend-compatible route is `DELETE /api/bookings/:id`.

## Running the application

Run the backend in one terminal:

```bash
cd backend
npm run dev
```

Run the frontend in another terminal:

```bash
cd frontend
npm run dev
```

For a production backend build:

```bash
cd backend
npm run build
npm start
```

For a production frontend build:

```bash
cd frontend
npm run build
npm run preview
```

## Tests and quality checks

Run all backend tests:

```bash
cd backend
npm test
```

Run backend tests with coverage:

```bash
npm run test:coverage
```

Run the backend production build:

```bash
npm run build
```

Run the frontend production build:

```bash
cd frontend
npm run build
```

Run frontend linting:

```bash
npm run lint
```

### Latest verified test report

The latest verified checks completed with the following results:

- Backend test suites (`npm test`): **6 passed, 6 total** (`auth.test.ts`, `bookings.test.ts`, `events.test.ts`, `app.test.ts`, `health.test.ts`, `database.test.ts`; Jest `globalSetup` automatically applies Prisma migrations to the SQLite test databases)
- Backend tests: **46 passed, 46 total, 0 failed**
- Backend coverage (`npm run test:coverage`): **86.25%** statements, **73.54%** branches, **97.72%** functions, **86.09%** lines
- Backend SQLite production build (`npm run build`): **passed** (`tsc && tsc --project tsconfig.seed.json`)
- Backend PostgreSQL production build (`npm run build:postgres`): **passed** (`prisma generate --schema prisma/postgres/schema.prisma && tsc && tsc --project tsconfig.seed.json`)
- Prisma validation & migration status (`npx prisma validate`, `npx prisma migrate status`, `prisma validate --schema prisma/postgres/schema.prisma`): **passed** (`2 migrations found`, `Database schema is up to date!`)
- Frontend lint (`npm run lint`): **passed** (`oxlint`, 0 errors, 10 warnings across 29 files)
- Frontend production build (`npm run build`): **passed** (`tsc -b && vite build`)

## TDD documentation

This project was not developed end-to-end using strict TDD across every feature, and this repository does not claim otherwise. On `master`, the main application code, migrations, tests, and documentation were committed together in `10a8b79` (`feat: add complete event ticket booking system`), while `backup-before-tdd-history-fix` (`816293a`) preserves earlier setup commits (`378630f`, `816293a`) and local agent checkpoint refs (`refs/agents/30019f83-f550-4318-9907-d681e839d203/checkpoints/turn/0..9`) show the incremental build prior to `10a8b79`.

### Committed RED-GREEN TDD cycles on `master`

Two missing Express middleware behaviors were implemented on top of `master` using genuine, separately committed RED → GREEN cycles:

#### A. CORS middleware (`e88b07d` → `ccef00e`)

- **Test:** `it('includes CORS headers and handles OPTIONS preflight requests', ...)` in `backend/tests/app.test.ts`.
- **RED (`e88b07d`):** Committed test-only change; running Jest failed because `Access-Control-Allow-Origin` was `undefined` on cross-origin and preflight requests.
- **GREEN (`ccef00e`):** Added `app.use(cors())` in `backend/src/app.ts`; focused and full test suites passed (`6` suites, `45` tests at that commit).

#### B. JSON error handling (`95a74e0` → `1282d66`)

- **Test:** `it('returns a JSON error response for malformed JSON request bodies', ...)` in `backend/tests/app.test.ts`.
- **RED (`95a74e0`):** Committed test-only change; sending malformed JSON returned Express's default HTML error page (`text/html; charset=utf-8`) instead of `application/json`.
- **GREEN (`1282d66`):** Added Express error-handling middleware in `backend/src/app.ts` returning `400` `{ "status": "error", "message": "Invalid JSON request body" }` for malformed JSON payloads and `500` JSON otherwise; all `6` suites and `46` tests pass.

### Earlier assessment-gap cycles (squashed in `10a8b79`)

Three focused gaps between the initial implementation and the assessment requirements were addressed using Red-Green-Refactor checks prior to `10a8b79` (verified by inspecting the diff between checkpoint `9df369a` and `10a8b79`, though separate RED commits were not recorded individually on `master`):

### 1. Positive event seat constraint (`totalSeats > 0`)

- **Test:** `it('rejects events with zero total seats', ...)` in `backend/tests/database.test.ts`.
- **Red behavior:** The initial migration (`20261211064039_init`) defined `CHECK ("totalSeats" >= 0)`, which allowed creating an event with `totalSeats = 0` and `availableSeats = 0`.
- **Green:** Added migration `20261211091800_require_positive_event_seats` to rebuild the `Event` table with `CHECK ("totalSeats" > 0)` while preserving existing data and constraints.
- **Refactor:** Left the original migration untouched and verified the database constraint test and complete backend suite.

### 2. Assessment API compatibility

- **Tests:** `it('supports the assessment search endpoint and seats field alias', ...)` in `backend/tests/events.test.ts` and `it('supports assessment booking, booking-list, and cancellation aliases', ...)` in `backend/tests/bookings.test.ts`.
- **Red behavior:** Prior to `10a8b79`, the assessment route aliases (`GET /api/events/search`, `POST /api/events/:id/add-seats` with `{ seats }`, `POST /api/events/:id/book` with `{ tickets }`, `GET /api/bookings/me`, and `POST /api/bookings/:id/cancel`) did not exist and returned `404`.
- **Green:** Added route aliases and union Zod schemas in `backend/src/routes/events.routes.ts` and `backend/src/routes/bookings.routes.ts` while keeping all existing frontend-compatible routes intact.
- **Refactor:** Extracted shared route handler functions (`listEvents`, `addSeats`, `createBooking`, `listMyBookings`, `cancelBooking`) so both route styles share one implementation without duplicating business logic.

### 3. Event capacity invariant

- **Test:** `it('rejects reducing total seats below confirmed bookings', ...)` in `backend/tests/events.test.ts`.
- **Red behavior:** Prior to `10a8b79`, `PUT /api/events/:id` only checked `availableSeats > totalSeats`, allowing an admin to reduce `totalSeats` below the number of confirmed booked seats.
- **Green:** Wrapped the update in a `Serializable` `prisma.$transaction` in `backend/src/routes/events.routes.ts` that sums `CONFIRMED` booking quantities and rejects updates where `availableSeats < 0`, `availableSeats > totalSeats`, or `totalSeats - availableSeats < bookedSeats` with `400 Bad Request`.
- **Refactor:** Kept validation and capacity checks inside the transactional update path and verified the focused test, full backend suite, and backend build.

## Application Screenshots

All screenshots below are genuine captures of the running EVENTRA application stored in `screenshots/`. (Screenshots of admin event editing and deletion are not included because only the four captures below were taken.)

### Customer Interface

![EVENTRA Homepage and Event Discovery](screenshots/homepage.png)

![My Bookings](screenshots/my-bookings.png)

### Event Booking

![Event Detail and Ticket Booking](screenshots/event-booking.png)

### Admin Interface

![Admin Studio - Create an Experience Modal](screenshots/admin-event-creation.png)

*Admin Studio showing the "Create an experience" modal for adding a new event.*

## My AI Usage

Multiple AI tools assisted at different stages of building, reviewing, and documenting this project:

- **Claude:** Used to analyze the assessment specification PDF and draft structured step-by-step prompts for implementation (`prompts/claude prompts.pdf`).
- **ChatGPT:** Used during initial project setup and early troubleshooting—specifically to resolve a TypeScript and `ts-jest` compatibility issue (commit `142e5cd`), review initial TDD test structure and route-separation concepts (preserved in `backup-before-tdd-history-fix` commits `378630f` and `816293a`), and analyze assessment requirements.
- **GitHub Copilot (in VS Code):** Used during implementation review and UI fixes to inspect backend routes, Prisma schema and migrations, and test suites; compare the implementation against the assessment specification; draft focused tests and fixes for the zero-seat constraint, assessment API route aliases, and transactional capacity invariant; refine the Admin Studio DateTimePicker UI; and draft initial prompt documentation (`prompts/chat.json`, `prompts/README.md`).
- **Google Antigravity:** Used during incremental implementation checkpoints (`refs/agents/30019f83-f550-4318-9907-d681e839d203/checkpoints/turn/0..9`), for executing the committed CORS and JSON error-handling RED-GREEN TDD cycles, adding automated test-DB migration in `backend/tests/globalSetup.ts`, organizing screenshots, and verifying final documentation and builds.

### How AI was reviewed and integrated into the workflow

- **Requirement analysis & gap review:** AI assistance helped cross-check endpoints, payload fields, status codes, and database constraints against the assessment requirements so compatibility aliases were added without breaking the React frontend.
- **Code, tests & debugging:** Suggested tests and fixes were checked by running Jest (`npm test`, `npm run test:coverage`), TypeScript builds (`npm run build`), Prisma checks (`npx prisma validate`, `npx prisma migrate status`), Oxlint (`npm run lint`), and Vite builds (`npm run build`), and by inspecting actual `git diff` outputs and SQLite migrations.
- **Developer ownership & AI history status:** All architectural decisions, business-rule checks, screenshot verification, and Git history choices—including keeping `master` history intact without rewriting pushed commits or fabricating retroactive TDD commits—were reviewed and controlled directly by the developer. Original GitHub Copilot export (`prompts/chat.json`) and Claude PDF export (`prompts/claude prompts.pdf`) are committed in `prompts/`; a second Copilot export (`prompts/chat.json2.json`) is withheld locally pending credential redaction, and raw exported transcripts for ChatGPT and Google Antigravity are not included in `prompts/`.

## Submission checklist

- [x] Backend implemented
- [x] Frontend implemented
- [x] Database migrations included and applied cleanly (`dev.db` + automated test-DB `globalSetup`)
- [x] Backend tests included (6 suites, 46 tests passing; 86.25% statement coverage)
- [x] Assessment-compatible API routes included
- [x] Separate RED-GREEN TDD cycles committed on `master` for CORS (`e88b07d` → `ccef00e`) and JSON error handling (`95a74e0` → `1282d66`)
- [x] Test report and coverage documented
- [x] Application screenshots renamed and embedded in `README.md`
- [x] `My AI Usage` section included
- [x] Available clean AI conversation exports committed in `prompts/` (`chat.json`, `claude prompts.pdf`) and indexed in `prompts/README.md`
- [ ] Remaining raw AI transcripts (`prompts/chat.json2.json` after credential redaction, plus ChatGPT and Google Antigravity raw exports) added to `prompts/`
- [ ] Final reviewed commits approved and pushed to `origin/master`
