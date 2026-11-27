import { StyleSheet, Text, View } from 'react-native';
import DashedLine from 'react-native-dashed-line';
import { useT } from '@transifex/react';

import PrimaryButton from '@components/buttons/PrimaryButton';
import Spacer from '@components/Spacer';
import HolderLock from '../../../../assets/images/holder_lock.svg';
import { useHolderSheet } from './HolderSheetContext';

import { Theme } from '@theme';
import { OrderTicket } from '../../../types/orderDetails';

/**
 * Replaces the barcode area of a ticket whose holder details are still missing: the prototype's bordered lock box with
 * "Fill in details" inside (owner, 2026-11-25). A
 * recipient's shared order mounts no holder sheet, so it shows the lock without "Fill in details" (D16).
 */
const HolderLockedBox = ({ ticket }: { ticket: OrderTicket }) => {
  const t = useT();
  const holderSheet = useHolderSheet();

  return (
    <View>
      <Spacer spacing={8} />
      <Spacer spacing={8} />
      <View style={styles.dashedLine}>
        <DashedLine dashLength={10} dashGap={10} dashThickness={1} dashColor={Theme.colors.grey[600]} />
      </View>
      <Spacer spacing={8} />
      <Spacer spacing={8} />
      <View style={styles.lockBox}>
        <HolderLock width={32} height={32} />
        <Spacer spacing={8} />
        <Text style={styles.text}>{t('Available once the holder details are filled in.')}</Text>
        {holderSheet ? (
          <>
            <Spacer spacing={16} />
            <PrimaryButton
              primaryLabel={t('Fill in details')}
              onPress={() => holderSheet.openHolderSheet(ticket.contentId, ticket.id)}
              containerStyle={styles.button}
            />
          </>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  dashedLine: {
    paddingHorizontal: 4,
  },
  button: {
    height: 40,
  },
  // Prototype `.a-tk .tk-lock`: grey 500 border, radius 8, padding 24/16/16; the text keeps body2 (owner, 2026-11-25)
  lockBox: {
    borderWidth: 1,
    borderColor: Theme.colors.grey[500],
    borderRadius: 8,
    paddingTop: 24,
    paddingHorizontal: 16,
    paddingBottom: 16,
    alignItems: 'center',
  },
  text: {
    textAlign: 'center',
    color: Theme.colors.darkBlue[300],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default HolderLockedBox;
