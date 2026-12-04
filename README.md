# Library Management System

A full-stack library catalog. The **API** (NestJS, Prisma, PostgreSQL on Neon) serves genres and books with search, filtering and pagination, JWT authentication, role-based access, book borrow requests with automated late fine calculation, and study space bookings. The **client** (React and Vite) lets patrons browse and search the catalog, keep a reading list, log in, and request a space booking.

    library-management-system/
    ├── api/      NestJS backend
    ├── client/   React frontend
    └── docs/     Postman collection

## Setup

You need Node.js (LTS) and a PostgreSQL database (for example a free one on Neon).

### 1. API

    cd api
    npm install
    cp .env.example .env    # Windows: copy .env.example .env

Fill in `api/.env`:

- `DATABASE_URL`: your PostgreSQL connection string (use the direct, non-pooled one for migrations).
- `JWT_SECRET`: a long random string. Generate one with:
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

Create the tables, load the sample data and start the API on port 3000:

    npx prisma migrate dev
    npx prisma db seed
    npm run start

The seed inserts 4 genres, 16 books, 6 study spaces, one test patron account, and one librarian account. It is safe to re-run.

**Development logins (created by the seed):**
- **Librarian:** `librarian@library.com` / `Librarian123!`
- **Patron:** `patron1@test.com` / `Password123!`

*(For local testing only.)*

### 2. Client

In a second terminal, with the API running:

    cd client
    npm install
    npm run dev

Open http://localhost:5173. The client reads the API address from `client/.env`:

    VITE_API_URL=http://localhost:3000

This file only holds a local address, so it is committed. Change it if your API runs elsewhere.

## Client Features

| Route | Page | Access |
|---|---|---|
| `/` | Catalog: book grid, debounced search, genre filter | Public |
| `/books/:id` | Full book details | Public |
| `/reading-list` | View, remove and clear saved books | Public |
| `/login` | Log in | Public |
| `/register` | Create an account | Public |
| `/book-space` | Space booking form | Logged-in users only |

- The catalog shows loading, error and empty states, and the search waits for a short pause in typing before it calls the API.
- The navbar shows the number of books in the reading list and the login state.
- Visiting `/book-space` while logged out redirects to `/login`, and after logging in you return to the page you wanted.

## State Management

- **Reading list** (`ReadingListContext`): a reducer handles `ADD_BOOK`, `REMOVE_BOOK` and `CLEAR_LIST`. The list is saved to `localStorage` on every change and restored on load, so it survives a refresh. Duplicates are ignored, and a missing or corrupted saved value falls back to an empty list. Only the fields the list needs (id, title, author, genre) are stored.
- **Auth** (`AuthContext`): the JWT returned by `POST /auth/login` is kept in `localStorage`, and expired or malformed tokens are discarded on load. `ProtectedRoute` redirects to `/login` when there is no token.
- **Registration:** `POST /auth/register` returns the new user but no token, so the Register page logs in right after registering.
- **Space booking:** the form has a space dropdown and date, start-time and end-time inputs, with validation (no past dates, an end time after the start, within opening hours of 08:00 to 20:00). The API now provides `/spaces` and `/bookings` endpoints with conflict detection.
- **Security note:** storing a JWT in `localStorage` is simple but exposes it to any script injected into the page (XSS). A production app would prefer an httpOnly cookie. The API also enforces roles itself, so hiding a button in the client is never the only protection.

## API Endpoints

| Method | Route | Access |
|---|---|---|
| POST | `/auth/register` | Public (creates a PATRON) |
| POST | `/auth/login` | Public (returns a JWT) |
| GET | `/genres`, `/genres/:id` | Public |
| POST, PATCH, DELETE | `/genres`, `/genres/:id` | LIBRARIAN |
| GET | `/books` | Public |
| GET | `/books/:id` | Public |
| POST, PATCH, DELETE | `/books`, `/books/:id` | LIBRARIAN |
| POST | `/borrow-requests` | PATRON |
| GET | `/borrow-requests/mine` | PATRON |
| GET | `/borrow-requests` | LIBRARIAN (optional `?status=` filter) |
| PATCH | `/borrow-requests/:id` | LIBRARIAN |
| GET | `/spaces` | Authenticated (`PATRON` or `LIBRARIAN`) |
| POST | `/bookings` | Authenticated (`PATRON` or `LIBRARIAN`) |
| GET | `/bookings/mine` | Authenticated (`PATRON` or `LIBRARIAN`) |
| GET | `/bookings` | LIBRARIAN |

`GET /books` accepts `genreId`, `search` (title or author), `page` and `limit`.
Send the token as `Authorization: Bearer <token>`.

### Borrow Request Lifecycle & Late Fines
- Patrons submit `{ "bookIds": [2, 3] }` to `POST /borrow-requests`. Duplicate active requests (`PENDING`, `APPROVED`, or `BORROWED`) by the same user on the same book are rejected with `409 Conflict`.
- Librarians transition request status via `PATCH /borrow-requests/:id` following valid transitions (`PENDING` → `APPROVED`/`REJECTED`, `APPROVED` → `BORROWED`, `BORROWED` → `RETURNED`). Invalid transitions return `400 Bad Request`.
- Setting status to `BORROWED` automatically sets `dueDate` to **14 days** from checkout.
- Setting status to `RETURNED` sets `returnedAt` and calculates `fineAmount` at **$0.50 per started overdue day** (`0` if returned on or before `dueDate`).

### Space Booking Rules
- Authenticated users submit `{ "spaceId": 1, "startTime": "...", "endTime": "..." }` (ISO 8601) to `POST /bookings`.
- Start times must be in the future, `endTime` must be after `startTime`, and maximum duration is **4 hours**.
- Overlap detection runs inside a `Serializable` Prisma transaction (`existing.startTime < new.endTime` and `existing.endTime > new.startTime` for `CONFIRMED` bookings on the same space), rejecting overlapping bookings with `409 Conflict` while allowing back-to-back reservations.

A Postman collection with requests for every endpoint is in `docs/postman_collection.json`.

## Schema Decisions

**Why Book references Genre instead of embedding it.**
A `Book` stores a `genreId` foreign key pointing at a row in the `Genre` table
(`@relation(fields: [genreId], references: [id])`) rather than copying genre
data into each book. Reasons:

- **Single source of truth.** A genre's name lives in one row. Renaming
  "Science Fiction" is one update, not an edit to every book.
- **No inconsistency.** Embedded strings drift ("Sci-Fi", "SciFi", "sci fi").
  The foreign key guarantees every book points at a genre that exists.
- **Genre is its own entity.** We need to list genres, browse books by genre
  and count books per genre. A separate table with an index on `genreId` keeps
  these queries simple.
- **The data is relational.** Genre-to-book is one-to-many and shared, so a
  relation fits better than duplication.

**Other decisions**

- `Role` is an enum (`PATRON`, `LIBRARIAN`) defaulting to `PATRON`, so invalid
  roles are rejected by the database and new users get least privilege.
- `Book.isbn` and `User.email` are `@unique`, which also makes the seed safe to re-run.
- `Review` (stretch) links `Book` and `User`, with `@@unique([bookId, userId])`
  so a patron can review a given book only once.

**Changes in Week 2**

- **`password` on `User`.** Stores a bcrypt hash, never the plain password.
  Register and login need somewhere to keep credentials, and responses never
  include this field.
- **`copiesAvailable` renamed to `totalCopies`.** The field holds how many
  copies the library owns, not how many are currently on the shelf, so the new
  name is more accurate.
- **Role is not accepted at registration.** `RegisterDto` has no `role` field,
  and the global `ValidationPipe` uses `whitelist: true`, so every new account
  is a `PATRON`. Librarian accounts are created only by the seed script.
- **Foreign key protection.** Deleting a genre that still has books is
  rejected with a 409, so a book can never point at a missing genre.

**Changes in Week 5**

- **`BorrowRequest` model & `BorrowStatus` enum.** Tracks each book request individually (`PENDING`, `APPROVED`, `REJECTED`, `BORROWED`, `RETURNED`) with `requestedAt`, `dueDate`, `returnedAt`, and `fineAmount` (`Decimal(10, 2)`), linked to both `User` and `Book`.
- **`Space` and `Booking` models & `BookingStatus` enum.** Separates study spaces (`name` unique, `capacity`) from reservations (`CONFIRMED`, `CANCELLED`) with indexed `(spaceId, startTime, endTime)` lookups for overlap checks inside `Serializable` transactions.

## Prisma vs. a Document Database

Working with Prisma and PostgreSQL felt different from using a document database because I had to define the relationships between entities in advance using a schema. In a document database, related data can be stored together in nested documents, while in PostgreSQL, I used foreign keys to connect tables such as Book and Genre. This helped me understand the importance of data consistency, normalization, and maintaining clear relationships between data.