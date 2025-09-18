import { Platform, StyleSheet, View } from 'react-native';
import { Controller, useFormContext } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { useT } from '@transifex/react';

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
  } = useFormContext({ mode: 'onBlur' });
  const t = useT();
  const toastConfig = getToastConfig(t);
  const { mutate, isLoading } = useMutation(otpIssue, {
    onSuccess: () => {
      navigation.navigate(PROFILE_ROUTES.OTP);
    },
    onError: () => {
      Toast.show(ProfileToastTypes[TOAST_TYPES.ERROR]);
    },
  });

  const handleCloseToast = () => Toast.hide();

  const handleOnBlur = (name: string, onBlur: () => void) => {
    onBlur();
    trigger(name);
  };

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
              onBlur={() => handleOnBlur(name, onBlur)}
              onChangeText={(text) => onChange(text)}
              label={t('New password')}
              placeholder={t('New password')}
              status="default"
              keyboardType="default"
              secureTextEntry={true}
              helperText={errors[name]?.message}
            />
          )}
        />
        <View>
          <PrimaryButton
            primaryLabel={t('Done')}
            onPress={handleSubmit(onSubmit)}
            isDisabled={!isValid || isLoading}
            isLoading={isLoading}
          />
          {Platform.OS === 'android' ? <Spacer spacing={32} /> : null}
        </View>
      </View>
      <Toast config={toastConfig} onPress={handleCloseToast} />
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
