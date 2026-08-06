import { StyleSheet, View } from 'react-native';
import { Controller, useFormContext } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { useT } from '@transifex/react';
import { useState } from 'react';

import { otpIssue } from '@api';

import Header from '../Header';
import Spacer from '@components/Spacer';
import CustomField from '@components/fields/CustomField';
import { PrimaryButton } from '@components/buttons';
import { getToastConfig } from '@components/toasts/toastConfig';
import Container from '@components/Container';

import { Theme } from '@theme';
import { ProfileToastTypes } from '../../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { PROFILE_ROUTES } from '../../../constants/routes';

const ChangePassword = ({ navigation }) => {
  const {
    control,
    trigger,
    handleSubmit,
    formState: { isValid, errors },
  } = useFormContext();
  const t = useT();
  const toastConfig = getToastConfig(t);
  const [passwordLength, setPasswordLength] = useState(0);

  const { mutate, isPending: isLoading } = useMutation({
    mutationFn: otpIssue,
    onSuccess: () => {
      navigation.navigate(PROFILE_ROUTES.OTP);
    },
    onError: () => {
      Toast.show(ProfileToastTypes[TOAST_TYPES.ERROR]);
    },
  });

  const onSubmit = () => {
    mutate();
  };

  return (
    <Container>
      <Header title={t('Change password')} canGoBack={true} />
      <Spacer spacing={16} />
      <View style={styles.subContainer}>
        <Controller
          control={control}
          rules={{
            minLength: 8,
            maxLength: 16,
            required: true,
            pattern: {
              value: /^(?=.*[A-Za-z])(?=.*\d)(?=.*[!@#$%^&*]).+$/,
              message: t(
                'Password must include 8-16 characteers without spaces,at least one character,one number and one special character(ex. !@#$%^&*)',
              ),
            },
          }}
          name={'newPassword'}
          render={({ field: { name, onBlur, onChange, value } }) => (
            <CustomField
              value={value}
              onChangeText={(text) => {
                onChange(text);
                setPasswordLength(text.length);
              }}
              label={t('New password')}
              placeholder={t('New password')}
              status="default"
              keyboardType="default"
              secureTextEntry={true}
              helperText={errors[name]?.message as string}
              backgroundColor={Theme.colors.grey[300]}
            />
          )}
        />
        <View>
          <PrimaryButton
            primaryLabel={t('Done')}
            onPress={passwordLength < 8 ? trigger() : handleSubmit(onSubmit)}
            isDisabled={passwordLength < 8}
            isLoading={isLoading}
          />
          <Spacer spacing={32} />
        </View>
      </View>
      <Toast config={toastConfig} />
    </Container>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.grey[300],
  },
  subContainer: { justifyContent: 'space-between', flex: 1 },
});

export default ChangePassword;
