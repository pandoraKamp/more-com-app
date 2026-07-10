import { useT } from '@transifex/react';
import { useController, useFormContext } from 'react-hook-form';
import { StyleSheet, Text, View } from 'react-native';

import { useReservationStore } from '@store';

import CustomField from '@components/fields/CustomField';
import PhoneField from '@components/fields/PhoneField';
import Spacer from '@components/Spacer';
import RegisteredFieldView from './RegisteredFieldView';

import { Theme } from '@theme';
import type { ReservationFormValues } from '../../types/reservation';

const GuestContactForm = ({ onDropdownOpen }: { onDropdownOpen?: (y: number) => void }) => {
  const t = useT();
  const setShouldUpdateUserMobile = useReservationStore((state) => state.setShouldUpdateUserMobile);
  const countryCodes = useReservationStore((state) => state.countryCodes);
  const { control } = useFormContext<ReservationFormValues>();
  const { field } = useController<ReservationFormValues>({ name: 'phonenumber', control, rules: { required: true } });
  const { field: countryCodeField } = useController<ReservationFormValues>({
    name: 'countryCode',
    control,
    rules: { required: true },
  });
  const { field: firstNameField } = useController<ReservationFormValues>({
    name: 'firstName',
    control,
    rules: { required: true },
  });
  const { field: lastNameField } = useController<ReservationFormValues>({
    name: 'lastName',
    control,
    rules: { required: true },
  });
  const { field: emailAddressField } = useController<ReservationFormValues>({
    name: 'email',
    control,
    rules: { required: true },
  });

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
        />
      </RegisteredFieldView>
      <Spacer spacing={16} />
      <RegisteredFieldView fieldName="email">
        <CustomField
          label={t('Email')}
          placeholder={t('Email')}
          value={emailAddressField.value as string}
          onChangeText={emailAddressField.onChange}
          onBlur={emailAddressField.onBlur}
          isDisabled={false}
        />
      </RegisteredFieldView>
      <Spacer spacing={16} />
      <RegisteredFieldView fieldName="countryCode">
      <PhoneField
        label={t('Mobile number')}
        value={field.value as string}
        onChangeText={field.onChange}
        onBlur={() => {
          field.onBlur();
          if ((field.value as string)?.length > 2) {
            setShouldUpdateUserMobile(true);
          }
        }}
        countryCodePrefix={(countryCodeField.value as string) ?? '30'}
        onChangeCountryCode={countryCodeField.onChange}
        countryCodes={countryCodes}
        onDropdownOpen={onDropdownOpen}
      />
      </RegisteredFieldView>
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
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
  },

});

export default GuestContactForm;
