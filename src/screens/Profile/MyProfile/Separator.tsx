import React from 'react';
import { Theme } from '@theme';
import { StyleSheet, View } from 'react-native';

export default function Separator({ margin }: { margin?: number }) {
  return <View style={[styles.separator, { marginBottom: margin ?? 8, paddingTop: margin ?? 8 }]} />;
}

const styles = StyleSheet.create({
  separator: {
    borderBottomColor: Theme.colors.grey[500],
    borderBottomWidth: 1,
  },
});
