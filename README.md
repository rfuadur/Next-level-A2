# EventHive API

A backend REST API for community events and ticket booking. Organizers publish events with a
fixed seat capacity, attendees book tickets against that capacity, and the available seat count
is kept correct under concurrent bookings using row-level locking inside a database transaction.

Built with Express 5 and TypeScript in strict mode, on PostgreSQL with raw parameterized SQL
through the native `pg` driver. No ORM.

---

## Links

| | |
| :--- | :--- |
| **GitHub repository** | https://github.com/rfuadur/Next-level-A2 |
| **Live deployment** | https://next-level-a2-ten.vercel.app |
| **Interview video** | https://drive.google.com/file/d/1SjbSMlyWiRnorjRWrnyWUjX6y14vK2hP/view?usp=sharing |

---

## Tech stack

| Technology | Role |
| :--- | :--- |
| Node.js 24 (LTS) | Runtime |
| TypeScript 7 (`strict: true`) | Language, compiled to CommonJS |
| Express 5 | HTTP framework |
| PostgreSQL (NeonDB) | Database |
| `pg` (`Pool`) | Native driver, raw parameterized SQL only |
| `bcrypt` | Password hashing, cost factor 10 |
| `jsonwebtoken` | JWT signing and verification |
| `zod` | Request body, query and path parameter validation |

---

## Roles and permissions

| Role | Can do |
| :--- | :--- |
| `attendee` | Register and log in · browse and search events · book tickets · view own bookings · cancel own bookings |
| `organizer` | Everything an attendee can, **except booking their own events** · create, update and delete their own events |

Every event is publicly visible. There is no draft or published state.

---

## Getting started

### Prerequisites

- Node.js 22.x or 24.x
- A PostgreSQL database (this project is developed against [NeonDB](https://neon.tech))

### 1. Clone and install

```bash
git clone https://github.com/rfuadur/Next-level-A2.git
cd Next-level-A2
npm install
```

### 2. Configure the environment

Copy the example file and fill in your own values:

```bash
cp .env.example .env
```

`.env.example`:

```ini
# PostgreSQL connection string (NeonDB)
DATABASE_URL=postgresql://user:password@ep-example-123456.us-east-2.aws.neon.tech/eventhive?sslmode=verify-full

# JWT settings
JWT_SECRET=replace_this_with_a_long_random_secret
JWT_EXPIRES_IN=7d

# Server
PORT=5000
```

| Variable | Required | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | yes | Postgres connection string. SSL is enabled automatically for any non-local host. |
| `JWT_SECRET` | yes | Secret used to sign tokens. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | no | Token lifetime, default `7d` |
| `PORT` | no | Port to listen on, default `5000` |

The server validates `DATABASE_URL` and `JWT_SECRET` at start-up and exits with a clear message
if either is missing, rather than failing on the first request that needs them.

### 3. Create the database tables

Run `schema.sql` against your database. Either with `psql`:

```bash
psql "$DATABASE_URL" -f schema.sql
```

…or by pasting the contents of `schema.sql` into the Neon SQL Editor and running it.

### 4. Run

```bash
npm run dev     # development, with hot reload
npm run build   # compile TypeScript to dist/
npm start       # run the compiled build
npm run typecheck
```

On a successful start you will see `Database connection established`, then the listening port.
`GET http://localhost:5000/api/v1/health` is a quick way to confirm everything is up.

---

## Project structure

```text
├── README.md
├── schema.sql                  # CREATE TABLE statements with all constraints
├── package.json
├── tsconfig.json
├── .env.example
└── src/
    ├── app.ts                  # Express app: middleware, routes, error handler
    ├── server.ts               # Entry point: DB check, listen, graceful shutdown
    ├── config/
    │   ├── db.ts               # The single pg.Pool
    │   └── env.ts              # Validated environment variables
    ├── middleware/
    │   ├── auth.middleware.ts  # authenticate + authorize(...roles)
    │   ├── validate.middleware.ts
    │   ├── error.middleware.ts # Centralized error handling
    │   └── notFound.middleware.ts
    ├── routes/
    │   └── index.ts            # Mounts the feature routers under /api/v1
    ├── types/
    │   ├── index.ts            # UserRole, AuthenticatedUser
    │   └── express.d.ts        # Adds req.user to the Express Request type
    ├── utils/
    │   ├── AppError.ts
    │   ├── catchAsync.ts
    │   ├── jwt.ts
    │   └── sendResponse.ts
    └── modules/
        ├── auth/
        ├── event/
        └── booking/
```

Each module follows the same layering, and only the repository layer runs SQL:

```text
route  ->  controller  ->  service  ->  repository
           (HTTP only)     (business    (parameterized
                            rules)       SQL only)
```

---

## API documentation

**Base URL (live):** `https://next-level-a2-ten.vercel.app/api/v1`

**Base URL (local):** `http://localhost:5000/api/v1`

### Response envelope

Every successful response:

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Every failed response:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

The `errors` array is present for validation failures and omitted for business-rule failures,
which carry the explanation in `message`.

### Authentication

Protected endpoints read the token from the `Authorization` header. Both forms are accepted:

```http
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

The token payload is `{ "id": <user id>, "role": "<role>" }`.

---

### Endpoint summary

| # | Method | Endpoint | Access |
| :-- | :--- | :--- | :--- |
| 1 | `POST` | `/api/v1/auth/signup` | Public |
| 2 | `POST` | `/api/v1/auth/login` | Public |
| 3 | `POST` | `/api/v1/events` | `organizer` |
| 4 | `GET` | `/api/v1/events` | Public |
| 5 | `GET` | `/api/v1/events/:id` | Public |
| 6 | `PATCH` | `/api/v1/events/:id` | `organizer`, owner only |
| 7 | `DELETE` | `/api/v1/events/:id` | `organizer`, owner only |
| 8 | `POST` | `/api/v1/bookings` | Authenticated |
| 9 | `GET` | `/api/v1/bookings` | Authenticated |
| 10 | `PATCH` | `/api/v1/bookings/:id/cancel` | Authenticated, owner only |

---

## Authentication

### 1. Register

`POST /api/v1/auth/signup` · Public

`role` is optional and defaults to `attendee`. Only `attendee` and `organizer` are accepted.

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**201 Created**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-12-02T13:08:45.693Z",
    "updated_at": "2026-12-02T13:08:45.693Z"
  }
}
```

The password hash is never included in any response.

**Errors:** `400` validation failure · `409` email already registered

---

### 2. Log in

`POST /api/v1/auth/login` · Public

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**200 OK**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Errors:** `400` validation failure · `401` invalid email or password

An unknown email and a wrong password return the same message, so the response cannot be used
to find out which accounts exist.

---

## Events

### 3. Create an event

`POST /api/v1/events` · Protected, `organizer` only

```http
Authorization: Bearer <JWT_TOKEN>
```

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2027-02-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**201 Created**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2027-02-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-12-02T13:08:46.230Z",
    "updated_at": "2026-12-02T13:08:46.230Z"
  }
}
```

`organizer_id` is taken from the verified token, never from the request body, and
`available_seats` is initialized equal to `total_seats`.

> `price` and `total_price` are returned as strings because the columns are `NUMERIC(10,2)`.
> The driver keeps them as text so money is never passed through a floating point number.

**Errors:** `400` validation failure · `401` missing or invalid token · `403` caller is not an organizer

---

### 4. List events, with optional search

`GET /api/v1/events` · Public
`GET /api/v1/events?search=TypeScript`

| Query parameter | Description |
| :--- | :--- |
| `search` | Optional. Case-insensitive partial match (`ILIKE`) on `title` or `description`. |

Without `search`, all events are returned ordered by `created_at` descending (newest first).

**200 OK**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2027-02-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-12-02T13:08:46.230Z",
      "updated_at": "2026-12-02T13:08:46.230Z"
    }
  ]
}
```

No results is a `200` with `"data": []`.

---

### 5. Get one event

`GET /api/v1/events/:id` · Public

Returns the event with its organizer nested, resolved with a single `JOIN`.

**200 OK**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2027-02-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-12-02T13:08:46.230Z",
    "updated_at": "2026-12-02T13:08:46.230Z"
  }
}
```

**Errors:** `400` invalid id · `404` event not found

---

### 6. Update an event

`PATCH /api/v1/events/:id` · Protected, the `organizer` who created it

```http
Authorization: Bearer <JWT_TOKEN>
```

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.
At least one is required. Only the fields present in the body are changed; the `SET` clause is
built from a fixed allow-list of column names in the code, and every value is parameterized.

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**200 OK**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2027-02-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-12-02T13:08:46.230Z",
    "updated_at": "2026-12-02T13:08:46.543Z"
  }
}
```

**Seat adjustment rule.** When `total_seats` changes, the confirmed tickets already sold are
counted and `available_seats` is recalculated as `new_total_seats - sold`. If that would be
negative, the request is rejected with `400`. When `total_seats` is absent, `available_seats` is
left untouched.

> Example: an event has 50 seats and 10 are sold. Updating `total_seats` to 60 results in
> `available_seats = 50`.

Changing `price` affects future bookings only. Existing bookings keep the `total_price` they
were charged.

**Errors:** `400` validation failure, empty body, or `total_seats` below tickets sold · `401` ·
`403` not the owner · `404` event not found

---

### 7. Delete an event

`DELETE /api/v1/events/:id` · Protected, the `organizer` who created it

```http
Authorization: Bearer <JWT_TOKEN>
```

An event with any `confirmed` bookings cannot be deleted, so booking history is preserved.
Leftover `cancelled` bookings are removed with the event by the foreign key's
`ON DELETE CASCADE`.

**200 OK**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Errors:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

---

## Bookings

### 8. Book tickets

`POST /api/v1/bookings` · Protected, `attendee` or `organizer`

```http
Authorization: Bearer <JWT_TOKEN>
```

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Rules, in order:

1. The event must exist, otherwise `404`.
2. An organizer cannot book their own event, otherwise `403`.
3. The event date must not have passed, otherwise `400`.
4. `available_seats` must be at least `tickets_booked`, otherwise `400`.
5. `total_price` is calculated as `event.price * tickets_booked`.
6. The seats are deducted and the booking is inserted with status `confirmed`.

**201 Created**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-12-02T13:08:46.672Z",
    "updated_at": "2026-12-02T13:08:46.672Z"
  }
}
```

Steps 5 and 6 run inside a single transaction. The event row is locked with
`SELECT … FOR UPDATE` and the seat count is re-checked under that lock, so two requests racing
for the last seat cannot both succeed. `total_price` is multiplied by Postgres rather than in
JavaScript, keeping it exact `NUMERIC` arithmetic.

**Errors:** `400` validation failure, insufficient seats, or event already passed · `401` ·
`403` organizer booking their own event · `404` event not found

---

### 9. List my bookings

`GET /api/v1/bookings` · Protected, any authenticated user

```http
Authorization: Bearer <JWT_TOKEN>
```

Returns only the bookings of the authenticated user, newest first. The owner is taken from the
token, so there is no way to request another user's history.

**200 OK**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2027-02-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-12-02T13:08:46.672Z"
    }
  ]
}
```

No bookings is a `200` with `"data": []`.

**Errors:** `401` missing or invalid token

---

### 10. Cancel a booking

`PATCH /api/v1/bookings/:id/cancel` · Protected, the user who owns the booking

```http
Authorization: Bearer <JWT_TOKEN>
```

Rules, in order:

1. The booking must exist (`404`) and must belong to the caller (`403`).
2. A booking that is already `cancelled` returns `409`.
3. If the event date has passed, the booking can no longer be cancelled (`400`).
4. The status becomes `cancelled` and `tickets_booked` is added back to the event's
   `available_seats`.

**200 OK**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-12-02T13:08:46.672Z",
    "updated_at": "2026-12-02T13:08:47.173Z"
  }
}
```

The booking row is kept rather than deleted, so it still appears in the booking history. The
update and the seat restoration run in one transaction, and the update only matches a row whose
status is still `confirmed`, so simultaneous cancel requests return the seats exactly once.

**Errors:** `400` invalid id or event already passed · `401` · `403` booking belongs to another
user · `404` booking not found · `409` already cancelled

---

### Health check

`GET /api/v1/health` · Public. Returns uptime and a timestamp; useful for a quick check that the
server and its configuration loaded correctly.

---

## HTTP status codes

| Code | Used for |
| :--- | :--- |
| `200 OK` | Successful `GET`, `PATCH` and `DELETE` |
| `201 Created` | A `POST` that created a resource |
| `400 Bad Request` | Validation failure, invalid input, insufficient or sold-out seats, booking or cancelling for an event that already passed, `total_seats` below tickets sold, deletion blocked by confirmed bookings |
| `401 Unauthorized` | Missing, malformed, expired or invalid token |
| `403 Forbidden` | Valid token but wrong role, an organizer booking their own event, or touching another user's resource |
| `404 Not Found` | The event, booking or route does not exist |
| `409 Conflict` | Duplicate email, or cancelling an already cancelled booking |
| `500 Internal Server Error` | Unexpected server or database failure |

For endpoints that take an `:id`, existence is checked before ownership, so a `404` is returned
before a `403`. Stack traces and raw database errors are never sent to the client; unexpected
failures are logged on the server and answered with a generic message.

---

## Database schema

Three tables, created by `schema.sql`. Constraints are enforced in the database as well as in
the application.

**`users`** — `id`, `name`, `email` (unique), `password` (hashed), `role`
(`attendee` | `organizer`, default `attendee`), `created_at`, `updated_at`

**`events`** — `id`, `title`, `description`, `category`, `date`, `location`, `total_seats`
(`> 0`), `available_seats` (`>= 0` and `<= total_seats`), `price` (`NUMERIC(10,2)`, `>= 0`),
`organizer_id` → `users.id`, `created_at`, `updated_at`

**`bookings`** — `id`, `event_id` → `events.id` (`ON DELETE CASCADE`), `attendee_id` →
`users.id`, `tickets_booked` (`> 0`), `total_price` (`NUMERIC(10,2)`), `status`
(`confirmed` | `cancelled`, default `confirmed`), `created_at`, `updated_at`

`updated_at` is refreshed on every update by a `BEFORE UPDATE` trigger on each table, so no
query can forget to set it.

---

## Notes on the implementation

- **Raw parameterized SQL only.** Every value reaches the database as a positional parameter
  (`$1, $2, …`). No user input is ever concatenated into SQL text. For the dynamic `UPDATE`, the
  column names come from a fixed list in the code and only the values come from the request.
- **The repository layer is the only layer that runs SQL.** Controllers handle HTTP, services
  hold the business rules, repositories hold the queries.
- **One connection pool** for the whole process, created once at start-up. Transactions check
  out a dedicated client and release it in a `finally` block.
- **Passwords** are hashed with bcrypt at cost 10 and excluded from the `RETURNING` clause, so a
  hash never leaves the repository.
- **Centralized error handling.** A custom `AppError` carries the status code and message;
  Zod errors become `400` with a field-by-field `errors` array, and known Postgres error codes
  are mapped to appropriate statuses.
- **Deployed as a serverless function.** `src/app.ts` and `src/server.ts` both default-export the
  Express app so the host can import it and invoke it per request. The port listener and the
  start-up database probe are skipped when the process is not the one owning a port, which keeps
  cold starts short and stops a transient database blip from killing a function instance.
