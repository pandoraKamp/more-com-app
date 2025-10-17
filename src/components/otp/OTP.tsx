import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import PinInput from './PinInput';
import CountDown from './CountDown';

import { Theme } from '@theme';

type OTPProps = {
  otp: string;
  isError: boolean;
  setIsError: (isError: boolean) => void;
  setOtp: (otp: string) => void;
  onPress: () => void;
};

const OTP = (props: OTPProps) => {
  const t = useT();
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
      <Text style={styles.title}>{t('To continue, please enter the code you have received on your email.')}</Text>
      <Spacer spacing={20} />
      <PinInput otp={otp} setOtp={setOtp} isError={isError} setIsError={setIsError} />
      <Spacer spacing={80} />
      <View style={styles.row}>
        <Text style={styles.caption}>{t('A new OTP can be sent in:')}</Text>
        <Spacer spacing={4} horizontal />
        <CountDown setDisabled={setDisabled} timeLeft={timeLeft} setTimeLeft={setTimeLeft} />
      </View>
      <Spacer spacing={8} />
      <View style={styles.row}>
        <Text style={styles.subtitle}>{t('Code not received?')}</Text>
        <Spacer spacing={8} horizontal />
        <TouchableOpacity onPress={handleOnPress} disabled={disabled}>
          <Text style={[styles.subtitle, { color: disabled ? Theme.colors.darkBlue[200] : Theme.colors.purple[500] }]}>
            {t('Resend')}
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
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    lineHeight: 18,
  },
  caption: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default OTP;
