import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';

import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { MoreIcons } from '@components/icons';

type Props = {
  visible: boolean;
  onDismiss: () => void;
};

const ReservationProductsUpdatedSheet = ({ visible, onDismiss }: Props) => {
  const t = useT();
  const ref = React.useRef<ActionSheetRef>(null);

  React.useEffect(() => {
    if (visible) {
      ref.current?.show();
    } else {
      ref.current?.hide();
    }
  }, [visible]);

  return (
    <ActionSheet ref={ref} onClose={onDismiss}>
      <View style={styles.container}>
        <MoreIcons name={'clock'} size={40} color={Theme.colors.orange[500]}/>
        <Spacer spacing={4} />
        <Text style={styles.title}>{t('Your reservation has been updated')}</Text>
        <Spacer spacing={4} />
        <Text style={styles.message}>
          {t('Some products that are no longer available were automatically removed from your reservation. Please review the selected products before proceeding.')}
        </Text>
        <Spacer spacing={32} />
        <PrimaryButton primaryLabel={t('Continue')} onPress={() => ref.current?.hide()} />
      </View>
    </ActionSheet>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 24,
    alignItems: 'center'
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
    textAlign: 'center',
  },
  message: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    textAlign: 'center',
  },
});

export default ReservationProductsUpdatedSheet;
