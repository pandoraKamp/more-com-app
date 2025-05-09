import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Platform, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useFormContext } from 'react-hook-form';

import { useEventStore } from '@store';

import SearchHeader from './SearchHeader';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import ExploreHeader from './ExploreHeader';
import HomeArtCard from '@screens/Home/HomeArtsCard';
import FiltersSheet from './FiltersSheet';

import { Theme } from '@theme';

type ExploreScreenProps = {
  navigation: any;
  route: {
    params: {
      categoryId: number;
      fromHome?: boolean;
    };
  };
};

const ExploreScreen = (props: ExploreScreenProps) => {
  const t = useT();
  const { navigation, route } = props;
  const { categories, subCategories, events, favorites } = useEventStore();
  const categoryId = route.params?.categoryId;
  const fromHome = route.params?.fromHome;
  const isAllEvents = categoryId === 100;
  const [filteredEvents, setFilteredEvents] = useState(events.ids);
  const [selectedSubCategoryIds, setSelectedSubCategoryIds] = useState<number[]>([]);
  const { bottom } = useSafeAreaInsets();
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const {
    formState: { isDirty },
  } = useFormContext();

  useEffect(() => {
    let filtered = events.ids;
    if (!isAllEvents) {
      filtered = filtered.filter((id) => events.byId[id]?.categoryId === categoryId);
    }
    if (selectedSubCategoryIds.length > 0) {
      filtered = filtered.filter((id) => {
        const eventSubIds = events.byId[id]?.subCategoryIds || [];
        return selectedSubCategoryIds.some((sid) => eventSubIds.includes(sid));
      });
    }
    setFilteredEvents(filtered);
  }, [isAllEvents, events, categoryId, selectedSubCategoryIds]);

  const addSubCategory = (id: number) => {
    setSelectedSubCategoryIds((prev) => [...prev, id]);
  };

  const removeSubCategory = (id: number) => {
    setSelectedSubCategoryIds((prev) => prev.filter((sid) => sid !== id));
  };

  const onPressFilters = () => {
    actionSheetRef.current?.show();
  };

  const onDismissFilters = () => {
    actionSheetRef.current?.hide();
  };

  const Header = useMemo(
    () => () =>
      (
        <ExploreHeader
          categoryId={categoryId}
          selectedSubCategoryIds={selectedSubCategoryIds}
          isAllEvents={isAllEvents}
          onAddSubCategory={addSubCategory}
          onRemoveSubCategory={removeSubCategory}
          onPressFilters={onPressFilters}
        />
      ),
    [isAllEvents, categories, subCategories, categoryId, selectedSubCategoryIds],
  );

  const renderEventItem = useMemo(
    () =>
      ({ item }: { item: string }) => {
        const event = events.byId[item];

        return (
          <Animated.View entering={FadeIn.duration(300)} exiting={FadeOut.duration(300)}>
            <View style={{ paddingHorizontal: 16 }}>
              <HomeArtCard
                imageUrl={event.imageUrl}
                title={event.name}
                date={event.date}
                venue={event.venue}
                isFavorite={favorites.includes(item)}
                isLoading={false}
                style={{ width: '100%' }}
              />
            </View>
          </Animated.View>
        );
      },
    [filteredEvents, events],
  );

  const Separator = useMemo(
    () => () => {
      return <Spacer spacing={8} />;
    },
    [],
  );

  const Footer = useMemo(
    () => () => {
      return <Spacer spacing={120} />;
    },
    [],
  );

  const MapButton = useMemo(
    () => () => {
      return (
        <TouchableOpacity
          style={[styles.mapButton, { bottom: Platform.OS === 'android' ? 100 : 100 - bottom }]}
          onPress={() => navigation.navigate('MapScreen')}
        >
          <MoreIcons name="location-marker" color={Theme.colors.white} size={24} />
          <Spacer spacing={2} horizontal />
          <Text style={[styles.subCategoryText, styles.mapButtonText]}>{t('View map')}</Text>
        </TouchableOpacity>
      );
    },
    [],
  );

  const EmptyState = useMemo(
    () => () =>
      (
        <View style={{paddingHorizontal: 16}}>
          <Text style={[styles.title, { lineHeight: 24 }]}>{t('There are no results.')}</Text>
          <Text style={styles.subtitle}>{t('Please try again with different filters or keywords.')}</Text>
        </View>
      ),
    [],
  );

  return (
    <SafeAreaView style={styles.container}>
      <SearchHeader onPress={() => navigation.navigate('SearchScreen')} fromHome={fromHome} />
      <View style={{ flex: 1 }}>
        <FlatList
          keyExtractor={(item) => item}
          data={filteredEvents}
          ListHeaderComponent={Header}
          renderItem={renderEventItem}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={Separator}
          ListFooterComponent={Footer}
          ListEmptyComponent={EmptyState}
        />
        <MapButton />
      </View>
      <FiltersSheet
        ref={actionSheetRef}
        onDismiss={onDismissFilters}
        filteredEvents={filteredEvents}
        setFilteredEvents={setFilteredEvents}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
  mapButton: {
    position: 'absolute',
    right: 16,
    backgroundColor: Theme.colors.purple[500],
    borderRadius: 24,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  mapButtonText: { color: Theme.colors.white, fontFamily: Theme.fonts.fontFamily.semibold },
  subCategoryText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    lineHeight: 16,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 18,
    color: Theme.colors.darkBlue[900],
  },
});

export default ExploreScreen;
