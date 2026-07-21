import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useUserStore } from '@store';

import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

type Props = {
  title: string | null;
  icon: string;
};

const OrderListItemRow = (props: Props) => {
  const { title, icon } = props;
  const { fontScale } = useUserStore();

  return (
    <View style={styles.line}>
      <MoreIcons name={icon} size={24 * fontScale} color={Theme.colors.darkBlue[900]} />
      <Spacer horizontal spacing={4} />
      <View style={styles.textContainer}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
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
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    lineHeight: 24,
    includeFontPadding: false,
  },
});
