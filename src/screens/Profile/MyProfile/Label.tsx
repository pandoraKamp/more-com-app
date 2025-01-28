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
      <View style={styles.labelContainer}>
        <Text style={styles.label}>{label}</Text>
      </View>
      {LeftElement && <LeftElement />}
      {props.children}
      {RightElement && <RightElement />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', width: '100%', alignItems: 'center' },
  labelContainer: { width: '25%' },
  label: {
    fontSize: 12,
    lineHeight: 16,
    paddingRight: 16,
    fontWeight: '600',
    fontFamily: 'AvertaPE-Regular',
    color: Theme.colors.darkBlue[900],
    textAlign: 'left',
  },
});
