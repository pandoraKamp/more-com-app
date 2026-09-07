import { useT } from '@transifex/react';
import { useController, useFormContext } from 'react-hook-form';
import { StyleSheet, Text, View } from 'react-native';

import { useAuthStore, useReservationStore } from '@store';

import CustomField from '@components/fields/CustomField';
import PhoneField from '@components/fields/PhoneField';
import Spacer from '@components/Spacer';
import RegisteredFieldView from './RegisteredFieldView';

import { Theme } from '@theme';
import type { ReservationFormValues } from '../../types/reservation';

const GuestContactForm = () => {
  const t = useT();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const setShouldUpdateUserMobile = useReservationStore((state) => state.setShouldUpdateUserMobile);
  const countryCodes = useReservationStore((state) => state.countryCodes);
  const { control, setValue, trigger, clearErrors } = useFormContext<ReservationFormValues>();
  const requiredMsg = t('This field is mandatory');
  const { field, fieldState: phoneState } = useController<ReservationFormValues>({
    name: 'phonenumber',
    control,
    rules: {
      required: requiredMsg,
      validate: (val) => {
        const v = String(val ?? '');
        if (!v) return true;
        return /^\d{6,15}$/.test(v) ? true : t('Invalid phone number');
      },
    },
  });
  const { field: countryCodeField, fieldState: countryCodeState } = useController<ReservationFormValues>({
    name: 'countryCode',
    control,
    rules: { required: requiredMsg },
  });
  const { field: firstNameField, fieldState: firstNameState } = useController<ReservationFormValues>({
    name: 'firstName',
    control,
    rules: { required: requiredMsg },
  });
  const { field: lastNameField, fieldState: lastNameState } = useController<ReservationFormValues>({
    name: 'lastName',
    control,
    rules: { required: requiredMsg },
  });
  const { field: emailAddressField, fieldState: emailState } = useController<ReservationFormValues>({
    name: 'email',
    control,
    rules: {
      required: requiredMsg,
      validate: (val) => {
        const v = String(val ?? '');
        if (!v) return true;
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? true : t('Invalid email address');
      },
    },
  });

  const handlePhoneBlur = () => {
    const phoneVal = field.value as string;
    setValue(field.name, phoneVal.replace(/\s/g, ''));
    field.onBlur();
  };

  const makeChangeHandler = (
    rhfOnChange: (...args: any[]) => void,
    hasError: boolean,
    fieldName: keyof ReservationFormValues,
  ) => (val: string) => {
    rhfOnChange(val);
    if (hasError) {
      if (val) trigger(fieldName);
      else clearErrors(fieldName);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('Contact information')}</Text>
      <Spacer spacing={16} />
      <RegisteredFieldView fieldName="firstName">
        <CustomField
          label={t('First Name')}
          placeholder={t('First Name')}
          value={firstNameField.value as string}
          onChangeText={makeChangeHandler(firstNameField.onChange, !!firstNameState.error, 'firstName')}
          onBlur={firstNameField.onBlur}
          isDisabled={false}
          autoComplete="given-name"
          helperText={firstNameState.error?.message}
          required={true}
        />
      </RegisteredFieldView>
      <Spacer spacing={16} />
      <RegisteredFieldView fieldName="lastName">
        <CustomField
          label={t('Last Name')}
          placeholder={t('Last Name')}
          value={lastNameField.value as string}
          onChangeText={makeChangeHandler(lastNameField.onChange, !!lastNameState.error, 'lastName')}
          onBlur={lastNameField.onBlur}
          isDisabled={false}
          autoComplete="family-name"
          helperText={lastNameState.error?.message}
          required={true}
        />
      </RegisteredFieldView>
      <Spacer spacing={16} />
      <RegisteredFieldView fieldName="email">
        <CustomField
          label={t('Email')}
          placeholder={t('Email')}
          value={emailAddressField.value as string}
          onChangeText={makeChangeHandler(emailAddressField.onChange, !!emailState.error, 'email')}
          onBlur={emailAddressField.onBlur}
          isDisabled={false}
          helperText={emailState.error?.message}
          required={true}
        />
      </RegisteredFieldView>
      <Spacer spacing={16} />
      <RegisteredFieldView fieldName="countryCode">
        <PhoneField
          label={t('Mobile number')}
          placeholder={t('Mobile number')}
          value={field.value as string}
          onChangeText={(v) => {
            field.onChange(v);
            if (phoneState.error) {
              if (v) trigger('phonenumber');
              else clearErrors('phonenumber');
            }
          }}
          onBlur={() => {
            handlePhoneBlur();
            if ((field.value as string)?.length > 2) {
              if (isAuthenticated) setShouldUpdateUserMobile(true);
            }
          }}
          countryCodePrefix={(countryCodeField.value as string) ?? '30'}
          onChangeCountryCode={countryCodeField.onChange}
          countryCodes={countryCodes}
          autoComplete="tel-national"
          textContentType="telephoneNumber"
          helperText={phoneState.error?.message ?? countryCodeState.error?.message}
          required={true}
        />
      </RegisteredFieldView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    zIndex: 1,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
  },
});

export default GuestContactForm;
