import { Theme } from '@theme';
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

export default function Item({
  item,
  onPress,
}: {
  item: { dialCode: string; countryCode: string; name: string };
  onPress: (item: { dialCode: string; countryCode: string; name: string }) => void;
}) {
  return (
    <Pressable style={styles.itemContainer} onPress={() => onPress(item)}>
      <Text style={styles.dialCode}>{item.dialCode}</Text>
      <Text style={styles.country}>{item.name}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  itemContainer: {
    width: '100%',
    flexDirection: 'row',
  },
  dialCode: {
    width: '20%',
    paddingRight: 16,
    fontFamily: 'AvertaPE-Regular',
    fontSize: 16,
    lineHeight: 24,
    color: Theme.colors.purple[500],
  },
  country: {
    paddingRight: 16,
    fontFamily: 'AvertaPE-Regular',
    fontSize: 16,
    lineHeight: 24,
    color: Theme.colors.darkBlue[900],
    maxWidth: '75%',
  },
});
