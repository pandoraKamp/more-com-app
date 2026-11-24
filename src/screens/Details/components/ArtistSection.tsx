import { useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { useEventDetailsStore } from '@store';

import Spacer from '@components/Spacer';
import { BottomSheetRef } from '@components/BottomSheet';
import LoginPromptArtists from '@screens/Home/LoginPromptArtists';
import ArtistCard from './ArtistCard';

import { Theme } from '@theme';

const ArtistSection = () => {
  const t = useT();
  const artists = useEventDetailsStore((state) => state.artists);
  const loginPromptRef = useRef<BottomSheetRef>(null);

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
          <ArtistCard
            key={artist.nodeId}
            artist={artist}
            isFirst={index === 0}
            isLast={index === artists.length - 1}
            onAuthRequired={() => loginPromptRef.current?.show()}
          />
        ))}
      </ScrollView>
      <LoginPromptArtists ref={loginPromptRef} onDismiss={() => loginPromptRef.current?.hide()} />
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
  list: {
    gap: 8,
  },
});

export default ArtistSection;
