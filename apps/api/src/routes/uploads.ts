import { FastifyInstance } from 'fastify';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { verifyToken } from '../middleware/auth.js';

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export async function uploadRoutes(fastify: FastifyInstance) {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });

  fastify.post<{
    Body: { dataUrl: string; filename?: string };
  }>(
    '/api/uploads',
    { preHandler: verifyToken },
    async (request, reply) => {
      const { dataUrl } = request.body || {};
      if (!dataUrl || typeof dataUrl !== 'string') {
        return reply.status(400).send({ error: 'Missing dataUrl payload' });
      }

      const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
        dataUrl
      );
      if (!match) {
        return reply.status(400).send({
          error: 'Invalid image format. Supported: JPEG, PNG, WebP base64 data URL.',
        });
      }

      const mime = match[1];
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 8 * 1024 * 1024) {
        return reply.status(400).send({ error: 'Image exceeds 8MB limit' });
      }

      const ext = MIME_TO_EXT[mime] || 'jpg';
      const filename = `${randomUUID()}.${ext}`;
      await fs.writeFile(path.join(UPLOAD_DIR, filename), buffer);

      return { url: `/api/uploads/${filename}` };
    }
  );

  fastify.get<{ Params: { filename: string } }>(
    '/api/uploads/:filename',
    async (request, reply) => {
      const safeName = path.basename(request.params.filename);
      const filePath = path.join(UPLOAD_DIR, safeName);
      try {
        const data = await fs.readFile(filePath);
        const ext = safeName.split('.').pop()?.toLowerCase() || 'jpg';
        reply.header('Content-Type', EXT_TO_MIME[ext] || 'application/octet-stream');
        reply.header('Cache-Control', 'public, max-age=86400');
        return reply.send(data);
      } catch {
        return reply.status(404).send({ error: 'File not found' });
      }
    }
  );
}
