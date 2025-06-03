import React, { useMemo } from 'react';
import { ColorSchemeName, StyleSheet, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { useT } from '@transifex/react';
import { Theme } from '@theme';

import Spacer from '@components/Spacer';
import AnimatedSpinner from '@components/spinners/AnimatedSpinner';

type Props = {
  primaryLabel: string;
  isLoading?: boolean;
  isDisabled?: boolean;
  onPress: () => void;
};

const PrimaryButton = (props: Props) => {
  const { primaryLabel, isDisabled = false, isLoading = false, onPress } = props;
  const t = useT();
  const mode = useColorScheme();
  const styles = useMemo(() => createStyles(mode, isDisabled), [mode, isDisabled]);

  return (
    <TouchableOpacity style={styles.container} disabled={isDisabled} onPress={onPress}>
      <View style={styles.row}>
      <Text style={styles.label}>{t(primaryLabel)}</Text>
      {isLoading ? (
        <View style={{ height: 18 }}>
          <Spacer spacing={8} horizontal />
          <AnimatedSpinner/>
        </View>
      ) : null}</View>
    </TouchableOpacity>
  );
};

const createStyles = (mode: ColorSchemeName, isDisabled: boolean) =>
  StyleSheet.create({
    container: {
      backgroundColor: isDisabled ? Theme.colors.darkBlue[50] : Theme.colors.purple[500],
      paddingVertical: 8,
      paddingHorizontal: 24,
      borderRadius: 24,
      width: '100%',
      flexDirection: 'row',
      justifyContent: 'center',
      height: 40
    },
    label: {
      textAlign: 'center',
      textAlignVertical: 'center',
      color: isDisabled ? Theme.colors.darkBlue[200] : Theme.colors.white,
      fontSize: Theme.fonts.fontSize.body2,
      fontFamily: Theme.fonts.fontFamily.semibold,
      includeFontPadding: false,
      alignSelf: 'center',
    },
    row: {flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center'}
  });

export default PrimaryButton;
