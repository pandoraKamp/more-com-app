import React, { ElementType, PropsWithChildren } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { Theme } from '@theme';

export type Label = {
  label: string;
  leftElement?: ElementType<any>;
  rightElement?: ElementType;
};

export default function Label(props: PropsWithChildren<Label>) {
  const { label, leftElement: LeftElement, rightElement: RightElement } = props;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      {LeftElement && <LeftElement />}
      {props.children}
      {RightElement && <RightElement />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', width: '100%', alignItems: 'center', justifyContent: 'space-between' },
  label: {
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
    paddingRight: 16,
    paddingVertical: 12,
    fontWeight: Theme.fonts.fontWeight.semibold,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false
  },
});
