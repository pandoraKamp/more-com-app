import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

type SectionRowProps = {
  label: string;
  icon: React.ComponentProps<typeof MoreIcons>['name'];
  onPress: () => void;
};

/** Tappable row with a top divider, a label on the left and an icon on the right. */
const SectionRow = ({ label, icon, onPress }: SectionRowProps) => (
  <>
    <Divider color={Theme.colors.grey[600]} />
    <Pressable style={styles.row} onPress={onPress}>
      <Text style={styles.label}>{label}</Text>
      <MoreIcons name={icon} size={24} />
    </Pressable>
  </>
);

const styles = StyleSheet.create({
  row: {
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
});

export default SectionRow;
