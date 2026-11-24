import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';
import { PrimaryButton } from '@components/buttons';
import { useEventDetailsStore } from '@store';

import { Theme } from '@theme';
import { useT } from '@transifex/react';

type EventDetailsButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
};

const EventDetailsButton = ({ label, onPress, loading = false }: EventDetailsButtonProps) => {
  const t = useT();
  const price = useEventDetailsStore((state) => state.content?.fromPrice);
  const isVisible = useEventDetailsStore((state) => state.content?.fromPriceIsVisible);
  const dates = useEventDetailsStore((state) => state.dates ?? []);
  const isEventSoldOut = dates.every((date) => date.soldOut);

  return (
    <Animated.View style={styles.container} exiting={FadeOut.duration(250)}>
      {isEventSoldOut ? (
        <>
          <View style={{ flex: 1 }}>
            <Text style={styles.subtitle}>{t('No tickets available')}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <PrimaryButton primaryLabel={label} onPress={onPress} isDisabled={true} fitContent />
          </View>
        </>
      ) : isVisible && !isEventSoldOut ? (
        <>
          <View style={{ flex: 1 }}>
            <Text style={styles.price}>{`From ${Number(price)?.toFixed(2)}€`}</Text>
            <Text style={styles.subtitle}>{t('Multiple dates available')}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <PrimaryButton primaryLabel={label} onPress={onPress} isLoading={loading} />
          </View>
        </>
      ) : (
        <PrimaryButton primaryLabel={label} onPress={onPress} isLoading={loading} />
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.white,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 48 : 32,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.grey[600],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  price: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  subtitle: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default EventDetailsButton;
