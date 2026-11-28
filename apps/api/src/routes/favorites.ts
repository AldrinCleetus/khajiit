import { FastifyInstance } from 'fastify';
import { prisma } from '../db.js';
import { AuthenticatedRequest, verifyToken } from '../middleware/auth.js';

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

export async function favoriteRoutes(fastify: FastifyInstance) {
  fastify.get('/api/favorites', { preHandler: verifyToken }, async (request) => {
    const userId = await getCallerId(request as AuthenticatedRequest);
    const favs = await prisma.favorite.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        listing: {
          include: {
            images: { orderBy: { order: 'asc' } },
            propertyMeta: true,
            seller: { include: { storeProfile: true } },
          },
        },
      },
    });

    return {
      listingIds: favs.map((f) => f.listingId),
      items: favs.map((f) => ({
        ...f.listing,
        price: Number(f.listing.price),
        marketEstimateMin: f.listing.marketEstimateMin
          ? Number(f.listing.marketEstimateMin)
          : null,
        marketEstimateMax: f.listing.marketEstimateMax
          ? Number(f.listing.marketEstimateMax)
          : null,
        propertyMeta: f.listing.propertyMeta
          ? {
              ...f.listing.propertyMeta,
              securityDeposit: f.listing.propertyMeta.securityDeposit
                ? Number(f.listing.propertyMeta.securityDeposit)
                : null,
              pricePerSqFt: f.listing.propertyMeta.pricePerSqFt
                ? Number(f.listing.propertyMeta.pricePerSqFt)
                : null,
            }
          : null,
      })),
    };
  });

  fastify.post<{ Params: { listingId: string } }>(
    '/api/favorites/:listingId/toggle',
    { preHandler: verifyToken },
    async (request, reply) => {
      const userId = await getCallerId(request as AuthenticatedRequest);
      const { listingId } = request.params;

      const listing = await prisma.listing.findUnique({
        where: { id: listingId },
        select: { id: true },
      });
      if (!listing) {
        return reply.status(404).send({ error: 'Listing not found' });
      }

      const existing = await prisma.favorite.findUnique({
        where: { userId_listingId: { userId, listingId } },
      });

      if (existing) {
        await prisma.favorite.delete({ where: { id: existing.id } });
        return { listingId, isFavorited: false };
      }

      await prisma.favorite.create({
        data: { userId, listingId },
      });
      return { listingId, isFavorited: true };
    }
  );
}
