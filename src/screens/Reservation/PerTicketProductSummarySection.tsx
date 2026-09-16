import React from 'react';
import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';
import Haptics from '@mhpdev/react-native-haptics';

import { useReservationStore } from '@store';
import { getMaxAllowedQty, getMinQty } from '../../helpers/reservationProducts';

import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import LottieIconButton from './LottieIconButton';

import { Theme } from '@theme';
import type { StoreProduct } from '../../types/reservation';

const minusActive = require('../../../assets/animations/Minus_animation.json');
const minusDisabled = require('../../../assets/animations/Minus_disabled.json');
const plusActive = require('../../../assets/animations/Plus animation.json');
const plusDisabled = require('../../../assets/animations/Plus_disabled.json');
const binAnimation = require('../../../assets/animations/Bin.json');

type PerTicketProductSummarySectionProps = {
  products: StoreProduct[];
  orderedTicketIds: string[];
  currency: string | undefined;
  onQuantityChange: (productId: number, optionId: number, ticketId: string, quantity: number) => void;
};

const PerTicketProductSummarySection = ({
  products,
  orderedTicketIds,
  currency,
  onQuantityChange,
}: PerTicketProductSummarySectionProps) => {
  const t = useT();
  const tickets = useReservationStore((state) => state.reservationData?.tickets);

  const totalProducts = products.reduce((sum, product) => {
    return (
      sum +
      Object.values(product.ticketOptionQuantities).reduce(
        (s, qtys) => s + qtys.reduce((q, entry) => q + entry.quantity, 0),
        0,
      )
    );
  }, 0);

  return (
    <>
      <Spacer spacing={16} />
      <Divider color={Theme.colors.grey[600]} />
      <Spacer spacing={16} />
      <Text style={styles.sectionLabel}>{`${t('Ticket holder products')} (${totalProducts})`}</Text>
      <Spacer spacing={4} />
      {orderedTicketIds.map((ticketId, ticketIndex) => {
        const ticketLabel = `${t('Ticket')} ${ticketIndex + 1}`;

        return products.map((product, index) => {
          const ticketQtys = product.ticketOptionQuantities[ticketId] ?? [];

          return ticketQtys.map((entry, entryIndex) => {
            if (entry.quantity === 0) return null;

            const productOption = product.productOptions.find((o) => o.id === entry.optionId);
            const price = productOption?.discountedPrice ?? productOption?.price ?? 0;
            const showOptionLabel = product.productOptions.length > 1;

            // Scoped min: if this ticket holds ALL units of this option, enforce the real minimum;
            // otherwise allow going down to 1 (spec §4 Rule 3)
            const orderWideQty = Object.values(product.ticketOptionQuantities).reduce(
              (s, qtys) => s + (qtys.find((q) => q.optionId === entry.optionId)?.quantity ?? 0),
              0,
            );
            const minQty = entry.quantity === orderWideQty ? getMinQty(productOption) : 1;

            // Max: scoped qty + remaining headroom (order-wide)
            const maxAllowed = getMaxAllowedQty(productOption);
            const headroom = maxAllowed - orderWideQty;
            const maxQty = entry.quantity + headroom;

            const rowKey = `${ticketId}-${product.id}-${entry.optionId}`;

            return (
              <React.Fragment key={rowKey}>
                <View style={styles.row}>
                  <Text style={[styles.productName, { width: '80%' }]} numberOfLines={1}>
                    {product.name}
                    <Text style={styles.ticketLabel}>{` - ${ticketLabel}`}</Text>
                  </Text>
                  {!showOptionLabel ? (
                    <Text style={styles.productName}>
                      {(entry.quantity * price).toFixed(2)} {currency}
                    </Text>
                  ) : null}
                </View>
                {showOptionLabel ? (
                  <View style={styles.row}>
                    <Text style={[styles.productOption, { width: '80%' }]} numberOfLines={1}>
                      {productOption?.name}
                    </Text>
                    <Text style={styles.productName}>
                      {(entry.quantity * price).toFixed(2)} {currency}
                    </Text>
                  </View>
                ) : null}
                <Spacer spacing={12} />
                <View style={styles.simpleRow}>
                  <View style={styles.stepper}>
                    <LottieIconButton
                      source={entry.quantity <= minQty ? minusDisabled : minusActive}
                      onPress={() => {
                        Haptics.impact('heavy');
                        onQuantityChange(product.id, entry.optionId, ticketId, entry.quantity - 1);
                      }}
                      disabled={entry.quantity <= minQty}
                      size={40}
                      style={styles.stepperButton}
                    />
                    <View style={styles.stepperValue}>
                      <Text style={styles.stepperText}>{entry.quantity}</Text>
                    </View>
                    <LottieIconButton
                      source={entry.quantity >= maxQty ? plusDisabled : plusActive}
                      onPress={() => {
                        Haptics.impact('heavy');
                        onQuantityChange(product.id, entry.optionId, ticketId, entry.quantity + 1);
                      }}
                      disabled={entry.quantity >= maxQty}
                      size={40}
                      style={({ pressed }) => [
                        styles.stepperButton,
                        styles.stepperButtonRight,
                        pressed && { backgroundColor: Theme.colors.grey[600] },
                      ]}
                    />
                  </View>
                  <Spacer spacing={16} horizontal />
                  <LottieIconButton
                    source={binAnimation}
                    onPress={() => {
                      Haptics.impact('heavy');
                      onQuantityChange(product.id, entry.optionId, ticketId, 0);
                    }}
                    size={32}
                  />
                </View>
                {entryIndex < ticketQtys.length - 1 && <Spacer spacing={12} />}
                {ticketIndex < tickets?.length - 1 && <Spacer spacing={12} />}
                {index < products.length - 1 && <Spacer spacing={12} />}
              </React.Fragment>
            );
          });
        });
      })}
    </>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionLabel: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  productName: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  productOption: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[300],
  },
  ticketLabel: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontStyle: 'italic',
    color: Theme.colors.darkBlue[900],
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 120,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    borderRadius: 10,
    overflow: 'hidden',
  },
  stepperButton: {
    width: 40,
    height: 40,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderColor: Theme.colors.grey[600],
  },
  stepperButtonRight: {
    borderRightWidth: 0,
    borderLeftWidth: 1,
  },
  stepperText: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  stepperValue: {
    flex: 1,
    alignItems: 'center',
  },
});

export default PerTicketProductSummarySection;
