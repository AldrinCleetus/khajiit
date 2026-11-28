import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchFavorites, toggleFavorite } from '@/lib/api';

export function useFavorites() {
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['favorites'],
    queryFn: fetchFavorites,
    staleTime: 30_000,
  });

  const favoriteIds = new Set(data?.listingIds ?? []);

  const mutation = useMutation({
    mutationFn: (listingId: string) => toggleFavorite(listingId),
    onMutate: async (listingId: string) => {
      await queryClient.cancelQueries({ queryKey: ['favorites'] });
      const prev = queryClient.getQueryData<{ listingIds: string[]; items: any[] }>(['favorites']);
      if (prev) {
        const exists = prev.listingIds.includes(listingId);
        queryClient.setQueryData(['favorites'], {
          ...prev,
          listingIds: exists
            ? prev.listingIds.filter((id) => id !== listingId)
            : [listingId, ...prev.listingIds],
        });
      }
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(['favorites'], ctx.prev);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
    },
  });

  return {
    favoriteIds,
    favoriteItems: data?.items ?? [],
    favoriteCount: favoriteIds.size,
    isFavorited: (listingId: string) => favoriteIds.has(listingId),
    toggle: (listingId: string) => mutation.mutate(listingId),
  };
}
