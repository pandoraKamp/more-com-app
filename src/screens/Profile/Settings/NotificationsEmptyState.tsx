import Container from '@components/Container';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Header from '../Header';
import { useRoute } from '@react-navigation/native';

const imagePath = require('../../../../assets/images/newsletter.png');

const NotificationsEmptyState = () => {
  const t = useT();
  const route = useRoute();
  const { goBackDestination } = route.params || {};

  return (
    <Container>
      <Header title={t('Notifications')} canGoBack={true} goBackDestination={goBackDestination} />
      <View style={styles.container}>
        <Image source={imagePath} style={styles.image} />
        <Spacer spacing={8} />
        <Text style={styles.title}>{t('No notifications yet. Stay tuned!')}</Text>
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    top: -60,
  },
  image: {
    width: 64,
    height: 64,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    lineHeight: 18,
  },
  titleContainer: {
    paddingVertical: 24,
  },
});

export default NotificationsEmptyState;
