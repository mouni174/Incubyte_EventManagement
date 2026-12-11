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
DATABASE_URL="file:./dev.db"
JWT_SECRET="replace-with-a-random-secret-at-least-32-characters-long"
ADMIN_NAME="Development Admin"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="replace-with-a-strong-password"
```

- `DATABASE_URL` points Prisma to the SQLite database.
- `JWT_SECRET` must contain at least 32 characters.
- `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` are used by the development seed command.
- Never commit a real `.env` file or production credentials.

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

## API reference

All API requests and responses use JSON. Protected endpoints require:

```http
Authorization: Bearer <JWT_TOKEN>
```

The assessment-compatible routes are listed below. Existing routes remain available for the React frontend.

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

The latest verified backend run completed successfully:

- Test suites: **5 passed**
- Tests: **44 passed**
- Failed tests: **0**
- Backend production build: **passed**
- Frontend production build: **passed**

## TDD documentation

The project was not claimed to have been developed entirely using strict TDD. The following focused changes were completed using explicit Red-Green-Refactor cycles.

### 1. Zero-seat database constraint

- **Red:** Added a direct Prisma test that attempted to create an event with `totalSeats = 0` and `availableSeats = 0`. The existing `CHECK ("totalSeats" >= 0)` constraint allowed the row, so the test failed.
- **Green:** Added a new Prisma migration that changed the constraint to `CHECK ("totalSeats" > 0)` while preserving existing rows and other constraints.
- **Refactor:** Kept the original migration unchanged and verified the database test and complete backend suite.

### 2. Assessment API compatibility

- **Red:** Added tests for the exact assessment routes and request fields. The required routes returned `404`, while existing route tests continued to pass.
- **Green:** Added aliases that reuse the existing event listing, seat addition, booking, booking-list, and cancellation handlers. Existing frontend routes remained intact.
- **Refactor:** Kept the shared handler logic in one place and verified focused tests, the complete backend suite, and the backend build.

### 3. Event capacity invariant

- **Red:** Added a test that created a real booking for five tickets and attempted to reduce an event's total capacity from 10 to 5. The update returned `200` instead of `400`.
- **Green:** Added a serializable transaction that calculates confirmed booking quantities and rejects updates that would make booked capacity exceed total capacity or make available seats negative.
- **Refactor:** Kept the fix inside the existing event update flow and verified the focused test, event suite, complete backend suite, and backend build.

## Screenshots

Add final application screenshots to a `screenshots/` directory and replace these placeholders before submission.

- [ ] Home page / upcoming events
- [ ] Event search and filters
- [ ] Registration and login
- [ ] Customer booking flow
- [ ] My bookings and cancellation
- [ ] Administrator event creation
- [ ] Administrator event update and seat management

Example placeholder:

```markdown
![Event discovery page](screenshots/event-discovery.png)
```

## My AI Usage

I used an AI coding assistant during parts of the development and quality-improvement process. AI was used to:

- Inspect existing backend routes, tests, Prisma schema, and migrations.
- Identify gaps between the implementation and the assessment requirements.
- Draft focused tests for specific defects and compatibility requirements.
- Explain failing test output and suggest the smallest production changes.
- Review TypeScript and build errors.
- Help prepare this README and organize TDD evidence.

I did not use AI to claim that every feature was developed through strict TDD. The three documented TDD cycles were performed as explicit Red-Green-Refactor exercises, while other existing functionality was reviewed and tested after implementation.

AI-assisted suggestions were verified against the repository, test suite, build outputs, and assessment PDF. I remained responsible for reviewing changes, deciding which fixes were appropriate, and ensuring that no unrelated application behavior was changed.

Through this process, I learned how to:

- Distinguish a genuine defect from an untested requirement.
- Write tests that exercise real database and API behavior.
- Preserve backward compatibility while adding assessment-compatible routes.
- Use transactions and database constraints to protect concurrent operations.
- Verify changes with focused tests before running the complete suite.
- Prepare clear assessment documentation without overstating implementation history.

## Submission checklist

- [x] Backend implemented
- [x] Frontend implemented
- [x] Database migrations included
- [x] Backend tests included
- [x] Assessment-compatible API routes included
- [x] Test report documented
- [x] TDD cycles documented
- [x] My AI Usage section included
- [x] AI assistance record added to `prompts/`
- [ ] Screenshots added
- [ ] Public repository or Git bundle prepared
