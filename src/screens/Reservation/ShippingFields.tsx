import { StyleSheet } from 'react-native';
import { useController, useFormContext } from 'react-hook-form';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import CustomField from '@components/fields/CustomField';
import RegisteredFieldView from './RegisteredFieldView';

import { ReservationFormValues } from '../../types/reservation';

const ShippingFields = () => {
  const t = useT();
  const { control } = useFormContext<ReservationFormValues>();
  const requiredMsg = t('This field is mandatory');
  const { field: streetField, fieldState: streetState } = useController({ control, name: 'shippingStreet', rules: { required: requiredMsg } });
  const { field: numberField, fieldState: numberState } = useController({ control, name: 'shippingNumber', rules: { required: requiredMsg } });
  const { field: postcodeField, fieldState: postcodeState } = useController({ control, name: 'shippingPostcode', rules: { required: requiredMsg } });
  const { field: areaField, fieldState: areaState } = useController({ control, name: 'shippingArea', rules: { required: requiredMsg } });
  const { field: cityField, fieldState: cityState } = useController({ control, name: 'shippingCity', rules: { required: requiredMsg } });

  return (
    <>
      <RegisteredFieldView fieldName="shippingStreet">
        <CustomField
          style={styles.field}
          label={t('Street')}
          placeholder={t('Street')}
          value={streetField.value}
          onChangeText={streetField.onChange}
          onBlur={streetField.onBlur}
          isDisabled={false}
          required
          autoComplete="street-address"
          helperText={streetState.error?.message}
        />
      </RegisteredFieldView>
      <Spacer spacing={16} />
      <RegisteredFieldView fieldName="shippingNumber">
        <CustomField
          style={styles.field}
          label={t('No.')}
          placeholder={t('No.')}
          value={numberField.value}
          onChangeText={numberField.onChange}
          onBlur={numberField.onBlur}
          isDisabled={false}
          keyboardType="numeric"
          required
          autoComplete="address-line2"
          helperText={numberState.error?.message}
        />
      </RegisteredFieldView>
      <Spacer spacing={16} />
      <RegisteredFieldView fieldName="shippingPostcode">
        <CustomField
          style={styles.field}
          label={t('Postcode')}
          placeholder={t('Postcode')}
          value={postcodeField.value}
          onChangeText={postcodeField.onChange}
          onBlur={postcodeField.onBlur}
          isDisabled={false}
          keyboardType="numeric"
          required
          autoComplete="postal-code"
          helperText={postcodeState.error?.message}
        />
      </RegisteredFieldView>
      <Spacer spacing={16} />
      <RegisteredFieldView fieldName="shippingArea">
        <CustomField
          style={styles.field}
          label={t('Region')}
          placeholder={t('Region')}
          value={areaField.value}
          onChangeText={areaField.onChange}
          onBlur={areaField.onBlur}
          isDisabled={false}
          required
          helperText={areaState.error?.message}
        />
      </RegisteredFieldView>
      <Spacer spacing={16} />
      <RegisteredFieldView fieldName="shippingCity">
        <CustomField
          label={t('City')}
          placeholder={t('City')}
          value={cityField.value}
          onChangeText={cityField.onChange}
          onBlur={cityField.onBlur}
          isDisabled={false}
          required
          autoComplete="address-line1"
          helperText={cityState.error?.message}
        />
      </RegisteredFieldView>
      <Spacer spacing={16} />
      <CustomField label={t('Country')} value={t('Greece')} required isDisabled />
    </>
  );
};

const styles = StyleSheet.create({
  field: {
    flex: 1,
  },
});

export default ShippingFields;
