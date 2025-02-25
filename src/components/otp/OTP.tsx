import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import PinInput from './PinInput';
import CountDown from './CountDown';

type OTPProps = {
  otp: string;
  isError: boolean;
  setIsError: (isError: boolean) => void;
  setOtp: (otp: string) => void;
  onPress: () => void;
};

const OTP = (props: OTPProps) => {
  const { otp, setOtp, isError, setIsError, onPress } = props;
  const [disabled, setDisabled] = useState(true);
  const [timeLeft, setTimeLeft] = useState<number>(60);

  const handleOnPress = () => {
    onPress();
    setDisabled(true);
    setTimeLeft(60);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{'To continue, please enter the code you have received on your mobile phone'}</Text>
      <Spacer spacing={20} />
      <PinInput otp={otp} setOtp={setOtp} isError={isError} setIsError={setIsError} />
      <Spacer spacing={80} />
      <View style={styles.row}>
        <Text style={styles.caption}>{'A new OTP can be sent in:'}</Text>
        <Spacer spacing={4} horizontal />
        <CountDown setDisabled={setDisabled} timeLeft={timeLeft} setTimeLeft={setTimeLeft} />
      </View>
      <Spacer spacing={8} />
      <View style={styles.row}>
        <Text style={styles.subtitle}>{'Code not received?'}</Text>
        <Spacer spacing={8} horizontal />
        <TouchableOpacity onPress={handleOnPress} disabled={disabled}>
          <Text style={[styles.subtitle, { color: disabled ? Theme.colors.darkBlue[200] : Theme.colors.purple[500] }]}>
            {'Resend'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
    lineHeight: 24,
  },
  caption: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default OTP;
