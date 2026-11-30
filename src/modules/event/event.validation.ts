import { z } from 'zod';

// Largest value a Postgres INTEGER column can hold.
const MAX_INT = 2147483647;
// Largest value NUMERIC(10,2) can hold.
const MAX_PRICE = 99999999.99;

export const createEventSchema = z.object({
  title: z
    .string('Title is required')
    .trim()
    .min(1, 'Title is required')
    .max(255, 'Title must be at most 255 characters'),
  description: z
    .string('Description is required')
    .trim()
    .min(1, 'Description is required'),
  category: z
    .string('Category is required')
    .trim()
    .min(1, 'Category is required')
    .max(100, 'Category must be at most 100 characters'),
  // Accepts an ISO string or a timestamp and hands the service a real Date.
  date: z.coerce.date('A valid event date is required'),
  location: z
    .string('Location is required')
    .trim()
    .min(1, 'Location is required')
    .max(255, 'Location must be at most 255 characters'),
  total_seats: z.coerce
    .number('Total seats is required')
    .int('Total seats must be a whole number')
    .positive('Total seats must be greater than 0')
    .max(MAX_INT, 'Total seats is too large'),
  price: z.coerce
    .number('Price is required')
    .min(0, 'Price must be 0 or greater')
    .max(MAX_PRICE, 'Price is too large'),
});

export const listEventsQuerySchema = z.object({
  search: z.string().trim().optional(),
});

export const eventIdParamSchema = z.object({
  // Digits only and inside INTEGER range, checked together so a bad id
  // reports one clear message instead of two overlapping ones.
  id: z
    .string('Event id is required')
    .refine(
      (value) => /^\d+$/.test(value) && Number(value) <= MAX_INT,
      'Event id must be a positive integer'
    ),
});
