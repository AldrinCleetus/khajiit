import { Link, useNavigate } from '@tanstack/react-router';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchListings } from '@/lib/api';
import { ListingCard } from '@/components/ListingCard';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Search, ShieldCheck, Building2, Car, Plus, RotateCcw, Home } from 'lucide-react';

export interface HomesSearchParams {
  search?: string;
  bhk?: string;
  furnishing?: string;
  carParking?: boolean;
  sellerType?: 'INDIVIDUAL' | 'BUSINESS';
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
}

interface HomesExplorerProps {
  mode: 'buy' | 'rent';
  searchParams: HomesSearchParams;
}

const BHK_OPTIONS = ['1', '2', '3', '4', '4+'];
const FURNISHING_OPTIONS = ['Furnished', 'Semi-Furnished', 'Unfurnished'];

export function HomesExplorer({ mode, searchParams }: HomesExplorerProps) {
  const navigate = useNavigate();

  const updateSearch = (patch: Partial<HomesSearchParams>) => {
    const next: HomesSearchParams = { ...searchParams, ...patch };
    Object.keys(next).forEach((k) => {
      const key = k as keyof HomesSearchParams;
      if (next[key] === undefined || next[key] === '' || next[key] === false) {
        delete next[key];
      }
    });
    navigate({
      to: mode === 'buy' ? '/homes/buy' : '/homes/rent',
      search: next as any,
      replace: true,
    });
  };

  const switchMode = (target: 'buy' | 'rent') => {
    if (target === mode) return;
    // Preserve shared residential filters (bhk, furnishing, search, carParking, sellerType) across Buy/Rent toggle; reset price bounds since sale vs rent budgets differ by orders of magnitude
    const { minPrice: _min, maxPrice: _max, ...shared } = searchParams;
    navigate({
      to: target === 'buy' ? '/homes/buy' : '/homes/rent',
      search: shared as any,
    });
  };

  const queryParams = useMemo(
    () => ({
      category: 'HOUSES_APARTMENTS' as const,
      priceType: (mode === 'buy' ? 'SALE' : 'RENT') as 'SALE' | 'RENT',
      search: searchParams.search,
      bhk: searchParams.bhk,
      furnishing: searchParams.furnishing,
      carParking: searchParams.carParking,
      sellerType: searchParams.sellerType,
      minPrice: searchParams.minPrice,
      maxPrice: searchParams.maxPrice,
      sort: searchParams.sort,
    }),
    [mode, searchParams]
  );

  const { data, isLoading } = useQuery({
    queryKey: ['homes-listings', queryParams],
    queryFn: () => fetchListings(queryParams),
    placeholderData: (prev) => prev,
  });

  const listings = data?.items ?? [];

  return (
    <div className="container py-6 space-y-6 max-w-7xl mx-auto">
      {/* Header + Buy/Rent Segmented Toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl border border-border glass-panel">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Houses & Apartments
            </h1>
            <div className="inline-flex items-center p-1 rounded-full bg-muted border border-border">
              <button
                type="button"
                onClick={() => switchMode('buy')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  mode === 'buy'
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Buy
              </button>
              <button
                type="button"
                onClick={() => switchMode('rent')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  mode === 'rent'
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Rent
              </button>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            {mode === 'buy'
              ? 'Verified homes & apartments for sale with clear Khata titles and transparent offers.'
              : 'Direct-owner and zero-brokerage apartments & houses for rent.'}
          </p>
        </div>

        <Button asChild className="rounded-full bg-accent hover:bg-accent/90 text-white font-bold gap-1.5 shrink-0">
          <Link to="/sell/home">
            <Plus size={16} />
            Post House / Apartment
          </Link>
        </Button>
      </div>

      {/* Residential Filter Strip */}
      <div className="p-4 rounded-2xl bg-card border border-border flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchParams.search || ''}
            onChange={(e) => updateSearch({ search: e.target.value })}
            placeholder="Search locality (Indiranagar, Kochi...)"
            className="pl-9 h-9 rounded-full text-xs"
          />
        </div>

        {/* BHK Pills */}
        <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-full border border-border/60">
          {BHK_OPTIONS.map((b) => {
            const active = searchParams.bhk === b;
            return (
              <button
                key={b}
                type="button"
                onClick={() => updateSearch({ bhk: active ? undefined : b })}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {b} BHK
              </button>
            );
          })}
        </div>

        {/* Furnishing */}
        <select
          value={searchParams.furnishing || ''}
          onChange={(e) => updateSearch({ furnishing: e.target.value || undefined })}
          className="h-9 rounded-full border border-input bg-background px-3 text-xs font-medium"
        >
          <option value="">Any Furnishing</option>
          {FURNISHING_OPTIONS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>

        {/* Quick Toggles */}
        <button
          type="button"
          onClick={() => updateSearch({ carParking: !searchParams.carParking })}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all flex items-center gap-1 cursor-pointer ${
            searchParams.carParking
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-background text-foreground/80 border-border hover:bg-muted/40'
          }`}
        >
          <Car size={13} />
          Car Parking
        </button>

        <button
          type="button"
          onClick={() =>
            updateSearch({
              sellerType: searchParams.sellerType === 'INDIVIDUAL' ? undefined : 'INDIVIDUAL',
            })
          }
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all flex items-center gap-1 cursor-pointer ${
            searchParams.sellerType === 'INDIVIDUAL'
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-background text-foreground/80 border-border hover:bg-muted/40'
          }`}
        >
          <ShieldCheck size={13} />
          Direct Owner
        </button>

        <button
          type="button"
          onClick={() =>
            updateSearch({
              sellerType: searchParams.sellerType === 'BUSINESS' ? undefined : 'BUSINESS',
            })
          }
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all flex items-center gap-1 cursor-pointer ${
            searchParams.sellerType === 'BUSINESS'
              ? 'bg-accent text-white border-accent'
              : 'bg-background text-foreground/80 border-border hover:bg-muted/40'
          }`}
        >
          <Building2 size={13} />
          Developer
        </button>

        {Object.keys(searchParams).length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() =>
              navigate({
                to: mode === 'buy' ? '/homes/buy' : '/homes/rent',
                search: {} as any,
              })
            }
            className="rounded-full text-xs text-muted-foreground gap-1 ml-auto"
          >
            <RotateCcw size={13} /> Reset
          </Button>
        )}
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold text-foreground">
            {mode === 'buy' ? 'Properties for Sale' : 'Properties for Rent'}
          </h2>
          <Badge variant="secondary" className="text-xs font-bold">
            {listings.length}
          </Badge>
        </div>
        <select
          value={searchParams.sort || ''}
          onChange={(e) => updateSearch({ sort: e.target.value || undefined })}
          className="h-8 rounded-full border border-input bg-card px-3 text-xs font-medium"
        >
          <option value="">Newest & Featured</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      {/* Listings Grid */}
      {isLoading && listings.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-72 rounded-2xl bg-muted/60 animate-pulse" />
          ))}
        </div>
      ) : listings.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      ) : (
        <div className="p-12 text-center rounded-3xl border border-dashed border-border space-y-3">
          <Home size={36} className="mx-auto text-muted-foreground/50" />
          <h3 className="font-bold text-foreground text-base">
            No {mode === 'buy' ? 'homes for sale' : 'rentals'} match your filters
          </h3>
          <p className="text-xs text-muted-foreground">
            Try clearing some filters or switching between Buy and Rent.
          </p>
        </div>
      )}
    </div>
  );
}
