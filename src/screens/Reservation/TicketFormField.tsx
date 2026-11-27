import React from 'react';
import { StyleSheet, TextInputProps, useWindowDimensions, View } from 'react-native';
import RenderHTML from 'react-native-render-html';
import { useT } from '@transifex/react';
import { useController, useFormContext } from 'react-hook-form';

import {
  validateTicketPersonField,
  transformTicketPersonInput,
  shouldEagerValidate,
  needsUppercaseTransform,
} from './ticketPersonUtils';
import { DataTypeCode } from './dataTypeCode';
import { useReservationStore, useUserStore } from '@store';

import CustomField from '@components/fields/CustomField';
import PhoneField from '@components/fields/PhoneField';
import PicklistField from '@components/fields/PicklistField';
import DateField from '@components/fields/DateField';
import CheckboxField from '@components/fields/CheckboxField';

import { Theme } from '@theme';
import type { PickListOption, ReservationFormValues, TicketPersonFormField } from '../../types/reservation';

const TICKET_FIELD_AUTOCOMPLETE: Record<string, TextInputProps['autoComplete']> = {
  FirstName: 'given-name',
  LastName: 'family-name',
  Email: 'email',
  Phone: 'tel',
  Address: 'address-line1',
  PostalCode: 'postal-code',
};

type TicketFormFieldProps = {
  /** RHF field name: `ticketPersonData.${ticketId}.${field.dynamicAttributeId}` */
  name: string;
  field: TicketPersonFormField;
  value: string | boolean;
  onChange: (value: string | boolean) => void;
  countryCodeValue?: string;
  onChangeCountryCode?: (value: string) => void;
  /** Current value of the sibling TypeOfCertificate field — required for CertificationNumber AMKA validation. */
  certificateType?: string;
  /** The invalid-email message; the holder sheet passes its own (H4). Defaults to the Reservation's. */
  invalidEmailMessage?: string;
};

const TicketFormField = ({
  name,
  field,
  value,
  onChange,
  countryCodeValue,
  onChangeCountryCode,
  certificateType,
  invalidEmailMessage,
}: TicketFormFieldProps) => {
  const { width: screenWidth } = useWindowDimensions();
  const countryCodes = useReservationStore((state) => state.countryCodes);
  const producerId = useReservationStore((state) => state.reservationData?.producer?.id);
  const cities = useUserStore((state) => state.cities);
  const t = useT();
  const { control, setValue, setError, clearErrors, trigger } = useFormContext<ReservationFormValues>();

  const fieldErrors = {
    invalidEmail: invalidEmailMessage ?? t('Invalid email address'),
    invalidPhone: t('Invalid phone number'),
    invalidAge: t('Age must be between 1 and 100'),
    cardInvalid: t('Invalid card number'),
    codeInvalid: t('Invalid code'),
    invalidCertification: t('Please enter a valid number.'),
    nationalityNotSelected: t('Select nationality first'),
  };

  const { field: rhfField, fieldState } = useController({
    name: name as any,
    control,
    shouldUnregister: true,
    defaultValue: value ?? '',
    rules: {
      required: field.required
        ? field.ticketPersonMap === 'TypeOfCertificate' && field.pickListOptions.length === 0
          ? fieldErrors.nationalityNotSelected
          : t('This field is required')
        : false,
      validate: (val) => {
        const strVal = String(val ?? '');
        if (!strVal) return true;
        return (
          validateTicketPersonField(field.ticketPersonMap, strVal, fieldErrors, certificateType, producerId) ?? true
        );
      },
    },
  });

  const errorText = fieldState.error?.message ?? '';

  const setEagerError = (value: string, certType?: string) => {
    const error = validateTicketPersonField(field.ticketPersonMap, value, fieldErrors, certType, producerId);
    if (error) {
      setError(rhfField.name as any, { type: 'validate', message: error });
    } else {
      clearErrors(rhfField.name as any);
    }
  };

  const handleChange = (val: string | boolean) => {
    if (typeof val === 'string') {
      if (needsUppercaseTransform(field.ticketPersonMap)) {
        // Do NOT transform during typing — programmatic value changes mid-composition
        // desync Samsung's IME and cause characters to be inserted multiple times.
        // The transform is applied on blur instead.
        rhfField.onChange(val);
        onChange(val);
        // Eagerly validate card/coupon format (wrong prefix or too long) using the raw value.
        // The regexes are case-insensitive so this works before the on-blur uppercase transform.
        if (val.length > 0 && shouldEagerValidate(field.ticketPersonMap, val)) {
          setEagerError(val);
        } else if (fieldState.error) {
          if (val) trigger(rhfField.name as any);
          else clearErrors(rhfField.name as any);
        }
      } else {
        const transformed = transformTicketPersonInput(field.ticketPersonMap, val);
        rhfField.onChange(transformed);
        onChange(transformed);
        if (field.ticketPersonMap === 'CertificationNumber') {
          // Eagerly validate AMKA algorithm (exactly 11 digits but checksum fails).
          if (transformed.length > 0 && shouldEagerValidate(field.ticketPersonMap, transformed, certificateType)) {
            setEagerError(transformed, certificateType);
          } else if (fieldState.error) {
            if (transformed) trigger(rhfField.name as any);
            else clearErrors(rhfField.name as any);
          }
        } else if (fieldState.error) {
          // For all other string fields: re-validate if the field already has an error,
          // so errors clear as soon as the user provides a valid value (post-submit UX).
          if (transformed) trigger(rhfField.name as any);
          else clearErrors(rhfField.name as any);
        }
      }
    } else {
      rhfField.onChange(val);
      onChange(val);
      // For checkboxes: re-validate when checked so a stale required error clears immediately.
      if (val === true && fieldState.error) trigger(rhfField.name as any);
    }
  };

  const handleBlur = () => {
    let currentValue = rhfField.value as string;
    if (needsUppercaseTransform(field.ticketPersonMap)) {
      const transformed = transformTicketPersonInput(field.ticketPersonMap, currentValue);
      setValue(rhfField.name, transformed as any);
      onChange(transformed);
      currentValue = transformed;
    }
    rhfField.onBlur();
    // On blur, validate format/algorithm for card and AMKA fields if the field has any value.
    // shouldEagerValidate is only for mid-typing feedback (e.g. exactly 11 digits for AMKA).
    const isEagerField = ['CertificationNumber', 'MemberCard', 'FinancialSupportCoupon', 'SportsCard'].includes(
      field.ticketPersonMap ?? '',
    );
    if (isEagerField && currentValue.length > 0) {
      setEagerError(currentValue, certificateType);
    }
  };

  if (field.ticketPersonMap === 'Country') {
    const countryOptions: PickListOption[] = countryCodes.map((c) => ({
      dynamicPickListOptionID: c.code,
      displayText: c.name,
      optionValue: c.code,
      sortOrder: 0,
    }));
    return (
      <PicklistField
        label={field.attributeName}
        required={field.required}
        options={countryOptions}
        value={rhfField.value as string}
        onChange={(v) => handleChange(v)}
        helperText={errorText}
      />
    );
  }

  if (field.ticketPersonMap === 'City') {
    return (
      <PicklistField
        label={field.attributeName}
        required={field.required}
        options={cities.map((c) => ({
          dynamicPickListOptionID: c.code,
          displayText: c.name,
          optionValue: c.code,
          sortOrder: 0,
        }))}
        value={rhfField.value as string}
        onChange={(v) => handleChange(v)}
        helperText={errorText}
      />
    );
  }

  if (field.dataTypeCode === DataTypeCode.warningMessage) {
    return (
      <View style={styles.warningBox}>
        <RenderHTML
          source={{ html: field.content }}
          contentWidth={screenWidth - 64}
          baseStyle={{
            color: Theme.colors.darkBlue[900],
            fontFamily: Theme.fonts.fontFamily.normal,
            fontSize: Theme.fonts.fontSize.caption,
          }}
          tagsStyles={{
            p: { margin: 0, padding: 2 },
            body: { margin: 0, padding: 0 },
            a: { color: Theme.colors.purple[500] },
            span: { color: Theme.colors.red[500] },
          }}
        />
      </View>
    );
  }

  if (field.dataTypeCode === DataTypeCode.checkbox) {
    return (
      <CheckboxField
        content={field.content}
        value={rhfField.value === true || rhfField.value === 'true'}
        onChange={handleChange}
        required={field.required}
        helperText={errorText}
      />
    );
  }

  if (field.dataTypeCode === DataTypeCode.dropdown) {
    return (
      <PicklistField
        label={field.attributeName}
        required={field.required}
        options={field.pickListOptions}
        value={rhfField.value as string}
        onChange={(v) => handleChange(v)}
        helperText={errorText}
      />
    );
  }

  if (field.dataTypeCode === DataTypeCode.date) {
    return (
      <DateField
        label={field.attributeName}
        required={field.required}
        value={rhfField.value as string}
        onChange={(v) => handleChange(v)}
        helperText={errorText}
        status={errorText ? 'error' : 'default'}
        minimumDate={new Date(1900, 1, 1)}
        maximumDate={new Date()}
      />
    );
  }

  if (countryCodeValue !== undefined && onChangeCountryCode) {
    const handlePhoneBlur = () => {
      setValue(rhfField.name, rhfField.value.replace(/\s/g, ''));
      handleBlur();
    };

    return (
      <PhoneField
        label={field.attributeName}
        required={field.required}
        value={rhfField.value}
        onChangeText={(v) => handleChange(v)}
        onBlur={handlePhoneBlur}
        countryCodePrefix={countryCodeValue}
        onChangeCountryCode={onChangeCountryCode}
        countryCodes={countryCodes}
        helperText={errorText}
        autoComplete="tel-national"
        textContentType="telephoneNumber"
        placeholder={field.attributeName ?? t('Mobile')}
      />
    );
  }

  const autoComplete = TICKET_FIELD_AUTOCOMPLETE[field.ticketPersonMap ?? ''];

  return (
    <CustomField
      label={field.attributeName}
      placeholder={field.attributeName}
      value={rhfField.value as string}
      onChangeText={(text) => handleChange(text)}
      onBlur={handleBlur}
      required={field.required}
      keyboardType={field.dataTypeCode === DataTypeCode.number ? 'numeric' : 'default'}
      helperText={errorText}
      autoComplete={autoComplete}
      autoCapitalize={needsUppercaseTransform(field.ticketPersonMap) ? 'characters' : 'sentences'}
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
