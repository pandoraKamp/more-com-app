import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import { useT } from '@transifex/react';

import { useArtistFollow } from '../../hooks/useArtistFollow';

import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

export type FollowButtonProps = {
  artistId: number;
  onAuthRequired?: () => void;
  /** Applied to the "Follow" state; the "Following" state keeps its own background. */
  style?: StyleProp<ViewStyle>;
};

const FollowButton: React.FC<FollowButtonProps> = ({ artistId, onAuthRequired, style }) => {
  const t = useT();
  const { isAuthenticated, isFollowing, isLoading, isToggling, toggleFollow } = useArtistFollow(artistId);

  const handlePress = () => {
    if (!isAuthenticated) {
      onAuthRequired?.();
      return;
    }
    toggleFollow();
  };

  return (
    <Pressable
      onPress={handlePress}
      style={[styles.container, style, isFollowing && styles.following]}
      disabled={isLoading || isToggling}
    >
      {isFollowing ? <MoreIcons name="check" size={20} color={Theme.colors.purple[900]} style={styles.icon} /> : null}
      <Text style={[styles.text, isFollowing && styles.followingText]}>
        {isFollowing ? t('Following') : t('Follow')}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    borderColor: Theme.colors.grey[500],
    borderWidth: 1,
    borderRadius: 24,
    paddingLeft: 16,
    paddingRight: 12,
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.white,
  },
  following: {
    backgroundColor: Theme.colors.grey[200],
  },
  icon: {
    marginRight: 2,
    marginLeft: -6,
  },
  text: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  followingText: {
    color: Theme.colors.purple[900],
  },
});

export default FollowButton;
