import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

type Props = {
  title: string | null;
  icon: string;
};

const OrderListItemRow = (props: Props) => {
  const { title, icon } = props;

  return (
    <View style={styles.line}>
      <MoreIcons name={icon} size={24} color={Theme.colors.darkBlue[900]} />
      <Spacer horizontal spacing={4} />
      <View style={styles.textContainer}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
      </View>
    </View>
  );
};

export default OrderListItemRow;

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.regular,
    lineHeight: 16,
    includeFontPadding: false,
  },
});
