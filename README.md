# Ticketly: Event Ticket Booking System

[![CI](https://github.com/MitMakwana13/incubyte-ticket-booking/actions/workflows/ci.yml/badge.svg)](https://github.com/MitMakwana13/incubyte-ticket-booking/actions/workflows/ci.yml)

A full-stack ticket booking app built test-first for the Incubyte Software Craftsperson
Apprenticeship kata. Users register, browse and search upcoming events, book tickets and cancel
their own bookings. Admins create, edit and delete events and add seats.

- **Backend:** Python 3.12, FastAPI, SQLAlchemy 2, SQLite (a file database), JWT auth.
- **Frontend:** React 19 + TypeScript, Tailwind CSS v4, Vite, React Router.
- **Quality:** 78 backend tests (97% coverage), 30 frontend tests, ruff + ESLint,
  GitHub Actions on every push, and a commit history that shows each test before its code.

## Screenshots

| Log in | What's on |
| --- | --- |
| ![Login](docs/screenshots/1-login.jpg) | ![Events](docs/screenshots/2-events.jpg) |
| **Search ("mumbai")** | **My bookings (one cancelled)** |
| ![Search](docs/screenshots/3-search.jpg) | ![My bookings](docs/screenshots/4-my-bookings.jpg) |
| **Admin: duplicate code rejected** | **Phone** |
| ![Admin](docs/screenshots/6-admin-duplicate-code.jpg) | ![Mobile](docs/screenshots/5-mobile.jpg) |

Each event is drawn as a paper ticket: the stock colour is its category (concert, sports, theatre,
conference), the tear-off stub holds the price and the Book button, and an event that can no longer
be booked gets a "Sold out" or "Started" stamp instead of a button.

## Run it locally

You need Python 3.11+ and Node 20+.

**1. Backend** (from `backend/`)

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
python -m app.seed                 # optional: demo accounts and events
uvicorn app.main:create_app --factory --port 8000
```

The API is now on http://127.0.0.1:8000, with interactive docs at http://127.0.0.1:8000/docs.
Data lives in `backend/tickets.db` (SQLite).

**2. Frontend** (from `frontend/`, in a second terminal)

```bash
npm install
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` to the backend, so there is no CORS setup.

**Demo accounts** (created by `python -m app.seed`, local use only):

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@ticketly.dev` | `demo-pass-123` |
| User | `fan@ticketly.dev` | `demo-pass-123` |

**Tests and linters**

```bash
cd backend  && pytest --cov=app && ruff check . && ruff format --check .
cd frontend && npm test && npm run lint && npm run build
```

### Configuration

| Variable | Default | Meaning |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///./tickets.db` | Any SQLAlchemy URL (PostgreSQL works too) |
| `JWT_SECRET` | a development value | **Set this in any shared environment** |
| `JWT_TTL_MINUTES` | `60` | How long a login lasts |
| `ADMIN_EMAILS` | empty | Comma-separated emails that register as admins |

## API

All endpoints except register and login need `Authorization: Bearer <token>`.

| Method | Path | Who | What |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | anyone | Create an account (`email`, `password` of 8+ characters) |
| POST | `/api/auth/login` | anyone | Get a JWT and the user |
| GET | `/api/events` | user | Upcoming events, soonest first |
| GET | `/api/events/search` | user | Filter by `name`, `venue`, `category`, `date_from`, `date_to`, `price_min`, `price_max` |
| POST | `/api/events` | admin | Add an event |
| PUT | `/api/events/{id}` | admin | Update an event's details |
| DELETE | `/api/events/{id}` | admin | Delete an event |
| POST | `/api/events/{id}/add-seats` | admin | `{"seats": 50}` |
| POST | `/api/events/{id}/book` | user | `{"tickets": 2}` |
| GET | `/api/bookings/me` | user | The caller's bookings, newest first |
| POST | `/api/bookings/{id}/cancel` | the booker | Cancel a booking |

Errors always come back as `{"detail": "<a sentence a person can read>"}` with 400 (business
rule), 401 (not logged in), 403 (not allowed), 404 (not found), 409 (conflict) or 422 (malformed
input).

### Business rules and where they are tested

| Rule | Tests |
| --- | --- |
| Event codes are unique (case-insensitive), on create and update | `test_events_admin.py` |
| Tickets must be a whole number, at least 1, at most the seats left; seats never change on a rejected booking | `test_bookings.py` |
| Events that have started cannot be booked (one minute before is still fine) | `test_bookings.py` |
| A booking stores user, event, tickets, total at the booking-time price, booked-at and status | `test_bookings.py` |
| Only the booker can cancel (not even an admin), only before the start, only once; seats come back | `test_cancellations.py` |
| 20 parallel buyers for 5 seats sell exactly 5; 10 parallel cancels refund once | `test_concurrency.py` |
| Only admins manage events and seats | `test_events_admin.py` |

## Design decisions

- **Overselling is prevented by the database, not by luck.** Booking runs one conditional
  `UPDATE events SET seats = seats - n WHERE id = ? AND seats >= n AND starts_at > now`. If no row
  changes, the event is re-read only to explain why (sold out, not enough seats, started, missing).
  There is no read-check-write gap for two requests to slip through. Cancelling works the same way:
  the status flips only `WHERE status = 'confirmed'`, so a double click refunds once. A CHECK
  constraint (`seats_available >= 0`) is the last line of defence.
- **Time is injected.** Every rule that depends on "now" (bookable, cancellable, token expiry)
  reads a `Clock`. Tests move a fake clock instead of sleeping or mocking `datetime`.
- **Layers stay thin and separate.** Routers handle HTTP, services hold the rules, models hold
  persistence. Services raise domain errors (`BusinessRuleError`, `ConflictError`, ...) and a
  single handler maps them to status codes, so no business code knows about HTTP.
- **Money is exact.** Prices are `Decimal` in the code and integer paise in SQLite, so
  `499.50 x 3` is exactly `1498.50`. The JSON still carries plain numbers.
- **Times are UTC on the server.** A small column type stores UTC and always returns aware
  datetimes (SQLite drops time zones). The browser shows local time.
- **Seats are not editable through `PUT`.** They change only through bookings and add-seats, so
  the seat count can never drift away from the bookings it backs.
- **Passwords use scrypt from the standard library**, salted per user: memory-hard, no native
  dependency. Login gives the same message for a wrong password and an unknown email.
- **The frontend repeats the rules only to guide the user.** `domain/rules.ts` disables Book and
  hides Cancel when the API would refuse; the API stays the authority, and its message is shown
  if it disagrees. An expired token logs the user out instead of failing quietly.

## Assumptions

- "Upcoming" means the start time is still in the future; listing and search only show those.
- Admins are configured, not self-appointed: an email listed in `ADMIN_EMAILS` (or the seeded
  admin) registers as an admin. There is no "make me admin" endpoint.
- Deleting an event deletes its bookings (cascade). The kata does not say what should happen to
  them; see trade-offs.
- Adding seats needs a whole number of at least 1; removing seats is not part of the kata.
- The UI offers up to 10 tickets per booking for a tidy picker; the API accepts any count up to
  the seats left.

## Trade-offs and known limits

- **SQLite** keeps setup to zero and is a real file database. Writes are serialised, which is
  fine here; for real traffic I would move to PostgreSQL (only `DATABASE_URL` changes) and add
  Alembic migrations, since today the tables are created on start-up.
- **Hard delete with cascade** is simple but loses booking history. A real system would mark the
  event cancelled and keep (and refund) its bookings.
- **One access token, no refresh token.** When it expires (60 minutes by default) the user logs in
  again. The token sits in `localStorage`, which is simple but readable by any script on the page;
  an httpOnly cookie would be safer.
- **No rate limiting** on login or booking.
- **Listing is not paginated.** Fine for a catalogue of dozens, not thousands.

## Tests

- [`docs/test-report/backend.txt`](docs/test-report/backend.txt): 78 tests, 97% line coverage
  (CI fails below 95%).
- [`docs/test-report/frontend.txt`](docs/test-report/frontend.txt): 30 tests (Vitest and
  Testing Library) for the booking rules, API client, filters, date handling, event card and
  booking row.

Backend tests go through the real HTTP API with a fresh SQLite file per test, so they cover
routing, validation, auth, the services and the SQL together. The concurrency tests use real
threads against a real database file.

### Reading the history

Each feature is a pair of commits: `test(...): ... (red)` adds failing tests, and
`feat(...): ... (green)` makes them pass. `refactor(...)` commits change structure with the tests
still green. Try `git log --oneline`. When a test itself was wrong, the green commit says so (for
example, a test that moved the clock two weeks ahead also expired its own login token).

## My AI Usage

**Tool:** [Claude Code](https://claude.com/claude-code) (Anthropic), running the Claude Opus 5.5
model in the Claude desktop app. No other AI tools were used.

**How I used it**

- I gave Claude Code the kata PDF, Incubyte's job description and the pre-placement FAQ, and asked
  it to build the system test-first with a red-green-refactor commit history.
- It wrote the tests and the code for both backend and frontend, ran the test suites, linters and
  builds after every step, and ran the app in a browser to check it and take the screenshots in
  this README.
- I steered the product and design decisions. When the first version of the frontend looked like a
  generic AI-made app (purple gradient, rounded cards, emoji logo), I rejected it and shared
  articles on what makes interfaces look AI-generated; it was then redesigned around the paper
  ticket.
- Every commit made with AI help carries a `Co-authored-by: Claude Opus 5.5` trailer, which is
  every commit in this repository.
- The complete, unedited chat history is in [`prompts/`](prompts/) (credentials, personal details
  and local file paths redacted, as the brief allows).

**Reflection**

AI let me spend my attention on decisions instead of typing: what the rules really mean (what
happens to bookings when an event is deleted? may an admin cancel someone else's booking?), how
to make overselling impossible rather than unlikely, and what the product should feel like. It
also made mistakes: its first UI was generic, and one of its tests expired its own login token by
moving the clock forward. Test-first work made those mistakes cheap, because a red test or a red CI
run shows them at once. The lesson I take away is that AI makes code fast, which makes the
craftsperson's job (asking the right questions, setting the bar, checking the result) matter more,
not less.

## What I would do next

1. Soft-cancel events: keep their bookings, mark them cancelled and notify the bookers.
2. PostgreSQL with Alembic migrations (the conditional updates work there unchanged).
3. Refresh tokens in httpOnly cookies, and rate limiting on login and booking.
4. Pagination and sorting for the listing; an admin view of past events and of bookings per event.
5. End-to-end tests (Playwright) for the main journeys, and a deployed demo.
