import { useT } from '@transifex/react';
import Toast from 'react-native-toast-message';
import React, { useState, useEffect } from 'react';
import { Text, Pressable, View, StyleSheet } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useIsFocused } from '@react-navigation/native';

import { useAuthStore } from '@store';
import { addFavouriteArtist, deleteFavouriteArtist } from '@api';
import { useArtistFollowStatus } from '../../hooks/useArtistFollowStatus';

import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { Result } from '../../types/events';
import { HomeToastTypes } from '../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

interface ArtistItemProps {
  result: Result;
  refetchTrigger?: number;
  onPress: () => void;
  onAuthRequired?: () => void;
}

const ArtistItem: React.FC<ArtistItemProps> = ({ result, refetchTrigger, onPress, onAuthRequired }) => {
  const t = useT();
  const queryClient = useQueryClient();
  const isFocused = useIsFocused();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const authCookie = useAuthStore((state) => state.authCookie);

  const {
    mutate: fetchFollowStatus,
    data: followStatus,
    isPending: isLoadingStatus,
  } = useArtistFollowStatus(result.resultId);
  const [isFollowing, setIsFollowing] = useState(false);

  // Fetch follow status when screen is focused and authenticated
  // This ensures we refetch when returning from EventDetails after cache is cleared
  useEffect(() => {
    if (isFocused && isAuthenticated && authCookie && result.resultId) {
      const cachedData = queryClient.getQueryData(['artistFollowStatus', result.resultId]);
      if (cachedData === undefined) {
        fetchFollowStatus();
      }
    }
  }, [isFocused, isAuthenticated, authCookie, result.resultId, fetchFollowStatus, queryClient, refetchTrigger]);

  // Only show loading if authenticated
  const isLoading = isAuthenticated && isLoadingStatus;

  // Sync local state with API response only for this specific artist
  useEffect(() => {
    if (followStatus !== undefined && followStatus !== null && typeof followStatus !== 'string') {
      // Only update if we have valid data (not HTML/string response)
      setIsFollowing(!!followStatus);
    }
  }, [followStatus]);

  const { mutate: toggleFollow, isPending: isToggling } = useMutation({
    mutationFn: async (following: boolean) => {
      if (following) {
        return await deleteFavouriteArtist(result.resultId);
      } else {
        return await addFavouriteArtist(result.resultId);
      }
    },
    onMutate: async (following: boolean) => {
      // Optimistically update UI
      setIsFollowing(!following);
    },
    onSuccess: () => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['artistFollowStatus', result.resultId] });
    },
    onError: (_error, following) => {
      // Revert optimistic update on error
      setIsFollowing(following);
      Toast.show(HomeToastTypes[TOAST_TYPES.ERROR]);
    },
  });

  const handleFollowPress = () => {
    if (!isAuthenticated) {
      onAuthRequired?.();
      return;
    }
    toggleFollow(isFollowing);
  };

  return (
    <Pressable style={styles.venueContainer} onPress={onPress}>
      <View style={styles.row}>
        <Text style={[styles.title, { maxWidth: '75%' }]} numberOfLines={2}>
          {result?.title}
        </Text>
        <Pressable
          onPress={handleFollowPress}
          style={[styles.buttonContainer, isFollowing && styles.following]}
          disabled={isLoading || isToggling}
        >
          {isFollowing ? (
            <MoreIcons
              name="check"
              size={20}
              color={Theme.colors.purple[900]}
              style={{ marginRight: 2, marginLeft: -6 }}
            />
          ) : null}
          <Text style={[styles.buttonText, isFollowing ? styles.followingText : null]}>
            {isFollowing ? t('Following') : t('Follow')}
          </Text>
        </Pressable>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  venueContainer: {
    backgroundColor: Theme.colors.white,
    borderRadius: 8,
    padding: 8,
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  following: {
    backgroundColor: Theme.colors.grey[200],
  },
  buttonContainer: {
    borderColor: Theme.colors.grey[500],
    borderWidth: 1,
    borderRadius: 24,
    paddingLeft: 16,
    paddingRight: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonText: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  followingText: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.purple[900],
  },
});

export default ArtistItem;
