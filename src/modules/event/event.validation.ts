import { z } from 'zod';

// Largest value a Postgres INTEGER column can hold.
const MAX_INT = 2147483647;
// Largest value NUMERIC(10,2) can hold.
const MAX_PRICE = 99999999.99;

/**
 * Field rules defined once and reused: required on create, optional on update.
 * One definition means the two endpoints can never drift apart.
 */
const titleField = z
  .string('Title is required')
  .trim()
  .min(1, 'Title is required')
  .max(255, 'Title must be at most 255 characters');

const descriptionField = z
  .string('Description is required')
  .trim()
  .min(1, 'Description is required');

const categoryField = z
  .string('Category is required')
  .trim()
  .min(1, 'Category is required')
  .max(100, 'Category must be at most 100 characters');

// Accepts an ISO string or a timestamp and hands the service a real Date.
const dateField = z.coerce.date('A valid event date is required');

const locationField = z
  .string('Location is required')
  .trim()
  .min(1, 'Location is required')
  .max(255, 'Location must be at most 255 characters');

const totalSeatsField = z.coerce
  .number('Total seats is required')
  .int('Total seats must be a whole number')
  .positive('Total seats must be greater than 0')
  .max(MAX_INT, 'Total seats is too large');

const priceField = z.coerce
  .number('Price is required')
  .min(0, 'Price must be 0 or greater')
  .max(MAX_PRICE, 'Price is too large');

export const createEventSchema = z.object({
  title: titleField,
  description: descriptionField,
  category: categoryField,
  date: dateField,
  location: locationField,
  total_seats: totalSeatsField,
  price: priceField,
});

export const updateEventSchema = z
  .object({
    title: titleField.optional(),
    description: descriptionField.optional(),
    category: categoryField.optional(),
    date: dateField.optional(),
    location: locationField.optional(),
    total_seats: totalSeatsField.optional(),
    price: priceField.optional(),
  })
  // Unknown keys are stripped first, so a body of only unrecognised fields
  // counts as empty and is rejected here rather than becoming a no-op update.
  .refine(
    (body) => Object.keys(body).length > 0,
    'At least one field must be provided to update'
  );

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
