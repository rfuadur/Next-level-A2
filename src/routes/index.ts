import { Router } from 'express';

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

// Feature routers are mounted below as each module is built.

export default router;
