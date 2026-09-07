import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInputProps, View } from 'react-native';
import { useT } from '@transifex/react';
import { useController, useFormContext, useWatch } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';

import { getGsisCompany } from '@api';
import { useReservationStore } from '@store';

import CustomField from '@components/fields/CustomField';
import PicklistField from '@components/fields/PicklistField';
import Spacer from '@components/Spacer';
import RadioButton from '@components/buttons/RadioButton';
import LoaderOverlay from '@components/LoaderOverlay';
import RegisteredFieldView from './RegisteredFieldView';

import { Theme } from '@theme';
import type { BillingFormValues, GsisCompany, ReservationFormValues } from '../../types/reservation';

type AutoFilledField = {
  name: keyof Pick<
    BillingFormValues,
    'companyName' | 'business' | 'taxOffice' | 'address' | 'city' | 'postalCode' | 'country'
  >;
  label: string;
  autoComplete?: TextInputProps['autoComplete'];
};

const AUTO_FILLED_FIELDS: AutoFilledField[] = [
  { name: 'companyName', label: 'Company Name', autoComplete: 'organization' },
  { name: 'business', label: 'Business Activity' },
  { name: 'taxOffice', label: 'Tax Office' },
  { name: 'address', label: 'Address', autoComplete: 'address-line1' },
  { name: 'city', label: 'City', autoComplete: 'address-line2' },
  { name: 'postalCode', label: 'Postal Code', autoComplete: 'postal-code' },
  { name: 'country', label: 'Country' },
];

const ReservationBilling = () => {
  const t = useT();
  const showBilling = useReservationStore(
    (state) => state.reservationData?.allowInvoicing && state.reservationData?.totalPrice !== 0,
  );
  const countryCodes = useReservationStore((state) => state.countryCodes);
  const { control, setValue, getValues, clearErrors } = useFormContext<ReservationFormValues>();
  const { field: typeField } = useController({ control, name: 'billing.type' });
  const isPendingRef = useRef(false);
  const {
    mutate: getBillingInfo,
    isPending,
  } = useMutation({
    mutationFn: getGsisCompany,
    onSuccess: (company: GsisCompany | null) => {
      if (company?.vatNumber) {
        clearErrors('billing.vatNumber');
        setValue('billing.companyName', company.companyName ?? '');
        setValue('billing.business', company.businessActivity ?? '');
        setValue('billing.taxOffice', company.taxOffice ?? '');
        setValue('billing.address', company.address ?? '');
        setValue('billing.city', company.city ?? '');
        setValue('billing.postalCode', company.postalCode ?? '');
        setValue('billing.country', company.country ?? '');
      } else {
        setVatError(t('Invalid VAT number'));
      }
    },
    onError: () => {
      setVatError(t('Invalid VAT number'));
    },
  });

  const billingValues = useWatch({ control, name: 'billing' });
  const isGreekCompany = billingValues.isGreekCompany !== false;
  isPendingRef.current = isPending;

  const isInvoice = billingValues.type === 'invoice';
  const required = isInvoice && !isGreekCompany ? t('This field is required') : false;
  const { field: vatNumberField, fieldState: vatNumberState } = useController({
    control,
    name: 'billing.vatNumber',
    rules: {
      required: isInvoice ? t('This field is required') : false,
      validate: (value) => {
        if (!isInvoice || !isGreekCompany) return true;
        if (!value) return true; // covered by required
        if (value.length < 9) return t('VAT number must be 9 digits');
        if (value.length === 9 && !isPendingRef.current && !billingValues.companyName) return t('Invalid VAT number');
        return true;
      },
    },
  });
  const { fieldState: companyNameState } = useController({ control, name: 'billing.companyName', rules: { required } });
  const { fieldState: businessState } = useController({ control, name: 'billing.business', rules: { required } });
  const { fieldState: taxOfficeState } = useController({ control, name: 'billing.taxOffice', rules: { required } });
  const { fieldState: addressState } = useController({ control, name: 'billing.address', rules: { required } });
  const { fieldState: cityState } = useController({ control, name: 'billing.city', rules: { required } });
  const { fieldState: postalCodeState } = useController({ control, name: 'billing.postalCode', rules: { required } });
  const { fieldState: countryState } = useController({ control, name: 'billing.country', rules: { required } });

  const autoFilledFieldStates: Record<string, { error?: { message?: string } }> = {
    companyName: companyNameState,
    business: businessState,
    taxOffice: taxOfficeState,
    address: addressState,
    city: cityState,
    postalCode: postalCodeState,
    country: countryState,
  };

  const [vatInputValue, setVatInputValue] = useState('');
  const [vatError, setVatError] = useState<string | null>(null);
  const [vatLoading, setVatLoading] = useState(false);
  const lastValidatedVat = useRef<string | null>(null);

  const clearAutoFilledFields = () => {
    AUTO_FILLED_FIELDS.forEach(({ name }) => setValue(`billing.${name}`, ''));
    setVatError(null);
    lastValidatedVat.current = null;
  };

  const resetVat = () => {
    setVatInputValue('');
    setValue('billing.vatNumber', '');
  };

  const handleVatLookup = async (vat: string) => {
    if (!vat || vat === lastValidatedVat.current) return;

    setVatError(null);
    setVatLoading(true);
    lastValidatedVat.current = vat;
    getBillingInfo(vat);
  };

  const handleVatChange = (text: string) => {
    if (isGreekCompany) {
      const numeric = text.replace(/\D/g, '');
      setVatInputValue(numeric);
      setValue('billing.vatNumber', numeric);
      if (getValues('billing.companyName') || vatError) clearAutoFilledFields();
      if (numeric.length === 9) handleVatLookup(numeric);
    } else {
      setVatInputValue(text);
      setValue('billing.vatNumber', text);
    }
  };

  const handleSelectType = (type: 'receipt' | 'invoice') => {
    if (type === typeField.value) return;
    typeField.onChange(type);
    resetVat();
    setValue('billing.isGreekCompany', true);
    clearAutoFilledFields();
    if (type === 'receipt') {
      clearErrors('billing');
    }
  };

  const handleCompanyTypeToggle = () => {
    setValue('billing.isGreekCompany', !isGreekCompany);
    resetVat();
    clearAutoFilledFields();
    clearErrors('billing.vatNumber');
  };

  if (!showBilling) {
    return null;
  }

  const billingOptions: { value: 'receipt' | 'invoice'; label: string }[] = [
    { value: 'receipt', label: t('Receipt') },
    { value: 'invoice', label: t('Invoice') },
  ];

  const validVat = !!billingValues.companyName && isGreekCompany;
  const showFieldsGrid = validVat || !isGreekCompany;

  return (
    <View style={styles.container}>
      <Spacer spacing={24} />
      <Text style={styles.title}>{t('Billing_Reservation')}</Text>
      <Spacer spacing={16} />
      <View style={styles.radioGroup}>
        {billingOptions.map((option, index) => (
          <Pressable
            key={option.value}
            style={[styles.radioOption, index !== billingOptions.length - 1 && { paddingBottom: 16 }]}
            onPress={() => handleSelectType(option.value)}
          >
            <RadioButton selected={typeField.value === option.value} />
            <Spacer spacing={8} horizontal />
            <Text style={styles.radioLabel}>{option.label}</Text>
          </Pressable>
        ))}

        {typeField.value === 'invoice' && (
          <>
            <Spacer spacing={16} />
            <Text style={styles.invoiceSubtitle}>{t('Invoice Details')}</Text>
            <Spacer spacing={2} />
            <Text style={styles.invoiceDescription}>
              {isGreekCompany
                ? t('Enter your VAT number to auto-fill your company details.')
                : t('Enter your company details manually.')}{' '}
              <Text style={styles.toggleLink} onPress={handleCompanyTypeToggle} suppressHighlighting>
                {isGreekCompany ? t('Not a Greek company?') : t('Greek company?')}
              </Text>
            </Text>

            <Spacer spacing={16} />
            <RegisteredFieldView fieldName="billing.vatNumber" style={styles.vatRow}>
              <CustomField
                key={isGreekCompany ? 'greek' : 'foreign'}
                style={styles.vatField}
                label={t('VAT Number')}
                placeholder={t('VAT Number')}
                keyboardType={isGreekCompany ? 'numeric' : 'default'}
                maxLength={isGreekCompany ? 9 : undefined}
                value={vatInputValue}
                onChangeText={handleVatChange}
                onBlur={vatNumberField.onBlur}
                status={vatError || vatNumberState.error ? 'error' : 'default'}
                helperText={vatError ?? vatNumberState.error?.message ?? undefined}
                required
              />
            </RegisteredFieldView>

            {showFieldsGrid && (
              <>
                <Spacer spacing={16} />
                {AUTO_FILLED_FIELDS.map(({ name, label, autoComplete }, index) => {
                  const fieldValue = billingValues[name] ?? '';
                  const fieldError = autoFilledFieldStates[name]?.error?.message;
                  const hasError = !isGreekCompany && !!fieldError;
                  const helperText = !isGreekCompany ? fieldError : undefined;

                  let fieldElement: React.ReactNode;
                  if (name === 'country') {
                    const options = countryCodes
                      .filter((c) => c.code !== 'GR')
                      .map((c) => ({
                        dynamicPickListOptionID: c.code,
                        displayText: c.name,
                        optionValue: c.code,
                        sortOrder: 0,
                      }));
                    fieldElement = isGreekCompany ? (
                      <RegisteredFieldView fieldName={`billing.${name}`}>
                        <CustomField
                          style={styles.halfWidth}
                          label={t(`${label}_billing`)}
                          placeholder={t(label)}
                          value={fieldValue}
                          isDisabled
                        />
                      </RegisteredFieldView>
                    ) : (
                      <RegisteredFieldView fieldName={`billing.${name}`}>
                        <PicklistField
                          label={t(`${label}_billing`)}
                          required
                          options={options}
                          value={fieldValue}
                          onChange={(v) => setValue('billing.country', v)}
                          helperText={fieldError ?? ''}
                        />
                      </RegisteredFieldView>
                    );
                  } else {
                    fieldElement = (
                      <RegisteredFieldView fieldName={`billing.${name}`}>
                        <CustomField
                          style={name === 'companyName' ? styles.fullWidth : styles.halfWidth}
                          label={t(label)}
                          placeholder={t(label)}
                          value={fieldValue}
                          onChangeText={(text) => setValue(`billing.${name}`, text)}
                          isDisabled={isGreekCompany}
                          required={!isGreekCompany}
                          status={hasError ? 'error' : 'default'}
                          helperText={helperText}
                          autoComplete={autoComplete}
                        />
                      </RegisteredFieldView>
                    );
                  }

                  return (
                    <React.Fragment key={name}>
                      {fieldElement}
                      {index < AUTO_FILLED_FIELDS.length - 1 ? <Spacer spacing={16} /> : null}
                    </React.Fragment>
                  );
                })}
              </>
            )}
          </>
        )}
      </View>
      <LoaderOverlay visible={isPending} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
  },
  radioGroup: {
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    borderRadius: 8,
    padding: 16,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioLabel: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
  },
  invoiceSubtitle: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
  },
  invoiceDescription: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
  },
  toggleLink: {
    color: Theme.colors.purple[500],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
  },
  vatRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  vatField: {
    flex: 1,
  },
  fullWidth: {
    width: '100%',
  },
  halfWidth: {
    flexBasis: '47%',
    flexGrow: 1,
  },
});

export default ReservationBilling;
