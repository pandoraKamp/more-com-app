import React, { useMemo } from 'react';
import { ColorSchemeName, StyleSheet, Text, useColorScheme, View, ViewStyle } from 'react-native';
import { useT } from '@transifex/react';
import { Pressable } from 'react-native-gesture-handler';

import Spacer from '@components/Spacer';
import AnimatedSpinner from '@components/spinners/AnimatedSpinner';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

type Props = {
  primaryLabel: string;
  isLoading?: boolean;
  isDisabled?: boolean;
  containerStyle?: ViewStyle;
  iconName?: string;
  iconSize?: number;
  onPress: () => void;
  fitContent?: boolean;
};

const PrimaryButton = (props: Props) => {
  const {
    primaryLabel,
    containerStyle = {},
    isDisabled = false,
    isLoading = false,
    iconName = null,
    iconSize = null,
    onPress,
    fitContent = false,
  } = props;
  const t = useT();
  const mode = useColorScheme();
  const styles = useMemo(() => createStyles(mode, isDisabled), [mode, isDisabled]);

  const buttonStyle = fitContent ? [styles.containerFitContent, containerStyle] : [styles.container, containerStyle];
  const rowStyle = fitContent ? styles.rowFitContent : styles.row;

  return (
    <Pressable
      style={({ pressed }) => [
        buttonStyle,
        {
          backgroundColor: pressed
            ? Theme.colors.purple[900]
            : isDisabled
            ? Theme.colors.darkBlue[50]
            : Theme.colors.purple[500],
        },
      ]}
      disabled={isDisabled}
      onPress={onPress}
    >
      <View style={rowStyle}>
        {iconName ? (
          <>
            <MoreIcons name={iconName} size={iconSize} color={Theme.colors.white} />
            <Spacer spacing={8} horizontal/>
          </>
        ) : null}
        <Text style={styles.label}>{t(primaryLabel)}</Text>
        {isLoading ? (
          <View style={{ height: 18 }}>
            <Spacer spacing={8} horizontal />
            <AnimatedSpinner />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
};

const createStyles = (mode: ColorSchemeName, isDisabled: boolean) =>
  StyleSheet.create({
    container: {
      paddingVertical: 8,
      paddingHorizontal: 24,
      borderRadius: 24,
      flexDirection: 'row',
      justifyContent: 'center',
      height: 40,
      width: '100%',
    },
    containerFitContent: {
      backgroundColor: isDisabled ? Theme.colors.darkBlue[50] : Theme.colors.purple[500],
      paddingVertical: 8,
      paddingHorizontal: 24,
      borderRadius: 24,
      flexDirection: 'row',
      justifyContent: 'center',
      height: 40,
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
    row: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
    rowFitContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  });

export default PrimaryButton;
