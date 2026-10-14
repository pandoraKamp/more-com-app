import React, { forwardRef, useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import { BottomSheetRef } from '@components/BottomSheet';

import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import BottomSheet from '@components/BottomSheet';

import { Theme } from '@theme';
import { useReservationStore } from '@store';
import type { MinimumViolation } from '../../helpers/reservationProducts';
import { getMinQty } from '../../helpers/reservationProducts';

// ─── Message builders (used by callers, not the sheet itself) ─────────────────

function formatTicketList(numbers: number[], and: string): string {
  if (numbers.length <= 1) return String(numbers[0] ?? '');
  const head = numbers.slice(0, -1).join(', ');
  return `${head} ${and} ${numbers[numbers.length - 1]}`;
}

export function buildViolationMessages(
  violations: MinimumViolation[],
  orderedTicketIds: string[],
  and: string,
  singleTemplate: (name: string, qty: number, ticket: string) => string,
  pluralTemplate: (name: string, qty: number, tickets: string) => string,
): string[] {
  return violations.map((v) => {
    const minQty = v.isProductMinimum
      ? (v.product.minimumQuantity ?? 1)
      : Math.max(...v.product.productOptions.map((o) => getMinQty(o)));

    const ticketNumbers = v.violatingTicketIds
      .map((tid) => orderedTicketIds.indexOf(tid) + 1)
      .filter((n) => n > 0)
      .sort((a, b) => a - b);

    if (ticketNumbers.length === 0) {
      const allNumbers = orderedTicketIds.map((_, i) => i + 1);
      const list = formatTicketList(allNumbers, and);
      return allNumbers.length === 1
        ? singleTemplate(v.product.name, minQty, list)
        : pluralTemplate(v.product.name, minQty, list);
    }

    const list = formatTicketList(ticketNumbers, and);
    return ticketNumbers.length === 1
      ? singleTemplate(v.product.name, minQty, list)
      : pluralTemplate(v.product.name, minQty, list);
  });
}

export function buildViolationMessagesFromServer(
  metadata: Record<string, any> | undefined,
  and: string,
  singleTemplate: (name: string, qty: number, ticket: string) => string,
  pluralTemplate: (name: string, qty: number, tickets: string) => string,
  perOrderTemplate: (name: string, qty: number, inCart: number) => string,
): string[] {
  if (!metadata) return [];
  const raw = metadata.products ?? metadata.product;
  const products: any[] = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return products.flatMap((p: any) => {
    const name: string = p['@name'] ?? p.name ?? '';
    const required: number = Number(p['@required'] ?? p.required ?? 0);
    const isPerTicket = p['@perTicket'] === '1' || p['@perTicket'] === true;
    if (isPerTicket) {
      const ticketNumbers = String(p['@tickets'] ?? p.tickets ?? '')
        .split(',')
        .map((n: string) => Number(n.trim()))
        .filter((n: number) => n > 0);
      if (ticketNumbers.length === 0) return [];
      const list = formatTicketList(ticketNumbers, and);
      return [ticketNumbers.length === 1
        ? singleTemplate(name, required, list)
        : pluralTemplate(name, required, list)];
    }
    const inCart: number = Number(p['@inCart'] ?? p.inCart ?? 0);
    return [perOrderTemplate(name, required, inCart)];
  });
}

// ─── Sheet component ──────────────────────────────────────────────────────────

type Props = { messages: string[] };

const ReservationMinimumViolationSheet = forwardRef<BottomSheetRef, Props>(({ messages }, ref) => {
  const t = useT();
  const isExpired = useReservationStore((state) => state.isExpired);

  useEffect(() => {
    if (isExpired) {
      (ref as React.RefObject<BottomSheetRef>)?.current?.hide();
    }
  }, [isExpired]);

  const handleDismiss = () => {
    (ref as React.RefObject<BottomSheetRef>)?.current?.hide();
  };

  return (
    <BottomSheet
      ref={ref}
      title={t('Warning')}
      titleAlign="center"
      image={require('../../../assets/images/warning.png')}
      imageSize={40}
    >
      <Spacer spacing={8} />
      <View style={styles.messagesContainer}>
        {messages.map((msg, i) => (
          <Text key={i} style={styles.message}>{msg}</Text>
        ))}
      </View>
      <Spacer spacing={32} />
      <PrimaryButton primaryLabel={t('Continue_reservation')} onPress={handleDismiss} />
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  messagesContainer: {
    gap: 8,
  },
  message: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    textAlign: 'center',
  },
});

export default ReservationMinimumViolationSheet;
