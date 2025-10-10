import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';


const OrdersEmptyState = () => {
  const t = useT();

  return (
    <>
      <Spacer spacing={24} />
      <Spacer spacing={150} />
      <View style={styles.container}>
        <MoreIcons size={64} name="ticket" color={Theme.colors.grey[700]} />
        <Spacer spacing={8} />
        <Text style={styles.title}>{t('Looks like you haven’t attended any events yet.')}</Text>
        <Spacer spacing={8} />
        <Text style={styles.subtitle}>{t('Check back after your next event!')}</Text>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flax: 1,
    borderRadius: 8,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: 64, height: 64 },
  title: {
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  subtitle: {
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.grey[700],
  },
});

export default OrdersEmptyState;
