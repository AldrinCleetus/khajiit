import 'dotenv/config';
import {
  PrismaClient,
  PropertyCategory,
  PriceType,
  ValuationTier,
  UserType,
  ListingType,
  LandUseType,
  DeedOrigin,
  DocAvailability,
} from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

function toGeoJsonPolygon(coords: [number, number][]) {
  // coords are [lat, lng]; GeoJSON requires [lng, lat] and closed ring
  const ring = coords.map(([lat, lng]) => [lng, lat]);
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    ring.push([...first]);
  }
  return JSON.stringify({
    type: 'Polygon',
    coordinates: [ring],
  });
}

async function main() {
  console.log('Seeding Khajiit Real Estate database...');

  // Clean existing data in dependency order
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.offer.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.review.deleteMany();
  await prisma.purchaseOption.deleteMany();
  await prisma.listingImage.deleteMany();
  await prisma.propertyMetadata.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.storeProfile.deleteMany();
  await prisma.user.deleteMany();

  // ── Users ────────────────────────────────────────────────────────────
  const owner = await prisma.user.create({
    data: {
      id: 'dev-owner-1',
      firebaseUid: 'firebase-dev-owner-1',
      phoneNumber: '+919845011111',
      email: 'ananya.menon@example.com',
      name: 'Ananya Menon',
      userType: UserType.INDIVIDUAL,
      isPhoneVerified: true,
      isIdVerified: true,
      dealCount: 4,
      avgRating: 4.9,
      reviewCount: 6,
      responseTimeMin: 12,
    },
  });

  const developer = await prisma.user.create({
    data: {
      id: 'dev-developer-1',
      firebaseUid: 'firebase-dev-developer-1',
      phoneNumber: '+919845022222',
      email: 'sales@acregreen.in',
      name: 'Rohan Sharma',
      userType: UserType.BUSINESS,
      isPhoneVerified: true,
      isIdVerified: true,
      dealCount: 38,
      avgRating: 4.8,
      reviewCount: 142,
      responseTimeMin: 5,
      storeProfile: {
        create: {
          storeName: 'AcreGreen Realty LLP',
          gstin: '29AABCA1234F1Z5',
          isGstVerified: true,
          shopAddress: '100 Feet Road, Indiranagar',
          landmark: 'Near Metro Station',
          city: 'Bengaluru',
          pincode: '560038',
          latitude: 12.9784,
          longitude: 77.6408,
          operatingHours: { mon_sat: '09:30-19:30', sun: '10:00-17:00' },
          policies: { directSale: true, zeroBrokerage: true, siteVisitIncluded: true },
        },
      },
    },
  });

  const buyer = await prisma.user.create({
    data: {
      id: 'dev-buyer-1',
      firebaseUid: 'firebase-dev-buyer-1',
      phoneNumber: '+919845033333',
      email: 'karthik.n@example.com',
      name: 'Karthik Nair',
      userType: UserType.INDIVIDUAL,
      isPhoneVerified: true,
      isIdVerified: true,
      dealCount: 2,
      avgRating: 4.7,
      reviewCount: 3,
      responseTimeMin: 20,
    },
  });

  // ── Land & Plots Listings ────────────────────────────────────────────
  const landSeed = [
    {
      id: 'plot-1',
      sellerId: developer.id,
      subcategory: 'Residential Plot',
      title: '2,400 sq.ft Premium East-Facing Residential Plot in Devanahalli',
      description:
        'Prime residential plot in the North Bangalore airport corridor, 15 mins from KIA. 40x60 dimensions, East facing, A-Khata with up-to-date EC, 40ft asphalt road frontage, and SBI/HDFC pre-approval.',
      price: 12500000,
      valuation: ValuationTier.GREAT_DEAL,
      marketEstimateMin: 13000000,
      marketEstimateMax: 14500000,
      locationName: 'Devanahalli, Bengaluru',
      locality: 'Devanahalli',
      city: 'Bengaluru',
      latitude: 13.2438,
      longitude: 77.7126,
      isFeatured: true,
      tags: ['a-khata', 'airport-corridor', 'east-facing'],
      images: [
        'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
      ],
      meta: {
        areaSqFt: 2400,
        plotArea: 2400,
        plotUnit: 'Sq. Ft.',
        pricePerSqFt: 5208,
        dimensions: '40 x 60 ft',
        facing: 'East',
        boundaryWall: true,
        roadWidthFt: 40,
        titleStatus: 'A-Khata',
        bankApproved: true,
        surveyNumber: '142/3A',
        landUseType: LandUseType.CONVERTED,
        deedOrigin: DeedOrigin.STANDALONE_DEED,
        titleDeed: DocAvailability.YES,
        encumbranceCertificate: DocAvailability.YES,
        thandaper: DocAvailability.NOT_STATED,
        digitalSketch: DocAvailability.YES,
        landTaxReceipt: DocAvailability.YES,
        possessionCertificate: DocAvailability.NOT_STATED,
        polygon: [
          [13.2443, 77.7120],
          [13.2443, 77.7132],
          [13.2433, 77.7132],
          [13.2433, 77.7120],
        ] as [number, number][],
      },
      options: [
        { title: 'Outright Land Purchase', price: 12500000, isDefault: true },
        { title: 'Plot + Custom Villa Construction Package', price: 18500000, isDefault: false },
      ],
    },
    {
      id: 'plot-2',
      sellerId: owner.id,
      subcategory: 'Residential Plot',
      title: '10 Cent Corner Plot near Infopark Phase 2, Kakkanad',
      description:
        'High-elevation square dry land just 2.5 km from Infopark Phase 2. Direct owner sale with clear 30-year EC, compound wall on three sides, and 24ft tarred panchayat road.',
      price: 8500000,
      valuation: ValuationTier.GREAT_DEAL,
      marketEstimateMin: 9000000,
      marketEstimateMax: 10200000,
      locationName: 'Kakkanad, Kochi',
      locality: 'Kakkanad',
      city: 'Kochi',
      latitude: 10.0159,
      longitude: 76.3645,
      isFeatured: true,
      tags: ['infopark', 'kochi', 'direct-owner'],
      images: [
        'https://images.unsplash.com/photo-1523741543316-beb7fc7023d8?auto=format&fit=crop&w=1200&q=80',
      ],
      meta: {
        areaSqFt: 4356,
        plotArea: 10,
        plotUnit: 'Cent',
        pricePerSqFt: 1951,
        dimensions: '66 x 66 ft',
        facing: 'North-East',
        boundaryWall: true,
        roadWidthFt: 24,
        titleStatus: 'Clear Title',
        bankApproved: true,
        surveyNumber: '312/4-2',
        landUseType: LandUseType.GARDEN_DRY_LAND,
        deedOrigin: DeedOrigin.STANDALONE_DEED,
        titleDeed: DocAvailability.YES,
        encumbranceCertificate: DocAvailability.YES,
        thandaper: DocAvailability.YES,
        digitalSketch: DocAvailability.YES,
        landTaxReceipt: DocAvailability.YES,
        possessionCertificate: DocAvailability.YES,
        polygon: [
          [10.0163, 76.3641],
          [10.0163, 76.3649],
          [10.0155, 76.3649],
          [10.0155, 76.3641],
        ] as [number, number][],
      },
      options: [],
    },
    {
      id: 'plot-3',
      sellerId: developer.id,
      subcategory: 'Gated Community Plot',
      title: '1,500 sq.ft RERA & BMRDA Approved Plot on Sarjapur Road',
      description:
        'Ready-for-registration villa plot inside a 28-acre gated layout off Sarjapur-Attibele Road. Underground cabling, STP, clubhouse, and 30ft concrete internal roads.',
      price: 7800000,
      valuation: ValuationTier.FAIR_PRICE,
      marketEstimateMin: 7500000,
      marketEstimateMax: 8400000,
      locationName: 'Sarjapur Road, Bengaluru',
      locality: 'Sarjapur Road',
      city: 'Bengaluru',
      latitude: 12.8632,
      longitude: 77.7812,
      isFeatured: false,
      tags: ['rera-approved', 'gated-layout', 'sarjapur'],
      images: [
        'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80',
      ],
      meta: {
        areaSqFt: 1500,
        plotArea: 1500,
        plotUnit: 'Sq. Ft.',
        pricePerSqFt: 5200,
        dimensions: '30 x 50 ft',
        facing: 'North',
        boundaryWall: true,
        roadWidthFt: 30,
        titleStatus: 'RERA Approved',
        bankApproved: true,
        surveyNumber: '88/2B',
        landUseType: LandUseType.CONVERTED,
        deedOrigin: DeedOrigin.STANDALONE_DEED,
        titleDeed: DocAvailability.YES,
        encumbranceCertificate: DocAvailability.YES,
        thandaper: DocAvailability.NOT_STATED,
        digitalSketch: DocAvailability.YES,
        landTaxReceipt: DocAvailability.YES,
        possessionCertificate: DocAvailability.YES,
        polygon: [
          [12.8636, 77.7808],
          [12.8636, 77.7816],
          [12.8628, 77.7816],
          [12.8628, 77.7808],
        ] as [number, number][],
      },
      options: [],
    },
    {
      id: 'plot-4',
      sellerId: owner.id,
      subcategory: 'Residential Plot',
      title: '1,200 sq.ft BBMP A-Khata Plot in Yelahanka New Town',
      description:
        'Single-owner residential site in an established neighborhood near Yelahanka Mother Dairy circle. Surrounded by independent homes, Cauvery water line ready.',
      price: 9600000,
      valuation: ValuationTier.FAIR_PRICE,
      marketEstimateMin: 9200000,
      marketEstimateMax: 10200000,
      locationName: 'Yelahanka, Bengaluru',
      locality: 'Yelahanka',
      city: 'Bengaluru',
      latitude: 13.1007,
      longitude: 77.5963,
      isFeatured: false,
      tags: ['bbmp', 'yelahanka', 'direct-owner'],
      images: [
        'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80',
      ],
      meta: {
        areaSqFt: 1200,
        plotArea: 1200,
        plotUnit: 'Sq. Ft.',
        pricePerSqFt: 8000,
        dimensions: '30 x 40 ft',
        facing: 'West',
        boundaryWall: false,
        roadWidthFt: 30,
        titleStatus: 'A-Khata',
        bankApproved: true,
        surveyNumber: '45/1',
        landUseType: LandUseType.GARDEN_DRY_LAND,
        deedOrigin: DeedOrigin.INHERITED,
        titleDeed: DocAvailability.YES,
        encumbranceCertificate: DocAvailability.YES,
        thandaper: DocAvailability.NOT_STATED,
        digitalSketch: DocAvailability.NO,
        landTaxReceipt: DocAvailability.YES,
        possessionCertificate: DocAvailability.NOT_STATED,
        polygon: [
          [13.1010, 77.5960],
          [13.1010, 77.5966],
          [13.1004, 77.5966],
          [13.1004, 77.5960],
        ] as [number, number][],
      },
      options: [],
    },
    {
      id: 'plot-5',
      sellerId: owner.id,
      subcategory: 'Agricultural / Farmhouse Land',
      title: '0.5 Acre Fertile Farmhouse Plot off Kanakapura Road',
      description:
        'Lush green half-acre parcel with 25 mature coconut trees, borewell with 2-inch water yield, chain-link fencing, and 20ft mud-to-tar approach road.',
      price: 6800000,
      valuation: ValuationTier.GREAT_DEAL,
      marketEstimateMin: 7200000,
      marketEstimateMax: 8500000,
      locationName: 'Kanakapura Road, Bengaluru',
      locality: 'Kanakapura Road',
      city: 'Bengaluru',
      latitude: 12.7965,
      longitude: 77.5082,
      isFeatured: false,
      tags: ['farmhouse', 'acre', 'kanakapura'],
      images: [
        'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=80',
      ],
      meta: {
        areaSqFt: 21780,
        plotArea: 0.5,
        plotUnit: 'Acre',
        pricePerSqFt: 312,
        dimensions: '110 x 198 ft',
        facing: 'South-East',
        boundaryWall: false,
        roadWidthFt: 20,
        titleStatus: 'Clear Title',
        bankApproved: false,
        surveyNumber: '209/7',
        landUseType: LandUseType.GARDEN_DRY_LAND,
        deedOrigin: DeedOrigin.PATTAYAM_GOVT_ASSIGNMENT,
        titleDeed: DocAvailability.YES,
        encumbranceCertificate: DocAvailability.NO,
        thandaper: DocAvailability.NOT_STATED,
        digitalSketch: DocAvailability.NOT_STATED,
        landTaxReceipt: DocAvailability.YES,
        possessionCertificate: DocAvailability.NO,
        polygon: [
          [12.7972, 77.5074],
          [12.7972, 77.5090],
          [12.7958, 77.5090],
          [12.7958, 77.5074],
        ] as [number, number][],
      },
      options: [],
    },
    {
      id: 'plot-6',
      sellerId: developer.id,
      subcategory: 'Residential Plot',
      title: '1,800 sq.ft Corner Villa Plot in Whitefield Extension',
      description:
        'Corner dual-road residential plot near Hope Farm junction. Ready for immediate house construction with underground power and BESCOM transformer installed.',
      price: 16200000,
      valuation: ValuationTier.OVERPRICED,
      marketEstimateMin: 13500000,
      marketEstimateMax: 15000000,
      locationName: 'Whitefield, Bengaluru',
      locality: 'Whitefield',
      city: 'Bengaluru',
      latitude: 12.9815,
      longitude: 77.7518,
      isFeatured: false,
      tags: ['whitefield', 'corner-plot'],
      images: [
        'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
      ],
      meta: {
        areaSqFt: 1800,
        plotArea: 1800,
        plotUnit: 'Sq. Ft.',
        pricePerSqFt: 9000,
        dimensions: '30 x 60 ft',
        facing: 'East',
        boundaryWall: true,
        roadWidthFt: 40,
        titleStatus: 'DTCP Approved',
        bankApproved: true,
        surveyNumber: '67/1A',
        landUseType: LandUseType.COMMERCIAL,
        deedOrigin: DeedOrigin.STANDALONE_DEED,
        titleDeed: DocAvailability.YES,
        encumbranceCertificate: DocAvailability.YES,
        thandaper: DocAvailability.NOT_STATED,
        digitalSketch: DocAvailability.YES,
        landTaxReceipt: DocAvailability.YES,
        possessionCertificate: DocAvailability.YES,
        polygon: [
          [12.9819, 77.7513],
          [12.9819, 77.7523],
          [12.9811, 77.7523],
          [12.9811, 77.7513],
        ] as [number, number][],
      },
      options: [],
    },
    {
      id: 'plot-7',
      sellerId: owner.id,
      subcategory: 'Agricultural / Wetland Parcel',
      title: '18 Cent Low-Lying Paddy / Wetland Plot in Varthur Belt',
      description:
        'Inherited paddy parcel near Varthur lake road. Buyer must verify local wetland / conversion restrictions independently before any agreement.',
      price: 5400000,
      valuation: ValuationTier.FAIR_PRICE,
      marketEstimateMin: 5000000,
      marketEstimateMax: 6000000,
      locationName: 'Varthur, Bengaluru',
      locality: 'Varthur',
      city: 'Bengaluru',
      latitude: 12.9412,
      longitude: 77.7425,
      isFeatured: false,
      tags: ['paddy', 'wetland', 'varthur'],
      images: [
        'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
      ],
      meta: {
        areaSqFt: 7841,
        plotArea: 18,
        plotUnit: 'Cent',
        pricePerSqFt: 689,
        dimensions: '80 x 98 ft',
        facing: 'North',
        boundaryWall: false,
        roadWidthFt: 15,
        titleStatus: 'Clear Title',
        bankApproved: false,
        surveyNumber: '119/5',
        landUseType: LandUseType.PADDY_WETLAND,
        deedOrigin: DeedOrigin.INHERITED,
        titleDeed: DocAvailability.YES,
        encumbranceCertificate: DocAvailability.NOT_STATED,
        thandaper: DocAvailability.YES,
        digitalSketch: DocAvailability.NO,
        landTaxReceipt: DocAvailability.YES,
        possessionCertificate: DocAvailability.NOT_STATED,
        polygon: [
          [12.9417, 77.7420],
          [12.9417, 77.7430],
          [12.9407, 77.7430],
          [12.9407, 77.7420],
        ] as [number, number][],
      },
      options: [],
    },
  ];

  for (const item of landSeed) {
    const created = await prisma.listing.create({
      data: {
        id: item.id,
        sellerId: item.sellerId,
        listingType: ListingType.OFFERING,
        category: PropertyCategory.LAND_PLOTS,
        subcategory: item.subcategory,
        title: item.title,
        description: item.description,
        price: item.price,
        negotiable: true,
        valuation: item.valuation,
        marketEstimateMin: item.marketEstimateMin,
        marketEstimateMax: item.marketEstimateMax,
        locationName: item.locationName,
        locality: item.locality,
        city: item.city,
        latitude: item.latitude,
        longitude: item.longitude,
        exchangeMethods: ['Registration', 'In-Person Inspection'],
        tags: item.tags,
        isFeatured: item.isFeatured,
        images: {
          create: item.images.map((url, idx) => ({ url, order: idx, isCover: idx === 0 })),
        },
        purchaseOptions: {
          create: item.options.map((opt) => ({
            title: opt.title,
            price: opt.price,
            isDefault: opt.isDefault,
          })),
        },
        propertyMeta: {
          create: {
            priceType: PriceType.SALE,
            areaSqFt: item.meta.areaSqFt,
            plotArea: item.meta.plotArea,
            plotUnit: item.meta.plotUnit,
            pricePerSqFt: item.meta.pricePerSqFt,
            dimensions: item.meta.dimensions,
            facing: item.meta.facing,
            boundaryWall: item.meta.boundaryWall,
            roadWidthFt: item.meta.roadWidthFt,
            titleStatus: item.meta.titleStatus,
            bankApproved: item.meta.bankApproved,
            surveyNumber: item.meta.surveyNumber,
            landUseType: item.meta.landUseType,
            deedOrigin: item.meta.deedOrigin,
            titleDeed: item.meta.titleDeed,
            encumbranceCertificate: item.meta.encumbranceCertificate,
            thandaper: item.meta.thandaper,
            digitalSketch: item.meta.digitalSketch,
            landTaxReceipt: item.meta.landTaxReceipt,
            possessionCertificate: item.meta.possessionCertificate,
            boundaryPolygon: item.meta.polygon,
            mappedAreaSqFt: item.meta.areaSqFt,
          },
        },
      },
    });

    const geoJson = toGeoJsonPolygon(item.meta.polygon);
    await prisma.$executeRaw`
      UPDATE "Listing"
      SET "locationPoint" = ST_SetSRID(ST_MakePoint(${item.longitude}, ${item.latitude}), 4326)::geography
      WHERE "id" = ${created.id}
    `;
    await prisma.$executeRaw`
      UPDATE "PropertyMetadata"
      SET "boundaryGeom" = ST_GeomFromGeoJSON(${geoJson})
      WHERE "listingId" = ${created.id}
    `;
  }

  // ── Houses & Apartments Listings (Sale & Rent) ───────────────────────
  const homeSeed = [
    {
      id: 'home-1',
      sellerId: owner.id,
      subcategory: 'Apartment',
      title: '3 BHK Luxury Apartment with Terrace Garden in Indiranagar',
      description:
        'East-facing 3 BHK on the 4th floor with 1,850 sq.ft built-up area and private terrace garden. Italian marble flooring, 100% power backup, and 2 covered car parks.',
      price: 24500000,
      valuation: ValuationTier.FAIR_PRICE,
      marketEstimateMin: 23500000,
      marketEstimateMax: 26200000,
      locationName: 'Indiranagar, Bengaluru',
      locality: 'Indiranagar',
      city: 'Bengaluru',
      latitude: 12.9784,
      longitude: 77.6408,
      isFeatured: true,
      tags: ['3bhk', 'terrace', 'indiranagar'],
      images: [
        'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1200&q=80',
      ],
      meta: {
        priceType: PriceType.SALE,
        areaSqFt: 1850,
        carpetAreaSqFt: 1480,
        builtUpAreaSqFt: 1850,
        pricePerSqFt: 13243,
        bhk: '3',
        bathrooms: 3,
        furnishing: 'Semi-Furnished',
        floorNo: 4,
        totalFloors: 6,
        carParking: true,
        facing: 'East',
        titleStatus: 'A-Khata',
        bankApproved: true,
      },
    },
    {
      id: 'home-2',
      sellerId: developer.id,
      subcategory: 'Independent Villa',
      title: '4 BHK Corner Independent Villa in HSR Layout Sector 2',
      description:
        'Brand-new 4 BHK duplex villa built on a 30x50 A-Khata plot with private lift provision, home office, solar water heating, and 2-car stilt parking.',
      price: 34000000,
      valuation: ValuationTier.GREAT_DEAL,
      marketEstimateMin: 35500000,
      marketEstimateMax: 39000000,
      locationName: 'HSR Layout, Bengaluru',
      locality: 'HSR Layout',
      city: 'Bengaluru',
      latitude: 12.9121,
      longitude: 77.6446,
      isFeatured: true,
      tags: ['villa', '4bhk', 'hsr'],
      images: [
        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
      ],
      meta: {
        priceType: PriceType.SALE,
        areaSqFt: 2950,
        carpetAreaSqFt: 2400,
        builtUpAreaSqFt: 2950,
        pricePerSqFt: 11525,
        bhk: '4',
        bathrooms: 4,
        furnishing: 'Semi-Furnished',
        floorNo: 0,
        totalFloors: 3,
        carParking: true,
        facing: 'North',
        titleStatus: 'A-Khata',
        bankApproved: true,
      },
    },
    {
      id: 'home-3',
      sellerId: owner.id,
      subcategory: 'Apartment',
      title: '2 BHK Bright Corner Flat for Sale near Koramangala 4th Block',
      description:
        'Well-ventilated 2 BHK apartment in a boutique 24-unit gated block. Walkable to Sony Signal, recently renovated modular kitchen, zero litigation.',
      price: 11800000,
      valuation: ValuationTier.GREAT_DEAL,
      marketEstimateMin: 12400000,
      marketEstimateMax: 13600000,
      locationName: 'Koramangala, Bengaluru',
      locality: 'Koramangala',
      city: 'Bengaluru',
      latitude: 12.9352,
      longitude: 77.6245,
      isFeatured: false,
      tags: ['2bhk', 'koramangala', 'direct-owner'],
      images: [
        'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
      ],
      meta: {
        priceType: PriceType.SALE,
        areaSqFt: 1220,
        carpetAreaSqFt: 980,
        builtUpAreaSqFt: 1220,
        pricePerSqFt: 9672,
        bhk: '2',
        bathrooms: 2,
        furnishing: 'Furnished',
        floorNo: 3,
        totalFloors: 5,
        carParking: true,
        facing: 'East',
        titleStatus: 'A-Khata',
        bankApproved: true,
      },
    },
    {
      id: 'home-4',
      sellerId: owner.id,
      subcategory: 'Apartment',
      title: '2 BHK Gated Community Flat for Rent in Whitefield (Zero Brokerage)',
      description:
        'Well-maintained 2 BHK near ITPL. Fully furnished with modular kitchen, AC in master bedroom, washing machine, fridge, and covered car parking. Direct owner.',
      price: 38000,
      valuation: ValuationTier.FAIR_PRICE,
      marketEstimateMin: 36000,
      marketEstimateMax: 43000,
      locationName: 'Whitefield, Bengaluru',
      locality: 'Whitefield',
      city: 'Bengaluru',
      latitude: 12.9698,
      longitude: 77.7499,
      isFeatured: true,
      tags: ['rent', 'zero-brokerage', 'whitefield'],
      images: [
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
      ],
      meta: {
        priceType: PriceType.RENT,
        securityDeposit: 150000,
        areaSqFt: 1200,
        carpetAreaSqFt: 960,
        builtUpAreaSqFt: 1200,
        pricePerSqFt: 32,
        bhk: '2',
        bathrooms: 2,
        furnishing: 'Furnished',
        floorNo: 5,
        totalFloors: 14,
        carParking: true,
        facing: 'North-East',
        titleStatus: 'Clear Title',
        bankApproved: false,
      },
    },
    {
      id: 'home-5',
      sellerId: owner.id,
      subcategory: 'Apartment',
      title: '3 BHK Waterfront Apartment for Rent in Marine Drive, Kochi',
      description:
        'Spacious 3 BHK overlooking backwaters with panoramic balcony, 24/7 security, gym, and covered parking. Ideal for families and senior executives.',
      price: 45000,
      valuation: ValuationTier.GREAT_DEAL,
      marketEstimateMin: 48000,
      marketEstimateMax: 56000,
      locationName: 'Marine Drive, Kochi',
      locality: 'Marine Drive',
      city: 'Kochi',
      latitude: 9.9816,
      longitude: 76.2747,
      isFeatured: false,
      tags: ['rent', 'kochi', '3bhk'],
      images: [
        'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80',
      ],
      meta: {
        priceType: PriceType.RENT,
        securityDeposit: 180000,
        areaSqFt: 1750,
        carpetAreaSqFt: 1410,
        builtUpAreaSqFt: 1750,
        pricePerSqFt: 26,
        bhk: '3',
        bathrooms: 3,
        furnishing: 'Semi-Furnished',
        floorNo: 11,
        totalFloors: 18,
        carParking: true,
        facing: 'West',
        titleStatus: 'Clear Title',
        bankApproved: false,
      },
    },
  ];

  for (const item of homeSeed) {
    const created = await prisma.listing.create({
      data: {
        id: item.id,
        sellerId: item.sellerId,
        listingType: ListingType.OFFERING,
        category: PropertyCategory.HOUSES_APARTMENTS,
        subcategory: item.subcategory,
        title: item.title,
        description: item.description,
        price: item.price,
        negotiable: true,
        valuation: item.valuation,
        marketEstimateMin: item.marketEstimateMin,
        marketEstimateMax: item.marketEstimateMax,
        locationName: item.locationName,
        locality: item.locality,
        city: item.city,
        latitude: item.latitude,
        longitude: item.longitude,
        exchangeMethods:
          item.meta.priceType === PriceType.RENT ? ['Direct Agreement'] : ['Registration'],
        tags: item.tags,
        isFeatured: item.isFeatured,
        images: {
          create: item.images.map((url, idx) => ({ url, order: idx, isCover: idx === 0 })),
        },
        propertyMeta: {
          create: {
            priceType: item.meta.priceType,
            securityDeposit: item.meta.securityDeposit,
            areaSqFt: item.meta.areaSqFt,
            carpetAreaSqFt: item.meta.carpetAreaSqFt,
            builtUpAreaSqFt: item.meta.builtUpAreaSqFt,
            pricePerSqFt: item.meta.pricePerSqFt,
            bhk: item.meta.bhk,
            bathrooms: item.meta.bathrooms,
            furnishing: item.meta.furnishing,
            floorNo: item.meta.floorNo,
            totalFloors: item.meta.totalFloors,
            carParking: item.meta.carParking,
            facing: item.meta.facing,
            titleStatus: item.meta.titleStatus,
            bankApproved: item.meta.bankApproved,
          },
        },
      },
    });

    await prisma.$executeRaw`
      UPDATE "Listing"
      SET "locationPoint" = ST_SetSRID(ST_MakePoint(${item.longitude}, ${item.latitude}), 4326)::geography
      WHERE "id" = ${created.id}
    `;
  }

  // ── Seed Sample Offers & Conversation ────────────────────────────────
  await prisma.offer.createMany({
    data: [
      {
        listingId: 'plot-1',
        buyerId: buyer.id,
        amount: 12200000,
        isBinding: true,
        status: 'PENDING',
      },
      {
        listingId: 'plot-2',
        buyerId: buyer.id,
        amount: 8200000,
        isBinding: true,
        status: 'PENDING',
      },
    ],
  });

  const convo = await prisma.conversation.create({
    data: {
      listingId: 'plot-1',
      buyerId: buyer.id,
      sellerId: developer.id,
      phoneRevealed: false,
    },
  });

  await prisma.message.create({
    data: {
      conversationId: convo.id,
      senderId: buyer.id,
      body: 'Hi Rohan, is the A-Khata and 30-year EC available to review during a site visit this Saturday?',
    },
  });

  console.log('Seed completed: 7 Land & Plots listings, 5 Houses & Apartments listings.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
