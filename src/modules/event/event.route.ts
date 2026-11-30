import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as eventController from './event.controller';
import {
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
} from './event.validation';

const router = Router();

// Middleware order sets the error precedence the spec asks for:
// no token is 401, wrong role is 403, and only then is the body checked (400).
router.post(
  '/',
  authenticate,
  authorize('organizer'),
  validate({ body: createEventSchema }),
  eventController.createEvent
);

router.get(
  '/',
  validate({ query: listEventsQuerySchema }),
  eventController.getEvents
);

router.get(
  '/:id',
  validate({ params: eventIdParamSchema }),
  eventController.getEventById
);

export default router;
