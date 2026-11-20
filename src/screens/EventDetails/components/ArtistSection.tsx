import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useT } from '@transifex/react';
import FastImage from 'react-native-fast-image';
import LinearGradient from 'react-native-linear-gradient';

import { useEventDetailsStore } from '@store';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { COMMON_ROUTES } from '../../../constants/routes';

const AVATAR_SIZE = 140;
const avatarPlaceholder = require('../../../../assets/images/placeholder.png');

const ArtistSection = () => {
  const t = useT();
  const navigation = useNavigation<any>();
  const artists = useEventDetailsStore((state) => state.artists);

  if (!artists.length) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Spacer spacing={24} />
      <Text style={styles.title}>{t('Artists')}</Text>
      <Spacer spacing={12} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.list}>
        {artists.map((artist, index) => (
          <Pressable
            key={artist.nodeId}
            style={({ pressed }) => [
              styles.item,
              pressed && styles.itemPressed,
              index === 0 && styles.firstItem,
              index === artists.length - 1 && styles.lastItem,
            ]}
            onPress={() => navigation.push(COMMON_ROUTES.EVENT_DETAILS, { artistNodeId: artist.nodeId })}
          >
            <View>
              <FastImage
                source={artist.imageUrl ? { uri: artist.imageUrl } : avatarPlaceholder}
                style={styles.avatar}
                resizeMode={FastImage.resizeMode.cover}
              />
              <Text style={styles.name} numberOfLines={3}>
                {artist.name}
              </Text>
              <LinearGradient colors={['transparent', 'black']} style={styles.gradient} />
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginHorizontal: -16 },
  title: {
    color: Theme.colors.black,
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    paddingLeft: 16,
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 100,
    borderRadius: 8,
  },
  list: {
    gap: 8,
  },
  firstItem: {
    marginLeft: 16,
  },
  lastItem: {
    marginRight: 16,
  },
  item: {
    width: AVATAR_SIZE,
    alignItems: 'center',
  },
  itemPressed: {
    opacity: 0.6,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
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
});

export default ArtistSection;
