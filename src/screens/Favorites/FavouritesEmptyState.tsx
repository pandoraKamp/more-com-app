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
      <View style={styles.container}>
        <MoreIcons size={44} name="heart" color={Theme.colors.grey[700]} />
        <Spacer spacing={8} />
        <Text style={styles.title}>{t('There are no favourites at the moment.')}</Text>
        <Spacer spacing={8} />
        <Text style={styles.subtitle}>
          {t('Redirect to search or click the button to explore and save events to your favourites.')}
        </Text>
        <Spacer spacing={24} />
        <PrimaryButton primaryLabel={t('Explore events')} onPress={onPress} />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.white,
    padding: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  title: {
    color: Theme.colors.black,
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 24,
  },
  subtitle: {
    color: Theme.colors.grey[700],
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
