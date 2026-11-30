export type BookingStatus = 'confirmed' | 'cancelled';

/**
 * A row of the bookings table as Postgres returns it.
 * `total_price` is a string for the same reason the event price is: the column
 * is NUMERIC(10,2) and the driver keeps money out of floating point.
 */
export interface BookingRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
}

/** The validated request body for booking tickets. */
export interface CreateBookingInput {
  event_id: number;
  tickets_booked: number;
}

/** The event summary nested in each item of the bookings list. */
export interface BookingEventSummary {
  id: number;
  title: string;
  date: Date;
  location: string;
}

/** A flat row from the bookings/events join, before the event is nested. */
export interface BookingWithEventRow extends BookingRow {
  event_title: string;
  event_date: Date;
  event_location: string;
}

/**
 * One entry of GET /bookings. Deliberately narrower than BookingRow: the spec
 * lists no event_id, attendee_id or updated_at here.
 */
export interface BookingListItem {
  id: number;
  event: BookingEventSummary;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
}
