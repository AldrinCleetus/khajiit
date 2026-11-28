import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchListings } from '@/lib/api';
import { useFavorites } from '@/hooks/useFavorites';
import { ListingCard } from '@/components/ListingCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Building2, ShieldCheck, Star, MapPin, Plus, Heart } from 'lucide-react';

export const Route = createFileRoute('/profile')({
  component: ProfilePage,
});

function ProfilePage() {
  const [roleView, setRoleView] = useState<'INDIVIDUAL' | 'BUSINESS' | 'SAVED'>('INDIVIDUAL');
  const { favoriteItems, favoriteCount } = useFavorites();

  const { data, isLoading } = useQuery({
    queryKey: ['profile-listings', roleView],
    queryFn: () =>
      fetchListings({
        sellerType: roleView === 'SAVED' ? undefined : roleView,
        limit: 12,
      }),
    enabled: roleView !== 'SAVED',
  });

  const listings = roleView === 'SAVED' ? favoriteItems : data?.items ?? [];

  return (
    <div className="container py-8 max-w-6xl mx-auto space-y-6">
      <Card className="rounded-3xl border-border">
        <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-foreground">
                {roleView === 'BUSINESS' ? 'AcreGreen Realty LLP' : 'Ananya Menon'}
              </h1>
              <Badge className="rounded-full bg-emerald-600 text-white text-xs">
                {roleView === 'BUSINESS' ? 'GST Verified Developer' : 'Verified Owner'}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <MapPin size={14} /> Bengaluru & Kochi
              </span>
              <span className="inline-flex items-center gap-1">
                <Star size={14} className="text-amber-500 fill-current" /> 4.9 Rating
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck size={14} className="text-emerald-600" /> Phone & ID Verified
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex p-1 rounded-full bg-muted border border-border">
              <button
                type="button"
                onClick={() => setRoleView('INDIVIDUAL')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                  roleView === 'INDIVIDUAL' ? 'bg-background shadow-sm' : 'text-muted-foreground'
                }`}
              >
                Owner View
              </button>
              <button
                type="button"
                onClick={() => setRoleView('BUSINESS')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                  roleView === 'BUSINESS' ? 'bg-background shadow-sm' : 'text-muted-foreground'
                }`}
              >
                Developer Storefront
              </button>
              <button
                type="button"
                onClick={() => setRoleView('SAVED')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer inline-flex items-center gap-1 ${
                  roleView === 'SAVED' ? 'bg-background shadow-sm text-rose-500' : 'text-muted-foreground'
                }`}
              >
                <Heart size={12} className={roleView === 'SAVED' ? 'fill-current' : ''} />
                Saved ({favoriteCount})
              </button>
            </div>

            <Button asChild size="sm" className="rounded-full gap-1">
              <Link to="/sell/land">
                <Plus size={14} /> Post Land
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="rounded-full gap-1">
              <Link to="/sell/home">
                <Building2 size={14} /> Post Home
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold">
            {roleView === 'SAVED' ? 'Saved Shortlist' : 'Active Real Estate Listings'}
          </h2>
          <Badge variant="secondary">{listings.length}</Badge>
        </div>

        {isLoading && roleView !== 'SAVED' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-64 rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : listings.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        ) : (
          <div className="p-10 text-center rounded-3xl border border-dashed border-border space-y-2">
            <Heart size={28} className="mx-auto text-muted-foreground/50" />
            <p className="text-sm font-semibold">No saved properties yet</p>
            <p className="text-xs text-muted-foreground">
              Tap the heart icon on any plot or home card to shortlist it here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
