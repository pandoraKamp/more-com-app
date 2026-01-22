import { useQuery } from '@tanstack/react-query';

import { getFavouriteArtist } from '@api';
import { useAuthStore } from '@store';

export const useArtistFollowStatus = (artistId: number) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['artistFollowStatus', artistId],
    queryFn: async () => {
      const result = await getFavouriteArtist(artistId);
      return result;
    },
    enabled: !!isAuthenticated && !!artistId,
    retry: false,
    staleTime: 0, // Always refetch to ensure fresh data
  });
};
