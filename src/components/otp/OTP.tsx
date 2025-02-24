import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import PinInput from './PinInput';

type OTPProps = {
  otp: string;
  setOtp: (otp: string) => void;
}

const OTP = (props: OTPProps) => {
  const { otp, setOtp } = props;
  const [disabled, setDisabled] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{'To continue, please enter the code you have received on your mobile phone'}</Text>
      <Spacer spacing={20} />
      <View style={styles.otpContainer}>
        <PinInput otp={otp} setOtp={setOtp} />
      </View>
      <Spacer spacing={80} />
      <Text style={styles.caption}>{'A new OTP can be sent in:'}</Text>
      <Spacer spacing={8} />
      <View style={styles.row}>
        <Text style={styles.subtitle}>{'Code not received?'}</Text>
        <Spacer spacing={8} horizontal />
        <TouchableOpacity onPress={() => {}}>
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
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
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
