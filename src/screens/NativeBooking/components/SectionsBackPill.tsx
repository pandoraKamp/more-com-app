import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';

import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';

type Props = {
  detailNaturalH: number | undefined;
  onPress: () => void;
};

const TEXT_PRIMARY = Theme.colors.darkBlue[900];

const SectionsBackPill: React.FC<Props> = ({ detailNaturalH, onPress }) => {
  const t = useT();

  return (
    <View style={[styles.wrap, { bottom: (detailNaturalH ?? 0) + 12 }]} pointerEvents="box-none">
      <TouchableOpacity style={styles.pill} onPress={onPress} activeOpacity={0.85}>
        <Text style={styles.pillText}>{t('Sections')}</Text>
        <MoreIcons name={'list'} size={24} color={TEXT_PRIMARY} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Theme.colors.white,
    borderRadius: 20,
    paddingLeft: 24,
    paddingRight: 20,
    paddingVertical: 8,
    shadowColor: Theme.colors.black,
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 4,
    borderWidth: 1,
    borderColor: Theme.colors.grey[300],
  },
  pillText: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: TEXT_PRIMARY,
  },
});

export default SectionsBackPill;
