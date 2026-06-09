import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Theme } from '@theme';

type RadioButtonProps = {
  selected: boolean;
  disabled?: boolean;
};

const RadioButton = (props: RadioButtonProps) => {
  const { disabled = false, selected = false } = props;
  const styles = useMemo(() => createStyles(selected, disabled), [selected, disabled]);

  return (
    <Pressable style={styles.outerCircle}>{selected ? <View style={styles.innrerCircle}></View> : null}</Pressable>
  );
};

const createStyles = (selected: boolean, disabled: boolean) =>
  StyleSheet.create({
    outerCircle: {
      height: 15,
      width: 15,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: !selected ? Theme.colors.grey[600] : disabled ? Theme.colors.grey[500] : Theme.colors.purple[500],
      alignItems: 'center',
      justifyContent: 'center',
    },
    innrerCircle: {
      height: 7,
      width: 7,
      borderRadius: 5,
      backgroundColor: disabled ? Theme.colors.grey[500] : Theme.colors.purple[500],
    },
  });

export default RadioButton;
