import { useState } from 'react';
import { useT } from '@transifex/react';
import { useController, useFormContext } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuthStore, useReservationStore, useUserStore } from '@store';

import CustomField from '@components/fields/CustomField';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import GuestContactForm from './GuestContactForm';
import RegisteredFieldView from './RegisteredFieldView';

import { Theme } from '@theme';
import type { ReservationFormValues } from '../../types/reservation';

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

const ReservationContactDetails = ({ onDropdownOpen }: { onDropdownOpen?: (y: number) => void }) => {
  const t = useT();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const phoneNumber = useUserStore((state) => state.user?.phonenumber);
  const emailAddress = useUserStore((state) => state.user?.email);
  const [prefix, number] = phoneNumber ? phoneNumber.split(' ') : ['', ''];
  const setShouldUpdateUserMobile = useReservationStore((state) => state.setShouldUpdateUserMobile);
  const countryCode = useReservationStore((state) => state.countryCodes.find((code) => code.code === prefix));
  const [isSelected, setSelected] = useState(true);
  const { control } = useFormContext<ReservationFormValues>();
  const requiredMsg = t('This field is mandatory');
  const { field, fieldState: phoneState } = useController<ReservationFormValues>({
    name: 'phonenumber',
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
  const onPress = () => {
    setSelected((prev) => !prev);
  };

  if (!isAuthenticated) {
    return <GuestContactForm onDropdownOpen={onDropdownOpen} />;
  }

  if (!number || (number && number.length <= 2)) {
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
            onChangeText={firstNameField.onChange}
            onBlur={firstNameField.onBlur}
            isDisabled={false}
            autoComplete="given-name"
            helperText={firstNameState.error?.message}
          />
        </RegisteredFieldView>
        <Spacer spacing={16} />
        <RegisteredFieldView fieldName="lastName">
          <CustomField
            label={t('Last Name')}
            placeholder={t('Last Name')}
            value={lastNameField.value as string}
            onChangeText={lastNameField.onChange}
            onBlur={lastNameField.onBlur}
            isDisabled={false}
            autoComplete="family-name"
            helperText={lastNameState.error?.message}
          />
        </RegisteredFieldView>
        <Spacer spacing={16} />
        <CustomField label={t('Email')} value={emailAddress} isDisabled />
        <Spacer spacing={16} />
        <RegisteredFieldView fieldName="phonenumber">
          <CustomField
            label={t('Mobile number')}
            prefix={`+${prefix !== '' && countryCode?.prefix ? countryCode?.prefix : '30'}`}
            value={field.value as string}
            onChangeText={field.onChange}
            onBlur={() => {
              field.onBlur();
              if ((field.value as string)?.length > 2) {
                setShouldUpdateUserMobile(true);
              }
            }}
            isDisabled={false}
            keyboardType="phone-pad"
            autoComplete="tel-national"
            textContentType="telephoneNumber"
            helperText={phoneState.error?.message}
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
          <Text style={{ flex: 1 }}>{t('Save info to my user account.')}</Text>
        </Pressable>
        <Spacer spacing={24} />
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
      <Spacer spacing={24} />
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
});

export default ReservationContactDetails;
