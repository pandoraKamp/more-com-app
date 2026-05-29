import { useEffect } from 'react';
import { calculateShippingFee } from '../../utils/calculateShippingFee';
import { useT } from '@transifex/react';
import { useController, useFormContext, useWatch } from 'react-hook-form';
import { StyleSheet, Text, View } from 'react-native';

import { useReservationStore } from '@store';

import CustomField from '@components/fields/CustomField';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import type { ReservationFormValues } from '../../types/reservation';

const ReservationShipping = () => {
  const t = useT();
  const products = useReservationStore((s) => s.products);
  const setShippingFee = useReservationStore((s) => s.setShippingFee);

  const { control, setValue } = useFormContext<ReservationFormValues>();
  const deliveryMethod = useWatch({ control, name: 'deliveryMethod' });

  const { field: streetField } = useController({ control, name: 'shippingStreet' });
  const { field: numberField } = useController({ control, name: 'shippingNumber' });
  const { field: postcodeField } = useController({ control, name: 'shippingPostcode' });
  const { field: areaField } = useController({ control, name: 'shippingArea' });
  const { field: cityField } = useController({ control, name: 'shippingCity' });

  const cartProducts = products.filter((p) => p.optionQuantities.some((q) => q.quantity > 0));
  const canShip = cartProducts.some((p) => p.canBeShipped);

  useEffect(() => {
    setShippingFee(calculateShippingFee(cartProducts, 'GR'));
  }, [products]);

  if (!canShip) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('Shipping Address')}</Text>
      <Spacer spacing={16} />
      <CustomField
        style={styles.streetField}
        label={t('Street')}
        placeholder={t('Street')}
        value={streetField.value}
        onChangeText={streetField.onChange}
        onBlur={streetField.onBlur}
        isDisabled={false}
        required
      />
      <Spacer spacing={16} />
      <CustomField
        style={styles.numberField}
        label={t('No.')}
        placeholder={t('No.')}
        value={numberField.value}
        onChangeText={numberField.onChange}
        onBlur={numberField.onBlur}
        isDisabled={false}
        keyboardType="numeric"
        required
      />
      <Spacer spacing={16} />
      <CustomField
        style={styles.postcodeField}
        label={t('Postcode')}
        placeholder={t('Postcode')}
        value={postcodeField.value}
        onChangeText={postcodeField.onChange}
        onBlur={postcodeField.onBlur}
        isDisabled={false}
        keyboardType="numeric"
        required
      />
      <Spacer spacing={16} />
      <CustomField
        style={styles.areaField}
        label={t('Region')}
        placeholder={t('Region')}
        value={areaField.value}
        onChangeText={areaField.onChange}
        onBlur={areaField.onBlur}
        isDisabled={false}
        required
      />
      <Spacer spacing={16} />
      <CustomField
        label={t('City')}
        placeholder={t('City')}
        value={cityField.value}
        onChangeText={cityField.onChange}
        onBlur={cityField.onBlur}
        isDisabled={false}
        required
      />
      <Spacer spacing={16} />
      <CustomField label={t('Country')} value={t('Greece')} editable={false} required />
      <Spacer spacing={24} />
    </View>
  );
};

export default ReservationShipping;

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
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Theme.colors.grey[700],
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: Theme.colors.purple[500],
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Theme.colors.purple[500],
  },
  radioLabel: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
  },
  radioLabelSelected: {
    fontFamily: Theme.fonts.fontFamily.semibold,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoBox: {
    backgroundColor: Theme.colors.grey[300],
    borderRadius: 8,
    padding: 12,
  },
  infoText: {
    color: Theme.colors.darkBlue[600],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    lineHeight: 20,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  streetField: {
    flex: 2,
  },
  numberField: {
    flex: 1,
  },
  postcodeField: {
    flex: 1,
  },
  areaField: {
    flex: 2,
  },
});
