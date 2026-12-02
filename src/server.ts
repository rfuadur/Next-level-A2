import app from './app';
import { connectDatabase, pool } from './config/db';
import { env } from './config/env';

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();
    console.log('Database connection established');

    const server = app.listen(env.port, () => {
      console.log(`EventHive API running on http://localhost:${env.port}`);
    });

    // Close the pool on shutdown so Postgres is not left with hanging clients.
    const shutdown = (signal: string): void => {
      console.log(`${signal} received, closing server`);

      server.close(() => {
        void pool.end().then(() => process.exit(0));
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error(
      'Failed to start the server:',
      error instanceof Error ? error.message : error
    );
    process.exit(1);
  }
};

// On a serverless host there is no port to own: the platform imports the module
// and invokes the exported app per request. Binding a port and probing the
// database on every cold start would only slow that down, so the listener runs
// just when this process is the one serving traffic.
if (!process.env.VERCEL) {
  void startServer();
}

export default app;
