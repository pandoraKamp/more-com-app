import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';

import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';

type Props = {
  detailNaturalH: number | undefined;
  onPress: () => void;
  label?: string;
  iconName?: string;
  /** Greyed out and not pressable (e.g. a seat is left empty in this section). */
  disabled?: boolean;
};

const TEXT_PRIMARY = Theme.colors.darkBlue[900];
const TEXT_DISABLED = Theme.colors.grey[600];

const SectionsBackPill: React.FC<Props> = ({ detailNaturalH, onPress, label, iconName = 'list', disabled = false }) => {
  const t = useT();

  return (
    <View style={[styles.wrap, { bottom: (detailNaturalH ?? 0) + 12 }]} pointerEvents="box-none">
      <TouchableOpacity
        style={[styles.pill, disabled && styles.pillDisabled]}
        onPress={onPress}
        activeOpacity={0.85}
        disabled={disabled}
        accessibilityState={{ disabled }}
      >
        <Text style={[styles.pillText, disabled && styles.textDisabled]}>{label ?? t('Sections')}</Text>
        <MoreIcons name={iconName} size={24} color={disabled ? TEXT_DISABLED : TEXT_PRIMARY} />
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
  pillDisabled: {
    backgroundColor: Theme.colors.grey[300],
    borderColor: Theme.colors.grey[300],
    shadowOpacity: 0,
    elevation: 0,
  },
  textDisabled: { color: TEXT_DISABLED },
  pillText: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: TEXT_PRIMARY,
  },
});

export default SectionsBackPill;
