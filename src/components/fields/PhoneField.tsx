import React from 'react';
import { StyleSheet, TextInputProps, View } from 'react-native';

import CountryCodeDropdown from '@components/fields/CountryCodeDropdown';
import CustomField from '@components/fields/CustomField';
import Spacer from '@components/Spacer';

import type { CountryCode } from '../../types/reservation';

type PhoneFieldProps = {
  label: string;
  required?: boolean;
  value: string;
  placeholder: string;
  onChangeText: (v: string) => void;
  onBlur?: () => void;
  countryCodePrefix: string;
  onChangeCountryCode: (prefix: string) => void;
  countryCodes: CountryCode[];
  onDropdownOpen?: (bottomY: number) => void;
  helperText?: string;
  autoComplete?: TextInputProps['autoComplete'];
  textContentType?: TextInputProps['textContentType'];
};

const PhoneField = ({
  label,
  value,
  placeholder,
  onChangeText,
  onBlur,
  countryCodePrefix,
  onChangeCountryCode,
  countryCodes,
  onDropdownOpen,
  helperText,
  autoComplete,
  textContentType,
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
      <Spacer spacing={16} horizontal />
      <CustomField
        style={{ flex: 1 }}
        label={label}
        value={value}
        onChangeText={onChangeText}
        onBlur={onBlur}
        keyboardType="phone-pad"
        prefix={`+${selected?.prefix ?? '30'}`}
        placeholder={placeholder}
        helperText={helperText}
        autoComplete={autoComplete}
        textContentType={textContentType}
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
