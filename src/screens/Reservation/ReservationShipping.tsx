import { useEffect, useMemo } from 'react';
import { useT } from '@transifex/react';
import { useFormContext } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useReservationStore } from '@store';

import RadioButton from '@components/buttons/RadioButton';
import Spacer from '@components/Spacer';
import ShippingFields from './ShippingFields';

import { Theme } from '@theme';
import { DeliveryMethod, type ReservationFormValues } from '../../types/reservation';

const ReservationShipping = () => {
  const t = useT();
  const products = useReservationStore((s) => s.products);
  const { setValue, watch } = useFormContext<ReservationFormValues>();
  const deliveryMethodId = watch('deliveryMethodId');
  const cartProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          p.optionQuantities.some((q) => q.quantity > 0) ||
          Object.values(p.ticketOptionQuantities).some((qtys) => qtys.some((q) => q.quantity > 0)),
      ),
    [products],
  );
  const canShip = cartProducts.some((p) => p.canBeShipped);
  const canCollectOnSite = cartProducts.length > 0 && cartProducts.every((p) => p.canBeCollectedOnSite);

  // Resolve the correct method purely from cart state
  const resolvedMethod = useMemo(() => {
    if (canShip && !canCollectOnSite) return DeliveryMethod.Ship;
    if (!canShip && canCollectOnSite) return DeliveryMethod.Collect;
    if (!canShip && deliveryMethodId === DeliveryMethod.Ship) return DeliveryMethod.Collect;
    return deliveryMethodId ?? (canShip ? DeliveryMethod.Ship : DeliveryMethod.Collect);
  }, [canShip, canCollectOnSite, deliveryMethodId]);

  // Sync form only when the resolved method differs (e.g. cart forces a different method)
  useEffect(() => {
    if (cartProducts.length === 0) {
      setValue('deliveryMethodId', null as unknown as DeliveryMethod);
      return;
    }
    if (resolvedMethod !== deliveryMethodId) {
      setValue('deliveryMethodId', resolvedMethod);
    }
  }, [resolvedMethod, cartProducts.length]);

  if (!cartProducts || cartProducts.length === 0 || products.length === 0) {
    return null;
  }

  const deliveryOptions: { value: DeliveryMethod; label: string }[] = [
    { value: DeliveryMethod.Collect, label: t('Collect at venue') },
    { value: DeliveryMethod.Ship, label: t('Delivery to your address.') },
  ];

  const handleSelectType = (type: DeliveryMethod) => {
    if (type === deliveryMethodId) return;
    setValue('deliveryMethodId', type);
  };

  return (
    <>
      {canShip && canCollectOnSite ? (
        <View style={styles.container}>
          <Spacer spacing={24} />
          <Text style={styles.title}>{t('Delivery method')}</Text>
          <Spacer spacing={16} />
          <View style={styles.deliveryContainer}>
            {deliveryOptions.map((option, index) => (
              <Pressable
                key={option.value}
                style={[styles.radioOption, index !== deliveryOptions.length - 1 && { paddingBottom: 16 }]}
                onPress={() => handleSelectType(option.value)}
              >
                <RadioButton selected={deliveryMethodId === option.value} />
                <Spacer spacing={8} horizontal />
                <Text style={styles.radioLabel}>{option.label}</Text>
              </Pressable>
            ))}
            {deliveryMethodId === DeliveryMethod.Ship ? (
              <>
                <Spacer spacing={16} />
                <Text style={styles.subtitle}>{t('Shipping address')}</Text>
                <Spacer spacing={16} />
                <ShippingFields />
              </>
            ) : null}
          </View>
        </View>
      ) : null}
      {canShip && !canCollectOnSite ? (
        <View style={styles.container}>
          <Spacer spacing={24} />
          <Text style={styles.title}>{t('Shipping Address')}</Text>
          <Spacer spacing={16} />
          <ShippingFields />
        </View>
      ) : null}
    </>
  );
};

export default ReservationShipping;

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
  subtitle: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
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
  deliveryContainer: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
  },
});
