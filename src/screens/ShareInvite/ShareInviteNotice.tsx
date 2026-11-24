import React, { forwardRef } from 'react';
import { StyleSheet, Text } from 'react-native';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

type ShareInviteNoticeProps = {
  title: string;
  text: string;
  buttonLabel: string;
  onPress: () => void;
  onClose: () => void;
};

/** A warning notice over Home. It takes callbacks only: the screen that hosts it owns all navigation. */
const ShareInviteNotice = forwardRef<BottomSheetRef, ShareInviteNoticeProps>((props, ref) => {
  const { title, text, buttonLabel, onPress, onClose } = props;

  return (
    <BottomSheet
      ref={ref}
      title={title}
      titleAlign="center"
      icon={<MoreIcons name="warning-sign" size={48} color={Theme.colors.orange[500]} />}
      enableDynamicSizing
      onClose={onClose}
    >
      <Spacer spacing={8} />
      <Text style={styles.text}>{text}</Text>
      <Spacer spacing={24} />
      <PrimaryButton primaryLabel={buttonLabel} onPress={onPress} />
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  text: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
});

export default ShareInviteNotice;
