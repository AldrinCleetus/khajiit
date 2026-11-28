import { FastifyInstance } from 'fastify';
import { prisma } from '../db.js';
import { AuthenticatedRequest, verifyToken } from '../middleware/auth.js';
import { scanMessageForScams } from '../services/scamScanner.js';

async function getCallerId(request: AuthenticatedRequest): Promise<string> {
  const user = request.user!;
  if (user.devUserId) return user.devUserId;
  const dbUser = await prisma.user.findUnique({
    where: { firebaseUid: user.uid },
    select: { id: true },
  });
  if (!dbUser) {
    throw new Error('User record not found');
  }
  return dbUser.id;
}

export async function conversationRoutes(fastify: FastifyInstance) {
  // Start or retrieve a conversation for a listing
  fastify.post<{ Body: { listingId: string } }>(
    '/api/conversations',
    { preHandler: verifyToken },
    async (request, reply) => {
      const buyerId = await getCallerId(request as AuthenticatedRequest);
      const { listingId } = request.body || {};

      if (!listingId) {
        return reply.status(400).send({ error: 'listingId is required' });
      }

      const listing = await prisma.listing.findUnique({
        where: { id: listingId },
        select: { id: true, sellerId: true },
      });

      if (!listing) {
        return reply.status(404).send({ error: 'Listing not found' });
      }

      const existing = await prisma.conversation.findUnique({
        where: { listingId_buyerId: { listingId, buyerId } },
        include: {
          messages: { orderBy: { createdAt: 'asc' } },
          seller: { select: { id: true, name: true, phoneNumber: true } },
        },
      });

      if (existing) {
        return {
          ...existing,
          sellerPhone: existing.phoneRevealed ? existing.seller.phoneNumber : null,
          seller: { id: existing.seller.id, name: existing.seller.name },
        };
      }

      const created = await prisma.conversation.create({
        data: {
          listingId,
          buyerId,
          sellerId: listing.sellerId,
          phoneRevealed: false,
        },
        include: {
          messages: { orderBy: { createdAt: 'asc' } },
          seller: { select: { id: true, name: true } },
        },
      });

      return reply.status(201).send({
        ...created,
        sellerPhone: null,
      });
    }
  );

  // Fetch messages in a conversation
  fastify.get<{ Params: { id: string } }>(
    '/api/conversations/:id/messages',
    { preHandler: verifyToken },
    async (request, reply) => {
      const convo = await prisma.conversation.findUnique({
        where: { id: request.params.id },
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
            include: { sender: { select: { id: true, name: true } } },
          },
          seller: { select: { id: true, name: true, phoneNumber: true } },
        },
      });

      if (!convo) {
        return reply.status(404).send({ error: 'Conversation not found' });
      }

      return {
        id: convo.id,
        phoneRevealed: convo.phoneRevealed,
        sellerPhone: convo.phoneRevealed ? convo.seller.phoneNumber : null,
        messages: convo.messages,
      };
    }
  );

  // Send a message with synchronous anti-scam scanning
  fastify.post<{ Params: { id: string }; Body: { body: string } }>(
    '/api/conversations/:id/messages',
    { preHandler: verifyToken },
    async (request, reply) => {
      const senderId = await getCallerId(request as AuthenticatedRequest);
      const bodyText = request.body?.body?.trim();

      if (!bodyText) {
        return reply.status(400).send({ error: 'Message body cannot be empty' });
      }

      const convo = await prisma.conversation.findUnique({
        where: { id: request.params.id },
        select: { id: true },
      });

      if (!convo) {
        return reply.status(404).send({ error: 'Conversation not found' });
      }

      const scan = scanMessageForScams(bodyText);

      const msg = await prisma.message.create({
        data: {
          conversationId: convo.id,
          senderId,
          body: bodyText,
          isScamFlagged: scan.isScamFlagged,
          scamWarningReason: scan.scamWarningReason,
        },
        include: {
          sender: { select: { id: true, name: true } },
        },
      });

      return reply.status(201).send(msg);
    }
  );

  // Seller reveals verified phone number after local visit/pickup consent
  fastify.patch<{ Params: { id: string } }>(
    '/api/conversations/:id/reveal-phone',
    { preHandler: verifyToken },
    async (request, reply) => {
      const callerId = await getCallerId(request as AuthenticatedRequest);
      const convo = await prisma.conversation.findUnique({
        where: { id: request.params.id },
        include: { seller: { select: { phoneNumber: true } } },
      });

      if (!convo) {
        return reply.status(404).send({ error: 'Conversation not found' });
      }

      if (convo.sellerId !== callerId && process.env.DEV_AUTH_BYPASS !== 'true') {
        return reply.status(403).send({ error: 'Only the property owner can reveal phone number' });
      }

      const updated = await prisma.conversation.update({
        where: { id: convo.id },
        data: { phoneRevealed: true },
      });

      return {
        id: updated.id,
        phoneRevealed: updated.phoneRevealed,
        sellerPhone: convo.seller.phoneNumber,
      };
    }
  );
}
