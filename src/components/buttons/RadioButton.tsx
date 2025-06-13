import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Theme } from '@theme';

type RadioButtonProps = {
  selected: boolean;
  disabled?: boolean;
};

const RadioButton = (props: RadioButtonProps) => {
  const { disabled = false, selected = false } = props;
  const styles = useMemo(() => createStyles(disabled), [disabled]);

  return (
    <Pressable style={styles.outerCircle}>{selected ? <View style={styles.innrerCircle}></View> : null}</Pressable>
  );
};

const createStyles = (disabled: boolean) =>
  StyleSheet.create({
    outerCircle: {
      height: 20,
      width: 20,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: disabled ? Theme.colors.grey[500] : Theme.colors.purple[500],
      alignItems: 'center',
      justifyContent: 'center',
    },
    innrerCircle: {
      height: 10,
      width: 10,
      borderRadius: 5,
      backgroundColor: disabled ? Theme.colors.grey[500] : Theme.colors.purple[500],
    },
  });

export default RadioButton;
