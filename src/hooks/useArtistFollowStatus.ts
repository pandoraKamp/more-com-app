import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getFavouriteArtist } from '@api';

export const useArtistFollowStatus = (artistId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['artistFollowStatus', artistId],
    mutationFn: async () => {
      const result = await getFavouriteArtist(artistId);
      return result;
    },
    retry: false,
    onSuccess: (data) => {
      // Only cache valid data (not HTML/error responses)
      if (data && typeof data !== 'string') {
        queryClient.setQueryData(['artistFollowStatus', artistId], data);
      }
    },
    onError: (error) => {
      console.error('Failed to fetch artist follow status:', error);
      // Don't cache error state
    },
  });
};
