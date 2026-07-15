import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import { useController, useFormContext, useWatch } from 'react-hook-form';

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
};

const AUTO_FILLED_FIELDS: AutoFilledField[] = [
  { name: 'companyName', label: 'Company Name' },
  { name: 'business', label: 'Business Activity' },
  { name: 'taxOffice', label: 'Tax Office' },
  { name: 'address', label: 'Address' },
  { name: 'city', label: 'City' },
  { name: 'postalCode', label: 'Postal Code' },
  { name: 'country', label: 'Country' },
];

const ReservationBilling = () => {
  const t = useT();
  const showBilling = useReservationStore(
    (state) => state.reservationData?.allowInvoicing && state.reservationData?.totalPrice !== 0,
  );
  const countryCodes = useReservationStore((state) => state.countryCodes);

  const {
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useFormContext<ReservationFormValues>();
  const { field: typeField } = useController({ control, name: 'billing.type' });

  const billingValues = useWatch({ control, name: 'billing' });
  const isGreekCompany = billingValues.isGreekCompany !== false;

  const [vatInputValue, setVatInputValue] = useState('');
  const [vatError, setVatError] = useState<string | null>(null);
  const [vatLoading, setVatLoading] = useState(false);
  const lastValidatedVat = useRef<string | null>(null);

  const billingErrors = (errors.billing ?? {}) as Record<string, { message?: string } | undefined>;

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

    try {
      const company: GsisCompany | null = await getGsisCompany(vat);

      if (company?.vatNumber) {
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
    } catch {
      setVatError(t('Invalid VAT number'));
    } finally {
      setVatLoading(false);
    }
  };

  const handleVatChange = (text: string) => {
    if (isGreekCompany) {
      const numeric = text.replace(/\D/g, '');
      setVatInputValue(numeric);
      setValue('billing.vatNumber', numeric);
      if (getValues('billing.companyName') || vatError) clearAutoFilledFields();
    } else {
      setVatInputValue(text);
      setValue('billing.vatNumber', text);
    }
  };

  const handleVatBlur = () => {
    const vat = getValues('billing.vatNumber');
    if (isGreekCompany && vat) {
      handleVatLookup(vat);
    }
  };

  const handleSelectType = (type: 'receipt' | 'invoice') => {
    if (type === typeField.value) return;
    typeField.onChange(type);
    resetVat();
    setValue('billing.isGreekCompany', true);
    clearAutoFilledFields();
  };

  const handleCompanyTypeToggle = () => {
    setValue('billing.isGreekCompany', !isGreekCompany);
    resetVat();
    clearAutoFilledFields();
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
      <Text style={styles.title}>{t('Billing')}</Text>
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
              <Text style={styles.toggleLink} onPress={handleCompanyTypeToggle}>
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
                onBlur={handleVatBlur}
                status={vatError || billingErrors.vatNumber ? 'error' : 'default'}
                helperText={vatError ?? billingErrors.vatNumber?.message ?? undefined}
                required
              />
            </RegisteredFieldView>

            {showFieldsGrid && (
              <>
                <Spacer spacing={16} />
                {AUTO_FILLED_FIELDS.map(({ name, label }, index) => {
                  const fieldValue = billingValues[name] ?? '';
                  const hasError = !isGreekCompany && !!billingErrors[name];
                  const helperText = !isGreekCompany ? billingErrors[name]?.message : undefined;

                  let fieldElement: React.ReactNode;
                  if (name === 'country') {
                    const options = countryCodes.map((c) => ({
                      dynamicPickListOptionID: c.code,
                      displayText: c.name,
                      optionValue: c.code,
                      sortOrder: 0,
                    }));
                    fieldElement = isGreekCompany ? (
                      <CustomField
                        style={styles.halfWidth}
                        label={t(label)}
                        placeholder={t(label)}
                        value={countryCodes.find((c) => c.code === fieldValue)?.name || ''}
                        isDisabled
                      />
                    ) : (
                      <PicklistField
                        label={t(label)}
                        required
                        options={options}
                        value={fieldValue}
                        onChange={(v) => setValue('billing.country', v)}
                        helperText={helperText ?? ''}
                      />
                    );
                  } else {
                    fieldElement = (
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
                      />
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
      <Spacer spacing={16} />
      <LoaderOverlay visible={vatLoading} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.h7,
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
