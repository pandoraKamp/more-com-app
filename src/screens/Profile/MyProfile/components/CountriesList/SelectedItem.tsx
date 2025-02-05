import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import SectionHeader from './SectionHeader';
import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';
import Item from './Item';
import { Country } from '@types';

export default function SelectedItem({
  item,
  selected,
}: {
  item: Country,
  selected: boolean;
}) {
  return (
    <View style={styles.selectedContainer}>
      <SectionHeader section={{ title: 'Current' }} />
      <Item item={item} onPress={()=>{}} selected={selected}/>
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
