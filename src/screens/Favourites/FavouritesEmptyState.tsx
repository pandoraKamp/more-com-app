import { Image, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { useBottomTabBarHeight } from '../../hooks/useBottomTabBarHeight';

import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

type FavouritesEmptyStateProps = {
  onPress: () => void;
};

const emptyStateImage = require('../../../assets/images/favourites_empty_state.png');

const FavouritesEmptyState = (props: FavouritesEmptyStateProps) => {
  const t = useT();
  const { onPress } = props;
  const tabBarHeight = useBottomTabBarHeight();

  return (
    <View style={[styles.container, { marginBottom: tabBarHeight }]}>
      <Image source={emptyStateImage} style={styles.image} resizeMode="contain" />
      <Spacer spacing={8} />
      <Text style={styles.title}>{t('No favourites yet? Let’s change that!')}</Text>
      <Text style={styles.subtitle}>{t('Εxplore events and save the ones you love.')}</Text>
      <Spacer spacing={16} />
      <PrimaryButton primaryLabel={t('Explore events')} onPress={onPress} fitContent />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: 64,
    height: 64,
  },
  title: {
    color: Theme.colors.black,
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    lineHeight: 24,
  },
  subtitle: {
    color: Theme.colors.grey[900],
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 18,
  },
  titleContainer: {
    paddingVertical: 24,
  },
});

export default FavouritesEmptyState;
