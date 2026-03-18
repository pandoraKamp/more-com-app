import React, { useEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import LottieView from 'lottie-react-native';
import { useT } from '@transifex/react';

import { useOrdersStore } from '@store';
import { addToCalendar } from '@utils/orderDetailsHelpers';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';

const animationSource = require('../../../assets/animations/plus_to_checkmark.json');
const calendarIcon = require('../../../assets/images/calendarIcon.png');

const CalendarButton = () => {
  const t = useT();
  const lottieRef = React.useRef<LottieView>(null);
  const orderDetails = useOrdersStore((state) => state.orderDetails);
  const calendarEventsAdded = useOrdersStore((state) => state.calendarEventsAdded);

  const isAdded = orderDetails ? calendarEventsAdded.includes(orderDetails.playId) : false;

  const onPress = async () => {
    if (!orderDetails) return;

    const success = await addToCalendar(orderDetails);
    if (success) {
      lottieRef.current?.play();
    }
  };

  useEffect(() => {
    if (isAdded) {
      // Go to end frame of animation (checkmark)
      lottieRef.current?.play(60, 60);
    } else {
      lottieRef.current?.reset();
    }
  }, [isAdded]);

  return (
    <View style={{ paddingHorizontal: 16 }}>
      <Pressable style={styles.container} onPress={onPress}>
        <View style={styles.row}>
          <Image source={calendarIcon} style={{ width: 32, height: 32 }} />
          <Spacer spacing={4} horizontal />
          <Text style={styles.label}>{t('Add event to Calendar')}</Text>
        </View>
        <LottieView
          ref={lottieRef}
          source={animationSource}
          autoPlay={false}
          loop={false}
          style={{ height: 24, width: 24 }}
        />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Theme.colors.white,
    padding: 8,
    borderRadius: 8,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default CalendarButton;
