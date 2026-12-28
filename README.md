##### Event Management Portal

**Event Management Portal** is a full-stack platform. It helps people
discover events around them, helps organizers publish and manage events,
and gives admins one place to review organizer applications and manage
accounts and events. The interface is premium and image-rich: large hero
banners, event cover photographs, category imagery, attractive event
cards and responsive layouts.

> **Status: Stage 6 --- Final.** All stages are complete. Participants
> can discover published events from PostgreSQL, register, cancel and
> see their bookings. Organizers can create, edit, publish and delete
> their own events and upload cover images. Admins can review organizer
> applications from a dashboard, manage user roles and manage all
> events. Payments, tickets and capacity limits are not part of this
> project.

## Internship details

| Field | Details |
|---|---|
| **Intern Name** | Janhavi Vasant Geete |
| **Intern ID** | CIS1080 |
| **Internship Duration** | 4 weeks |
| **Project Title** | Event Management Portal |

------------------------------------------------------------------------

## Tech stack

  Layer      Technology
  ---------- -----------------------------------------------
  Frontend   React 19 + Vite, custom CSS (no UI framework)
  Backend    Node.js + Express 5
  Database   PostgreSQL with the `pg` driver
  Auth       bcryptjs password hashing + JWT (HS256)

## Features

### Participants

-   Browse published events on Home and Explore. Search by text and
    filter by category. Filters use the backend.
-   Open an event detail page with full description, date, venue and
    organizer.
-   Register for a published event that has not started yet. Cancel a
    registration while the event has not ended. Register again after a
    cancel.
-   See active and cancelled bookings at `#/my-bookings`.
-   Apply to become an organizer from the account page and follow the
    application status (pending, approved or rejected). Apply again
    after a rejection.

### Organizers

-   Open the organizer dashboard at `#/organizer` with total, published
    and draft counts.
-   Create events as drafts, edit them and publish or unpublish them.
-   Upload or replace a cover image (JPEG, PNG or WebP, 2 MB maximum).
-   Delete their own events with a confirmation dialog. Only the owner
    can read, edit, upload to or delete an event.

### Admins

-   Open the admin dashboard at `#/admin` with real database statistics:
    total users, participants, organizers, admins, pending applications,
    published events, draft events and registrations, plus recent
    records.
-   Review organizer applications: list pending, approved and rejected
    applications, open application details, approve (which sets the
    applicant role to `organizer` in one transaction) or reject. A
    reviewed application cannot be reviewed again.
-   Manage users: paginated list, search by name or email, filter by
    role, change roles. Admins cannot change their own role and the last
    admin cannot be removed.
-   Manage events: view drafts and published events, search by title,
    filter by category, status and organizer, view details and organizer
    information, publish or unpublish, and delete events. Deleting an
    event also removes its registrations and uploaded image.

### Discovery fallback

Home and Explore load published events from `GET /api/events`. Demo
events in `frontend/src/data/events.js` appear only when the server
cannot be reached. A clear note shows when the fallback is active. Demo
events are never mixed with database events.

------------------------------------------------------------------------

## Project structure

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
    │       │   ├── api.js          # Fetch wrapper and all API calls (public, auth,
    │       │   │                   # organizer, participant, admin)
    │       │   ├── eventForm.js    # Event form rules, dates and image checks
    │       │   ├── filterEvents.js # Local search and category filter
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
    │       │   ├── OrganizerEventEdit.jsx  # #/organizer/events/:id/edit
    │       │   ├── AdminDashboard.jsx      # #/admin overview and section host
    │       │   ├── AdminApplications.jsx   # #/admin/applications
    │       │   ├── AdminApplicationDetail.jsx  # #/admin/applications/:id
    │       │   ├── AdminUsers.jsx          # #/admin/users
    │       │   └── AdminEvents.jsx         # #/admin/events
    │       ├── components/         # Navbar, Hero, CategoryGrid, EventCard,
    │       │                       # FeaturedEvents, FeatureGrid (about),
    │       │                       # SmartImage, Footer, Toast, Brand, Icons,
    │       │                       # ConfirmDialog, OrganizerOnly, AdminOnly,
    │       │                       # AdminNav, OrganizerEventForm
    │       └── styles/global.css
    └── backend/                    # Express API
        ├── .env.example
        ├── package.json
        ├── migrations/
        │   ├── 001_auth_schema.sql # Users and organizer applications
        │   ├── 002_events_schema.sql # Events table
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
                ├── users.js         # GET /api/users/me/registrations
                └── admin.js         # /api/admin overview, applications, users, events
        └── uploads/                 # Generated event images (not committed)
            └── events/

Frontend and backend are separate packages. Each one runs on its own.

------------------------------------------------------------------------

## Getting started

**Requirements:** Node.js 20 or newer, npm 10 or newer, PostgreSQL 14 or
newer (tested on PostgreSQL 19).

### 1. Install dependencies

``` bash
npm run install:all
```

### 2. Create the database

Start PostgreSQL, then create an empty database. Use `psql` or pgAdmin.
From Git Bash on Windows, the default psql path is:

``` bash
"/c/Program Files/PostgreSQL/19/bin/psql.exe" -U postgres -c "CREATE DATABASE eventsphere;"
```

### 3. Configure environment files

``` bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit `backend/.env` and set real values. Variable names only:

  ---------------------------------------------------------------------
  Variable                           Purpose
  ---------------------------------- ----------------------------------
  `API_PORT`                         API port. Default `5000`. The Vite
                                     proxy expects `5000`.

  `DATABASE_URL`                     PostgreSQL connection string, with
                                     your real user and password.

  `DATABASE_SSL`                     `true` only when the database
                                     server needs SSL. Default `false`.

  `JWT_SECRET`                       Long random string, 32 characters
                                     or more. The API refuses to start
                                     without it.

  `JWT_EXPIRES_IN`                   Session lifetime, for example `7d`
                                     or `1h`.

  `BCRYPT_ROUNDS`                    bcrypt cost factor from 10 to 14.
                                     Default `12`.

  `CLIENT_ORIGIN`                    Frontend origin allowed to call
                                     the API directly (CORS).
  ---------------------------------------------------------------------

`frontend/.env` can set `VITE_API_URL` to point at a different API host.

Create a JWT secret with:

``` bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

`backend/.env` and `frontend/.env` are ignored by Git. `.env.example`
holds placeholders only. Never put secrets in frontend code or in Git.
The frontend only receives a signed token after a successful login.

### 4. Create the tables

``` bash
npm run db:migrate
npm run db:check
```

`db:migrate` runs each file in `backend/migrations/` once, in name
order, inside a transaction. Applied files are recorded in
`schema_migrations`. It is safe to run again and it never drops tables
or data. `db:check` confirms the tables, columns, indexes, constraints
and migrations.

### 5. Run the apps in development

  --------------------------------------------------------------------------------------------
  App          From project root        From app folder                URL
  ------------ ------------------------ ------------------------------ -----------------------
  Frontend     `npm run dev:frontend`   `cd frontend && npm run dev`   http://127.0.0.1:5173

  Backend      `npm run dev:backend`    `cd backend && npm run dev`    http://127.0.0.1:5000
  --------------------------------------------------------------------------------------------

The backend reads its port from `API_PORT` (default `5000`). It does not
use a generic `PORT` variable, because other tools may set `PORT` in the
same shell. The backend stops at startup with a clear message when
`DATABASE_URL` or `JWT_SECRET` is missing or invalid.

### 6. Build the frontend

``` bash
npm run build:frontend
```

Build output goes to `frontend/dist/`.

------------------------------------------------------------------------

## Database schema

### `users`

  -----------------------------------------------------------------------
  Column                  Type                    Notes
  ----------------------- ----------------------- -----------------------
  `id`                    `BIGSERIAL`             Primary key

  `name`                  `VARCHAR(120)`          2 to 120 characters

  `email`                 `VARCHAR(254)`          Unique, stored trimmed
                                                  and lowercase

  `password_hash`         `TEXT`                  bcrypt hash. Plain
                                                  passwords are never
                                                  stored

  `role`                  `VARCHAR(20)`           `participant`,
                                                  `organizer` or `admin`.
                                                  Default `participant`

  `created_at`            `TIMESTAMPTZ`           Default `now()`

  `updated_at`            `TIMESTAMPTZ`           Updated by a trigger on
                                                  every row change
  -----------------------------------------------------------------------

### `organizer_applications`

  -----------------------------------------------------------------------
  Column                  Type                    Notes
  ----------------------- ----------------------- -----------------------
  `id`                    `BIGSERIAL`             Primary key

  `user_id`               `BIGINT`                Foreign key to
                                                  `users(id)`,
                                                  `ON DELETE CASCADE`

  `organization_name`     `VARCHAR(160)`          2 to 160 characters

  `reason`                `TEXT`                  10 to 2000 characters

  `status`                `VARCHAR(20)`           `pending`, `approved`
                                                  or `rejected`. Default
                                                  `pending`

  `reviewed_by`           `BIGINT`                Foreign key to
                                                  `users(id)`,
                                                  `ON DELETE SET NULL`

  `reviewed_at`           `TIMESTAMPTZ`           Required when the
                                                  status is not `pending`

  `created_at`            `TIMESTAMPTZ`           Default `now()`
  -----------------------------------------------------------------------

Rules: one pending application per user (partial unique index). A user
can apply again after a decision. Check constraints enforce allowed
statuses and review consistency.

### `events`

  -----------------------------------------------------------------------
  Column                  Type                    Notes
  ----------------------- ----------------------- -----------------------
  `id`                    `BIGSERIAL`             Primary key

  `organizer_id`          `BIGINT`                Foreign key to
                                                  `users(id)`,
                                                  `ON DELETE CASCADE`

  `title`,                Text                    Length checks
  `short_description`,                            
  `description`                                   

  `category`              `VARCHAR(32)`           `technology`,
                                                  `hackathons`, `music`,
                                                  `cultural`, `sports`,
                                                  `workshops`

  `venue`, `location`     Text                    Required

  `starts_at`, `ends_at`  `TIMESTAMPTZ`           `ends_at` must be later
                                                  than `starts_at`

  `image_path`            `TEXT`                  Optional. Must start
                                                  with `/uploads/events/`

  `status`                `VARCHAR(20)`           `draft` or `published`.
                                                  Default `draft`

  `created_at`,           `TIMESTAMPTZ`           `updated_at` set by
  `updated_at`                                    trigger
  -----------------------------------------------------------------------

### `event_registrations`

Migration `003_event_registrations.sql` adds this table.

  -----------------------------------------------------------------------
  Column                 Type                   Notes
  ---------------------- ---------------------- -------------------------
  `id`                   `BIGSERIAL`            Primary key

  `event_id`             `BIGINT`               Foreign key to
                                                `events(id)`,
                                                `ON DELETE CASCADE`

  `participant_id`       `BIGINT`               Foreign key to
                                                `users(id)`,
                                                `ON DELETE CASCADE`

  `status`               `VARCHAR(20)`          `registered` or
                                                `cancelled`

  `registered_at`        `TIMESTAMPTZ`          Default `now()`

  `cancelled_at`         `TIMESTAMPTZ`          Required when
                                                `status = 'cancelled'`,
                                                else `NULL`
  -----------------------------------------------------------------------

A partial unique index (`event_registrations_one_active`) allows only
one active registration per participant per event. Cancelled rows stay
as history.

------------------------------------------------------------------------

## Admin account setup

There is **no default admin account** and no hardcoded admin email,
password or secret. New registrations are always `participant`, and the
API never lets a caller choose a role. Create the first admin with a
controlled PostgreSQL operation:

1.  **Register a normal account** through the site (`#/register`) or
    with `POST /api/auth/register`. Use a strong, unique password.

2.  **Promote that account to admin** as the database owner. Run this
    SQL in `psql` (or pgAdmin) against the Event Management Portal
    database. Replace the email value with the email of the account you
    registered:

    ``` sql
    UPDATE users
    SET role = 'admin'
    WHERE email = 'your-admin-email@example.org';
    ```

    The `users` table stores email trimmed and lowercase. Check that one
    row changed: `UPDATE 1`. If it shows `UPDATE 0`, the email does not
    match.

    You can confirm the role with:

    ``` sql
    SELECT id, email, role FROM users WHERE email = 'your-admin-email@example.org';
    ```

3.  **Log in again.** The current page keeps the old role in memory. Log
    out and log in, or reload the page, so `GET /api/auth/me` returns
    the new `admin` role. The "Admin Dashboard" link then appears in the
    navigation.

4.  **Open the admin dashboard** at `#/admin`. From there you can review
    organizer applications, change user roles and manage events. To
    create more admins, use the Users section of the admin dashboard or
    the same SQL procedure.

Notes:

-   `authenticate` reads the role from the database on every request, so
    admin API access starts at once after the SQL update.
-   Do not hardcode admin credentials in code, seed files or
    documentation.
-   Keep database access limited to trusted operators. Never commit
    `.env` files or passwords.
-   The dashboard refuses to let an admin change their own role, so the
    last admin can never be removed by accident.

------------------------------------------------------------------------

## API endpoints

  ------------------------------------------------------------------------------------------------------------
  Method     Path                                    Auth          Purpose
  ---------- --------------------------------------- ------------- -------------------------------------------
  `GET`      `/`                                     No            Service name and status

  `GET`      `/api/health`                           No            Health check with `database: up/down`

  `POST`     `/api/auth/register`                    No            Create a participant account. Returns a
                                                                   token and the user

  `POST`     `/api/auth/login`                       No            Check email and password. Returns a token
                                                                   and the user

  `GET`      `/api/auth/me`                          Bearer token  Current user from the database

  `POST`     `/api/organizer/apply`                  Participant   Send an organizer application

  `GET`      `/api/organizer/application`            Bearer token  Latest application of the current user, or
                                                                   `null`

  `GET`      `/api/events`                           No            Published events. Optional `q` and
                                                                   `category`

  `GET`      `/api/events/:id`                       No            One published event. Drafts return `404`

  `POST`     `/api/events/:id/register`              Participant   Register for a published, upcoming event

  `DELETE`   `/api/events/:id/register`              Participant   Cancel an own active registration

  `GET`      `/api/users/me/registrations`           Participant   Own registrations, newest first

  `GET`      `/api/organizer/events`                 Organizer     Own events (draft and published)

  `GET`      `/api/organizer/events/:id`             Organizer     One own event. Other organizers get `404`

  `POST`     `/api/organizer/events`                 Organizer     Create an event. `status` defaults to
                                                                   `draft`

  `PATCH`    `/api/organizer/events/:id`             Organizer     Partial update of an own event

  `POST`     `/api/organizer/events/:id/image`       Organizer     Upload or replace the cover image of an own
                                                                   event

  `DELETE`   `/api/organizer/events/:id`             Organizer     Delete an own event and its uploaded image

  `GET`      `/api/admin/overview`                   Admin         Statistics and recent users, applications,
                                                                   events and registrations

  `GET`      `/api/admin/applications`               Admin         All applications. Optional
                                                                   `status=pending\|approved\|rejected\|all`

  `GET`      `/api/admin/applications/:id`           Admin         One application with applicant details

  `POST`     `/api/admin/applications/:id/approve`   Admin         Approve a pending application and make the
                                                                   applicant an organizer

  `POST`     `/api/admin/applications/:id/reject`    Admin         Reject a pending application. Role stays
                                                                   unchanged

  `GET`      `/api/admin/users`                      Admin         Users. Optional `q`, `role`, `page`,
                                                                   `limit` (max 50)

  `PATCH`    `/api/admin/users/:id/role`             Admin         Change a user role. Body:
                                                                   `{ "role": "..." }`

  `GET`      `/api/admin/events`                     Admin         All events. Optional `q`, `category`,
                                                                   `status`, `organizer`, `page`, `limit`

  `GET`      `/api/admin/events/:id`                 Admin         One event with description, organizer and
                                                                   registration counts

  `PATCH`    `/api/admin/events/:id/status`          Admin         Publish or unpublish. Body:
                                                                   `{ "status": "draft" \| "published" }`

  `DELETE`   `/api/admin/events/:id`                 Admin         Delete an event, its registrations and
                                                                   uploaded image
  ------------------------------------------------------------------------------------------------------------

Rules:

-   Registration accepts `name`, `email` and `password`. Any `role`
    field in the request is ignored. New accounts always get
    `participant`.
-   Email addresses are trimmed and lowercased before validation and
    storage.
-   Passwords must be 8 to 72 characters. They are hashed with bcryptjs.
-   API responses never include `password_hash` or token data.
-   All SQL uses parameterized queries (`$1`, `$2`, ...). Search text
    treats LIKE wildcard characters as plain text.
-   Login failures return the same message for a wrong email and a wrong
    password: `Invalid email or password.`
-   Error responses use a safe shape: `{ "error": "..." }`, with
    optional `fields` for input problems. Invalid IDs return `400`,
    missing records `404`, conflicts `409`, missing auth `401`, wrong
    role `403`.
-   `authenticate` checks the Bearer token, then loads the user and the
    role from the database. A role in the request body, headers or token
    is never trusted.
-   `authorizeRoles(...roles)` is a reusable role gate used by
    organizer, participant and admin routes.

### Organizer application review rules

-   Only admins can list, view, approve or reject applications.
-   Review runs in one transaction. The application row is locked with
    `FOR UPDATE` before the status check, so two admins cannot review
    the same application. A reviewed application returns `409` to any
    new review.
-   Approval sets the application to `approved`, fills `reviewed_by` and
    `reviewed_at`, and changes the applicant role from `participant` to
    `organizer`. Other roles are never changed by a review.
-   Rejection sets the application to `rejected` and leaves the role
    unchanged. The participant can apply again later.

### User management rules

-   The user list is paginated (`page`, `limit`, maximum 50 per page).
-   Search matches name or email. The role filter accepts `participant`,
    `organizer` or `admin`.
-   An admin cannot change their own role. This also protects the last
    admin from demotion.
-   Demoting an admin locks all admin rows in the transaction and
    refuses the change when only one admin remains (`409`).
-   User objects contain only id, name, email, role and timestamps.

### Event management rules

-   Admin event lists include drafts and published events with organizer
    name, email and approved organization name, plus active and total
    registration counts.
-   Status changes use a transaction with a row lock. Publishing an
    already published event (or unpublishing a draft) returns `409`.
-   Deleting an event is safe: `event_registrations.event_id` uses
    `ON DELETE CASCADE`, so the event and its registrations are removed
    together. The uploaded image is removed only after the database
    delete succeeds.
-   Organizer event permissions and ownership checks are unchanged.
    Admins do not get organizer event tools.

### Event image uploads

`POST /api/organizer/events/:id/image` sends the image as a **raw
request body**. It does not use multipart form data.

-   **Auth:** Bearer token of an organizer. A participant or admin gets
    `403`.
-   **Ownership:** only the organizer who owns the event can upload.
    Another organizer gets `404`, and so does a missing event.
-   **Formats:** JPEG (`image/jpeg`), PNG (`image/png`) and WebP
    (`image/webp`).
-   **Size limit:** 2 MB. A larger body returns `413`.
-   **Body:** the raw bytes of the image. The `Content-Type` header must
    match the real file format. Send no `Content-Type`, or a wrong one,
    and the request is rejected with `415` (unsupported type) or `400`
    (type does not match bytes).
-   **Names:** the server makes a random file name. It ignores any file
    name in the request. Files are stored in `backend/uploads/events/`.
-   **Response:** `200 { "event": updatedEvent }`. The `image` and
    `imageLarge` fields hold the new path.
-   **Replace:** a new upload replaces the old file. The old file is
    removed after the database update succeeds.
-   **Errors:** empty or malformed images return `400`.

Uploaded images are served from the API at
`/uploads/events/<random-name>.<ext>`. The Vite dev server sends
`/uploads/*` to `http://127.0.0.1:5000`, so the same path works in the
frontend during development. The `/uploads` folder is the only backend
folder the API serves over HTTP.

Upload limits: there is no rate limiting yet. The server checks the file
signature and basic structure only. It does not fully decode the image
and does not scan files for malware. Only `/uploads/events/` files made
by the server can be removed.

------------------------------------------------------------------------

## Registration rules

-   Only a signed-in **participant** can register or cancel. Guests get
    `401`. Organizers and admins get `403`.
-   The participant id always comes from the Bearer token. Request
    bodies are ignored, so a participant id cannot be changed by the
    caller.
-   Only published events can be registered. Drafts and missing events
    return `404`. An event that has already started returns `409`.
-   A duplicate active registration returns `409`. The partial unique
    index also blocks duplicates at the database level.
-   Cancelling keeps the row and sets `status = 'cancelled'` and
    `cancelled_at`. Cancelling another participant's registration
    returns `404`. Cancelling after the event has ended returns `409`.
-   A cancelled participant can register again while registration is
    open.
-   `GET /api/users/me/registrations` returns only the token owner's
    rows, including cancelled rows, with public event details only.

------------------------------------------------------------------------

## Frontend routes

  ---------------------------------------------------------------------
  Hash route                         View
  ---------------------------------- ----------------------------------
  `#/`                               Home: hero, categories, featured
                                     events, about

  `#/explore`                        Explore: search, category filters,
                                     event grid

  `#/explore?q=music`                Explore with a search term

  `#/explore?category=workshops`     Explore filtered by category

  `#/events/:id`                     Event detail page

  `#/login`                          Login page (redirects to the
                                     account page when signed in)

  `#/register`                       Registration page

  `#/account`                        Protected account page. Guests are
                                     sent to `#/login`

  `#/my-bookings`                    Participant bookings. Guests go to
                                     login with `next=/my-bookings`

  `#/organizer`                      Organizer dashboard. Organizer
                                     role only

  `#/organizer/events/new`           Create event form. Organizer role
                                     only

  `#/organizer/events/:id/edit`      Edit event form. Organizer role
                                     only

  `#/admin`                          Admin overview. Admin role only

  `#/admin/applications`             Admin organizer applications.
                                     Admin role only

  `#/admin/applications/:id`         Admin application details and
                                     review. Admin role only

  `#/admin/users`                    Admin user management. Admin role
                                     only

  `#/admin/events`                   Admin event management. Admin role
                                     only

  `#categories`, `#about`            Home sections (scroll targets)
  ---------------------------------------------------------------------

Route guards work in the browser, and the backend checks the role on
every API call. Guests on a protected page go to login with the original
destination in `next`. Signed-in users with the wrong role see a clear
message instead of the page.

## Roles and account experience

  -----------------------------------------------------------------------
  Role                    How it is set           What the account page
                                                  shows
  ----------------------- ----------------------- -----------------------
  `participant`           Default for every new   Profile, My Bookings
                          registration            card and the organizer
                                                  application form or
                                                  status

  `organizer`             Set by an approved      Organizer access
                          application (admin      message and a link to
                          dashboard review) or by the organizer dashboard
                          an admin in user        
                          management              

  `admin`                 Set by a database       Admin access message
                          operator or by another  and a link to the admin
                          admin in user           dashboard
                          management              
  -----------------------------------------------------------------------

The navigation shows "My Bookings" for participants, "Dashboard" for
organizers and "Admin Dashboard" for admins.

## Organizer dashboard

The organizer pages use the token from AuthContext for every API call.
The backend still checks the role and ownership on each request.

-   **`#/organizer`** loads `GET /api/organizer/events` and shows the
    organizer's own events with total, published and draft counts.
-   **`#/organizer/events/new`** creates an event with
    `POST /api/organizer/events`. The default status is draft.
-   **`#/organizer/events/:id/edit`** loads
    `GET /api/organizer/events/:id`, saves changes with
    `PATCH /api/organizer/events/:id` and can replace the cover image.
-   **Delete** asks for confirmation first, then calls
    `DELETE /api/organizer/events/:id`.
-   **Access:** guests are sent to login with the original destination
    in `next`. Participants and admins see an access message instead of
    the dashboard. The backend returns `403` for non-organizers.

## Admin dashboard

-   **`#/admin`** shows database statistics and recent applications,
    events, users and registrations. It has loading, empty, error and
    retry states.
-   **`#/admin/applications`** lists applications with pending,
    approved, rejected and all filters, plus counts. Each application
    opens a detail page with approve and reject buttons and a
    confirmation dialog.
-   **`#/admin/users`** has a debounced search, role filter, pagination
    and a confirmation dialog for role changes. Your own row cannot be
    changed.
-   **`#/admin/events`** has title search, organizer search, category
    and status filters, pagination, an expandable detail panel,
    publish/unpublish and delete actions with confirmation dialogs.
    Delete warns that registrations are removed too.
-   Actions show success and error feedback, block duplicate clicks
    while busy, and refresh the list after the server confirms the
    change.

## How the two sides connect

-   The Vite dev server sends every `/api/*` request to
    `http://127.0.0.1:5000`. This avoids CORS setup during development.
-   The footer shows the result of `GET /api/health` as `API online`,
    `API offline` or `API checking`.
-   The frontend keeps the JWT in `localStorage` under
    `eventsphere.auth.token`. On page load it calls `GET /api/auth/me`
    to restore the session. An invalid or expired token is removed.
-   To point the frontend at a different API host, set `VITE_API_URL` in
    `frontend/.env`, and add that origin to `CLIENT_ORIGIN` in
    `backend/.env`.

## Security features

-   Passwords are hashed with bcryptjs. Plain passwords are never stored
    or returned. Login failures use one generic message, and missing
    emails use a dummy hash compare to reduce timing differences.
-   JWTs use HS256 with a required secret of 32 characters or more. The
    user id is in `sub` only. Role is always loaded from the database.
-   Role gates (`authorizeRoles`) run on the server for every protected
    route: participant routes, organizer routes and admin routes.
    Frontend guards are for user experience only.
-   All SQL uses parameterized queries. LIKE wildcards in search text
    are escaped. IDs are checked as positive whole numbers before use.
-   Login, register, organizer, participant and admin routes never
    select `password_hash` into responses. Public event data never
    includes organizer emails or user ids.
-   Multi-step operations use transactions: registration and
    cancellation, organizer application review, role changes and event
    status changes. Row locks (`FOR UPDATE`, `FOR SHARE`) prevent
    duplicate reviews, duplicate active registrations and concurrent
    admin demotions.
-   Database constraints back up the API: role and status checks, review
    consistency, date order, one pending application per user, one
    active registration per event per participant, and safe foreign key
    cascades.
-   Image uploads are checked for allowed type, size, file signature and
    basic structure. Files get random server-side names. Only generated
    files inside `uploads/events` can be removed.
-   CORS allows only the configured frontend origin. JSON bodies are
    limited to 100 KB. `x-powered-by` is disabled. Uploaded files are
    served with `X-Content-Type-Options: nosniff`.

## What is still limited

-   `frontend/src/data/events.js` holds category design data, hero
    images and 8 sample events. The sample events appear only when the
    server cannot be reached.
-   Published past events still appear in Explore and on Home.
    Registration is closed for them, and the detail page disables the
    register button.
-   There is no capacity limit, payment or ticket. Capacity is not part
    of the schema, so registrations stay open for every eligible
    published event.
-   There is no account deletion in the admin dashboard. Users and
    events use cascading foreign keys, so deletion is possible in the
    schema, but there is no safe UI flow for removing accounts yet.
-   There is no email sending: no email verification, application
    decision email, or password reset. Logout clears the token in the
    browser only.
-   The API has no rate limiting on login, registration or image uploads
    yet.
-   Image uploads use basic signature and structure checks only. There
    is no full image decoding and no malware scan.
-   The token is kept in `localStorage`, so any script injection on the
    page could read it. An httpOnly cookie would be stronger and needs a
    CSRF plan.
-   After an admin approves an application or changes a role, the
    affected person must reload the page or log in again to see the new
    menu in the browser. The backend applies the new role at once.

## Roadmap

  -----------------------------------------------------------------------
  Stage                   Focus                   State
  ----------------------- ----------------------- -----------------------
  1                       Project foundation and  Complete
                          base API                

  2                       Discovery UI: events,   Complete
                          categories, search,     
                          detail view             

  3                       PostgreSQL schema,      Complete
                          accounts, JWT auth,     
                          organizer applications  

  4                       Organizer dashboard,    Complete
                          event CRUD and image    
                          uploads                 

  5                       Participant experience: Complete
                          database discovery,     
                          registration, My        
                          Bookings                

  6                       Admin dashboard,        Complete
                          organizer approval,     
                          user and event          
                          management              
  -----------------------------------------------------------------------

## Testing and build commands

``` bash
npm run check --prefix backend     # Syntax-check every backend source file
npm run build --prefix frontend    # Production build of the frontend
npm run db:migrate                 # Apply new migrations (needs backend/.env)
npm run db:check                   # Check schema and print table counts
```

For automated API tests, use a **separate temporary database**, not your
real local data. Create an empty temporary database, set `DATABASE_URL`
to it, run `db:migrate`, then start the API with a test `JWT_SECRET` and
`API_PORT` and run your test script against it. Do not run tests against
the database you use for real data.

## Scripts reference

From the project root:

  ---------------------------------------------------------------------
  Script                             Action
  ---------------------------------- ----------------------------------
  `npm run install:all`              Install frontend and backend
                                     dependencies

  `npm run dev:frontend`             Start the Vite dev server

  `npm run dev:backend`              Start the API with file watching

  `npm run build:frontend`           Build the frontend for production

  `npm run start:backend`            Start the API without file
                                     watching

  `npm run db:migrate`               Apply new database migrations

  `npm run db:check`                 Check the database schema

  `npm run check --prefix backend`   Syntax-check every backend source
                                     file
  ---------------------------------------------------------------------
