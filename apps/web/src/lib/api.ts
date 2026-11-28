import type { ListingsResponse, PropertyListing, PublicOffer } from '@/types/property';

export interface ListingsQueryParams {
  category?: 'LAND_PLOTS' | 'HOUSES_APARTMENTS';
  priceType?: 'SALE' | 'RENT';
  bbox?: string;
  zoom?: number;
  includePolygons?: boolean;
  minPrice?: number;
  maxPrice?: number;
  minRate?: number;
  maxRate?: number;
  minAreaSqFt?: number;
  maxAreaSqFt?: number;
  facing?: string;
  minRoadWidthFt?: number;
  boundaryWall?: boolean;
  titleStatus?: string;
  landUseType?: string;
  excludeLandUse?: string;
  thandaper?: 'YES';
  sellerType?: 'INDIVIDUAL' | 'BUSINESS';
  bhk?: string;
  furnishing?: string;
  carParking?: boolean;
  search?: string;
  sort?: string;
  limit?: number;
}

function buildQuery(params: ListingsQueryParams): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      sp.set(k, String(v));
    }
  });
  return sp.toString();
}

export async function fetchListings(params: ListingsQueryParams): Promise<ListingsResponse> {
  const qs = buildQuery(params);
  const res = await fetch(`/api/listings${qs ? `?${qs}` : ''}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch listings (${res.status})`);
  }
  return res.json();
}

export async function fetchListingById(id: string): Promise<PropertyListing> {
  const res = await fetch(`/api/listings/${encodeURIComponent(id)}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch listing (${res.status})`);
  }
  return res.json();
}

export async function uploadImageDataUrl(dataUrl: string, filename?: string): Promise<string> {
  const res = await fetch('/api/uploads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dataUrl, filename }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Image upload failed');
  }
  const data = await res.json();
  return data.url;
}

export async function createListing(payload: Record<string, unknown>): Promise<PropertyListing> {
  const res = await fetch('/api/listings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to publish listing');
  }
  return res.json();
}

export async function submitOffer(
  listingId: string,
  payload: { amount: number; purchaseOptionId?: string | null; isBinding?: boolean }
): Promise<PublicOffer> {
  const res = await fetch(`/api/listings/${encodeURIComponent(listingId)}/offers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-dev-user-id': 'dev-buyer-1',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to submit offer');
  }
  return res.json();
}

export async function startOrGetConversation(listingId: string) {
  const res = await fetch('/api/conversations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-dev-user-id': 'dev-buyer-1',
    },
    body: JSON.stringify({ listingId }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to open chat');
  }
  return res.json();
}

export async function sendChatMessage(conversationId: string, body: string) {
  const res = await fetch(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-dev-user-id': 'dev-buyer-1',
    },
    body: JSON.stringify({ body }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to send message');
  }
  return res.json();
}

export async function revealConversationPhone(conversationId: string) {
  const res = await fetch(`/api/conversations/${encodeURIComponent(conversationId)}/reveal-phone`, {
    method: 'PATCH',
    headers: {
      'x-dev-user-id': 'dev-developer-1',
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to reveal phone');
  }
  return res.json();
}

export async function fetchFavorites(): Promise<{ listingIds: string[]; items: PropertyListing[] }> {
  const res = await fetch('/api/favorites', {
    headers: { 'x-dev-user-id': 'dev-buyer-1' },
  });
  if (!res.ok) {
    throw new Error('Failed to load favorites');
  }
  return res.json();
}

export async function toggleFavorite(
  listingId: string
): Promise<{ listingId: string; isFavorited: boolean }> {
  const res = await fetch(`/api/favorites/${encodeURIComponent(listingId)}/toggle`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-dev-user-id': 'dev-buyer-1',
    },
    body: '{}',
  });
  if (!res.ok) {
    throw new Error('Failed to update favorite');
  }
  return res.json();
}
