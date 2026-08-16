import http from 'http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import {
  checkDatabaseConnection,
  closeDatabasePool,
} from './config/database.js';
import { initSocket } from './socket/socket.js';
import { logger } from './shared/logger/logger.js';

async function bootstrap(): Promise<void> {
  try {
    logger.info('1. Checking database...');
    await checkDatabaseConnection();

    logger.info('2. Creating app...');
    const app = createApp();

    logger.info('3. Creating HTTP server...');
    const httpServer = http.createServer(app);

    logger.info('4. Initializing socket...');
    initSocket(httpServer);

    const shutdown = async (signal: string) => {
      logger.info(`Received ${signal}, shutting down gracefully...`);

      httpServer.close(async () => {
        await closeDatabasePool();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));

    logger.info('5. Starting server...');

    httpServer.listen(env.PORT, () => {
      logger.info(
        `FootTech v2 API listening on port ${env.PORT} (${env.NODE_ENV})`
      );

      logger.info(
        `Swagger docs available at http://localhost:${env.PORT}/docs`
      );
    });
  } catch (error) {
    logger.error('Bootstrap failed', {
      error: error instanceof Error ? error.stack : error,
    });

    throw error;
  }
}

bootstrap().catch((error) => {
  logger.error('Fatal error during bootstrap', {
    error: error instanceof Error ? error.message : error,
  });

  process.exit(1);
});