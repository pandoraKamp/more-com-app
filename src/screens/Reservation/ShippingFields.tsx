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
  const { field: streetField } = useController({ control, name: 'shippingStreet' });
  const { field: numberField } = useController({ control, name: 'shippingNumber' });
  const { field: postcodeField } = useController({ control, name: 'shippingPostcode' });
  const { field: areaField } = useController({ control, name: 'shippingArea' });
  const { field: cityField } = useController({ control, name: 'shippingCity' });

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
