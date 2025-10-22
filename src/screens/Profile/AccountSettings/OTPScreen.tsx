import { useEffect, useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useFormContext } from 'react-hook-form';
import Toast from 'react-native-toast-message';
import { useT } from '@transifex/react';

import { otpIssue, renewPassword } from '@api';

import Header from '../Header';
import OTP from '@components/otp/OTP';
import { getToastConfig } from '@components/toasts/toastConfig';
import Container from '@components/Container';

import { StatusType } from '@types';
import { ProfileToastTypes } from '../../../constants/toast';
import { PROFILE_ROUTES } from '../../../constants/routes';
import LoaderOverlay from '@components/LoaderOverlay';

const OTPScreen = ({ navigation }) => {
  const t = useT();
  const toastConfig = getToastConfig(t);
  const [otp, setOtp] = useState('');
  const [isError, setIsError] = useState(false);
  const { getValues, setValue } = useFormContext();
  const newPassword = useMemo(() => getValues('newPassword'), [getValues]);
  const { mutate: updatePassword, isLoading } = useMutation(
    ({ newPassword, otp }) => renewPassword({ newPassword, otp }),
    {
      retry: 2,
      onSuccess: () => {
        navigation.navigate(PROFILE_ROUTES.PASSWORD_COMPLETION, { status: StatusType.SUCCESS });
      },
      onError: (error) => {
        if (error?.response?.data === 'Invalid') {
          setIsError(true);
          setOtp('');
        } else {
          navigation.navigate(PROFILE_ROUTES.PASSWORD_COMPLETION, { status: StatusType.ERROR });
        }
      },
    },
  );
  const { mutate: sendNewOtp } = useMutation(otpIssue, {
    onError: () => {
      Toast.show(ProfileToastTypes[StatusType.ERROR]);
    },
  });

  const handleResend = () => {
    sendNewOtp();
  };

  useEffect(() => {
    if (otp.length === 6) {
      setValue('otp', otp);
      updatePassword({ newPassword, otp });
    }
  }, [otp]);

  return (
    <Container>
      <Header title={t('Verification required')} canGoBack={true} />
      <OTP otp={otp} setOtp={setOtp} onPress={handleResend} isError={isError} setIsError={setIsError} />
      <Toast config={toastConfig} />
      <LoaderOverlay visible={isLoading} />
    </Container>
  );
};

export default OTPScreen;
