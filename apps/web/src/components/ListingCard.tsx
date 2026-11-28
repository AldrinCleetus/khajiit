import { Link } from '@tanstack/react-router';
import { ValuationBadge } from './ValuationBadge';
import { usePreferences } from '../hooks/usePreferences';
import { useFavorites } from '../hooks/useFavorites';
import { PlotSatelliteThumbnail } from './land/PlotSatelliteThumbnail';
import { MapPin, ShieldCheck, Building2, Star, CheckCircle2, Heart, FileText, User } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { PropertyListing } from '@/types/property';

interface ListingCardProps {
  listing: PropertyListing;
  isActive?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  compact?: boolean;
}

function timeAgo(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));

  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return months < 12 ? `${months}mo ago` : `${Math.floor(months / 12)}y ago`;
}

function formatPropertyMicroSpecs(listing: PropertyListing): string {
  const m = listing.propertyMeta;
  if (!m) return listing.subcategory;

  if (listing.category === 'LAND_PLOTS') {
    const parts: string[] = [];
    if (m.plotArea && m.plotUnit) {
      parts.push(`${m.plotArea.toLocaleString('en-IN')} ${m.plotUnit}`);
    } else if (m.areaSqFt) {
      parts.push(`${m.areaSqFt.toLocaleString('en-IN')} sq.ft`);
    }
    if (m.facing) parts.push(`${m.facing} Facing`);
    if (m.roadWidthFt) parts.push(`${m.roadWidthFt}ft Road`);
    return parts.join(' • ') || listing.subcategory;
  }

  const parts: string[] = [];
  if (m.bhk) parts.push(`${m.bhk} BHK`);
  if (m.areaSqFt) parts.push(`${m.areaSqFt.toLocaleString('en-IN')} sq.ft`);
  if (m.furnishing) parts.push(m.furnishing);
  return parts.join(' • ') || listing.subcategory;
}

function formatRateSubtext(listing: PropertyListing): string | null {
  const m = listing.propertyMeta;
  if (!m) return null;
  if (m.priceType === 'RENT') return '/ mo';
  if (m.pricePerSqFt && m.pricePerSqFt > 0) {
    if (listing.category === 'LAND_PLOTS' && m.plotUnit === 'Cent') {
      const perCent = Math.round(m.pricePerSqFt * 435.6);
      return `₹${(perCent / 100000).toFixed(1)}L / Cent`;
    }
    return `₹${m.pricePerSqFt.toLocaleString('en-IN')} / sq.ft`;
  }
  return null;
}

export function ListingCard({
  listing,
  isActive = false,
  onMouseEnter,
  onMouseLeave,
  compact = false,
}: ListingCardProps) {
  const { formatPrice } = usePreferences();
  const { isFavorited, toggle } = useFavorites();
  const saved = isFavorited(listing.id);

  const isLand = listing.category === 'LAND_PLOTS';
  const isRent = listing.propertyMeta?.priceType === 'RENT';
  const formattedPrice = formatPrice(listing.price, !isRent);
  const rateSubtext = formatRateSubtext(listing);
  const microSpecs = formatPropertyMicroSpecs(listing);
  const coverUrl =
    listing.images?.[0]?.url ||
    'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1000&q=80';
  const isDeveloper = listing.seller?.userType === 'BUSINESS';

  return (
    <Link
      to="/listing/$listingId"
      params={{ listingId: listing.id }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className="block h-full group"
    >
      <Card
        className={`h-full overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between rounded-2xl ${
          isActive
            ? 'border-accent ring-2 ring-accent/50 shadow-lg bg-accent/[0.03]'
            : listing.isFeatured
            ? 'border-amber-400/70 ring-1 ring-amber-400/30 bg-card'
            : 'border-border/80 bg-card hover:border-border'
        }`}
      >
        <div>
          <div
            className={`relative w-full overflow-hidden bg-muted ${
              compact ? 'aspect-[16/10]' : 'aspect-[4/3]'
            }`}
          >
            {isLand ? (
              <PlotSatelliteThumbnail
                latitude={listing.latitude}
                longitude={listing.longitude}
                polygon={listing.propertyMeta?.boundaryPolygon}
                fallbackPhotoUrl={coverUrl}
                photoCount={listing.images?.length ?? 0}
                isActive={isActive}
                alt={listing.title}
              />
            ) : (
              <img
                src={coverUrl}
                alt={listing.title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
            )}

            {/* Top-left Trust & Deal Badges */}
            <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-20 max-w-[78%] flex-wrap pointer-events-none">
              {listing.isFeatured && (
                <Badge className="bg-amber-500 text-white shadow-sm flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  <Star size={10} className="fill-current" />
                  FEATURED
                </Badge>
              )}
              <ValuationBadge status={listing.valuation} />
            </div>

            {/* Top-right Save / Shortlist Heart */}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggle(listing.id);
              }}
              aria-label={saved ? 'Remove from saved' : 'Save property'}
              title={saved ? 'Saved to shortlist' : 'Save to shortlist'}
              className={`absolute top-2.5 right-2.5 z-30 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-all cursor-pointer shadow-sm ${
                saved
                  ? 'bg-rose-500 text-white hover:bg-rose-600'
                  : 'bg-black/55 text-white hover:bg-black/80'
              }`}
            >
              <Heart size={15} className={saved ? 'fill-current' : ''} />
            </button>

            {listing.propertyMeta?.titleStatus && (
              <div className="absolute bottom-2 left-2 z-20 pointer-events-none">
                <Badge className="bg-black/80 backdrop-blur-sm text-white border-0 text-[10px] font-semibold gap-1 px-2 py-0.5 rounded-full">
                  {isLand ? (
                    <>
                      <FileText size={10} className="text-sky-300" />
                      <span>Seller says: {listing.propertyMeta.titleStatus}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={10} className="text-emerald-400" />
                      <span>{listing.propertyMeta.titleStatus}</span>
                    </>
                  )}
                </Badge>
              </div>
            )}
          </div>

          <CardContent className={`${compact ? 'p-3.5' : 'p-4'} flex flex-col gap-1.5`}>
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="text-lg font-extrabold tracking-tight text-primary">
                {formattedPrice}
              </span>
              {rateSubtext && (
                <span className="text-xs text-muted-foreground font-semibold">
                  {rateSubtext}
                </span>
              )}
            </div>

            <h3 className="font-semibold text-foreground text-sm line-clamp-2 leading-snug group-hover:text-accent transition-colors">
              {listing.title}
            </h3>

            <div className="flex items-center gap-1.5 text-xs text-muted-foreground pt-0.5">
              <span className="font-medium text-foreground/80 line-clamp-1">{microSpecs}</span>
              <span className="shrink-0">• {timeAgo(listing.createdAt)}</span>
            </div>
          </CardContent>
        </div>

        <div className="px-4 pb-3 pt-2 border-t border-border/50 text-xs text-muted-foreground flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 truncate">
            <MapPin size={13} className="shrink-0 opacity-70" />
            <span className="truncate">{listing.locationName}</span>
          </span>
          <span className="flex items-center gap-1 shrink-0 font-medium text-foreground/75">
            {isLand ? (
              isDeveloper ? (
                <>
                  <Building2 size={12} className="text-accent" />
                  <span>Listed as Developer</span>
                </>
              ) : (
                <>
                  <User size={12} className="text-muted-foreground" />
                  <span>Listed as Owner</span>
                </>
              )
            ) : isDeveloper ? (
              <>
                <Building2 size={12} className="text-accent" />
                <span>Developer</span>
              </>
            ) : (
              <>
                <ShieldCheck size={12} className="text-emerald-600" />
                <span>Owner</span>
              </>
            )}
          </span>
        </div>
      </Card>
    </Link>
  );
}
