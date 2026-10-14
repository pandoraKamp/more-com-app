import { useRef, useState } from 'react';
import { useT } from '@transifex/react';
import { useController, useFormContext } from 'react-hook-form';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAuthStore, useReservationStore, useUserStore } from '@store';

import CustomField from '@components/fields/CustomField';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import GuestContactForm from './GuestContactForm';
import RegisteredFieldView from './RegisteredFieldView';

import { Theme } from '@theme';
import type { ReservationFormValues } from '../../types/reservation';
import PhoneField from '@components/fields/PhoneField';

const ContactDetails = ({ icon, label }: { icon: string; label: string }) => {
  const t = useT();
  return (
    <View style={styles.row}>
      <MoreIcons name={icon} size={24} color={Theme.colors.darkBlue[900]} />
      <Spacer spacing={8} horizontal />
      <Text style={styles.label}>{t(label)}</Text>
    </View>
  );
};

const ReservationContactDetails = () => {
  const t = useT();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const phoneNumber = useUserStore((state) => state.user?.phonenumber);
  const countryCodes = useReservationStore((state) => state.countryCodes);
  const emailAddress = useUserStore((state) => state.user?.email);
  const [prefix, number] = phoneNumber ? phoneNumber.split(' ') : ['', ''];
  const setShouldUpdateUserMobile = useReservationStore((state) => state.setShouldUpdateUserMobile);
  const countryCode = useReservationStore((state) => state.countryCodes.find((code) => code.code === prefix));
  const [isSelected, setSelected] = useState(true);
  const { control, setValue, trigger, clearErrors } = useFormContext<ReservationFormValues>();
  const requiredMsg = t('This field is mandatory');
  const { field, fieldState: phoneState } = useController<ReservationFormValues>({
    name: 'phonenumber',
    control,
    rules: {
      required: requiredMsg,
      validate: (value) => /^\d{6,15}$/.test(value as string) || t('Invalid phone number'),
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
  const { field: emailField, fieldState: emailState } = useController<ReservationFormValues>({
    name: 'email',
    control,
    rules: { required: requiredMsg },
  });
  const phoneInputRef = useRef<TextInput>(null);

  const focusPhoneField = () => {
    setTimeout(() => phoneInputRef.current?.focus(), 50);
  };

  const onPress = () => {
    setShouldUpdateUserMobile(!isSelected);
    setSelected((prev) => !prev);
  };

  const handlePhoneBlur = () => {
    setValue(field.name, field.value.replace(/\s/g, ''));
    field.onBlur();
  };

  if (!isAuthenticated) {
    return <GuestContactForm />;
  }

  if (!number || (number && number.length <= 2) || (!emailAddress && emailAddress !== '')) {
    // Handle the case of no phone number
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{t('Contact information')}</Text>
        <Spacer spacing={16} />
        <RegisteredFieldView fieldName="firstName">
          <CustomField
            label={t('First Name')}
            placeholder={t('First Name')}
            value={firstNameField.value as string}
            onChangeText={(v) => {
              firstNameField.onChange(v);
              if (firstNameState.error) {
                if (v) trigger('firstName');
                else clearErrors('firstName');
              }
            }}
            onBlur={firstNameField.onBlur}
            isDisabled={false}
            helperText={firstNameState.error?.message}
            required={true}
            autoComplete="off"
            textContentType="none"
            autoCorrect={false}
            spellCheck={false}
          />
        </RegisteredFieldView>
        <Spacer spacing={16} />
        <RegisteredFieldView fieldName="lastName">
          <CustomField
            label={t('Last Name')}
            placeholder={t('Last Name')}
            value={lastNameField.value as string}
            onChangeText={(v) => {
              lastNameField.onChange(v);
              if (lastNameState.error) {
                if (v) trigger('lastName');
                else clearErrors('lastName');
              }
            }}
            onBlur={lastNameField.onBlur}
            isDisabled={false}
            helperText={lastNameState.error?.message}
            required={true}
            autoComplete="off"
            textContentType="none"
            autoCorrect={false}
            spellCheck={false}
          />
        </RegisteredFieldView>
        <Spacer spacing={16} />
        <RegisteredFieldView fieldName="email">
          <CustomField
            label={t('Email')}
            placeholder={t('Email')}
            value={emailField.value as string}
            onChangeText={(v) => {
              emailField.onChange(v);
              if (emailState.error) {
                if (v) trigger('email');
                else clearErrors('email');
              }
            }}
            onBlur={emailField.onBlur}
            isDisabled={!!emailAddress}
            helperText={emailState.error?.message}
            required={true}
            keyboardType="email-address"
            autoComplete="off"
            textContentType="none"
            autoCorrect={false}
            spellCheck={false}
            autoCapitalize="none"
            returnKeyType="next"
            onSubmitEditing={focusPhoneField}
          />
        </RegisteredFieldView>
        <Spacer spacing={16} />
        <RegisteredFieldView fieldName="phonenumber">
          <PhoneField
            label={t('Mobile number')}
            placeholder={t('Mobile number')}
            value={field.value as string}
            inputRef={phoneInputRef}
            onChangeText={(v) => {
              field.onChange(v);
              if (phoneState.error) {
                if (v) trigger('phonenumber');
                else clearErrors('phonenumber');
              }
            }}
            onBlur={() => {
              handlePhoneBlur();
            }}
            autoComplete="off"
            textContentType="none"
            countryCodePrefix={(countryCodeField.value as string) ?? '30'}
            onChangeCountryCode={countryCodeField.onChange}
            countryCodes={countryCodes ?? []}
            helperText={phoneState.error?.message ?? countryCodeState.error?.message}
            required={true}
          />
        </RegisteredFieldView>
        <Spacer spacing={16} />
        <Pressable style={styles.row} onPress={onPress} accessibilityRole="checkbox">
          <MoreIcons
            name={isSelected ? 'checkbox-true' : 'checkbox-false'}
            size={16}
            color={isSelected ? Theme.colors.purple[500] : Theme.colors.grey[600]}
          />
          <Spacer spacing={8} horizontal />
          <Text style={styles.caption}>{t('Save info to my user account.')}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('Contact information')}</Text>
      <Spacer spacing={12} />
      <ContactDetails icon="envelope" label={emailAddress ?? ''} />
      <Spacer spacing={4} />
      <ContactDetails icon="phone" label={`+${phoneNumber}`} />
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
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    lineHeight: Theme.fonts.fontSize.body2,
  },
  caption: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
  },
});

export default ReservationContactDetails;
