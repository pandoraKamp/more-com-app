import { useT } from '@transifex/react';
import { useController, useFormContext } from 'react-hook-form';
import { StyleSheet, Text, View } from 'react-native';

import { useReservationStore } from '@store';

import CustomField from '@components/fields/CustomField';
import CountryCodeDropdown from '@components/fields/CountryCodeDropdown';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { CountryCode, ReservationFormValues } from '../../types/reservation';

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

  const selectedCountry = countryCodeField.value as unknown as CountryCode;

  return (
    <View style={styles.container}>
      <Spacer spacing={24} />
      <Text style={styles.title}>{t('Contact information')}</Text>
      <Spacer spacing={16} />
      <CustomField
        label={t('First Name')}
        placeholder={t('First Name')}
        value={firstNameField.value as string}
        onChangeText={firstNameField.onChange}
        onBlur={firstNameField.onBlur}
        isDisabled={false}
      />
      <Spacer spacing={16} />
      <CustomField
        label={t('Last Name')}
        placeholder={t('Last Name')}
        value={lastNameField.value as string}
        onChangeText={lastNameField.onChange}
        onBlur={lastNameField.onBlur}
        isDisabled={false}
      />
      <Spacer spacing={16} />
      <CustomField
        label={t('Email')}
        placeholder={t('Email')}
        value={emailAddressField.value as string}
        onChangeText={emailAddressField.onChange}
        onBlur={emailAddressField.onBlur}
        isDisabled={false}
      />
      <Spacer spacing={16} />
      <View style={styles.phoneRow}>
        <CountryCodeDropdown
          countryCodes={countryCodes}
          selected={selectedCountry ?? null}
          onSelect={(item) => countryCodeField.onChange(item)}
          onDropdownOpen={onDropdownOpen}
        />
        <Spacer spacing={16} horizontal />
        <CustomField
          style={{ flex: 1 }}
          label={t('Mobile number')}
          value={field.value as string}
          onChangeText={field.onChange}
          prefix={`+${selectedCountry?.prefix ?? '30'}`}
          placeholder={t('Mobile number')}
          onBlur={() => {
            field.onBlur();
            if ((field.value as string)?.length > 2) {
              setShouldUpdateUserMobile(true);
            }
          }}
          isDisabled={false}
          keyboardType="phone-pad"
        />
      </View>
      <Spacer spacing={16} />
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
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default GuestContactForm;
