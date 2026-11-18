import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import type { SectionOffer } from '../../../types/ticketing';

type Props = {
  selectedOffer: SectionOffer | null;
  isListCollapsed: boolean;
  sortByPrice: boolean;
  minPrice: number | null;
  currencySymbol: string;
  onToggleSort: () => void;
  onExpandList: () => void;
  onListCollapsedLayout: () => void;
};

const TEXT_PRIMARY = Theme.colors.darkBlue[900];

const DrawerHeader: React.FC<Props> = ({
  selectedOffer,
  isListCollapsed,
  sortByPrice,
  minPrice,
  currencySymbol,
  onToggleSort,
  onExpandList,
  onListCollapsedLayout,
}) => {
  const t = useT();

  if (!selectedOffer && isListCollapsed && minPrice != null) {
    return (
      <>
        <TouchableOpacity
          style={styles.row}
          onLayout={onListCollapsedLayout}
          onPress={onExpandList}
          activeOpacity={0.7}
        >
          <Text style={styles.title}>{t('Sections')}</Text>
          <Text style={styles.collapsedPrice}>
            {t('From')} {minPrice}
            {currencySymbol}
          </Text>
        </TouchableOpacity>
        <Spacer spacing={4} />
      </>
    );
  }

  if (!selectedOffer && !isListCollapsed) {
    return (
      <View style={styles.row}>
        <Text style={styles.title}>{t('Sections')}</Text>
        <TouchableOpacity style={styles.sortBtn} onPress={onToggleSort}>
          <Text style={styles.sortText}>{sortByPrice ? t('Price high to low') : t('Price low to high')}</Text>
          <Text style={styles.sortText}>{'↓↑'}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  title: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: TEXT_PRIMARY,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  sortText: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: TEXT_PRIMARY,
  },
  collapsedPrice: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: TEXT_PRIMARY,
  },
});

export default DrawerHeader;
