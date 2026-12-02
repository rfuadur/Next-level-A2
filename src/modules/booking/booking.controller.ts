import { Request, Response } from 'express';
import { getAuthUser } from '../../middleware/auth.middleware';
import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import * as bookingService from './booking.service';
import { CreateBookingInput } from './booking.types';

export const createBooking = catchAsync(async (req: Request, res: Response) => {
  const user = getAuthUser(req);
  const booking = await bookingService.createBooking(
    req.body as CreateBookingInput,
    user.id
  );

  sendResponse(res, {
    statusCode: 201,
    message: 'Tickets booked successfully',
    data: booking,
  });
});

export const getMyBookings = catchAsync(async (req: Request, res: Response) => {
  const user = getAuthUser(req);
  // The owner comes from the token, so there is no way to ask for somebody
  // else's bookings.
  const bookings = await bookingService.getMyBookings(user.id);

  sendResponse(res, {
    statusCode: 200,
    message: 'Bookings retrieved successfully',
    data: bookings,
  });
});

export const cancelBooking = catchAsync(async (req: Request, res: Response) => {
  const user = getAuthUser(req);
  const booking = await bookingService.cancelBooking(
    Number(req.params.id),
    user.id
  );

  sendResponse(res, {
    statusCode: 200,
    message: 'Booking cancelled successfully',
    data: booking,
  });
});
