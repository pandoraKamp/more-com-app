import { useQuery } from '@tanstack/react-query';

import { getFavouriteArtist } from '@api';
import { useAuthStore } from '@store';

export const useArtistFollowStatus = (artistId: number) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const authCookie = useAuthStore((state) => state.authCookie);

  return useQuery({
    queryKey: ['artistFollowStatus', artistId],
    queryFn: () => getFavouriteArtist(artistId),
    enabled: !!isAuthenticated && !!authCookie && !!artistId,
    retry: false,
    staleTime: 0,
    select: (data) => {
      // Ignore HTML/error string responses
      if (!data || typeof data === 'string') return undefined;
      return data;
    },
  });
};
