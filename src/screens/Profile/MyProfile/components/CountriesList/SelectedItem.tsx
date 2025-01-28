import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import SectionHeader from './SectionHeader';
import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';

export default function SelectedItem({
  selected,
}: {
  selected: { name: string; dialCode: string; countryCode: string };
}) {
  return (
    <View style={styles.selectedContainer}>
      <SectionHeader section={{ title: 'Current' }} />
      <View style={styles.itemContainer}>
        <View style={styles.dataContainer}>
          <Text style={styles.dialCode}>{selected.dialCode}</Text>
          <Text style={styles.country}>{selected.name}</Text>
        </View>
        <MoreIcons name="check" size={24} color={Theme.colors.purple[500]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  itemContainer: {
    width: '100%',
    flexDirection: 'row',
  },
  dataContainer: {
    flex: 1,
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
    right: -4,
    paddingRight: 16,
    fontFamily: 'AvertaPE-Regular',
    fontSize: 16,
    lineHeight: 24,
    color: Theme.colors.darkBlue[900],
    maxWidth: '80%',
  },
  selectedContainer: {
    paddingBottom: 16,
  },
});
