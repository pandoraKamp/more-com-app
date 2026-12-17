import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';

import { Theme } from '@theme';
import { useBooking, useEventData } from '../helpers/SectionPickerContext';

const TEXT_PRIMARY = Theme.colors.darkBlue[900];
// The sort button has no vertical padding, so it doesn't make the header row taller
// than its title; its touch area is extended instead.
const SORT_HIT_SLOP = { top: 12, bottom: 12, left: 8, right: 8 };

/** The drawer's sticky header in list mode: "Sections" + sort, or the collapsed "From" row. */
const DrawerHeader: React.FC = () => {
  const { currencySymbol, sectionsFiltered, offers } = useEventData();
  const {
    selectedOffer,
    isListCollapsed,
    sortByPrice,
    toggleSort,
    minPrice,
    handleExpandList,
  } = useBooking();
  const t = useT();

  if (!selectedOffer && isListCollapsed && minPrice != null) {
    return (
      <>
        <TouchableOpacity
          style={[styles.row, styles.collapsedRow]}
          onPress={handleExpandList}
          activeOpacity={0.7}
        >
          <Text style={styles.title}>{t('Sections')}</Text>
          <Text style={styles.collapsedPrice}>
            {t('From')} {minPrice}
            {currencySymbol}
          </Text>
        </TouchableOpacity>
      </>
    );
  }

  if (!selectedOffer && !isListCollapsed) {
    return (
      <View style={styles.row}>
        <Text style={styles.title}>
          {sectionsFiltered ? t('{count} sections', { count: offers.length }) : t('Sections')}
        </Text>
        <TouchableOpacity style={styles.sortBtn} onPress={toggleSort} hitSlop={SORT_HIT_SLOP}>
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
  // Collapsed drawer: 24px above the title comes from SnapDrawer's drag zone;
  // 16px below it, before the cart bar. The drawer's collapsed height is measured
  // from this row, so it follows any change here.
  collapsedRow: {
    paddingBottom: 16,
  },
  // Expanded drawer: 24px above the title is SnapDrawer's drag zone; the 16px
  // below it is the first row's top padding (SectionOfferRow).
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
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
