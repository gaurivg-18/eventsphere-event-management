# EventSphere

EventSphere is a full-stack **Event Management Portal**. It helps people
discover events around them and helps organizers publish and manage those
events. The interface is premium and image-rich: large hero banners, event
cover photographs, category imagery, attractive event cards and responsive
layouts.

> **Status: Stage 5 — Participant experience.**
> Home, Explore and Event Detail now show published events from
> PostgreSQL. Search and category filters use the backend. Participants
> can register for published, upcoming events, cancel a registration and
> see their bookings at `#/my-bookings`. Organizer dashboard and event
> management from Stage 4E are unchanged. Demo events are used only as a
> fallback when the server cannot be reached. Payments, tickets and admin
> review tools are not implemented yet.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React + Vite, custom CSS (no UI framework) |
| Backend | Node.js + Express |
| Database | PostgreSQL with the `pg` driver |
| Auth | bcryptjs password hashing + JWT (HS256) |

## Project structure

```
eventsphere/
├── .freebuff/                  # Workspace tooling (do not modify)
├── .gitignore
├── package.json                # Convenience scripts only
├── README.md
├── frontend/                   # React + Vite app
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── public/images/
│   │   ├── fallback-event.svg  # Placeholder for broken images
│   │   └── events/cultural-night.jpg
│   └── src/
│       ├── main.jsx            # Mounts App inside AuthProvider
│       ├── App.jsx             # Hash router, health check, toast, route guards
│       ├── context/AuthContext.jsx  # Session state, login, register, logout
│       ├── data/events.js      # Categories, demo fallback events and hero images
│       ├── lib/
│       │   ├── api.js          # Fetch wrapper, auth, event, registration calls
│       │   ├── eventForm.js    # Event form rules, dates and image checks
│       │   ├── filterEvents.js # Search and category filter
│       │   ├── format.js       # Date, time and name helpers
│       │   └── router.js       # Hash route parser
│       ├── pages/
│       │   ├── Home.jsx
│       │   ├── Explore.jsx
│       │   ├── EventDetail.jsx
│       │   ├── Login.jsx
│       │   ├── Register.jsx
│       │   ├── Account.jsx     # Protected page with organizer application
│       │   ├── MyBookings.jsx  # #/my-bookings participant registrations
│       │   ├── OrganizerDashboard.jsx  # #/organizer event management list
│       │   ├── OrganizerEventNew.jsx   # #/organizer/events/new
│       │   └── OrganizerEventEdit.jsx  # #/organizer/events/:id/edit
│       ├── components/         # Navbar, Hero, CategoryGrid, EventCard,
│       │                       # FeaturedEvents, FeatureGrid (about),
│       │                       # SmartImage, Footer, Toast, Brand, Icons,
│       │                       # ConfirmDialog, OrganizerOnly,
│       │                       # OrganizerEventForm
│       └── styles/global.css
└── backend/                    # Express API
    ├── .env.example
    ├── package.json
    ├── migrations/
    │   ├── 001_auth_schema.sql # Repeatable, non-destructive auth schema
    │   ├── 002_events_schema.sql # Repeatable events table
    │   └── 003_event_registrations.sql # Participant registrations
    └── src/
        ├── server.js           # Config check, listen, graceful shutdown
        ├── app.js              # JSON parser, CORS allow-list, routes, errors
        ├── config/env.js       # Loads backend/.env and validates values
        ├── db/
        │   ├── pool.js         # pg Pool, query and transaction helpers
        │   ├── migrate.js      # Applies new migrations once
        │   └── check.js        # Verifies tables, constraints and indexes
        ├── lib/
        │   ├── validation.js   # Form, event and date validators
        │   ├── events.js       # Category ids and event response shapes
        │   └── uploads.js      # Image type checks, safe save and safe remove
        ├── middleware/auth.js  # JWT check, DB user load, role gate
        └── routes/
            ├── auth.js          # /api/auth/register, login, me
            ├── organizer.js     # /api/organizer/apply, application
            ├── organizerEvents.js # /api/organizer/events CRUD and image upload
            ├── events.js        # Public /api/events list and detail
            ├── registrations.js # POST and DELETE /api/events/:id/register
            └── users.js         # GET /api/users/me/registrations
    └── uploads/                 # Generated event images (not committed)
        └── events/
```

Frontend and backend are separate packages. Each one runs on its own.

## Getting started

**Requirements:** Node.js 20 or newer, npm 10 or newer, PostgreSQL 14 or
newer (tested on PostgreSQL 19).

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Create the database

Start PostgreSQL, then create an empty database. Use `psql` or pgAdmin.
From Git Bash on Windows, the default psql path is:

```bash
"/c/Program Files/PostgreSQL/19/bin/psql.exe" -U postgres -c "CREATE DATABASE eventsphere;"
```

### 3. Configure environment files

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit `backend/.env` and set real values:

| Variable | Purpose |
| --- | --- |
| `API_PORT` | API port. Default `5000`. The Vite proxy expects `5000`. |
| `DATABASE_URL` | PostgreSQL connection string, with your real user and password. |
| `DATABASE_SSL` | `true` only when the database server needs SSL. Default `false`. |
| `JWT_SECRET` | Long random string, 32 characters or more. The API refuses to start without it. |
| `JWT_EXPIRES_IN` | Session lifetime, for example `7d` or `1h`. |
| `BCRYPT_ROUNDS` | bcrypt cost factor from 10 to 14. Default `12`. |
| `CLIENT_ORIGIN` | Frontend origin allowed to call the API directly (CORS). |

Create a JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

`backend/.env` is ignored by Git. `.env.example` holds placeholders only.
Do not put secrets in frontend code. The frontend only receives a signed
token after a successful login.

### 4. Create the tables

```bash
npm run db:migrate
npm run db:check
```

`db:migrate` runs each file in `backend/migrations/` once, in name order,
inside a transaction. Applied files are recorded in `schema_migrations`.
It is safe to run again and it never drops tables or data.
`db:check` confirms the tables, columns, indexes, constraints and seeds.

### 5. Run the apps

| App | From project root | From app folder | URL |
| --- | --- | --- | --- |
| Frontend | `npm run dev:frontend` | `cd frontend && npm run dev` | http://127.0.0.1:5173 |
| Backend | `npm run dev:backend` | `cd backend && npm run dev` | http://127.0.0.1:5000 |

The backend reads its port from `API_PORT` (default `5000`). It does not use a
generic `PORT` variable, because other tools may set `PORT` in the same shell.
The backend stops at startup with a clear message when `DATABASE_URL` or
`JWT_SECRET` is missing or invalid.

### 6. Build the frontend

```bash
npm run build:frontend
```

Build output goes to `frontend/dist/`.

## Database schema

### `users`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `BIGSERIAL` | Primary key |
| `name` | `VARCHAR(120)` | 2 to 120 characters |
| `email` | `VARCHAR(254)` | Unique, stored trimmed and lowercase |
| `password_hash` | `TEXT` | bcrypt hash. Plain passwords are never stored |
| `role` | `VARCHAR(20)` | `participant`, `organizer` or `admin`. Default `participant` |
| `created_at` | `TIMESTAMPTZ` | Default `now()` |
| `updated_at` | `TIMESTAMPTZ` | Updated by a trigger on every row change |

### `organizer_applications`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `BIGSERIAL` | Primary key |
| `user_id` | `BIGINT` | Foreign key to `users(id)`, `ON DELETE CASCADE` |
| `organization_name` | `VARCHAR(160)` | 2 to 160 characters |
| `reason` | `TEXT` | 10 to 2000 characters |
| `status` | `VARCHAR(20)` | `pending`, `approved` or `rejected`. Default `pending` |
| `reviewed_by` | `BIGINT` | Foreign key to `users(id)`, `ON DELETE SET NULL` |
| `reviewed_at` | `TIMESTAMPTZ` | Required when the status is not `pending` |
| `created_at` | `TIMESTAMPTZ` | Default `now()` |

Indexes and rules:

- Unique index on `users(email)`.
- Partial unique index allows only **one pending application per user**.
  A user can apply again after a decision.
- Indexes on `organizer_applications(user_id, created_at)` and
  `(status, created_at)`.
- Check constraints for the allowed roles, allowed statuses, text lengths,
  lowercase emails and review consistency.

## API endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/` | No | Service name and status |
| `GET` | `/api/health` | No | Health check, now with `database: up/down` |
| `POST` | `/api/auth/register` | No | Create a participant account. Returns a token and the user |
| `POST` | `/api/auth/login` | No | Check email and password. Returns a token and the user |
| `GET` | `/api/auth/me` | Bearer token | Current user from the database |
| `POST` | `/api/organizer/apply` | Bearer token, participant role | Send an organizer application |
| `GET` | `/api/organizer/application` | Bearer token | Latest application of the current user, or `null` |
| `GET` | `/api/events` | No | Published events. Optional `q` search and `category` filter |
| `GET` | `/api/events/:id` | No | One published event. Drafts return `404` |
| `POST` | `/api/events/:id/register` | Bearer token, participant role | Register for a published, upcoming event |
| `DELETE` | `/api/events/:id/register` | Bearer token, participant role | Cancel an own active registration |
| `GET` | `/api/users/me/registrations` | Bearer token, participant role | Own registrations, newest first |
| `GET` | `/api/organizer/events` | Bearer token, organizer role | Own events (draft and published), newest first |
| `GET` | `/api/organizer/events/:id` | Bearer token, organizer role | One own event. Other organizers get `404` |
| `POST` | `/api/organizer/events` | Bearer token, organizer role | Create an event. `status` defaults to `draft` |
| `PATCH` | `/api/organizer/events/:id` | Bearer token, organizer role | Partial update of an own event |
| `POST` | `/api/organizer/events/:id/image` | Bearer token, organizer role | Upload or replace the cover image of an own event |
| `DELETE` | `/api/organizer/events/:id` | Bearer token, organizer role | Delete an own event and its uploaded image |

Rules:

- Registration accepts `name`, `email` and `password`. Any `role` field in
  the request is ignored. New accounts always get `participant`.
- Email addresses are trimmed and lowercased before validation and storage.
- Passwords must be 8 to 72 characters. They are hashed with bcryptjs.
- API responses never include `password_hash`.
- All SQL uses parameterized queries (`$1`, `$2`, ...).
- Login failures return the same message for a wrong email and a wrong
  password: `Invalid email or password.`
- Error responses use a safe shape: `{ "error": "..." }`, with optional
  `fields` for form input problems.
- `authenticate` checks the Bearer token, then loads the user and the role
  from the database. A role in the request body, headers or token is never
  trusted.
- `authorizeRoles(...roles)` is a reusable role gate. Organizer apply uses
  `authorizeRoles('participant')`.

### Event image uploads

`POST /api/organizer/events/:id/image` sends the image as a **raw request body**.
It does not use multipart form data.

- **Auth:** Bearer token of an organizer. A participant or admin gets `403`.
- **Ownership:** only the organizer who owns the event can upload. Another
  organizer gets `404`, and so does a missing event.
- **Formats:** JPEG (`image/jpeg`), PNG (`image/png`) and WebP (`image/webp`).
- **Size limit:** 2 MB. A larger body returns `413`.
- **Body:** the raw bytes of the image. The `Content-Type` header must match the
  real file format. Send no `Content-Type`, or a wrong one, and the request is
  rejected with `415` (unsupported type) or `400` (type does not match bytes).
- **Names:** the server makes a random file name. It ignores any file name in
  the request. Files are stored in `backend/uploads/events/`.
- **Response:** `200 { "event": updatedEvent }`. The `image` and `imageLarge`
  fields hold the new path.
- **Replace:** a new upload replaces the old file. The old file is removed
  after the database update succeeds.
- **Errors:** empty or malformed images return `400`. The API returns the same
  safe shape as other routes: `{ "error": "..." }`.

Example upload with PowerShell:

```powershell
$token = "<your organizer token>"
$file = "C:\path\to\cover.jpg"
Invoke-WebRequest -Method Post `
  -Uri "http://127.0.0.1:5000/api/organizer/events/1/image" `
  -Headers @{ Authorization = "Bearer $token" } `
  -ContentType "image/jpeg" `
  -InFile $file
```

Use `image/png` or `image/webp` for other formats. Keep the token out of files
and chat.

Uploaded images are served from the API at `/uploads/events/<random-name>.<ext>`.
For example, an event response holds `"image": "/uploads/events/<name>.jpg"`.
The Vite dev server sends `/uploads/*` to `http://127.0.0.1:5000`, so the same
path works in the frontend during development. The `/uploads` folder is the
only backend folder the API serves over HTTP.

Upload limits:

- There is no rate limiting on uploads yet.
- The server checks the file signature and basic structure only. It does not
  fully decode the image and does not scan files for malware.
- Only `/uploads/events/` files made by the server can be removed. Other paths
  are ignored.

## Roles and account experience

| Role | How it is set | What the account page shows |
| --- | --- | --- |
| `participant` | Default for every new registration | Profile and the organizer application form or status |
| `organizer` | Set by a database operator after an approved application | Organizer access message; event tools are available |
| `admin` | Set by a database operator only | Admin access message; review tools arrive in a later stage |

### Secure admin provisioning

There is no default admin account and no hardcoded admin password. Do not add
one. To create an admin:

1. Register a normal account through the site (or the register API).
2. As the database owner, promote that existing account by email:

```sql
UPDATE users SET role = 'admin' WHERE email = 'admin@example.org';
```

To approve an organizer application manually (no admin UI exists yet):

```sql
UPDATE organizer_applications
SET status = 'approved',
    reviewed_by = (SELECT id FROM users WHERE email = 'admin@example.org'),
    reviewed_at = now()
WHERE id = 123;

UPDATE users SET role = 'organizer' WHERE id = (SELECT user_id FROM organizer_applications WHERE id = 123);
```

Set a strong, unique password for that account. Keep database access limited
to trusted operators.

## Frontend routes

| Hash route | View |
| --- | --- |
| `#/` | Home: hero, categories, featured events, about |
| `#/explore` | Explore: search, category filters, event grid |
| `#/explore?q=music` | Explore with a search term |
| `#/explore?category=workshops` | Explore filtered by category |
| `#/events/:id` | Event detail page |
| `#/login` | Login page (redirects to the account page when signed in) |
| `#/register` | Registration page |
| `#/account` | Protected account page. Guests are sent to `#/login` |
| `#/my-bookings` | Participant bookings. Guests go to login with `next=/my-bookings` |
| `#/organizer` | Organizer dashboard. Organizer role only |
| `#/organizer/events/new` | Create event form. Organizer role only |
| `#/organizer/events/:id/edit` | Edit event form. Organizer role only |
| `#categories`, `#about` | Home sections (scroll targets) |

## Organizer dashboard

The organizer pages use the token from AuthContext for every API call.
The backend still checks the role and ownership on each request.

- **`#/organizer`** loads `GET /api/organizer/events` and shows the
  organizer's own events with total, published and draft counts.
- **`#/organizer/events/new`** creates an event with
  `POST /api/organizer/events`. The default status is draft.
- **`#/organizer/events/:id/edit`** loads `GET /api/organizer/events/:id`,
  saves changes with `PATCH /api/organizer/events/:id` and can replace
  the cover image.
- **Delete** asks for confirmation first, then calls
  `DELETE /api/organizer/events/:id`. The event leaves the list only
  after the server confirms the deletion.
- **Cover image** is optional. The browser checks the file type, size
  and file signature before upload. The event is created or updated first.
  Then the raw file bytes go to `POST /api/organizer/events/:id/image`
  with a matching `Content-Type` header. If the upload fails, the page
  says that the event was saved and offers a retry button.
- **Access:** guests are sent to login with the original destination in
  `next`. Participants and admins see an access message instead of the
  dashboard. The backend returns `403` for non-organizers.
- **Images:** event thumbnails use SmartImage, so a missing image falls
  back to the local placeholder.

## How the two sides connect

- The Vite dev server sends every `/api/*` request to
  `http://127.0.0.1:5000`. This avoids CORS setup during development.
- The footer still shows the result of `GET /api/health` as `API online`,
  `API offline` or `API checking`.
- The frontend keeps the JWT in `localStorage` under
  `eventsphere.auth.token`. On page load it calls `GET /api/auth/me` to
  restore the session. An invalid or expired token is removed.
- To point the frontend at a different API host, set `VITE_API_URL` in
  `frontend/.env`, and add that origin to `CLIENT_ORIGIN` in `backend/.env`.

### Event registrations

Migration `003_event_registrations.sql` adds the `event_registrations`
table. Status model:

- `registered` — an active registration. `cancelled_at` is `NULL`.
- `cancelled` — a cancelled registration. `cancelled_at` is set. The row is
  kept so the participant can see the booking history.

A partial unique index (`event_registrations_one_active`) allows only one
active registration per participant per event. A partial index on
`(event_id, participant_id) WHERE status = 'registered'` is the database
rule; the API also returns `409` for a duplicate.

Registration rules:

- Only a signed-in **participant** can register or cancel. Guests get `401`.
  Organizers and admins get `403`.
- The participant id always comes from the Bearer token. Request bodies are
  ignored, so a participant id cannot be changed by the caller.
- Only published events can be registered. Drafts and missing events return
  `404`. An event that has already started returns `409`.
- Cancelling deletes nothing: the active row changes to `cancelled` with a
  cancellation time. Cancelling another participant's registration returns
  `404`. Cancelling after the event has ended returns `409`.
- A cancelled participant can register again while registration is open.
- `GET /api/users/me/registrations` returns only the token owner's rows,
  including cancelled rows, each with public event details. It never returns
  emails, password hashes or user ids.

### Discovery fallback

Home and Explore load published events from `GET /api/events`. Demo events in
`frontend/src/data/events.js` are used only when the server cannot be reached.
When the fallback is active, the page shows a clear note. Demo events are
never mixed with database events.

## What is still demo-only or limited

- `frontend/src/data/events.js` holds the category design data, hero
  images and 8 sample events. The sample events appear only when the server
  cannot be reached.
- Published past events still appear in Explore and on Home. Registration is
  closed for them, and the detail page disables the Register button.
- There is no capacity limit, payment or ticket. Capacity is not part of the
  schema, so registrations stay open for every eligible published event.
- Organizer applications can be sent and viewed. Admin review has no UI yet.
  An operator approves applications with SQL. Approved organizers can use
  the organizer dashboard to manage their events.
- There is no email verification, password reset, refresh token or logout on
  the server. Logout clears the token in the browser.
- The API has no rate limiting on login, registration or image uploads yet.
- Image uploads use basic signature and structure checks only. There is no
  full image decoding and no malware scan.
- The token is kept in `localStorage`, so any script injection on the page
  could read it. An httpOnly cookie would be stronger and needs a CSRF plan.
- There is no phone or email based account recovery.

## Roadmap

| Stage | Focus | State |
| --- | --- | --- |
| 1 | Project foundation and base API | Complete |
| 2 | Discovery UI: events, categories, search, detail view | Complete |
| 3 | PostgreSQL schema, accounts, JWT auth, organizer applications | Complete |
| 4 | Organizer dashboard, event CRUD and image uploads | Complete |
| 5 | Participant experience: database discovery, registration, My Bookings | Complete |

## Scripts reference

From the project root:

| Script | Action |
| --- | --- |
| `npm run install:all` | Install frontend and backend dependencies |
| `npm run dev:frontend` | Start the Vite dev server |
| `npm run dev:backend` | Start the API with file watching |
| `npm run build:frontend` | Build the frontend for production |
| `npm run start:backend` | Start the API without file watching |
| `npm run db:migrate` | Apply new database migrations |
| `npm run db:check` | Check the database schema |
| `npm run check --prefix backend` | Syntax-check every backend source file |
