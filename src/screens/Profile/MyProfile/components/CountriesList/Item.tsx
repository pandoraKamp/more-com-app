import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

export default function Item({
  item,
  onPress,
  selected,
  hasAreaCodes,
}: {
  item: { dialCode: string; countryCode: string; name: string; image: string };
  onPress: (item: { dialCode: string; countryCode: string; name: string }) => void;
  selected: boolean;
  hasAreaCodes: boolean;
}) {
  return (
    <Pressable style={styles.itemContainer} onPress={() => onPress(item)}>
      <View style={styles.imageContainer}>
        <Image source={{ uri: item?.image }} style={styles.image} />
        <Spacer spacing={8} horizontal />
        <Text style={styles.country}>{`${item.name} ${hasAreaCodes ? `(+${item.dialCode})` : ''}`}</Text>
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
  imageContainer: { flexDirection: 'row', flex: 1 },
  image: { height: 24, width: 24, borderRadius: 12 },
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
