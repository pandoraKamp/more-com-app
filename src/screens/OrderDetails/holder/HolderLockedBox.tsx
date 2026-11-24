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
 * Replaces the barcode area of a ticket whose holder details are still missing (Figma I9127:21374;3643:1284). A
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
      <View style={styles.lockedArea}>
        <HolderLock width={32} height={32} />
        <Spacer spacing={8} />
        <Text style={styles.text}>{t('Available once the holder details are filled in.')}</Text>
      </View>
      {holderSheet ? (
        <>
          <Spacer spacing={8} />
          <Spacer spacing={1} />
          <View style={styles.buttonContainer}>
            <PrimaryButton
              primaryLabel={t('Fill in details')}
              onPress={() => holderSheet.openHolderSheet(ticket.contentId, ticket.id)}
              containerStyle={styles.button}
            />
          </View>
        </>
      ) : null}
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
  lockedArea: {
    minHeight: 105,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    width: 249,
    textAlign: 'center',
    color: Theme.colors.darkBlue[300],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  buttonContainer: {
    paddingHorizontal: 4,
  },
});

export default HolderLockedBox;
