import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { Country } from '@types';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

export default function Item({
  item,
  onPress,
  selected,
  hasAreaCodes,
}: {
  item: Country;
  onPress: (item: Country) => void;
  selected: boolean;
  hasAreaCodes: boolean;
}) {

  const t = useT();
  
  return (
    <Pressable style={styles.itemContainer} onPress={() => onPress(item)}>
      <View style={styles.imageContainer}>
        <Image source={{ uri: item?.image }} style={styles.image} />
        <Spacer spacing={8} horizontal />
        <Text style={styles.country}>{`${t(item.name)} ${hasAreaCodes ? `(+${item.dialCode})` : ''}`}</Text>
      </View>
      {selected ? <MoreIcons name="check" size={24} color={Theme.colors.purple[500]} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  itemContainer: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  imageContainer: { flexDirection: 'row', flex: 1, alignItems: 'center' },
  image: { height: 18, width: 18, borderRadius: 9 },
  dialCode: {
    width: '20%',
    paddingRight: 16,
    fontFamily: 'AvertaPE-Regular',
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 24,
    color: Theme.colors.purple[500],
  },
  country: {
    paddingRight: 16,
    fontFamily: 'AvertaPE-Regular',
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 24,
    color: Theme.colors.darkBlue[900],
    maxWidth: '75%',
  },
});
