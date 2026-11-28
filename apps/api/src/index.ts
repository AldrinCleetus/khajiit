import Fastify from 'fastify';
import cors from '@fastify/cors';
import dotenv from 'dotenv';
import { prisma } from './db.js';
import { listingRoutes } from './routes/listings.js';
import { conversationRoutes } from './routes/conversations.js';
import { uploadRoutes } from './routes/uploads.js';
import { favoriteRoutes } from './routes/favorites.js';

dotenv.config();

const fastify = Fastify({
  logger: true,
  bodyLimit: 12 * 1024 * 1024, // 12MB for base64 image uploads
});

fastify.register(cors, {
  origin: true,
});

fastify.get('/api/health', async () => {
  let postgresConnected = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    postgresConnected = true;
  } catch {
    postgresConnected = false;
  }

  return {
    status: 'ok',
    message: 'Khajiit Real Estate API is running',
    timestamp: new Date().toISOString(),
    postgresConnected,
  };
});

fastify.register(uploadRoutes);
fastify.register(listingRoutes);
fastify.register(conversationRoutes);
fastify.register(favoriteRoutes);

const port = Number(process.env.PORT) || 3001;

const start = async () => {
  try {
    await fastify.listen({ port, host: '0.0.0.0' });
    fastify.log.info(`Khajiit Real Estate API listening on http://127.0.0.1:${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
