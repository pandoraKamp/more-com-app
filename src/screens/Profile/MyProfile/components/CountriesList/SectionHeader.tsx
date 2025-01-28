import React from 'react';
import { Theme } from '@theme';
import { StyleSheet, Text } from 'react-native';

export default function SectionHeader({ section }: { section: { title: string } }) {
  return <Text style={styles.title}>{section.title}</Text>;
}

const styles = StyleSheet.create({
  title: {
    fontSize: 14,
    lineHeight: 24,
    fontFamily: 'AvertaPE-Regular',
    color: Theme.colors.darkBlue[900],
    paddingVertical: 16,
  },
});
