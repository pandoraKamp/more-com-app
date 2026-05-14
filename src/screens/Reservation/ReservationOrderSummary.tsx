import React from 'react';
import { useT } from '@transifex/react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReservationStore } from '@store';

import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

type ReservationOrderSummaryProps = {};

const ReservationOrderSummary = (props: ReservationOrderSummaryProps) => {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [isExpanded, setIsExpanded] = React.useState(false);
  const [collapsedHeight, setCollapsedHeight] = React.useState<number | undefined>(undefined);
  const currency = useReservationStore((state) => state.reservationData?.currency);
  const totalPrice = useReservationStore((state) => state.reservationData?.totalPrice);

  return (
    <View
      onLayout={(e) => {
        if (!collapsedHeight) setCollapsedHeight(e.nativeEvent.layout.height);
      }}
      style={[
        styles.container,
        { paddingBottom: insets.bottom + 16 },
        !isExpanded && collapsedHeight ? { maxHeight: collapsedHeight } : undefined,
      ]}
    >
      <View style={styles.row}>
        <Text style={styles.total}>
          {t('Total')}{' '}
          <Text style={styles.totalNumber}>
            {totalPrice?.toFixed(2)} {currency}
          </Text>
        </Text>
        <Pressable style={styles.row} onPress={() => setIsExpanded((prev) => !prev)}>
          <Text style={styles.viewDetails}>{t('View details')}</Text>
          <Spacer spacing={8} horizontal />
          <View style={styles.chevron}>
            <MoreIcons name={isExpanded ? 'chevron-down' : 'chevron-up'} size={20} color={Theme.colors.darkBlue[900]} />
          </View>
        </Pressable>
      </View>
      <Spacer spacing={16} />
      <PrimaryButton primaryLabel={t('Payment')} onPress={() => {}} />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  container: {
    paddingHorizontal: 16,
    paddingTop: 24,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    backgroundColor: Theme.colors.white,
    elevation: 4,
    shadowColor: Theme.colors.black,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  total: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  totalNumber: {
    marginLeft: 4,
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  viewDetails: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[600],
  },
  chevron: {
    height: 24,
    width: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default ReservationOrderSummary;
