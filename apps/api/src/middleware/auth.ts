import { FastifyRequest, FastifyReply } from 'fastify';
import { auth } from '../firebase.js';

export interface AuthenticatedRequest extends FastifyRequest {
  user?: {
    uid: string;
    email?: string;
    phone_number?: string;
    devUserId?: string;
  };
}

export async function verifyToken(request: FastifyRequest, reply: FastifyReply) {
  const authHeader = request.headers.authorization;
  const devBypass = process.env.DEV_AUTH_BYPASS === 'true';

  if (devBypass && (!authHeader || authHeader === 'Bearer dev-token')) {
    const devUserId =
      (request.headers['x-dev-user-id'] as string | undefined) ||
      'dev-owner-1';
    (request as AuthenticatedRequest).user = {
      uid: `firebase-${devUserId}`,
      devUserId,
      phone_number: '+919845011111',
    };
    return;
  }

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    reply.status(401).send({ error: 'Unauthorized: Missing or invalid token' });
    return;
  }

  const token = authHeader.split('Bearer ')[1];

  try {
    const decodedToken = await auth.verifyIdToken(token);
    (request as AuthenticatedRequest).user = decodedToken;
  } catch (error) {
    reply.status(401).send({ error: 'Unauthorized: Token verification failed' });
  }
}
