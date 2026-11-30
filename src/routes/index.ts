import { Router } from 'express';
import authRouter from '../modules/auth/auth.route';
import bookingRouter from '../modules/booking/booking.route';
import eventRouter from '../modules/event/event.route';

const router = Router();

/** Simple liveness probe, used by the host and for a quick manual check. */
router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'API is healthy',
    data: {
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

router.use('/auth', authRouter);
router.use('/events', eventRouter);
router.use('/bookings', bookingRouter);

export default router;
