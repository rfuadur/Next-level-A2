import { pool } from '../../config/db';
import { BookingRow, BookingWithEventRow } from './booking.types';

/** Column list shared by the queries below. A local constant, never input. */
const BOOKING_FIELDS = `id, event_id, attendee_id, tickets_booked, total_price,
                        status, created_at, updated_at`;

/**
 * Books tickets and takes the seats off the event as one atomic unit.
 *
 * This is the one place that checks out its own client instead of using
 * pool.query: BEGIN, COMMIT and ROLLBACK apply to a single connection, so
 * every statement of the transaction has to run on the same one.
 *
 * Returns null when the seats are gone, which the service turns into a 400.
 */
export const createBooking = async (
  eventId: number,
  attendeeId: number,
  ticketsBooked: number
): Promise<BookingRow | null> => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // FOR UPDATE locks this event row until the transaction ends. Two people
    // booking the last seat at the same moment are serialised here, so the
    // seat count each of them reads is the real one.
    const locked = await client.query<{ available_seats: number }>(
      `SELECT available_seats
         FROM events
        WHERE id = $1
          FOR UPDATE`,
      [eventId]
    );

    const event = locked.rows[0];

    if (!event || event.available_seats < ticketsBooked) {
      await client.query('ROLLBACK');

      return null;
    }

    await client.query(
      `UPDATE events
          SET available_seats = available_seats - $2,
              updated_at = NOW()
        WHERE id = $1`,
      [eventId, ticketsBooked]
    );

    // total_price is multiplied by Postgres rather than in JavaScript, so the
    // money stays exact NUMERIC arithmetic instead of passing through a float.
    //
    // $3 is cast explicitly because it is used twice: once as an INTEGER
    // column value and once as a factor against NUMERIC. Without the cast
    // Postgres deduces a different type for each use and rejects the query.
    const inserted = await client.query<BookingRow>(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked,
                             total_price, status)
            SELECT e.id, $2, $3::int, e.price * $3::int, 'confirmed'
              FROM events e
             WHERE e.id = $1
         RETURNING ${BOOKING_FIELDS}`,
      [eventId, attendeeId, ticketsBooked]
    );

    await client.query('COMMIT');

    return inserted.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');

    throw error;
  } finally {
    // In a finally block on purpose: a connection that is never released is
    // leaked, and once max connections are leaked the pool stops answering.
    client.release();
  }
};

export const findById = async (id: number): Promise<BookingRow | null> => {
  const result = await pool.query<BookingRow>(
    `SELECT ${BOOKING_FIELDS}
       FROM bookings
      WHERE id = $1`,
    [id]
  );

  return result.rows[0] ?? null;
};

/**
 * Cancels a booking and puts its seats back on the event, atomically.
 *
 * Returns null when nothing was cancelled, which means the row was already
 * cancelled: the service turns that into a 409.
 */
export const cancelBooking = async (
  bookingId: number,
  eventId: number,
  ticketsBooked: number
): Promise<BookingRow | null> => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // `AND status = 'confirmed'` is the race guard. Two cancel requests for
    // the same booking both pass the service's checks, but only one of them
    // matches a confirmed row here, so the seats are returned exactly once.
    const cancelled = await client.query<BookingRow>(
      `UPDATE bookings
          SET status = 'cancelled',
              updated_at = NOW()
        WHERE id = $1 AND status = 'confirmed'
       RETURNING ${BOOKING_FIELDS}`,
      [bookingId]
    );

    if (cancelled.rows.length === 0) {
      await client.query('ROLLBACK');

      return null;
    }

    // Read-modify-write happens inside Postgres rather than in JavaScript, so
    // the addition needs no explicit row lock to stay correct.
    await client.query(
      `UPDATE events
          SET available_seats = available_seats + $2,
              updated_at = NOW()
        WHERE id = $1`,
      [eventId, ticketsBooked]
    );

    await client.query('COMMIT');

    return cancelled.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');

    throw error;
  } finally {
    client.release();
  }
};

/**
 * Every booking of one user, newest first, with the event it belongs to.
 * The id is the tiebreaker so two bookings made in the same millisecond still
 * come back in a stable order.
 */
export const findByAttendee = async (
  attendeeId: number
): Promise<BookingWithEventRow[]> => {
  const result = await pool.query<BookingWithEventRow>(
    `SELECT b.id, b.event_id, b.attendee_id, b.tickets_booked, b.total_price,
            b.status, b.created_at, b.updated_at,
            e.title    AS event_title,
            e.date     AS event_date,
            e.location AS event_location
       FROM bookings b
       JOIN events e ON e.id = b.event_id
      WHERE b.attendee_id = $1
      ORDER BY b.created_at DESC, b.id DESC`,
    [attendeeId]
  );

  return result.rows;
};
