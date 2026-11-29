import * as eventRepository from './event.repository';
import { CreateEventInput, EventRow } from './event.types';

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
