import { createFileRoute } from '@tanstack/react-router';
import { HomesExplorer, type HomesSearchParams } from '@/components/homes/HomesExplorer';

export const Route = createFileRoute('/homes/rent')({
  validateSearch: (search: Record<string, unknown>): HomesSearchParams => ({
    search: typeof search.search === 'string' ? search.search : undefined,
    bhk: typeof search.bhk === 'string' ? search.bhk : undefined,
    furnishing: typeof search.furnishing === 'string' ? search.furnishing : undefined,
    carParking: search.carParking === true || search.carParking === 'true' ? true : undefined,
    sellerType:
      search.sellerType === 'INDIVIDUAL' || search.sellerType === 'BUSINESS'
        ? search.sellerType
        : undefined,
    minPrice: typeof search.minPrice === 'number' ? search.minPrice : undefined,
    maxPrice: typeof search.maxPrice === 'number' ? search.maxPrice : undefined,
    sort: typeof search.sort === 'string' ? search.sort : undefined,
  }),
  component: HomesRentPage,
});

function HomesRentPage() {
  const searchParams = Route.useSearch();
  return <HomesExplorer mode="rent" searchParams={searchParams} />;
}
