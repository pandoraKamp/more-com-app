import { PrimaryButton } from '@components/buttons';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';

type FavouritesEmptyStateProps = {
  onPress: () => void;
};

const FavouritesEmptyState = (props: FavouritesEmptyStateProps) => {
  const t = useT();
  const { onPress } = props;

  return (
    <>
      <Spacer spacing={24} />
      <Spacer spacing={150} />
      <View style={styles.container}>
        <MoreIcons size={64} name="heart1" color={Theme.colors.grey[700]} />
        <Spacer spacing={8} />
        <Text style={styles.title}>{t('No favourites yet? Let’s change that!')}</Text>
        <Spacer spacing={8} />
        <Text style={styles.subtitle}>{t('Εxplore events and save the ones you love.')}</Text>
        <Spacer spacing={16} />
        <PrimaryButton primaryLabel={t('Explore events')} onPress={onPress} fitContent />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    borderRadius: 8,
    alignItems: 'center',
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
