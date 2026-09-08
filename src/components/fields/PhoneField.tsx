import React from 'react';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';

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
  helperText?: string;
  autoComplete?: TextInputProps['autoComplete'];
  textContentType?: TextInputProps['textContentType'];
  inputRef?: React.RefObject<TextInput | null>;
};

const PhoneField = ({
  label,
  required,
  value,
  placeholder,
  onChangeText,
  onBlur,
  countryCodePrefix,
  onChangeCountryCode,
  countryCodes,
  helperText,
  autoComplete,
  textContentType,
  inputRef,
}: PhoneFieldProps) => {
  const selected = countryCodes.find((c) => c.prefix === countryCodePrefix) ?? null;

  return (
    <View style={styles.phoneRow}>
      <CountryCodeDropdown
        title={label}
        countryCodes={countryCodes}
        selected={selected}
        onSelect={(item) => onChangeCountryCode(item.prefix)}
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
        required={required}
        helperText={helperText}
        autoComplete={autoComplete}
        textContentType={textContentType}
        inputRef={inputRef}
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
