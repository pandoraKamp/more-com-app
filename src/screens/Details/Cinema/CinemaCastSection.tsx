import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { useEventDetailsStore } from '@store';

import Spacer from '@components/Spacer';
import CinemaCastCard from './CinemaCastCard';

import { Theme } from '@theme';

/** "Starring": horizontal row of the movie's cast (non-pressable cards). */
const CinemaCastSection = () => {
  const t = useT();
  const artists = useEventDetailsStore((state) => state.artists);

  if (!artists.length) return null;

  return (
    <View style={styles.container}>
      <Spacer spacing={24} />
      <Text style={styles.title}>{t('Starring')}</Text>
      <Spacer spacing={12} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.list}>
        {artists.map((artist) => (
          <CinemaCastCard key={artist.nodeId} artist={artist} />
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  // Bleed to the screen edges; the list re-adds the side padding
  container: { marginHorizontal: -16 },
  title: {
    color: Theme.colors.black,
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    paddingLeft: 16,
  },
  list: { gap: 16, paddingHorizontal: 16 },
});

export default CinemaCastSection;
