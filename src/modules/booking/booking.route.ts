import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as bookingController from './booking.controller';
import {
  bookingIdParamSchema,
  createBookingSchema,
} from './booking.validation';

const router = Router();

// Both roles may book; an organizer booking their own event is refused by the
// service with a 403, not by this guard.
router.post(
  '/',
  authenticate,
  authorize('attendee', 'organizer'),
  validate({ body: createBookingSchema }),
  bookingController.createBooking
);

router.get('/', authenticate, bookingController.getMyBookings);

// Any signed-in user may cancel, but only their own booking: ownership is
// checked in the service, so there is no role guard here.
router.patch(
  '/:id/cancel',
  authenticate,
  validate({ params: bookingIdParamSchema }),
  bookingController.cancelBooking
);

export default router;
