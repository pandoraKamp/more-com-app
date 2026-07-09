import { useT } from '@transifex/react';
import Toast from 'react-native-toast-message';
import React, { useCallback, useState } from 'react';
import { Text, Pressable, View, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useMutation, useQueryClient } from '@tanstack/react-query';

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
  onPress: () => void;
  onAuthRequired?: () => void;
}

const ArtistItem: React.FC<ArtistItemProps> = ({ result, onPress, onAuthRequired }) => {
  const t = useT();
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const { data: followStatus, isPending: isLoadingStatus, refetch } = useArtistFollowStatus(result.resultId);

  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated) {
        setOptimisticFollowing(null);
        refetch();
      }
    }, [isAuthenticated, refetch]),
  );

  // Optimistic state: null means "use server state", boolean means "mid-mutation"
  const [optimisticFollowing, setOptimisticFollowing] = useState<boolean | null>(null);

  // Derive isFollowing directly — no useEffect needed.
  // Optimistic value takes priority during a mutation; otherwise use server state.
  const isFollowing = optimisticFollowing !== null ? optimisticFollowing : followStatus !== undefined;

  // Only show loading if authenticated
  const isLoading = isAuthenticated && isLoadingStatus;

  const { mutate: toggleFollow, isPending: isToggling } = useMutation({
    mutationFn: async (following: boolean) => {
      if (following) {
        return await deleteFavouriteArtist(result.resultId);
      } else {
        return await addFavouriteArtist(result.resultId);
      }
    },
    onMutate: (following: boolean) => {
      setOptimisticFollowing(!following);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['artistFollowStatus', result.resultId] });
    },
    onError: () => {
      setOptimisticFollowing(null);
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
    height: 32,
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
