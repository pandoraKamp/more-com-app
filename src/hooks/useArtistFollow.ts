import { useCallback, useState } from 'react';
import Toast from 'react-native-toast-message';
import { useFocusEffect } from '@react-navigation/native';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@store';
import { addFavouriteArtist, deleteFavouriteArtist } from '@api';
import { useArtistFollowStatus } from './useArtistFollowStatus';

import { HomeToastTypes } from '../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

/**
 * Follow / unfollow state for a single artist, shared by every artist UI
 * (Search's ArtistItem, EventDetails' ArtistSection, …).
 *
 * The follow status query is keyed by artist id, so all screens showing the
 * same artist stay in sync.
 */
export const useArtistFollow = (nodeId: number) => {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const { data: followStatus, isPending: isLoadingStatus, refetch } = useArtistFollowStatus(nodeId);

  // Optimistic state: null means "use server state", boolean means "mid-mutation"
  const [optimisticFollowing, setOptimisticFollowing] = useState<boolean | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated) {
        setOptimisticFollowing(null);
        refetch();
      }
    }, [isAuthenticated, refetch]),
  );

  // Optimistic value takes priority during a mutation; otherwise use server state.
  const isFollowing = optimisticFollowing !== null ? optimisticFollowing : followStatus !== undefined;

  // Only show loading if authenticated
  const isLoading = isAuthenticated && isLoadingStatus;

  const { mutate, isPending: isToggling } = useMutation({
    mutationFn: async (following: boolean) =>
      following ? await deleteFavouriteArtist(nodeId) : await addFavouriteArtist(nodeId),
    onMutate: (following: boolean) => {
      setOptimisticFollowing(!following);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['artistFollowStatus', nodeId] });
    },
    onError: () => {
      setOptimisticFollowing(null);
      Toast.show(HomeToastTypes[TOAST_TYPES.ERROR]);
    },
  });

  const toggleFollow = useCallback(() => mutate(isFollowing), [mutate, isFollowing]);

  return { isAuthenticated, isFollowing, isLoading, isToggling, toggleFollow };
};
