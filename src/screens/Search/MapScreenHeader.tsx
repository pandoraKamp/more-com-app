import React, { memo, useCallback, useMemo } from 'react';
import { useT } from '@transifex/react';
import { useFormContext } from 'react-hook-form';
import { useNavigation } from '@react-navigation/native';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useEventStore, useUserStore } from '@store';
import { IconButton } from '@components/buttons';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

type MapScreenHeaderProps = {
  redirectUrl?: string | boolean;
  onSearchPress: () => void;
  selectedMapCategory?: string | null;
};

const MapScreenHeader = ({ redirectUrl, onSearchPress, selectedMapCategory }: MapScreenHeaderProps) => {
  const navigation = useNavigation();
  const t = useT();
  const { resetFilters } = useEventStore();
  const { reset, formState } = useFormContext();
  const { fontScale } = useUserStore();

  const resetScreen = useCallback(() => {
    reset();
    resetFilters();
  }, [reset, resetFilters]);

  const handleBack = useCallback(() => {
    if (redirectUrl) {
      navigation.navigate(redirectUrl as never);
      resetScreen();
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [redirectUrl, navigation, resetScreen]);

  const handleFiltersPress = useCallback(() => {
    (navigation as any).navigate('FiltersScreen', { redirectUrl: 'MapScreen', selectedMapCategory });
  }, [navigation, selectedMapCategory]);

  return (
    <View style={styles.container}>
      <Spacer spacing={24} />
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <IconButton
            size={24}
            name="chevron-left"
            color={Theme.colors.darkBlue[900]}
            onPress={handleBack}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          />
        </View>
        <Spacer spacing={4} horizontal />
        <TouchableOpacity style={styles.searchContainer} onPress={onSearchPress}>
          <MoreIcons name="search" size={24 * fontScale} color={Theme.colors.darkBlue[900]} />
          <Spacer spacing={4} horizontal />
          <Text style={styles.searchPlaceholder}>{t('Search anything ')}</Text>
        </TouchableOpacity>
      </View>
      <Spacer spacing={24} />
      <TouchableOpacity style={styles.filtersButton} onPress={handleFiltersPress}>
        <Text style={styles.filterText}>{t('Filters')}</Text>
        <Spacer spacing={4} horizontal />
        <MoreIcons name="filters-horizontal" color={Theme.colors.purple[500]} size={24} />
        {formState?.isSubmitted || selectedMapCategory ? <View style={styles.dotMarker} /> : null}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  searchContainer: {
    flex: 1,
    backgroundColor: Theme.colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  iconContainer: {
    backgroundColor: Theme.colors.white,
    borderRadius: 24,
    padding: 6,
  },
  searchPlaceholder: {
    flex: 1,
    color: Theme.colors.darkBlue[300],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    paddingVertical: 0,
  },
  filtersButton: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 12,
    paddingVertical: 4,
    borderRadius: 24,
    backgroundColor: Theme.colors.white,
  },
  filterText: {
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  dotMarker: {
    height: 4,
    width: 4,
    borderRadius: 2,
    backgroundColor: Theme.colors.purple[500],
    position: 'absolute',
    top: 4,
    right: 12,
  },
  categoryListContent: {
    paddingHorizontal: 0,
  },
  categoryChip: {
    backgroundColor: Theme.colors.white,
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 8,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryChipText: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
});

export default memo(MapScreenHeader);
