import React, { useMemo } from 'react';
import { ColorSchemeName, StyleSheet, Text, TouchableOpacity, useColorScheme } from 'react-native';
import { useT } from '@transifex/react';
import { Theme } from '@theme';

type Props = {
  label: string;
  outline?: boolean;
  isDisabled?: boolean;
  onPress: () => void;
};

const SecondaryButton = (props: Props) => {
  const { outline = false, label, isDisabled = false, onPress } = props;
  const t = useT();
  const mode = useColorScheme();
  const styles = useMemo(() => createStyles(isDisabled), [isDisabled]);

  return (
    <TouchableOpacity
      style={[styles.container, outline ? { borderWidth: 1 } : {}]}
      disabled={isDisabled}
      onPress={onPress}
    >
      <Text style={styles.label}>{t(label)}</Text>
    </TouchableOpacity>
  );
};

const createStyles = (isDisabled: boolean) =>
  StyleSheet.create({
    container: {
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 24,
      borderColor: Theme.colors.purple[500],
      width: '100%',
      height: 40
    },
    label: {
      color: isDisabled ? Theme.colors.darkBlue[50] : Theme.colors.purple[500],
      fontSize: Theme.fonts.fontSize.body2,
      fontFamily: Theme.fonts.fontFamily.semibold,
      includeFontPadding: false,
      alignSelf: 'center',
    },
  });

export default SecondaryButton;
