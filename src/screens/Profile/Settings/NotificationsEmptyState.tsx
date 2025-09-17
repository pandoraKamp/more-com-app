import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { Image, StyleSheet, Text, View } from 'react-native';

const imagePath = require('../../../../assets/images/newsletter.png');

const NotificationsEmptyState = () => {
  const t = useT();

  return (
    <>
      <View style={styles.container}>
        <Image source={imagePath} style={styles.image} />
        <Spacer spacing={8} />
        <Text style={styles.title}>{t('You do not have any notifications at the moment.')}</Text>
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
  image: {
    width: 64,
    height: 64,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 18,
  },
  titleContainer: {
    paddingVertical: 24,
  },
});

export default NotificationsEmptyState;
