import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchListings } from '@/lib/api';
import { useFavorites } from '@/hooks/useFavorites';
import { LandExplorerMap } from '@/components/land/LandExplorerMap';
import {
  LandFilterBar,
  INITIAL_LAND_FILTERS,
  type LandFiltersState,
} from '@/components/land/LandFilterBar';
import { ListingCard } from '@/components/ListingCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatIndianPrice } from '@/hooks/usePreferences';
import { ChevronUp, ChevronDown, MapPin, ArrowUpDown } from 'lucide-react';

export const Route = createFileRoute('/land')({
  component: LandLandingPage,
});

function toSqFt(val: string, unit: LandFiltersState['areaUnit']): number | undefined {
  const n = Number(val);
  if (!val || !Number.isFinite(n) || n <= 0) return undefined;
  if (unit === 'cent') return Math.round(n * 435.6);
  if (unit === 'acre') return Math.round(n * 43560);
  return Math.round(n);
}

type LandSort = 'newest' | 'price_asc' | 'price_desc' | 'rate_asc' | 'rate_desc' | 'area_desc';

function LandLandingPage() {
  const [filters, setFilters] = useState<LandFiltersState>(INITIAL_LAND_FILTERS);
  const [sort, setSort] = useState<LandSort>('newest');
  const [autoSearch, setAutoSearch] = useState(true);
  const [activeBbox, setActiveBbox] = useState<string | undefined>(undefined);
  const [pendingBbox, setPendingBbox] = useState<string | undefined>(undefined);
  const [zoom, setZoom] = useState<number>(11);
  const [panPulse, setPanPulse] = useState(false);
  const [activeListingId, setActiveListingId] = useState<string | null>(null);
  const [hoveredListingId, setHoveredListingId] = useState<string | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [activeCity, setActiveCity] = useState<'ALL' | 'BENGALURU' | 'KOCHI'>('BENGALURU');
  const [flyToTarget, setFlyToTarget] = useState<{
    center: [number, number];
    zoom: number;
    nonce: number;
  } | null>(null);

  const { favoriteIds, favoriteCount } = useFavorites();

  const queryParams = useMemo(() => {
    const minAreaSqFt = toSqFt(filters.minArea, filters.areaUnit);
    const maxAreaSqFt = toSqFt(filters.maxArea, filters.areaUnit);
    const minValNum = filters.minVal ? Number(filters.minVal) : undefined;
    const maxValNum = filters.maxVal ? Number(filters.maxVal) : undefined;

    return {
      category: 'LAND_PLOTS' as const,
      bbox: activeBbox,
      zoom,
      includePolygons: true,
      sort: sort === 'newest' ? undefined : sort,
      search: filters.search || undefined,
      minAreaSqFt,
      maxAreaSqFt,
      minPrice:
        filters.priceMode === 'total' && minValNum ? Math.round(minValNum * 100000) : undefined,
      maxPrice:
        filters.priceMode === 'total' && maxValNum ? Math.round(maxValNum * 100000) : undefined,
      minRate: filters.priceMode === 'rate' ? minValNum : undefined,
      maxRate: filters.priceMode === 'rate' ? maxValNum : undefined,
      facing: filters.facing || undefined,
      minRoadWidthFt: filters.minRoadWidthFt ? Number(filters.minRoadWidthFt) : undefined,
      boundaryWall: filters.boundaryWall === 'true' ? true : undefined,
      titleStatus: filters.titleStatus || undefined,
      landUseType:
        filters.landUse && filters.landUse !== 'EXCLUDE_PADDY' ? filters.landUse : undefined,
      excludeLandUse: filters.landUse === 'EXCLUDE_PADDY' ? 'PADDY_WETLAND' : undefined,
      thandaper: filters.thandaperAvailable ? ('YES' as const) : undefined,
      sellerType: filters.sellerType || undefined,
    };
  }, [filters, activeBbox, zoom, sort]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['land-listings', queryParams],
    queryFn: () => fetchListings(queryParams),
    placeholderData: (prev) => prev,
  });

  // Brief minimum indicator pulse so pan updates are clearly visible even on fast local DB queries
  useEffect(() => {
    if (!activeBbox) return;
    setPanPulse(true);
    const timer = window.setTimeout(() => setPanPulse(false), 380);
    return () => window.clearTimeout(timer);
  }, [activeBbox]);

  const isUpdating = isFetching || panPulse;

  const rawListings = data?.items ?? [];
  const listings = useMemo(
    () => (filters.onlySaved ? rawListings.filter((l) => favoriteIds.has(l.id)) : rawListings),
    [rawListings, filters.onlySaved, favoriteIds]
  );

  const highlightedId = hoveredListingId || activeListingId;
  const selectedListing = listings.find((l) => l.id === activeListingId) ?? null;
  const hasPendingPan = Boolean(pendingBbox && pendingBbox !== activeBbox);

  const handleJumpCity = (city: 'ALL' | 'BENGALURU' | 'KOCHI') => {
    setActiveCity(city);
    const nonce = Date.now();
    if (city === 'BENGALURU') {
      setFlyToTarget({ center: [13.02, 77.64], zoom: 11, nonce });
    } else if (city === 'KOCHI') {
      setFlyToTarget({ center: [10.015, 76.34], zoom: 12, nonce });
    } else {
      setFlyToTarget({ center: [11.5, 77.0], zoom: 7, nonce });
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] overflow-hidden">
      <LandFilterBar
        filters={filters}
        onChange={setFilters}
        onJumpCity={handleJumpCity}
        activeCity={activeCity}
        savedCount={favoriteCount}
      />

      <div className="relative flex-1 flex overflow-hidden">
        {/* Map Pane (60% Desktop / Full-Bleed Mobile) */}
        <div className="w-full lg:w-[60%] h-full relative">
          <LandExplorerMap
            listings={listings}
            activeListingId={highlightedId}
            onSelectListing={(id) => setActiveListingId(id)}
            onHoverListing={setHoveredListingId}
            onViewportChange={(nextBbox, nextZoom) => {
              setZoom(nextZoom);
              setPendingBbox(nextBbox);
              if (autoSearch || !activeBbox) {
                setActiveBbox(nextBbox);
              }
            }}
            autoSearch={autoSearch}
            onToggleAutoSearch={(next) => {
              setAutoSearch(next);
              if (next && pendingBbox) {
                setActiveBbox(pendingBbox);
              }
            }}
            hasPendingPan={hasPendingPan}
            onSearchThisArea={() => {
              if (pendingBbox) setActiveBbox(pendingBbox);
            }}
            resultCount={listings.length}
            isUpdating={isUpdating}
            flyToTarget={flyToTarget}
          />

          {selectedListing && (
            <div className="lg:hidden absolute bottom-16 left-3 right-3 z-[450] p-3 rounded-2xl bg-background/95 backdrop-blur-md border border-border shadow-xl flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-extrabold text-sm text-primary">
                  {formatIndianPrice(selectedListing.price, true)}
                </div>
                <div className="text-xs font-semibold truncate">{selectedListing.title}</div>
                <div className="text-[11px] text-muted-foreground truncate">
                  {selectedListing.locationName}
                </div>
              </div>
              <Button asChild size="sm" className="rounded-full shrink-0 text-xs">
                <Link to="/listing/$listingId" params={{ listingId: selectedListing.id }}>
                  View Plot
                </Link>
              </Button>
            </div>
          )}
        </div>

        {/* Desktop Synced Right List (40%) */}
        <aside className="hidden lg:flex lg:w-[40%] h-full flex-col border-l border-border bg-background/85 backdrop-blur-sm">
          <div className="px-5 py-3 border-b border-border flex items-center justify-between gap-2 flex-wrap">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-base text-foreground">
                  {filters.onlySaved ? 'Saved Plots' : 'Land & Plots in View'}
                </h1>
                <Badge variant="secondary" className="text-xs font-bold">
                  {isUpdating ? 'Updating…' : listings.length}
                </Badge>
              </div>
              {data?.medianRatePerSqFt ? (
                <p className="text-xs text-muted-foreground">
                  Area median: <strong>₹{data.medianRatePerSqFt.toLocaleString('en-IN')} / sq.ft</strong>
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Satellite plot crops with seller-drawn boundaries
                </p>
              )}
            </div>

            <div className="relative flex items-center">
              <ArrowUpDown
                size={13}
                className="absolute left-2.5 text-muted-foreground pointer-events-none"
              />
              <select
                aria-label="Sort plots"
                value={sort}
                onChange={(e) => setSort(e.target.value as LandSort)}
                className="h-8 pl-7 pr-3 rounded-full border border-input bg-card text-xs font-semibold cursor-pointer"
              >
                <option value="newest">Newest & Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rate_asc">Rate: Low to High (₹/sq.ft)</option>
                <option value="rate_desc">Rate: High to Low (₹/sq.ft)</option>
                <option value="area_desc">Area: Largest First</option>
              </select>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {isLoading && listings.length === 0 ? (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-64 rounded-2xl bg-muted/60 animate-pulse border border-border/40"
                  />
                ))}
              </div>
            ) : listings.length > 0 ? (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {listings.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    compact
                    isActive={highlightedId === listing.id}
                    onMouseEnter={() => setHoveredListingId(listing.id)}
                    onMouseLeave={() => setHoveredListingId(null)}
                  />
                ))}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-3">
                <MapPin size={32} className="text-muted-foreground/50" />
                <div className="space-y-1">
                  <h3 className="font-bold text-sm text-foreground">
                    {filters.onlySaved ? 'No saved plots in this area' : 'No plots in this map area'}
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-xs">
                    Try zooming out, toggling off Saved, or clearing your active filters.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleJumpCity('ALL')}
                  className="rounded-full text-xs"
                >
                  Zoom Out to All Regions
                </Button>
              </div>
            )}
          </div>
        </aside>

        {/* Mobile Bottom Drawer */}
        <div
          className={`lg:hidden fixed inset-x-0 bottom-0 z-[500] bg-background border-t border-border rounded-t-3xl shadow-2xl transition-all duration-300 flex flex-col ${
            mobileDrawerOpen ? 'h-[72vh]' : 'h-14'
          }`}
        >
          <div className="w-full px-4 h-14 flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)}
              className="flex items-center gap-2 text-left cursor-pointer"
            >
              <span className="font-bold text-sm">
                {isUpdating ? 'Updating…' : `${listings.length} Plots`}
              </span>
              {data?.medianRatePerSqFt ? (
                <span className="text-xs text-muted-foreground">
                  • ₹{data.medianRatePerSqFt.toLocaleString('en-IN')}/sq.ft
                </span>
              ) : null}
              {mobileDrawerOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
            </button>

            <select
              aria-label="Sort plots"
              value={sort}
              onChange={(e) => setSort(e.target.value as LandSort)}
              className="h-8 px-2.5 rounded-full border border-input bg-card text-[11px] font-semibold"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price ↑</option>
              <option value="price_desc">Price ↓</option>
              <option value="rate_asc">Rate (₹/sq.ft) ↑</option>
              <option value="area_desc">Area ↓</option>
            </select>
          </div>

          {mobileDrawerOpen && (
            <div className="flex-1 overflow-y-auto px-4 pb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {listings.map((listing) => (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  compact
                  isActive={highlightedId === listing.id}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
