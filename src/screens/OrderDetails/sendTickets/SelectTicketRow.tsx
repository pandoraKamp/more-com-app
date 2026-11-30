import { Pressable, StyleSheet, Text, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';
import TicketDetails from '../TicketDetails';
import { HolderTag } from '../TicketTitle';
import ShareLabel from './ShareLabel';
import { isHolderPending } from '../helpers/holderPending';

import { Theme } from '@theme';
import { ShareRow } from '../../../helpers/ticketShareRules';

interface SelectTicketRowProps {
  row: ShareRow;
  isSelected: boolean;
  isLast: boolean;
  onToggle: (ticketId: string) => void;
  onCancelShare: (ticketId: string) => void;
}

const checkboxColor = (isSelected: boolean, isAvailable: boolean): string => {
  if (isSelected) return Theme.colors.purple[500];
  return isAvailable ? Theme.colors.grey[600] : Theme.colors.grey[400];
};

/** A share label wins over the holder pill, as on the ticket card (prototype `ticketLabel`). */
const rowLabel = (row: ShareRow) => {
  if (row.state !== 'available') return <ShareLabel kind={row.state} name={row.recipientName} />;
  return isHolderPending(row.ticket) ? <HolderTag /> : null;
};

/** One ticket of step 2: only an available ticket toggles; a shared one shows its label and "Cancel share". */
const SelectTicketRow = ({ row, isSelected, isLast, onToggle, onCancelShare }: SelectTicketRowProps) => {
  const t = useT();
  const ticketId = String(row.ticket.id);
  const isAvailable = row.state === 'available';
  const label = rowLabel(row);
  return (
    <>
      <Pressable
        style={styles.row}
        disabled={!isAvailable}
        onPress={() => onToggle(ticketId)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isSelected, disabled: !isAvailable }}
      >
        <MoreIcons
          name={isSelected ? 'checkbox-true' : 'checkbox-false'}
          color={checkboxColor(isSelected, isAvailable)}
          size={24}
        />
        <Spacer spacing={8} horizontal />
        <FastImage source={{ uri: row.ticket.imageUrl }} style={styles.image} />
        <Spacer spacing={16} horizontal />
        <View style={styles.details}>
          {label ? (
            <>
              <View style={styles.labelRow}>{label}</View>
              <Spacer spacing={8} />
            </>
          ) : null}
          <TicketDetails ticket={row.ticket} />
          {row.state !== 'available' ? (
            <Pressable accessibilityRole="button" onPress={() => onCancelShare(ticketId)} hitSlop={8}>
              {({ pressed }) => (
                <Text style={[styles.cancelText, pressed && styles.cancelTextPressed]}>{t('Cancel share')}</Text>
              )}
            </Pressable>
          ) : null}
        </View>
      </Pressable>
      <Spacer spacing={16} />
      {isLast ? null : (
        <>
          <Divider color={Theme.colors.grey[600]} />
          <Spacer spacing={16} />
        </>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  image: {
    width: 64,
    height: 64,
    borderRadius: 8,
  },
  details: {
    flex: 1,
  },
  labelRow: {
    flexDirection: 'row',
  },
  cancelText: {
    paddingTop: 8,
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  cancelTextPressed: {
    color: Theme.colors.purple[900],
  },
});

export default SelectTicketRow;
