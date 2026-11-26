import cors from 'cors';
import express, { Application } from 'express';
import { errorHandler } from './middleware/error.middleware';
import { notFoundHandler } from './middleware/notFound.middleware';
import router from './routes';

const app: Application = express();

app.use(cors());
app.use(express.json());

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the EventHive API',
    data: {
      version: 'v1',
      health: '/api/v1/health',
    },
  });
});

app.use('/api/v1', router);

// Order matters: unmatched routes first, then the error handler last of all.
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
