import { z } from 'zod';

// Largest value a Postgres INTEGER column can hold.
const MAX_INT = 2147483647;

export const createBookingSchema = z.object({
  event_id: z.coerce
    .number('Event id is required')
    .int('Event id must be a whole number')
    .positive('Event id must be a positive integer')
    .max(MAX_INT, 'Event id is out of range'),
  tickets_booked: z.coerce
    .number('Tickets booked is required')
    .int('Tickets booked must be a whole number')
    .positive('Must be at least 1')
    .max(MAX_INT, 'Tickets booked is out of range'),
});

export const bookingIdParamSchema = z.object({
  id: z
    .string('Booking id is required')
    .refine(
      (value) => /^\d+$/.test(value) && Number(value) <= MAX_INT,
      'Booking id must be a positive integer'
    ),
});
