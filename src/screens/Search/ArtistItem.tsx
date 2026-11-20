import { useT } from '@transifex/react';
import React from 'react';
import { Text, Pressable, View, StyleSheet } from 'react-native';

import { useArtistFollow } from '../../hooks/useArtistFollow';

import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { Result } from '../../types/events';

interface ArtistItemProps {
  result: Result;
  onPress: () => void;
  onAuthRequired?: () => void;
}

const ArtistItem: React.FC<ArtistItemProps> = ({ result, onPress, onAuthRequired }) => {
  const t = useT();
  const { isAuthenticated, isFollowing, isLoading, isToggling, toggleFollow } = useArtistFollow(result.resultId);

  const handleFollowPress = () => {
    if (!isAuthenticated) {
      onAuthRequired?.();
      return;
    }
    toggleFollow();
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
