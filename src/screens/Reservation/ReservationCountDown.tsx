import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import LottieView from 'lottie-react-native';

import { useReservationStore } from '@store';


import { Theme } from '@theme';

const formatTime = (totalSeconds: number): string => {
  const clamped = Math.max(0, totalSeconds);
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

const ReservationCountDown = () => {
  const expiresAt = useReservationStore((state) => state.reservationData?.expiresAt);
  const setIsExpired = useReservationStore((state) => state.setIsExpired);

  const getSecondsLeft = () => {
    if (!expiresAt) return 0;
    return Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000);
  };

  const [secondsLeft, setSecondsLeft] = useState(getSecondsLeft);
  const totalSecondsRef = useRef<number>(getSecondsLeft());

  useEffect(() => {
    if (!expiresAt) return;
    const initial = getSecondsLeft();
    totalSecondsRef.current = initial > 0 ? initial : 10 * 60;
    setSecondsLeft(initial);
    const interval = setInterval(() => {
      const s = getSecondsLeft();
      setSecondsLeft(s);
      if (s <= 0) {
        setIsExpired(true);
        clearInterval(interval);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  const isUrgent = secondsLeft < 30;
  const progress = Math.max(0, Math.min(1, 1 - secondsLeft / totalSecondsRef.current));

  return (
    <View style={[styles.container, isUrgent && styles.containerUrgent]}>
      <LottieView
        source={require('../../../assets/animations/Timer.json')}
        progress={progress}
        loop={false}
        colorFilters={[
          {
            keypath: 'Shape Layer 4.Ellipse 1.Stroke 1',
            color: isUrgent ? Theme.colors.red[500] : Theme.colors.orange[500],
          },
          {
            keypath: 'Shape Layer 1.Ellipse 1.Stroke 1',
            color: isUrgent ? Theme.colors.red[500] : Theme.colors.orange[500],
          },
        ]}
        style={{ width: 18, height: 18, margin: 4 }}
        resizeMode="contain"
      />
      <Text style={[styles.countdownText, isUrgent && styles.countdownTextUrgent]}>{formatTime(secondsLeft)}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 1,
    paddingLeft: 4,
    paddingRight: 8,
    backgroundColor: Theme.colors.orange[50],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.orange[500],
    flexDirection: 'row',
    alignItems: 'center',
    width: 73,
  },
  containerUrgent: {
    backgroundColor: Theme.colors.red[50],
    borderColor: Theme.colors.red[500],
  },
  countdownText: {
    color: Theme.colors.orange[500],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
  },
  countdownTextUrgent: {
    color: Theme.colors.red[500],
  },
});
export default ReservationCountDown;
