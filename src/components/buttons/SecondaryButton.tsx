import React, { useMemo } from 'react';
import { StyleSheet, Text, useColorScheme } from 'react-native';
import { useT } from '@transifex/react';
import { Theme } from '@theme';
import { Pressable } from 'react-native-gesture-handler';

type Props = {
  label: string;
  outline?: boolean;
  isDisabled?: boolean;
  fitContent?: boolean;
  onPress: () => void;
};

const SecondaryButton = (props: Props) => {
  const { outline = false, label, isDisabled = false, fitContent = false, onPress } = props;
  const t = useT();
  const mode = useColorScheme();
  const styles = useMemo(() => createStyles(isDisabled), [isDisabled]);
  const buttonStyle = fitContent ? styles.containerFitContent : styles.container;

  return (
    <Pressable
      style={({ pressed }) => [
        buttonStyle,
        outline ? { borderWidth: 1 } : {},
        { borderColor: pressed ? Theme.colors.purple[900] : Theme.colors.purple[500] },
      ]}
      disabled={isDisabled}
      onPress={onPress}
    >
      {({ pressed }) => <Text style={[styles.label, pressed && styles.labelPressed]}>{t(label)}</Text>}
    </Pressable>
  );
};

const createStyles = (isDisabled: boolean) =>
  StyleSheet.create({
    container: {
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 24,
      width: '100%',
      height: 40,
      justifyContent: 'center',
      alignItems: 'center',
    },
    containerFitContent: {
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 24,
      height: 40,
      justifyContent: 'center',
      alignItems: 'center',
      alignSelf: 'center',
    },
    label: {
      color: isDisabled ? Theme.colors.darkBlue[200] : Theme.colors.purple[500],
      fontSize: Theme.fonts.fontSize.body2,
      fontFamily: Theme.fonts.fontFamily.semibold,
      includeFontPadding: false,
      textAlignVertical: 'center',
    },
    labelPressed: {
      color: Theme.colors.purple[900],
    },
  });

export default SecondaryButton;
