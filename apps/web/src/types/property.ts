export type PropertyCategory = 'LAND_PLOTS' | 'HOUSES_APARTMENTS';
export type PriceType = 'SALE' | 'RENT';
export type ValuationTier = 'GREAT_DEAL' | 'FAIR_PRICE' | 'OVERPRICED' | 'PENDING';
export type UserType = 'INDIVIDUAL' | 'BUSINESS';
export type LandUseType =
  | 'GARDEN_DRY_LAND'
  | 'PADDY_WETLAND'
  | 'CONVERTED'
  | 'COMMERCIAL'
  | 'OTHER';
export type DeedOrigin =
  | 'STANDALONE_DEED'
  | 'PATTAYAM_GOVT_ASSIGNMENT'
  | 'INHERITED'
  | 'OTHER';
export type DocAvailability = 'YES' | 'NO' | 'NOT_STATED';

export interface PropertyMeta {
  id: string;
  priceType: PriceType;
  securityDeposit?: number | null;
  areaSqFt?: number | null;
  carpetAreaSqFt?: number | null;
  builtUpAreaSqFt?: number | null;
  plotArea?: number | null;
  plotUnit?: string | null;
  pricePerSqFt?: number | null;
  bhk?: string | null;
  bathrooms?: number | null;
  furnishing?: string | null;
  floorNo?: number | null;
  totalFloors?: number | null;
  carParking?: boolean;
  dimensions?: string | null;
  facing?: string | null;
  boundaryWall?: boolean;
  roadWidthFt?: number | null;
  titleStatus?: string | null;
  bankApproved?: boolean;
  surveyNumber?: string | null;
  landUseType?: LandUseType | null;
  deedOrigin?: DeedOrigin | null;
  titleDeed?: DocAvailability;
  encumbranceCertificate?: DocAvailability;
  thandaper?: DocAvailability;
  digitalSketch?: DocAvailability;
  landTaxReceipt?: DocAvailability;
  possessionCertificate?: DocAvailability;
  boundaryPolygon?: [number, number][] | null;
  mappedAreaSqFt?: number | null;
}

export interface ListingImage {
  id: string;
  url: string;
  order: number;
  isCover: boolean;
}

export interface PurchaseOptionItem {
  id: string;
  title: string;
  price: number;
  isDefault: boolean;
}

export interface PublicOffer {
  id: string;
  buyerName: string;
  amount: number;
  isBinding: boolean;
  status: string;
  verified: boolean;
  purchaseOptionTitle?: string | null;
  createdAt: string;
}

export interface PropertyListing {
  id: string;
  listingType: 'OFFERING' | 'REQUESTING';
  category: PropertyCategory;
  subcategory: string;
  title: string;
  description: string;
  price: number;
  negotiable: boolean;
  valuation: ValuationTier;
  marketEstimateMin?: number | null;
  marketEstimateMax?: number | null;
  locationName: string;
  locality?: string | null;
  city?: string | null;
  latitude: number;
  longitude: number;
  exchangeMethods: string[];
  tags: string[];
  isFeatured: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
  images: ListingImage[];
  propertyMeta: PropertyMeta | null;
  purchaseOptions: PurchaseOptionItem[];
  offerCount?: number;
  publicOffers?: PublicOffer[];
  seller?: {
    id: string;
    name: string;
    userType: UserType;
    isPhoneVerified: boolean;
    isIdVerified: boolean;
    dealCount: number;
    avgRating: number;
    reviewCount: number;
    responseTimeMin: number;
    createdAt: string;
    storeProfile?: {
      id: string;
      storeName: string;
      isGstVerified: boolean;
      city: string;
    } | null;
  };
}

export interface ListingsResponse {
  items: PropertyListing[];
  total: number;
  medianRatePerSqFt: number;
}
