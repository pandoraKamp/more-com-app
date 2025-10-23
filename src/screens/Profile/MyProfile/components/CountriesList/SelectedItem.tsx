import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useT } from '@transifex/react';

import SectionHeader from './SectionHeader';
import Item from './Item';

import { Theme } from '@theme';
import { Country } from '@types';

export default function SelectedItem({
  item,
  title,
  selected,
  hasAreaCodes = false,
}: {
  item: Country;
  selected: boolean;
  title?: string;
  hasAreaCodes?: boolean;
}) {
  const t = useT();

  const translatedItem = {
    name: t(item.name),
    countryCode: item.countryCode,
    dialCode: item.dialCode,
    image: item.image,
  };
  
  return (
    <View style={styles.selectedContainer}>
      <SectionHeader section={{ title: title ?? t('Current') }} />
      <Item item={translatedItem} onPress={() => {}} selected={selected} hasAreaCodes={hasAreaCodes} />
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
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 24,
    color: Theme.colors.darkBlue[900],
    maxWidth: '80%',
  },
  selectedContainer: {
    paddingBottom: 16,
    marginTop: 16,
  },
});
