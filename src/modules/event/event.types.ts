/**
 * A row of the events table as Postgres returns it.
 * `price` is a string because the column is NUMERIC(10,2): the pg driver keeps
 * it as text so money never passes through a floating point number.
 */
export interface EventRow {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

/** The validated request body for creating an event. */
export interface CreateEventInput {
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  price: number;
}

/** What the repository inserts: the body plus the owner taken from the token. */
export interface CreateEventData extends CreateEventInput {
  organizer_id: number;
}
