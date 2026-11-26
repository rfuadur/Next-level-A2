-- =====================================================================
-- EventHive - PostgreSQL schema
-- Run this file once against your database before starting the server.
--   psql "$DATABASE_URL" -f schema.sql
-- or paste the contents into the Neon SQL Editor.
-- =====================================================================

-- Uncomment the three lines below to reset the database completely.
-- DROP TABLE IF EXISTS bookings;
-- DROP TABLE IF EXISTS events;
-- DROP TABLE IF EXISTS users;


-- ---------------------------------------------------------------------
-- users
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100)  NOT NULL,
    email       VARCHAR(255)  NOT NULL UNIQUE,
    password    TEXT          NOT NULL,
    role        VARCHAR(20)   NOT NULL DEFAULT 'attendee',
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

    CONSTRAINT users_name_not_blank  CHECK (length(trim(name)) > 0),
    CONSTRAINT users_role_allowed    CHECK (role IN ('attendee', 'organizer'))
);


-- ---------------------------------------------------------------------
-- events
-- available_seats starts equal to total_seats and is kept between
-- 0 and total_seats by the two checks below.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS events (
    id               SERIAL PRIMARY KEY,
    title            VARCHAR(255)   NOT NULL,
    description      TEXT           NOT NULL,
    category         VARCHAR(100)   NOT NULL,
    date             TIMESTAMPTZ    NOT NULL,
    location         VARCHAR(255)   NOT NULL,
    total_seats      INTEGER        NOT NULL,
    available_seats  INTEGER        NOT NULL,
    price            NUMERIC(10, 2) NOT NULL,
    organizer_id     INTEGER        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),

    CONSTRAINT events_title_not_blank      CHECK (length(trim(title)) > 0),
    CONSTRAINT events_total_seats_positive CHECK (total_seats > 0),
    CONSTRAINT events_available_not_below  CHECK (available_seats >= 0),
    CONSTRAINT events_available_not_above  CHECK (available_seats <= total_seats),
    CONSTRAINT events_price_not_negative   CHECK (price >= 0)
);


-- ---------------------------------------------------------------------
-- bookings
-- A booking dies with its event (cascade). The API still refuses to
-- delete an event that has confirmed bookings, so in practice only
-- cancelled bookings are ever removed this way.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bookings (
    id              SERIAL PRIMARY KEY,
    event_id        INTEGER        NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    attendee_id     INTEGER        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    tickets_booked  INTEGER        NOT NULL,
    total_price     NUMERIC(10, 2) NOT NULL,
    status          VARCHAR(20)    NOT NULL DEFAULT 'confirmed',
    created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW(),

    CONSTRAINT bookings_tickets_positive   CHECK (tickets_booked > 0),
    CONSTRAINT bookings_price_not_negative CHECK (total_price >= 0),
    CONSTRAINT bookings_status_allowed     CHECK (status IN ('confirmed', 'cancelled'))
);


-- ---------------------------------------------------------------------
-- Indexes for the lookups the API actually performs
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_events_organizer_id    ON events (organizer_id);
CREATE INDEX IF NOT EXISTS idx_events_created_at      ON events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_attendee_id   ON bookings (attendee_id);
CREATE INDEX IF NOT EXISTS idx_bookings_event_status  ON bookings (event_id, status);


-- ---------------------------------------------------------------------
-- Keep updated_at honest on every UPDATE, whichever query touches the row
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS users_set_updated_at ON users;
CREATE TRIGGER users_set_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS events_set_updated_at ON events;
CREATE TRIGGER events_set_updated_at
    BEFORE UPDATE ON events
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS bookings_set_updated_at ON bookings;
CREATE TRIGGER bookings_set_updated_at
    BEFORE UPDATE ON bookings
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
