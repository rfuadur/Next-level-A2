import * as eventRepository from '../event/event.repository';
import { AppError } from '../../utils/AppError';
import * as bookingRepository from './booking.repository';
import {
  BookingListItem,
  BookingRow,
  BookingWithEventRow,
  CreateBookingInput,
} from './booking.types';

/** Shapes one joined row into the nested form the bookings list returns. */
const toListItem = (row: BookingWithEventRow): BookingListItem => ({
  id: row.id,
  event: {
    id: row.event_id,
    title: row.event_title,
    date: row.event_date,
    location: row.event_location,
  },
  tickets_booked: row.tickets_booked,
  total_price: row.total_price,
  status: row.status,
  created_at: row.created_at,
});

export const createBooking = async (
  input: CreateBookingInput,
  userId: number
): Promise<BookingRow> => {
  // The event is read through the event module's repository; the only writes
  // to the events table from here happen inside the booking transaction.
  const event = await eventRepository.findById(input.event_id);

  if (!event) {
    throw AppError.notFound('Event not found');
  }

  if (event.organizer_id === userId) {
    throw AppError.forbidden(
      'Organizers cannot book tickets for their own events'
    );
  }

  if (event.date.getTime() <= Date.now()) {
    throw AppError.badRequest(
      'This event has already taken place and can no longer be booked'
    );
  }

  if (event.available_seats < input.tickets_booked) {
    throw AppError.badRequest(
      event.available_seats === 0
        ? 'This event is sold out'
        : `Insufficient available seats for this event, only ${event.available_seats} left`
    );
  }

  const booking = await bookingRepository.createBooking(
    input.event_id,
    userId,
    input.tickets_booked
  );

  // The check above used an unlocked read. If someone else took the seats in
  // between, the transaction refuses the booking and we land here.
  if (!booking) {
    throw AppError.badRequest('Insufficient available seats for this event');
  }

  return booking;
};

export const getMyBookings = async (
  userId: number
): Promise<BookingListItem[]> => {
  const rows = await bookingRepository.findByAttendee(userId);

  return rows.map(toListItem);
};

export const cancelBooking = async (
  bookingId: number,
  userId: number
): Promise<BookingRow> => {
  const booking = await bookingRepository.findById(bookingId);

  // Existence first, then ownership: the other order would tell a stranger
  // which booking ids exist from the difference between 403 and 404.
  if (!booking) {
    throw AppError.notFound('Booking not found');
  }

  if (booking.attendee_id !== userId) {
    throw AppError.forbidden('You can only cancel your own bookings');
  }

  if (booking.status === 'cancelled') {
    throw AppError.conflict('This booking has already been cancelled');
  }

  const event = await eventRepository.findById(booking.event_id);

  if (!event) {
    throw AppError.notFound('Event not found');
  }

  if (event.date.getTime() <= Date.now()) {
    throw AppError.badRequest(
      'This event has already taken place, so the booking can no longer be cancelled'
    );
  }

  const cancelled = await bookingRepository.cancelBooking(
    bookingId,
    booking.event_id,
    booking.tickets_booked
  );

  // Another request cancelled it between the check above and the update.
  if (!cancelled) {
    throw AppError.conflict('This booking has already been cancelled');
  }

  return cancelled;
};
