import { pool } from '../../config/db';
import {
  CreateEventData,
  EventRow,
  EventWithOrganizerRow,
  UpdateEventData,
} from './event.types';

/**
 * Column list shared by the selects in this file. It is a local constant that
 * never contains user input; every value still goes in as a parameter.
 */
const EVENT_FIELDS = `id, title, description, category, date, location,
                      total_seats, available_seats, price, organizer_id,
                      created_at, updated_at`;

/** The same list, qualified for the query that joins the users table. */
const EVENT_FIELDS_QUALIFIED = `e.id, e.title, e.description, e.category, e.date,
                                e.location, e.total_seats, e.available_seats,
                                e.price, e.organizer_id, e.created_at,
                                e.updated_at`;

export const create = async (data: CreateEventData): Promise<EventRow> => {
  // $6 is used twice on purpose: available_seats starts equal to total_seats.
  const result = await pool.query<EventRow>(
    `INSERT INTO events (title, description, category, date, location,
                         total_seats, available_seats, price, organizer_id)
          VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
       RETURNING ${EVENT_FIELDS}`,
    [
      data.title,
      data.description,
      data.category,
      data.date,
      data.location,
      data.total_seats,
      data.price,
      data.organizer_id,
    ]
  );

  return result.rows[0];
};

export const findAll = async (search?: string): Promise<EventRow[]> => {
  if (search) {
    // The wildcards belong to the parameter value, not to the SQL text, so the
    // search term still cannot change the query.
    const result = await pool.query<EventRow>(
      `SELECT ${EVENT_FIELDS}
         FROM events
        WHERE title ILIKE $1 OR description ILIKE $1
        ORDER BY created_at DESC`,
      [`%${search}%`]
    );

    return result.rows;
  }

  const result = await pool.query<EventRow>(
    `SELECT ${EVENT_FIELDS}
       FROM events
      ORDER BY created_at DESC`
  );

  return result.rows;
};

/**
 * One round trip for the event and its organizer. The two user columns come
 * back aliased and flat; the service nests them into an `organizer` object.
 */
export const findByIdWithOrganizer = async (
  id: number
): Promise<EventWithOrganizerRow | null> => {
  const result = await pool.query<EventWithOrganizerRow>(
    `SELECT ${EVENT_FIELDS_QUALIFIED},
            u.name  AS organizer_name,
            u.email AS organizer_email
       FROM events e
       JOIN users u ON u.id = e.organizer_id
      WHERE e.id = $1`,
    [id]
  );

  return result.rows[0] ?? null;
};

export const findById = async (id: number): Promise<EventRow | null> => {
  const result = await pool.query<EventRow>(
    `SELECT ${EVENT_FIELDS}
       FROM events
      WHERE id = $1`,
    [id]
  );

  return result.rows[0] ?? null;
};

/**
 * Seats already sold for an event: the sum of tickets on its confirmed
 * bookings. COALESCE keeps the answer 0 instead of NULL when there are none.
 */
export const countConfirmedTickets = async (
  eventId: number
): Promise<number> => {
  const result = await pool.query<{ sold: string }>(
    `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
       FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId]
  );

  // SUM() over an integer column returns a bigint, which pg gives us as a
  // string, so it is converted here rather than further up the stack.
  return Number(result.rows[0].sold);
};

export const hasConfirmedBookings = async (
  eventId: number
): Promise<boolean> => {
  // EXISTS stops at the first matching row instead of counting them all.
  const result = await pool.query<{ exists: boolean }>(
    `SELECT EXISTS (
              SELECT 1
                FROM bookings
               WHERE event_id = $1 AND status = 'confirmed'
            ) AS exists`,
    [eventId]
  );

  return result.rows[0].exists;
};

/**
 * The columns this repository is willing to write, as a fixed list in the
 * code. The SET clause is assembled from this list alone, so a request can
 * choose which of these columns change but can never introduce another one.
 */
const UPDATABLE_COLUMNS = [
  'title',
  'description',
  'category',
  'date',
  'location',
  'total_seats',
  'available_seats',
  'price',
] as const;

export const update = async (
  id: number,
  data: UpdateEventData
): Promise<EventRow | null> => {
  const assignments: string[] = [];
  const values: unknown[] = [];

  for (const column of UPDATABLE_COLUMNS) {
    const value = data[column];

    if (value !== undefined) {
      values.push(value);
      // Column name from the list above, value always as a placeholder.
      assignments.push(`${column} = $${values.length}`);
    }
  }

  if (assignments.length === 0) {
    // Validation already requires at least one field, so this is a safety net.
    return findById(id);
  }

  values.push(id);

  const result = await pool.query<EventRow>(
    `UPDATE events
        SET ${assignments.join(', ')}, updated_at = NOW()
      WHERE id = $${values.length}
      RETURNING ${EVENT_FIELDS}`,
    values
  );

  return result.rows[0] ?? null;
};

export const removeById = async (id: number): Promise<boolean> => {
  const result = await pool.query(`DELETE FROM events WHERE id = $1`, [id]);

  return result.rowCount !== null && result.rowCount > 0;
};
