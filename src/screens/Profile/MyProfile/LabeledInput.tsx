import React from 'react';
import { Text, TextInput, type TextInputProps, View, StyleSheet } from 'react-native';
import { Theme } from '@theme';

export type LabeledInputProps = TextInputProps & { label: string };

export default function LabeledInput(props: LabeledInputProps) {
  const { label, ...inputProps } = props;
  return (
    <View style={styles.container}>
      <View style={styles.labelContainer}>
        <Text style={styles.label}>{label}</Text>
      </View>
      <TextInput
        {...inputProps}
        style={styles.input}
        cursorColor={Theme.colors.purple[500]}
        selectionColor={Theme.colors.purple[300]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', width: '100%', alignItems: 'center' },
  labelContainer: { width: '20%' },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    fontFamily: 'AvertaPE-Regular',
    color: Theme.colors.darkBlue[900],
    textAlign: 'left',
  },
  input: {
    width: '100%',
    paddingVertical: 13,
    marginLeft: 16,
    fontSize: 16,
    fontWeight: '400',
    fontFamily: 'AvertaPE-Regular',
  },
});
