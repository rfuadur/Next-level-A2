import { AppError } from '../../utils/AppError';
import * as eventRepository from './event.repository';
import {
  CreateEventInput,
  EventRow,
  EventWithOrganizer,
} from './event.types';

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
