import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { refreshShareStatus } from './useShareStatus';

import { Theme } from '@theme';
import { OrderDetailsToastTypes } from '../../../constants/toast';
import { cancelTicketShare } from '../../../api/ticketShares';

interface CancelShareConfirmProps {
  contentId: string;
  ticketId: string;
  onNo: () => void;
  onClose: () => void;
}

/** Confirms before cancelling one ticket's share; it replaces the sheet content, never a second modal (D6). */
const CancelShareConfirm = ({ contentId, ticketId, onNo, onClose }: CancelShareConfirmProps) => {
  const t = useT();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const confirm = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setFailed(false);
    try {
      await cancelTicketShare(contentId, ticketId);
    } catch {
      lock.current = false;
      setBusy(false);
      setFailed(true);
      return;
    }
    // The buttons stay disabled until the sheet closes.
    onClose();
    Toast.show({ ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS], text1: t('Share cancelled.'), visibilityTime: 3200 });
    refreshShareStatus(contentId);
  };

  return (
    <View>
      <Text style={styles.title}>{t('Cancel share')}</Text>
      <Spacer spacing={16} />
      <Text style={styles.text}>
        {t(
          'Are you sure you want to cancel this share? The person you shared it with will no longer have access to the ticket.',
        )}
      </Text>
      <Spacer spacing={16} />
      {/* The app stacks the pair: "Yes, cancel" on top, full width, gap 8 (prototype `.dev.app .m-btns`) */}
      <PrimaryButton primaryLabel={t('Yes, cancel')} onPress={confirm} isLoading={busy} isDisabled={busy} />
      <Spacer spacing={8} />
      <SecondaryButton label={t('No')} onPress={onNo} isDisabled={busy} outline />
      {failed ? <Text style={styles.error}>{t('Something went wrong. Please try again.')}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  title: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body1,
  },
  text: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  error: {
    marginTop: 8,
    color: Theme.colors.red[500],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
  },
});

export default CancelShareConfirm;
