import { AppError } from '../../utils/AppError';
import * as eventRepository from './event.repository';
import {
  CreateEventInput,
  EventRow,
  EventWithOrganizer,
  UpdateEventData,
  UpdateEventInput,
} from './event.types';

/**
 * Loads an event and confirms the caller owns it.
 * The order is the one the spec requires: does it exist (404), and only then
 * is the caller allowed to touch it (403). Checking ownership first would tell
 * a stranger which event ids exist.
 */
const getOwnedEvent = async (
  id: number,
  userId: number,
  action: string
): Promise<EventRow> => {
  const event = await eventRepository.findById(id);

  if (!event) {
    throw AppError.notFound('Event not found');
  }

  if (event.organizer_id !== userId) {
    throw AppError.forbidden(`You can only ${action} your own events`);
  }

  return event;
};

export const createEvent = async (
  input: CreateEventInput,
  organizerId: number
): Promise<EventRow> => {
  // organizer_id comes from the verified token, never from the request body,
  // so a caller cannot create an event on somebody else's behalf.
  return eventRepository.create({ ...input, organizer_id: organizerId });
};

export const getEvents = async (search?: string): Promise<EventRow[]> => {
  // `?search=` with nothing after it means "no filter", not "match empty".
  const term = search?.trim();

  return eventRepository.findAll(term ? term : undefined);
};

export const getEventById = async (id: number): Promise<EventWithOrganizer> => {
  const row = await eventRepository.findByIdWithOrganizer(id);

  if (!row) {
    throw AppError.notFound('Event not found');
  }

  // Written out field by field rather than spread, so the response keys stay
  // in the documented order and the two joined columns do not leak through.
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

export const updateEvent = async (
  id: number,
  input: UpdateEventInput,
  userId: number
): Promise<EventRow> => {
  await getOwnedEvent(id, userId, 'update');

  const data: UpdateEventData = { ...input };

  // Seat adjustment rule: available_seats is recalculated only when
  // total_seats changes, and never drops below the tickets already sold.
  // Changing the price is deliberately not propagated: existing bookings keep
  // the total_price they were charged.
  if (input.total_seats !== undefined) {
    const sold = await eventRepository.countConfirmedTickets(id);
    const available = input.total_seats - sold;

    if (available < 0) {
      throw AppError.badRequest(
        `Total seats cannot be lower than the ${sold} tickets already sold`
      );
    }

    data.available_seats = available;
  }

  const updated = await eventRepository.update(id, data);

  if (!updated) {
    // Only reachable if the event was removed between the two queries.
    throw AppError.notFound('Event not found');
  }

  return updated;
};

export const deleteEvent = async (
  id: number,
  userId: number
): Promise<void> => {
  await getOwnedEvent(id, userId, 'delete');

  // Booking history is worth more than the convenience of deleting an event,
  // so a sold event stays. Cancelled bookings are cleared by the foreign
  // key's ON DELETE CASCADE.
  if (await eventRepository.hasConfirmedBookings(id)) {
    throw AppError.badRequest(
      'This event cannot be deleted because it has confirmed bookings'
    );
  }

  await eventRepository.removeById(id);
};
