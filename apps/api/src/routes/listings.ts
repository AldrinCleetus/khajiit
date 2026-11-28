import { FastifyInstance } from 'fastify';
import {
  Prisma,
  PropertyCategory,
  PriceType,
  ListingType,
  ValuationTier,
  LandUseType,
  DeedOrigin,
  DocAvailability,
} from '@prisma/client';
import { prisma } from '../db.js';
import { AuthenticatedRequest, verifyToken } from '../middleware/auth.js';
import { validateOfferThreshold } from '../services/offerValidator.js';
import { calculatePropertyValuation } from '../services/valuation.js';

function convertAreaToSqFt(area: number | undefined | null, unit?: string | null): number | null {
  if (!area || area <= 0) return null;
  switch (unit) {
    case 'Cent':
      return Math.round(area * 435.6);
    case 'Acre':
      return Math.round(area * 43560);
    case 'Sq. Yard':
      return Math.round(area * 9);
    default:
      return Math.round(area);
  }
}

function toGeoJsonPolygon(coords: [number, number][]): string {
  const ring = coords.map(([lat, lng]) => [lng, lat]);
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    ring.push([...first]);
  }
  return JSON.stringify({ type: 'Polygon', coordinates: [ring] });
}

function maskBuyerName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

function serializeListing(listing: any, includePolygon: boolean) {
  const meta = listing.propertyMeta
    ? {
        ...listing.propertyMeta,
        securityDeposit: listing.propertyMeta.securityDeposit
          ? Number(listing.propertyMeta.securityDeposit)
          : null,
        pricePerSqFt: listing.propertyMeta.pricePerSqFt
          ? Number(listing.propertyMeta.pricePerSqFt)
          : null,
        boundaryPolygon: includePolygon ? listing.propertyMeta.boundaryPolygon : undefined,
      }
    : null;

  return {
    id: listing.id,
    listingType: listing.listingType,
    category: listing.category,
    subcategory: listing.subcategory,
    title: listing.title,
    description: listing.description,
    price: Number(listing.price),
    negotiable: listing.negotiable,
    valuation: listing.valuation,
    marketEstimateMin: listing.marketEstimateMin ? Number(listing.marketEstimateMin) : null,
    marketEstimateMax: listing.marketEstimateMax ? Number(listing.marketEstimateMax) : null,
    locationName: listing.locationName,
    locality: listing.locality,
    city: listing.city,
    latitude: listing.latitude,
    longitude: listing.longitude,
    exchangeMethods: listing.exchangeMethods,
    tags: listing.tags,
    isFeatured: listing.isFeatured,
    status: listing.status,
    createdAt: listing.createdAt,
    updatedAt: listing.updatedAt,
    images: listing.images ?? [],
    propertyMeta: meta,
    purchaseOptions: (listing.purchaseOptions ?? []).map((opt: any) => ({
      id: opt.id,
      title: opt.title,
      price: Number(opt.price),
      isDefault: opt.isDefault,
    })),
    seller: listing.seller
      ? {
          id: listing.seller.id,
          name: listing.seller.name,
          userType: listing.seller.userType,
          isPhoneVerified: listing.seller.isPhoneVerified,
          isIdVerified: listing.seller.isIdVerified,
          dealCount: listing.seller.dealCount,
          avgRating: listing.seller.avgRating,
          reviewCount: listing.seller.reviewCount,
          responseTimeMin: listing.seller.responseTimeMin,
          createdAt: listing.seller.createdAt,
          storeProfile: listing.seller.storeProfile
            ? {
                id: listing.seller.storeProfile.id,
                storeName: listing.seller.storeProfile.storeName,
                isGstVerified: listing.seller.storeProfile.isGstVerified,
                city: listing.seller.storeProfile.city,
              }
            : null,
        }
      : undefined,
    offerCount: listing._count?.offers ?? undefined,
  };
}

async function resolveAuthenticatedUserId(request: AuthenticatedRequest): Promise<string> {
  const user = request.user!;
  if (user.devUserId) {
    return user.devUserId;
  }

  let dbUser = await prisma.user.findUnique({
    where: { firebaseUid: user.uid },
    select: { id: true },
  });

  if (!dbUser) {
    dbUser = await prisma.user.create({
      data: {
        firebaseUid: user.uid,
        phoneNumber: user.phone_number || `+91${Date.now().toString().slice(-10)}`,
        email: user.email,
        name: user.email?.split('@')[0] || 'Khajiit User',
        isPhoneVerified: Boolean(user.phone_number),
      },
      select: { id: true },
    });
  }
  return dbUser.id;
}

export async function listingRoutes(fastify: FastifyInstance) {
  // ── GET /api/listings ─────────────────────────────────────────────────
  fastify.get<{
    Querystring: {
      category?: string;
      priceType?: string;
      bbox?: string;
      lat?: string;
      lng?: string;
      radiusKm?: string;
      zoom?: string;
      includePolygons?: string;
      minPrice?: string;
      maxPrice?: string;
      minRate?: string;
      maxRate?: string;
      minAreaSqFt?: string;
      maxAreaSqFt?: string;
      facing?: string;
      minRoadWidthFt?: string;
      boundaryWall?: string;
      titleStatus?: string;
      landUseType?: string;
      excludeLandUse?: string;
      thandaper?: string;
      sellerType?: string;
      bhk?: string;
      furnishing?: string;
      carParking?: string;
      search?: string;
      sort?: string;
      limit?: string;
    };
  }>('/api/listings', async (request, reply) => {
    const q = request.query;

    let categoryEnum: PropertyCategory | undefined;
    if (q.category === 'LAND_PLOTS' || q.category === 'land') {
      categoryEnum = PropertyCategory.LAND_PLOTS;
    } else if (q.category === 'HOUSES_APARTMENTS' || q.category === 'homes') {
      categoryEnum = PropertyCategory.HOUSES_APARTMENTS;
    }

    // Spatial filtering via PostGIS
    let spatialIds: string[] | null = null;

    if (q.bbox) {
      const parts = q.bbox.split(',').map(Number);
      if (parts.length === 4 && parts.every((n) => Number.isFinite(n))) {
        const [minLng, minLat, maxLng, maxLat] = parts;
        const rows = await prisma.$queryRaw<{ id: string }[]>`
          SELECT "id" FROM "Listing"
          WHERE "status" = 'ACTIVE'
            AND "locationPoint" IS NOT NULL
            AND "locationPoint"::geometry && ST_MakeEnvelope(${minLng}, ${minLat}, ${maxLng}, ${maxLat}, 4326)
            AND ST_Intersects("locationPoint"::geometry, ST_MakeEnvelope(${minLng}, ${minLat}, ${maxLng}, ${maxLat}, 4326))
        `;
        spatialIds = rows.map((r) => r.id);
      }
    } else if (q.lat && q.lng) {
      const lat = Number(q.lat);
      const lng = Number(q.lng);
      const radiusMeters = Math.max(500, (Number(q.radiusKm) || 15) * 1000);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        const rows = await prisma.$queryRaw<{ id: string }[]>`
          SELECT "id" FROM "Listing"
          WHERE "status" = 'ACTIVE'
            AND "locationPoint" IS NOT NULL
            AND ST_DWithin("locationPoint", ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography, ${radiusMeters})
        `;
        spatialIds = rows.map((r) => r.id);
      }
    }

    if (spatialIds !== null && spatialIds.length === 0) {
      return { items: [], total: 0, medianRatePerSqFt: 0 };
    }

    const metaFilter: Prisma.PropertyMetadataWhereInput = {};
    if (q.priceType === 'SALE' || q.priceType === 'RENT') {
      metaFilter.priceType = q.priceType as PriceType;
    }
    if (q.minAreaSqFt || q.maxAreaSqFt) {
      metaFilter.areaSqFt = {};
      if (q.minAreaSqFt) metaFilter.areaSqFt.gte = Number(q.minAreaSqFt);
      if (q.maxAreaSqFt) metaFilter.areaSqFt.lte = Number(q.maxAreaSqFt);
    }
    if (q.minRate || q.maxRate) {
      metaFilter.pricePerSqFt = {};
      if (q.minRate) metaFilter.pricePerSqFt.gte = Number(q.minRate);
      if (q.maxRate) metaFilter.pricePerSqFt.lte = Number(q.maxRate);
    }
    if (q.facing) {
      metaFilter.facing = { in: q.facing.split(',').map((s) => s.trim()) };
    }
    if (q.minRoadWidthFt) {
      metaFilter.roadWidthFt = { gte: Number(q.minRoadWidthFt) };
    }
    if (q.boundaryWall === 'true') {
      metaFilter.boundaryWall = true;
    } else if (q.boundaryWall === 'false') {
      metaFilter.boundaryWall = false;
    }
    if (q.titleStatus) {
      metaFilter.titleStatus = { in: q.titleStatus.split(',').map((s) => s.trim()) };
    }
    if (q.landUseType) {
      metaFilter.landUseType = {
        in: q.landUseType.split(',').map((s) => s.trim()) as LandUseType[],
      };
    } else if (q.excludeLandUse) {
      const excluded = q.excludeLandUse.split(',').map((s) => s.trim()) as LandUseType[];
      metaFilter.OR = [
        { landUseType: { notIn: excluded } },
        { landUseType: null },
      ];
    }
    if (q.thandaper === 'YES') {
      metaFilter.thandaper = DocAvailability.YES;
    }
    if (q.bhk) {
      metaFilter.bhk = { in: q.bhk.split(',').map((s) => s.trim()) };
    }
    if (q.furnishing) {
      metaFilter.furnishing = { in: q.furnishing.split(',').map((s) => s.trim()) };
    }
    if (q.carParking === 'true') {
      metaFilter.carParking = true;
    }

    const where: Prisma.ListingWhereInput = {
      status: 'ACTIVE',
      ...(categoryEnum ? { category: categoryEnum } : {}),
      ...(spatialIds !== null ? { id: { in: spatialIds } } : {}),
      ...(Object.keys(metaFilter).length > 0 ? { propertyMeta: { is: metaFilter } } : {}),
    };

    if (q.minPrice || q.maxPrice) {
      where.price = {};
      if (q.minPrice) where.price.gte = Number(q.minPrice);
      if (q.maxPrice) where.price.lte = Number(q.maxPrice);
    }

    if (q.sellerType === 'INDIVIDUAL' || q.sellerType === 'BUSINESS') {
      where.seller = { userType: q.sellerType };
    }

    if (q.search?.trim()) {
      const term = q.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { locationName: { contains: term, mode: 'insensitive' } },
        { locality: { contains: term, mode: 'insensitive' } },
        { city: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
      ];
    }

    let orderBy: Prisma.ListingOrderByWithRelationInput[] = [
      { isFeatured: 'desc' },
      { createdAt: 'desc' },
    ];
    if (q.sort === 'price_asc') orderBy = [{ price: 'asc' }];
    else if (q.sort === 'price_desc') orderBy = [{ price: 'desc' }];
    else if (q.sort === 'rate_asc')
      orderBy = [{ propertyMeta: { pricePerSqFt: { sort: 'asc', nulls: 'last' } } }];
    else if (q.sort === 'rate_desc')
      orderBy = [{ propertyMeta: { pricePerSqFt: { sort: 'desc', nulls: 'last' } } }];
    else if (q.sort === 'area_desc')
      orderBy = [{ propertyMeta: { areaSqFt: { sort: 'desc', nulls: 'last' } } }];

    const includePolygons = q.includePolygons !== 'false';

    const listings = await prisma.listing.findMany({
      where,
      orderBy,
      take: Math.min(Number(q.limit) || 60, 100),
      include: {
        images: { orderBy: { order: 'asc' } },
        propertyMeta: true,
        purchaseOptions: true,
        seller: {
          include: { storeProfile: true },
        },
        _count: { select: { offers: true } },
      },
    });

    const rates = listings
      .map((l) => (l.propertyMeta?.pricePerSqFt ? Number(l.propertyMeta.pricePerSqFt) : 0))
      .filter((r) => r > 0)
      .sort((a, b) => a - b);

    const medianRatePerSqFt =
      rates.length > 0 ? Math.round(rates[Math.floor(rates.length / 2)]) : 0;

    return {
      items: listings.map((l) => serializeListing(l, includePolygons)),
      total: listings.length,
      medianRatePerSqFt,
    };
  });

  // ── GET /api/listings/:id ─────────────────────────────────────────────
  fastify.get<{ Params: { id: string } }>('/api/listings/:id', async (request, reply) => {
    const listing = await prisma.listing.findUnique({
      where: { id: request.params.id },
      include: {
        images: { orderBy: { order: 'asc' } },
        propertyMeta: true,
        purchaseOptions: true,
        seller: {
          include: { storeProfile: true },
        },
        offers: {
          orderBy: { amount: 'desc' },
          take: 5,
          include: {
            buyer: {
              select: { id: true, name: true, isPhoneVerified: true },
            },
            purchaseOption: {
              select: { id: true, title: true },
            },
          },
        },
      },
    });

    if (!listing) {
      return reply.status(404).send({ error: 'Listing not found' });
    }

    const base = serializeListing(listing, true);
    return {
      ...base,
      publicOffers: listing.offers.map((o) => ({
        id: o.id,
        buyerName: maskBuyerName(o.buyer.name),
        amount: Number(o.amount),
        isBinding: o.isBinding,
        status: o.status,
        verified: o.buyer.isPhoneVerified,
        purchaseOptionTitle: o.purchaseOption?.title ?? null,
        createdAt: o.createdAt,
      })),
    };
  });

  // ── POST /api/listings ────────────────────────────────────────────────
  fastify.post<{
    Body: {
      listingType?: ListingType;
      category: PropertyCategory;
      subcategory: string;
      title: string;
      description: string;
      price: number;
      negotiable?: boolean;
      locationName: string;
      locality?: string;
      city?: string;
      latitude: number;
      longitude: number;
      exchangeMethods?: string[];
      tags?: string[];
      images?: string[];
      purchaseOptions?: { title: string; price: number; isDefault?: boolean }[];
      propertyMeta: {
        priceType?: PriceType;
        securityDeposit?: number;
        carpetAreaSqFt?: number;
        builtUpAreaSqFt?: number;
        plotArea?: number;
        plotUnit?: string;
        bhk?: string;
        bathrooms?: number;
        furnishing?: string;
        floorNo?: number;
        totalFloors?: number;
        carParking?: boolean;
        dimensions?: string;
        facing?: string;
        boundaryWall?: boolean;
        roadWidthFt?: number;
        titleStatus?: string;
        bankApproved?: boolean;
        surveyNumber?: string;
        landUseType?: LandUseType;
        deedOrigin?: DeedOrigin;
        titleDeed?: DocAvailability;
        encumbranceCertificate?: DocAvailability;
        thandaper?: DocAvailability;
        digitalSketch?: DocAvailability;
        landTaxReceipt?: DocAvailability;
        possessionCertificate?: DocAvailability;
        boundaryPolygon?: [number, number][];
        mappedAreaSqFt?: number;
      };
    };
  }>('/api/listings', { preHandler: verifyToken }, async (request, reply) => {
    const body = request.body;
    if (!body?.title || !body?.price || !body?.category || !body?.locationName) {
      return reply.status(400).send({ error: 'Missing required listing fields' });
    }

    const sellerId = await resolveAuthenticatedUserId(request as AuthenticatedRequest);
    const meta = body.propertyMeta || {};

    const canonicalAreaSqFt =
      body.category === PropertyCategory.LAND_PLOTS
        ? convertAreaToSqFt(meta.plotArea, meta.plotUnit) ||
          (meta.mappedAreaSqFt ? Math.round(meta.mappedAreaSqFt) : null)
        : meta.builtUpAreaSqFt || meta.carpetAreaSqFt || null;

    const pricePerSqFt =
      canonicalAreaSqFt && canonicalAreaSqFt > 0
        ? Math.round(body.price / canonicalAreaSqFt)
        : null;

    // Fetch local peers for valuation benchmark
    const peers = await prisma.listing.findMany({
      where: {
        status: 'ACTIVE',
        category: body.category,
        ...(body.city ? { city: body.city } : {}),
        propertyMeta: {
          is: {
            priceType: meta.priceType || PriceType.SALE,
          },
        },
      },
      select: {
        propertyMeta: { select: { pricePerSqFt: true } },
      },
      take: 30,
    });

    const peerRates = peers
      .map((p) => (p.propertyMeta?.pricePerSqFt ? Number(p.propertyMeta.pricePerSqFt) : 0))
      .filter((r) => r > 0);

    const valuation = calculatePropertyValuation(body.price, canonicalAreaSqFt, peerRates);

    const created = await prisma.listing.create({
      data: {
        sellerId,
        listingType: body.listingType || ListingType.OFFERING,
        category: body.category,
        subcategory: body.subcategory || (body.category === 'LAND_PLOTS' ? 'Residential Plot' : 'Apartment'),
        title: body.title.trim(),
        description: body.description?.trim() || '',
        price: body.price,
        negotiable: body.negotiable ?? true,
        valuation: valuation.tier as ValuationTier,
        marketEstimateMin: valuation.marketEstimateMin || null,
        marketEstimateMax: valuation.marketEstimateMax || null,
        locationName: body.locationName,
        locality: body.locality || body.locationName.split(',')[0]?.trim(),
        city: body.city || body.locationName.split(',')[1]?.trim() || 'Bengaluru',
        latitude: body.latitude,
        longitude: body.longitude,
        exchangeMethods: body.exchangeMethods?.length
          ? body.exchangeMethods
          : meta.priceType === 'RENT'
          ? ['Direct Agreement']
          : ['Registration'],
        tags: body.tags || [],
        images: {
          create: (body.images?.length
            ? body.images
            : [
                body.category === PropertyCategory.LAND_PLOTS
                  ? 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80'
                  : 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1200&q=80',
              ]
          ).map((url, idx) => ({ url, order: idx, isCover: idx === 0 })),
        },
        purchaseOptions: {
          create: (body.purchaseOptions || []).map((opt, idx) => ({
            title: opt.title,
            price: opt.price,
            isDefault: opt.isDefault ?? idx === 0,
          })),
        },
        propertyMeta: {
          create: {
            priceType: meta.priceType || PriceType.SALE,
            securityDeposit: meta.securityDeposit ?? null,
            areaSqFt: canonicalAreaSqFt,
            carpetAreaSqFt: meta.carpetAreaSqFt ?? null,
            builtUpAreaSqFt: meta.builtUpAreaSqFt ?? null,
            plotArea: meta.plotArea ?? null,
            plotUnit: meta.plotUnit ?? null,
            pricePerSqFt,
            bhk: meta.bhk ?? null,
            bathrooms: meta.bathrooms ?? null,
            furnishing: meta.furnishing ?? null,
            floorNo: meta.floorNo ?? null,
            totalFloors: meta.totalFloors ?? null,
            carParking: meta.carParking ?? false,
            dimensions: meta.dimensions ?? null,
            facing: meta.facing ?? null,
            boundaryWall: meta.boundaryWall ?? false,
            roadWidthFt: meta.roadWidthFt ?? null,
            titleStatus: meta.titleStatus ?? null,
            bankApproved: meta.bankApproved ?? false,
            surveyNumber: meta.surveyNumber?.trim() || null,
            landUseType: meta.landUseType ?? null,
            deedOrigin: meta.deedOrigin ?? null,
            titleDeed: meta.titleDeed ?? DocAvailability.NOT_STATED,
            encumbranceCertificate: meta.encumbranceCertificate ?? DocAvailability.NOT_STATED,
            thandaper: meta.thandaper ?? DocAvailability.NOT_STATED,
            digitalSketch: meta.digitalSketch ?? DocAvailability.NOT_STATED,
            landTaxReceipt: meta.landTaxReceipt ?? DocAvailability.NOT_STATED,
            possessionCertificate: meta.possessionCertificate ?? DocAvailability.NOT_STATED,
            boundaryPolygon: meta.boundaryPolygon ?? undefined,
            mappedAreaSqFt: meta.mappedAreaSqFt ?? null,
          },
        },
      },
      include: {
        images: true,
        propertyMeta: true,
        purchaseOptions: true,
        seller: { include: { storeProfile: true } },
      },
    });

    await prisma.$executeRaw`
      UPDATE "Listing"
      SET "locationPoint" = ST_SetSRID(ST_MakePoint(${body.longitude}, ${body.latitude}), 4326)::geography
      WHERE "id" = ${created.id}
    `;

    if (meta.boundaryPolygon && meta.boundaryPolygon.length >= 3) {
      const geoJson = toGeoJsonPolygon(meta.boundaryPolygon);
      await prisma.$executeRaw`
        UPDATE "PropertyMetadata"
        SET "boundaryGeom" = ST_GeomFromGeoJSON(${geoJson})
        WHERE "listingId" = ${created.id}
      `;
    }

    return reply.status(201).send(serializeListing(created, true));
  });

  // ── POST /api/listings/:id/offers ─────────────────────────────────────
  fastify.post<{
    Params: { id: string };
    Body: {
      amount: number;
      purchaseOptionId?: string | null;
      isBinding?: boolean;
    };
  }>('/api/listings/:id/offers', { preHandler: verifyToken }, async (request, reply) => {
    const buyerId = await resolveAuthenticatedUserId(request as AuthenticatedRequest);
    const { amount, purchaseOptionId, isBinding } = request.body || {};

    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return reply.status(400).send({ error: 'Valid offer amount is required' });
    }

    const listing = await prisma.listing.findUnique({
      where: { id: request.params.id },
      include: { purchaseOptions: true },
    });

    if (!listing) {
      return reply.status(404).send({ error: 'Listing not found' });
    }

    const selectedOpt = purchaseOptionId
      ? listing.purchaseOptions.find((o) => o.id === purchaseOptionId)
      : null;

    if (purchaseOptionId && !selectedOpt) {
      return reply.status(400).send({ error: 'Invalid purchaseOptionId for this listing' });
    }

    const validation = validateOfferThreshold({
      amount,
      listingBasePrice: Number(listing.price),
      purchaseOptionPrice: selectedOpt ? Number(selectedOpt.price) : null,
    });

    if (!validation.isValid) {
      return reply.status(400).send({
        error: validation.errorMessage,
        minimumAcceptableOffer: validation.minimumAcceptableOffer,
      });
    }

    const offer = await prisma.offer.create({
      data: {
        listingId: listing.id,
        buyerId,
        purchaseOptionId: selectedOpt?.id ?? null,
        amount,
        isBinding: isBinding ?? true,
      },
      include: {
        buyer: { select: { id: true, name: true, isPhoneVerified: true } },
        purchaseOption: { select: { id: true, title: true } },
      },
    });

    return reply.status(201).send({
      id: offer.id,
      buyerName: maskBuyerName(offer.buyer.name),
      amount: Number(offer.amount),
      isBinding: offer.isBinding,
      status: offer.status,
      verified: offer.buyer.isPhoneVerified,
      purchaseOptionTitle: offer.purchaseOption?.title ?? null,
      createdAt: offer.createdAt,
    });
  });
}
