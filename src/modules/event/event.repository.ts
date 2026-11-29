import { pool } from '../../config/db';
import { CreateEventData, EventRow } from './event.types';

/**
 * Column list shared by the selects in this file. It is a local constant that
 * never contains user input; every value still goes in as a parameter.
 */
const EVENT_FIELDS = `id, title, description, category, date, location,
                      total_seats, available_seats, price, organizer_id,
                      created_at, updated_at`;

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
