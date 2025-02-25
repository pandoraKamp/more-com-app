import { Theme } from '@theme';
import { useState, useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';

const formatTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

type CountDownProps = {
  timeLeft: number;
  setTimeLeft: (time: number) => void;
  setDisabled: (disabled: boolean) => void;
};

const CountDown = (props: CountDownProps) => {
  const { timeLeft, setTimeLeft, setDisabled } = props;

  useEffect(() => {
    if (timeLeft <= 0) {
      setDisabled(false);
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prevTime) => prevTime - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  return <Text style={styles.text}>{formatTime(timeLeft)}</Text>;
};

const styles = StyleSheet.create({
  text: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.caption,
  },
});

export default CountDown;
