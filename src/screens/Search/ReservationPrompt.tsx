import React, { forwardRef } from 'react';
import { View, StyleSheet, Image, Text } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';

import { Theme } from '@theme';
import ButtonPair from '@components/buttons/ButtonPair';

type ReservationPromptProps = {
  onPrimaryPress: () => void;
  onSecondaryPress: () => void;
  onDismiss: () => void;
};

const ReservationPrompt = forwardRef<ActionSheetRef, ReservationPromptProps>((props, ref) => {
  const t = useT();
  const { onPrimaryPress, onSecondaryPress, onDismiss } = props;

  return (
    <View style={{ width: '100%' }}>
      <ActionSheet
        ref={ref}
        gestureEnabled={false}
        indicatorStyle={styles.indicator}
        onClose={onDismiss}
        useBottomSafeAreaPadding={false}
      >
        <View style={styles.container}>
          <Text style={styles.title}>{t('Do you want to leave your reservation?')}</Text>
          <Spacer spacing={24} />
          <Text style={styles.subtitle}>
            {t('If you close this window, your reservation will not be completed and any changes may be lost.')}
          </Text>
          <Spacer spacing={24} />
          <ButtonPair
            primaryLabel={t('Continue reservation')}
            secondaryLabel={t('Leave reservation')}
            onPrimaryPress={onPrimaryPress}
            onSecondaryPress={onSecondaryPress}
            outline
            horizontal
          />
        </View>
        <Spacer spacing={32} />
      </ActionSheet>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  indicator: {
    backgroundColor: Theme.colors.darkBlue[200],
    marginTop: 16,
    height: 4,
  },
  title: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  subtitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
});

export default ReservationPrompt;
