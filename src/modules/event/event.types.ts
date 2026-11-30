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

/** The organizer summary nested inside a single-event response. */
export interface Organizer {
  id: number;
  name: string;
  email: string;
}

/** A flat row from the events/users join, before the organizer is nested. */
export interface EventWithOrganizerRow extends EventRow {
  organizer_name: string;
  organizer_email: string;
}

/** The single-event response: the event plus its organizer object. */
export interface EventWithOrganizer extends EventRow {
  organizer: Organizer;
}

/** The validated request body for updating an event: every field optional. */
export interface UpdateEventInput {
  title?: string;
  description?: string;
  category?: string;
  date?: Date;
  location?: string;
  total_seats?: number;
  price?: number;
}

/**
 * What the repository writes. `available_seats` is not client-editable: the
 * service derives it when `total_seats` changes.
 */
export interface UpdateEventData extends UpdateEventInput {
  available_seats?: number;
}
