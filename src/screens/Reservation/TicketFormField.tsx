import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import RenderHTML from 'react-native-render-html';

import { useReservationStore } from '@store';

import CustomField from '@components/fields/CustomField';
import PhoneField from '@components/fields/PhoneField';
import PicklistField from '@components/fields/PicklistField';
import DateField from '@components/fields/DateField';
import CheckboxField from '@components/fields/CheckboxField';

import { Theme } from '@theme';
import type { TicketPersonFormField } from '../../types/reservation';

export enum DataTypeCode {
  text = 0,
  checkbox = 1,
  number = 2,
  date = 3,
  dropdown = 4,
  warningMessage = 7,
}

type TicketFormFieldProps = {
  field: TicketPersonFormField;
  value: string | boolean;
  onChange: (value: string | boolean) => void;
  countryCodeValue?: string;
  onChangeCountryCode?: (value: string) => void;
};

const TicketFormField = ({ field, value, onChange, countryCodeValue, onChangeCountryCode }: TicketFormFieldProps) => {
  const { width: screenWidth } = useWindowDimensions();
  const countryCodes = useReservationStore((state) => state.countryCodes);

  if (field.dataTypeCode === DataTypeCode.warningMessage) {
    return (
      <View style={styles.warningBox}>
        <RenderHTML
          source={{ html: field.content }}
          contentWidth={screenWidth - 64}
          baseStyle={{
            color: Theme.colors.darkBlue[900],
            fontFamily: Theme.fonts.fontFamily.normal,
            fontSize: Theme.fonts.fontSize.body2,
          }}
        />
      </View>
    );
  }

  if (field.dataTypeCode === DataTypeCode.checkbox) {
    return (
      <CheckboxField
        content={field.content}
        value={value === true || value === 'true'}
        onChange={onChange}
      />
    );
  }

  if (field.dataTypeCode === DataTypeCode.dropdown) {
    return (
      <PicklistField
        label={field.attributeName}
        required={field.required}
        options={field.pickListOptions}
        value={value as string}
        onChange={onChange as (v: string) => void}
      />
    );
  }

  if (field.dataTypeCode === DataTypeCode.date) {
    return (
      <DateField
        label={field.attributeName}
        required={field.required}
        value={value as string}
        onChange={onChange as (v: string) => void}
      />
    );
  }


  if (countryCodeValue !== undefined && onChangeCountryCode) {
    return (
      <PhoneField
        label={field.attributeName}
        required={field.required}
        value={value as string}
        onChangeText={(v) => onChange(v)}
        countryCodePrefix={countryCodeValue}
        onChangeCountryCode={onChangeCountryCode}
        countryCodes={countryCodes}
      />
    );
  }

  return (
    <CustomField
      label={field.attributeName}
      placeholder={field.attributeName}
      value={value as string}
      onChangeText={(text) => onChange(text)}
      required={field.required}
      keyboardType={field.dataTypeCode === DataTypeCode.number ? 'numeric' : 'default'}
    />
  );
};

const styles = StyleSheet.create({
  warningBox: {
    backgroundColor: Theme.colors.orange[50],
    borderWidth: 1,
    borderColor: Theme.colors.orange[500],
    borderRadius: 8,
    padding: 12,
  },
});

export default TicketFormField;
