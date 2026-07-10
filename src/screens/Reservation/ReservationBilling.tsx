import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import { useController, useFormContext } from 'react-hook-form';

import { getGsisCompany } from '@api';
import { useReservationStore } from '@store';

import CustomField from '@components/fields/CustomField';
import Spacer from '@components/Spacer';
import RadioButton from '@components/buttons/RadioButton';
import LoaderOverlay from '@components/LoaderOverlay';
import RegisteredFieldView from './RegisteredFieldView';

import { Theme } from '@theme';
import type { GsisCompany, ReservationFormValues } from '../../types/reservation';

type AutoFilledField = {
  name: keyof Pick<
    ReservationFormValues['billing'],
    'companyName' | 'business' | 'taxOffice' | 'address' | 'city' | 'postalCode' | 'country'
  >;
  label: string;
};

const ReservationBilling = () => {
  const t = useT();
  const showBilling = useReservationStore(
    (state) => state.reservationData?.allowInvoicing && state.reservationData?.totalPrice !== 0,
  );

  const { control, setValue, getValues } = useFormContext<ReservationFormValues>();
  const { field: typeField } = useController({ control, name: 'billing.type' });
  const { field: vatField } = useController({ control, name: 'billing.vatNumber' });

  const [validVat, setValidVat] = useState(false);
  const [vatError, setVatError] = useState<string | null>(null);
  const [vatLoading, setVatLoading] = useState(false);
  const lastValidatedVat = useRef<string | null>(null);

  const autoFilledFields: AutoFilledField[] = [
    { name: 'companyName', label: t('Company Name') },
    { name: 'business', label: t('Business Activity') },
    { name: 'taxOffice', label: t('Tax Office') },
    { name: 'address', label: t('Address') },
    { name: 'city', label: t('City') },
    { name: 'postalCode', label: t('Postal Code') },
    { name: 'country', label: t('Country') },
  ];

  const clearAutoFilledFields = () => {
    autoFilledFields.forEach(({ name }) => setValue(`billing.${name}`, ''));
    setValidVat(false);
    setVatError(null);
    lastValidatedVat.current = null;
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
        setValidVat(true);
      } else {
        setVatError(t('Invalid VAT number'));
        setValidVat(false);
      }
    } catch {
      setVatError(t('Invalid VAT number'));
      setValidVat(false);
    } finally {
      setVatLoading(false);
    }
  };

  const handleVatChange = (text: string) => {
    const numeric = text.replace(/\D/g, '');
    vatField.onChange(numeric);

    if (validVat || vatError) clearAutoFilledFields();

    if (numeric.length === 9) {
      handleVatLookup(numeric);
    }
  };

  const handleSelectType = (type: 'receipt' | 'invoice') => {
    if (type === typeField.value) return;
    typeField.onChange(type);
    setValue('billing.vatNumber', '');
    clearAutoFilledFields();
  };

    if (!showBilling) {
      return null;
    }

  const billingOptions: { value: 'receipt' | 'invoice'; label: string }[] = [
    { value: 'receipt', label: t('Receipt') },
    { value: 'invoice', label: t('Invoice') },
  ];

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
        {typeField.value === 'invoice' ? (
          <>
            <Spacer spacing={16} />
            <Text style={styles.invoiceSubtitle}>{t('Invoice Details')}</Text>
            <Spacer spacing={2} />
            <Text style={styles.invoiceDescription}>
              {t('Enter your VAT number to auto-fill your company details.')}
            </Text>
            <Spacer spacing={16} />
            <RegisteredFieldView fieldName="billing.vatNumber" style={styles.vatRow}>
              <CustomField
                style={styles.vatField}
                label={t('VAT Number')}
                placeholder={t('VAT Number')}
                keyboardType="numeric"
                maxLength={9}
                value={vatField.value}
                onChangeText={handleVatChange}
                status={vatError ? 'error' : 'default'}
                helperText={vatError ?? undefined}
                required
              />
            </RegisteredFieldView>
            {validVat ? (
              <>
                <Spacer spacing={16} />
                {autoFilledFields.map(({ name, label }, index) => (
                  <React.Fragment key={name}>
                    <CustomField
                      key={name}
                      style={name === 'companyName' ? styles.fullWidth : styles.halfWidth}
                      label={label}
                      value={getValues(`billing.${name}`)}
                      isDisabled
                    />
                    {index === autoFilledFields.length - 1 ? null : <Spacer spacing={16} />}
                  </React.Fragment>
                ))}
              </>
            ) : null}
          </>
        ) : null}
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
