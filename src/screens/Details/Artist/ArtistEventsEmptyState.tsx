import { Image, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';

const emptyStateImage = require('../../../../assets/images/ArtistEmptystate.jpg');

const ArtistEventsEmptyState = () => {
  const t = useT();

  return (
    <View style={styles.container}>
      <Spacer spacing={8} />
      <Image source={emptyStateImage} style={styles.image} resizeMode="cover" />
      <View style={styles.overlay}>
        <Text style={styles.title}>{t('No upcoming events')}</Text>
        <Text style={styles.subtitle}>{t('There are no scheduled events.')}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 184,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 4,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  subtitle: {
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
  },
});

export default ArtistEventsEmptyState;
