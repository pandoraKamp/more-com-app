import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useT } from '@transifex/react';

import { useEventStore } from '@store';

import SearchHeader from './SearchHeader';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import HomeArtCard from '@screens/Home/HomeArtsCard';
import { IconButton } from '@components/buttons';
import { MoreIcons } from '@components/icons';

const ExploreScreen = (props) => {
  const t = useT();
  const { navigation, route } = props;
  const { categories, subCategories, events, favorites } = useEventStore();
  const categoryId = route.params?.categoryId;
  const isAllEvents = categoryId === 100;
  const [filteredEvents, setFilteredEvents] = useState(events.ids);
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState<number | null>(null);

  useEffect(() => {
    !isAllEvents && setFilteredEvents(events.ids.filter((id) => events.byId[id]?.categoryId === categoryId));
    selectedSubCategoryId &&
      setFilteredEvents(filteredEvents.filter((id) => events.byId[id]?.subCategoryIds.includes(selectedSubCategoryId)));
  }, [isAllEvents, events, categoryId, selectedSubCategoryId]);

  const Header = useMemo(
    () => () =>
      (
        <>
          <View style={styles.titleContainer}>
            <Text style={styles.title}>{t(categories.byId[categoryId]?.name)}</Text>
            <TouchableOpacity>
              <Text style={styles.filterButton}>{t('Filters')}</Text>
            </TouchableOpacity>
          </View>
          <Spacer spacing={16} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tilesContainer}>
            {categories.byId[categoryId]?.subCategories?.map((subCategoryId: number) => {
              const isSelected = selectedSubCategoryId === subCategoryId;
              return !isSelected ? (
                <Pressable
                  style={isAllEvents ? styles.categoryTile : styles.subCategoryTile}
                  onPress={
                    isAllEvents
                      ? () => navigation.navigate('ExploreScreen', { categoryId: subCategoryId })
                      : () => setSelectedSubCategoryId(subCategoryId)
                  }
                >
                  <Text style={styles.subCategoryText}>
                    {t(isAllEvents ? categories.byId[subCategoryId]?.name : subCategories.byId[subCategoryId]?.name)}
                  </Text>
                </Pressable>
              ) : (
                <View style={[styles.subCategoryTile, styles.selectedTile]}>
                  <Text style={styles.subCategoryText}>{t(subCategories.byId[subCategoryId]?.name)}</Text>
                  <Spacer spacing={4} horizontal />
                  <IconButton
                    name="cross"
                    size={16}
                    color={Theme.colors.darkBlue[900]}
                    onPress={() => setSelectedSubCategoryId(null)}
                  />
                </View>
              );
            })}
          </ScrollView>
          <Spacer spacing={24} />
        </>
      ),
    [isAllEvents, categories, subCategories, categoryId, selectedSubCategoryId],
  );

  const renderEventItem = useMemo(
    () =>
      ({ item }: { item: string }) => {
        const event = events.byId[item];

        return (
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

  return (
    <SafeAreaView style={styles.container}>
      <SearchHeader onPress={() => navigation.navigate('SearchScreen')} />
      <View style={{ flex: 1 }}>
        <FlatList
          data={filteredEvents}
          ListHeaderComponent={Header}
          renderItem={renderEventItem}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={Separator}
        />
        <TouchableOpacity
          style={{
            position: 'absolute',
            right: 16,
            bottom: 100,
            backgroundColor: Theme.colors.purple[500],
            borderRadius: 24,
            paddingVertical: 8,
            paddingHorizontal: 12,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <MoreIcons name="location-marker" color={Theme.colors.white} size={24} />
          <Spacer spacing={2} horizontal />
          <Text
            style={[styles.subCategoryText, { color: Theme.colors.white, fontFamily: Theme.fonts.fontFamily.semibold }]}
          >
            {t('View map')}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  filterButton: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.purple[500],
  },
  tilesContainer: { alignSelf: 'flex-start', paddingLeft: 16 },
  categoryTile: {
    backgroundColor: Theme.colors.white,
    padding: 8,
    borderRadius: 8,
    marginRight: 8,
  },
  subCategoryTile: {
    borderColor: Theme.colors.darkBlue[900],
    borderWidth: 1,
    borderRadius: 24,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginTop: 8,
    marginRight: 8,
  },
  subCategoryText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    lineHeight: 16,
  },
  selectedTile: {
    borderColor: Theme.colors.purple[500],
    backgroundColor: Theme.colors.purple[50],
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default ExploreScreen;
