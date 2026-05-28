import React from 'react';
import { StyleSheet, View } from 'react-native';

import CountryCodeDropdown from '@components/fields/CountryCodeDropdown';
import CustomField from '@components/fields/CustomField';
import Spacer from '@components/Spacer';

import type { CountryCode } from '../../types/reservation';

type PhoneFieldProps = {
  label: string;
  required?: boolean;
  value: string;
  onChangeText: (v: string) => void;
  onBlur?: () => void;
  countryCodePrefix: string;
  onChangeCountryCode: (prefix: string) => void;
  countryCodes: CountryCode[];
  onDropdownOpen?: (bottomY: number) => void;
  helperText?: string;
};

const PhoneField = ({
  label,
  required,
  value,
  onChangeText,
  onBlur,
  countryCodePrefix,
  onChangeCountryCode,
  countryCodes,
  onDropdownOpen,
  helperText,
}: PhoneFieldProps) => {
  const selected = countryCodes.find((c) => c.prefix === countryCodePrefix) ?? null;

  return (
    <View style={styles.phoneRow}>
      <CountryCodeDropdown
        countryCodes={countryCodes}
        selected={selected}
        onSelect={(item) => onChangeCountryCode(item.prefix)}
        onDropdownOpen={onDropdownOpen}
      />
      <Spacer spacing={8} horizontal />
      <CustomField
        style={{ flex: 1 }}
        label={label}
        placeholder={label}
        value={value}
        onChangeText={onChangeText}
        onBlur={onBlur}
        required={required}
        keyboardType="phone-pad"
        prefix={`+${selected?.prefix ?? '30'}`}
        helperText={helperText}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  phoneRow: {
    flexDirection: 'row',
  },
});

export default PhoneField;
