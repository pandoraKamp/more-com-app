import React, { useRef, useState } from 'react';
import { NativeSyntheticEvent, StyleSheet, Text, TextInput, TextInputKeyPressEventData, View } from 'react-native';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import PinInput from './PinInput';

const OTP = () => {
  const [otp, setOtp] = useState('');
  console.log({ otp });
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{'To continue, please enter the code you have received on your mobile phone'}</Text>
      <Spacer spacing={20} />
      <View style={styles.otpContainer}>
        <PinInput otp={otp} setOtp={setOtp} />
      </View>
      <Spacer spacing={80} />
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
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
});

export default OTP;
