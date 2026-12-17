import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import FastImage from 'react-native-fast-image';
import LinearGradient from 'react-native-linear-gradient';

import { useUserStore } from '@store';
import { useArtistFollow } from '../../../hooks/useArtistFollow';

import LottieToggleButton from '@components/LottieToggleButton';

import { Theme } from '@theme';
import { COMMON_ROUTES } from '../../../constants/routes';
import type { MappedEventArtist } from '../../../types/eventDetails';

const AVATAR_SIZE = 140;
const avatarPlaceholder = require('../../../../assets/images/placeholder.png');
const followAnimation = require('../../../../assets/animations/Follow.json');

type ArtistCardProps = {
  artist: MappedEventArtist;
  isFirst: boolean;
  isLast: boolean;
  onAuthRequired: () => void;
};

const ArtistCard = ({ artist, isFirst, isLast, onAuthRequired }: ArtistCardProps) => {
  const navigation = useNavigation<any>();
  const setCurrentUrl = useUserStore((state) => state.setCurrentUrl);
  const { isAuthenticated, isFollowing, isLoading, isToggling, toggleFollow } = useArtistFollow(artist.nodeId);

  const handleFollowPress = () => {
    if (!isAuthenticated) {
      onAuthRequired();
      return;
    }
    toggleFollow();
  };

  return (
    <Pressable
      style={({ pressed }) => [
        styles.item,
        pressed && styles.itemPressed,
        isFirst && styles.firstItem,
        isLast && styles.lastItem,
      ]}
      onPress={() => {
        // The artist page shares this as its link.
        setCurrentUrl(artist.profileUrl ?? '');
        navigation.push(COMMON_ROUTES.EVENT_DETAILS, { artistNodeId: artist.nodeId });
      }}
    >
      <View>
        <FastImage
          source={artist.imageUrl ? { uri: artist.imageUrl } : avatarPlaceholder}
          style={styles.avatar}
          resizeMode={FastImage.resizeMode.cover}
        />
        <LinearGradient colors={['transparent', 'black']} style={styles.gradient} />
        <Text style={styles.name} numberOfLines={3}>
          {artist.name}
        </Text>
        <LottieToggleButton
          source={followAnimation}
          isActive={isFollowing}
          canToggle={isAuthenticated}
          disabled={isLoading || isToggling}
          onPress={handleFollowPress}
          style={styles.followButton}
        />
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  item: {
    width: AVATAR_SIZE,
    alignItems: 'center',
  },
  itemPressed: {
    opacity: 0.6,
  },
  firstItem: {
    marginLeft: 16,
  },
  lastItem: {
    marginRight: 16,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: 8,
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 100,
    borderRadius: 8,
  },
  name: {
    color: Theme.colors.white,
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 8,
    zIndex: 1,
  },
  followButton: {
    height: 28,
    width: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.white,
    position: 'absolute',
    right: 8,
    top: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default ArtistCard;
