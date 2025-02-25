import { SafeAreaView } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useFormContext } from 'react-hook-form';

import { renewPassword } from '@api';

import Header from '../components/Header';
import OTP from '@components/otp/OTP';

import { StatusType } from '@types';

const OTPScreen = ({ navigation }) => {
  const [otp, setOtp] = useState('');
  const { getValues } = useFormContext();
  const { mutate } = useMutation(({ newPassword, otp }) => renewPassword({ newPassword, otp }), {
    retry: 2,
    onSuccess: () => {
      navigation.navigate('PasswordCompletion', { status: StatusType.SUCCESS });
    },
    onError: () => {
      navigation.navigate('PasswordCompletion', { status: StatusType.ERROR });
    },
  });

  useEffect(() => {
    if (otp.length === 6) {
      const newPassword = getValues('newPassword');
      mutate({ newPassword, otp });
    }
  }, [otp]);

  return (
    <SafeAreaView style={{ paddingHorizontal: 25 }}>
      <Header title="Verification required" canGoBack={true} />
      <OTP otp={otp} setOtp={setOtp} />
    </SafeAreaView>
  );
};

export default OTPScreen;
