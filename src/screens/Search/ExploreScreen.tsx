import React, { useCallback, useMemo, useRef, useState, useEffect, useDeferredValue } from 'react';
import { StyleSheet, Text, View, InteractionManager, Platform } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler, useAnimatedStyle, runOnJS } from 'react-native-reanimated';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheetRef } from '@components/BottomSheet';
import { useFormContext } from 'react-hook-form';
import { useIsFocused } from '@react-navigation/native';
import Config from 'react-native-config';
import Toast from 'react-native-toast-message';

import { useAuthStore, useEventStore, useUserStore } from '@store';
import { useFilteredEvents } from '../../hooks/useFilterEvents';
import { useSortEvents } from '../../hooks/useSortEvents';
import { useNearbyEvents } from '../../hooks/useNearbyEvents';
import { useBottomTabBarHeight } from '../../hooks/useBottomTabBarHeight';
import useExploreScreenView from '../../hooks/useExploreScreenView';

import AnimatedHeader from './AnimatedHeader';
import Spacer from '@components/Spacer';
import GenericCard from '@screens/Search/GenericCard';
import { useHeartToggle } from '../../hooks/useHeartToggle';
import LoginPrompt from '@screens/Home/LoginPrompt';
import MapButton from './MapButton';
import ExploreSkeleton from './EmploreSkeleton';
import CategorySkeleton from './CategorySkeleton';

import { Theme } from '@theme';
import { FORM_FIELDS, SORTING_VALUES } from '../../constants/search';
import { HomeToastTypes } from '../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { SEARCH_ROUTES } from '../../constants/routes';

const PAGE_SIZE = 50;

const Separator = () => <Spacer spacing={8} />;

const EmptyState = () => {
  const t = useT();
  return (
    <View style={{ paddingHorizontal: 16 }}>
      <Text style={[styles.title, { lineHeight: 24 }]}>{t('There are no results.')}</Text>
      <Text style={styles.subtitle}>{t('Please try again with different filters or keywords.')}</Text>
    </View>
  );
};

// Number of currently mounted ExploreScreen instances (see unmount cleanup below)
let mountedExploreScreens = 0;

const ExploreScreen = ({ route, navigation }: any) => {
  const previousCategory = route?.params?.previousCategory;
  const categoryIdFromRoute = route?.params?.categoryId;
  // selectedTag may be a single tag, a comma-joined list ("a,b") or an array of tags.
  // Normalize to a comma-joined string so change detection stays a cheap string compare.
  const rawSelectedTag = route?.params?.selectedTag;
  const selectedTagFromRoute: string | undefined = Array.isArray(rawSelectedTag)
    ? rawSelectedTag.filter(Boolean).join(',') || undefined
    : rawSelectedTag;
  const selectedCityFromRoute = route?.params?.selectedCity;
  const selectedKeyWordFromRoute = route?.params?.selectedKeyWord;
  const subCategoryIdsFromRoute = route?.params?.subCategoryIds;
  const isFocused = useIsFocused();
  const flatListRef = useRef<any>(null);
  const favsRef = useRef<BottomSheetRef>(null);
  const { top } = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  // Defer filtering until after initial render
  const [shouldRunFiltering, setShouldRunFiltering] = useState(false);

  // Only subscribe to necessary store values after component is ready
  const { selectedLanguage, selectedCountry } = useUserStore();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const categoryId = useEventStore((state) => state.selectedCategory);
  const selectedSubCategoryIds = useEventStore((state) => state.selectedSubCategoryIds);
  const isCategoryFiltering = useEventStore((state) => state.isCategoryFiltering);
  const setIsCategoryFiltering = useEventStore((state) => state.setIsCategoryFiltering);
  // Defer the expensive filtering work to keep UI responsive
  const deferredSelectedSubCategoryIds = useDeferredValue(selectedSubCategoryIds);
  const events = useEventStore((state) => state.events);
  const venues = useEventStore((state) => state.venues);
  const favourites = useEventStore((state) => state.favourites);
  const selectedTags = useEventStore((state) => state.selectedTags);
  const selectedCitiesFromStore = useEventStore((state) => state.selectedCities);
  const selectedKeyWordFromStore = useEventStore((state) => state.selectedKeyWord);
  // Use route params as fallback until store updates
  const selectedCitiesFromParams =
    selectedCitiesFromStore.length > 0
      ? selectedCitiesFromStore
      : selectedCityFromRoute
      ? [Number(selectedCityFromRoute)]
      : [];
  const selectedKeyWord = selectedKeyWordFromStore ?? selectedKeyWordFromRoute;
  const categories = useEventStore((state) => state.categories);
  const subCategoryIds = useMemo(() => categories.byId[categoryId]?.subCategories || [], [categoryId, categories.byId]);
  const eventSettings = useEventStore((state) => state.eventSettings);
  const resetFilters = useEventStore((state) => state.resetFilters);
  const setSelectedCategory = useEventStore((state) => state.setSelectedCategory);
  const setSelectedTags = useEventStore((state) => state.setSelectedTags);
  const setSelectedCities = useEventStore((state) => state.setSelectedCities);
  const setSelectedKeyWord = useEventStore((state) => state.setSelectedKeyWord);
  const setSelectedSubCategoryIds = useEventStore((state) => state.setSelectedSubCategoryIds);
  const setSelectedMapCategories = useEventStore((state) => state.setSelectedMapCategories);

  const { onHeartPress } = useHeartToggle({
    onAuthRequired: () => favsRef.current?.show(),
    onError: () => {
      Toast.show(HomeToastTypes[TOAST_TYPES.ERROR]);
    },
  });
  const isAllEvents = useMemo(() => categoryId === 'all', [categoryId]);

  // GA4 screen_view with the header title (screen_title), e.g. to count visits to the Vodafone page
  useExploreScreenView(categoryId);

  const { getValues, formState, reset } = useFormContext();
  const [
    range,
    ,
    selectedAreas,
    selectedAccessibility,
    hasSelectedParking,
    hasSelectedSeats,
    selectedVenueIds,
    hasSelectedNearMe,
    sorting,
    tags,
  ] = getValues([
    FORM_FIELDS.RANGE,
    FORM_FIELDS.USER_COORDS,
    FORM_FIELDS.SELCTED_AREAS,
    FORM_FIELDS.SELECTED_ACCESSIBILITY,
    FORM_FIELDS.HAS_SELECTED_PARKING,
    FORM_FIELDS.HAS_SELECTED_SEATS,
    FORM_FIELDS.SELECTED_VENUE_IDS,
    FORM_FIELDS.SELECTED_NEAR_ME,
    FORM_FIELDS.SORTING,
    FORM_FIELDS.SELECTED_TAGS,
  ]);

  const HEADER_HEIGHT = selectedKeyWord || subCategoryIds.length === 0 ? 112 : 182;
  const { nearbyEvents } = useNearbyEvents();

  const nearbyVenueIds = useMemo(
    () => (shouldRunFiltering && hasSelectedNearMe ? nearbyEvents.map((e) => e.venueId) : []),
    [shouldRunFiltering, hasSelectedNearMe, nearbyEvents],
  );

  const selectedCities = useMemo(
    () =>
      shouldRunFiltering && selectedCitiesFromParams.length > 0
        ? [...selectedAreas, ...selectedVenueIds, ...selectedCitiesFromParams]
        : [...selectedAreas, ...selectedVenueIds],
    [shouldRunFiltering, selectedAreas, selectedVenueIds, selectedCitiesFromParams],
  );
  const scrollY = useSharedValue(0);
  const listPaddingTop = useSharedValue(HEADER_HEIGHT + top);
  const currentScrollOffset = useRef(0);

  const updateScrollOffset = useCallback((offset: number) => {
    currentScrollOffset.current = offset;
  }, []);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
      // Update scroll position continuously so it's always fresh
      runOnJS(updateScrollOffset)(event.contentOffset.y);
    },
  });

  const handleMomentumScrollEnd = useCallback((event: any) => {
    currentScrollOffset.current = event.nativeEvent.contentOffset.y;
  }, []);

  const handleScrollEndDrag = useCallback((event: any) => {
    currentScrollOffset.current = event.nativeEvent.contentOffset.y;
  }, []);

  const AnimatedSpacer = useCallback(() => {
    const animatedStyle = useAnimatedStyle(() => {
      'worklet';
      return {
        height: listPaddingTop.value,
      };
    });

    return <Animated.View style={animatedStyle} />;
  }, [listPaddingTop]);

  useEffect(() => {
    if (isAuthenticated) {
      favsRef?.current?.hide();
    }
  }, [isAuthenticated]);

  const Footer = useCallback(() => <Spacer spacing={74 + tabBarHeight} />, [tabBarHeight]);

  // Track last applied deeplink params to detect changes (EVP-10560)
  const lastAppliedParamsRef = useRef<{
    categoryId?: string;
    selectedTag?: string;
    selectedCity?: string;
    selectedKeyWord?: string;
    subCategoryIds?: string[];
  }>({});

  // Set category and filters from deep link parameters when params change or when screen gains focus
  useEffect(() => {
    // Only apply params when screen is focused
    if (!isFocused) {
      return;
    }

    // Check if params have changed since last application
    const paramsChanged =
      categoryIdFromRoute !== lastAppliedParamsRef.current.categoryId ||
      selectedTagFromRoute !== lastAppliedParamsRef.current.selectedTag ||
      selectedCityFromRoute !== lastAppliedParamsRef.current.selectedCity ||
      selectedKeyWordFromRoute !== lastAppliedParamsRef.current.selectedKeyWord ||
      JSON.stringify(subCategoryIdsFromRoute) !== JSON.stringify(lastAppliedParamsRef.current.subCategoryIds);

    // Check if we have any deeplink filter params (not just category)
    const hasFilterParams =
      selectedTagFromRoute !== undefined ||
      selectedCityFromRoute !== undefined ||
      selectedKeyWordFromRoute !== undefined ||
      (subCategoryIdsFromRoute !== undefined &&
        Array.isArray(subCategoryIdsFromRoute) &&
        subCategoryIdsFromRoute.length > 0);

    // Check if form has any non-default filter values
    const hasFormFilters =
      tags.length > 0 ||
      selectedAreas.length > 0 ||
      selectedVenueIds.length > 0 ||
      hasSelectedNearMe ||
      range?.startDate !== null ||
      range?.endDate !== null ||
      Object.values(selectedAccessibility).some((v) => v === true) ||
      hasSelectedParking !== null ||
      hasSelectedSeats !== null ||
      sorting !== SORTING_VALUES.POPULARITY;

    // If no filter params in route but form has values from manual filter selection,
    // clear them to prevent silent persistence (but not when coming back from FiltersScreen or EventDetails)
    if (!hasFilterParams && hasFormFilters && !cameFromSameStackRef.current) {
      reset({
        range: { startDate: null, endDate: null },
        selectedChipId: null,
        selectedAreas: [],
        selectedVenueIds: [],
        selectedNearMe: false,
        userCoords: { altitude: null, latitude: null },
        selectedAccessibility: {
          hasWheelchair: false,
          hasRestroom: false,
          hasRamps: false,
          hasEmergencyExits: false,
          hasElevator: false,
          hasParking: false,
          hasHearingAid: false,
          hasVisualAid: false,
          hasCompanion: false,
          hasServiceDogsAllowed: false,
          hasSubtitles: false,
        },
        hasSelectedParking: null,
        hasSelectedSeats: null,
        sorting: SORTING_VALUES.POPULARITY,
        selectedTags: [],
      });
    }

    // Only process deeplink params if they have actually changed
    if (!paramsChanged) {
      return;
    }

    // Check if we have any deeplink params defined (category or filters)
    const hasDeeplinkParams =
      categoryIdFromRoute !== undefined ||
      selectedTagFromRoute !== undefined ||
      selectedCityFromRoute !== undefined ||
      selectedKeyWordFromRoute !== undefined ||
      (subCategoryIdsFromRoute !== undefined &&
        Array.isArray(subCategoryIdsFromRoute) &&
        subCategoryIdsFromRoute.length > 0);

    // When deeplink params are present and have changed, reset all filters first
    // to ensure only the new deeplink params are applied (EVP-10560)
    if (hasDeeplinkParams) {
      resetFilters();
      // Also reset form's filter fields to prevent stale manual filters from persisting
      reset({
        range: { startDate: null, endDate: null },
        selectedChipId: null,
        selectedAreas: [],
        selectedVenueIds: [],
        selectedNearMe: false,
        userCoords: { altitude: null, latitude: null },
        selectedAccessibility: {
          hasWheelchair: false,
          hasRestroom: false,
          hasRamps: false,
          hasEmergencyExits: false,
          hasElevator: false,
          hasParking: false,
          hasHearingAid: false,
          hasVisualAid: false,
          hasCompanion: false,
          hasServiceDogsAllowed: false,
          hasSubtitles: false,
        },
        hasSelectedParking: null,
        hasSelectedSeats: null,
        sorting: SORTING_VALUES.POPULARITY,
        selectedTags: [],
      });
      // Show loading skeleton while new filters are being applied
      setIsCategoryFiltering(true);
    }

    // Update last applied params tracking
    lastAppliedParamsRef.current = {
      categoryId: categoryIdFromRoute,
      selectedTag: selectedTagFromRoute,
      selectedCity: selectedCityFromRoute,
      selectedKeyWord: selectedKeyWordFromRoute,
      subCategoryIds: subCategoryIdsFromRoute,
    };

    // Set category from deep link
    if (categoryIdFromRoute && categoryIdFromRoute !== categoryId) {
      setSelectedCategory(categoryIdFromRoute);
    }

    // Apply filter params to store when screen is focused
    if (selectedTagFromRoute !== undefined) {
      setSelectedTags(
        selectedTagFromRoute
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
      );
    }
    if (selectedCityFromRoute !== undefined) {
      setSelectedCities([Number(selectedCityFromRoute)]);
    }
    if (selectedKeyWordFromRoute !== undefined) {
      setSelectedKeyWord(selectedKeyWordFromRoute);
    }
    if (
      subCategoryIdsFromRoute !== undefined &&
      Array.isArray(subCategoryIdsFromRoute) &&
      subCategoryIdsFromRoute.length > 0
    ) {
      setSelectedSubCategoryIds(subCategoryIdsFromRoute);
    }
  }, [
    isFocused,
    categoryIdFromRoute,
    categoryId,
    selectedTagFromRoute,
    selectedCityFromRoute,
    selectedKeyWordFromRoute,
    subCategoryIdsFromRoute,
    setSelectedCategory,
    setSelectedTags,
    setSelectedCities,
    setSelectedKeyWord,
    setSelectedSubCategoryIds,
    resetFilters,
    setIsCategoryFiltering,
    reset,
  ]);

  // Restore previous category when navigating back
  useEffect(() => {
    return () => {
      if (previousCategory) {
        useEventStore.getState().setSelectedCategory(previousCategory);
      }
    };
  }, [previousCategory]);

  // Reset form to last submitted values when navigating back without submitting
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', (e) => {
      setSelectedMapCategories([]);
    });

    return unsubscribe;
  }, [navigation]);

  //clear screen filters on unmount
  useEffect(() => {
    mountedExploreScreens += 1;
    // Clean up filters when component unmounts — but only when no other ExploreScreen is mounted.
    // ExploreScreen lives in both HomeStack and SearchStack; when a deep link opens a new instance,
    // the old one can unmount AFTER the new one applied its params (e.g. selectedKeyWord), and a
    // blind resetFilters() here would wipe them from the shared store.
    return () => {
      mountedExploreScreens -= 1;
      if (mountedExploreScreens === 0) {
        reset();
        resetFilters();
      }
    };
  }, [reset, resetFilters]);

  // Simple skeleton state
  const [isLoading, setIsLoading] = useState(true);
  const cameFromSameStackRef = useRef(false);
  const cameFromFiltersRef = useRef(false);
  const isNavigatingAwayRef = useRef(false);
  const savedScrollPositionRef = useRef(0);

  // Track when we navigate to EventDetails/Filters to avoid showing skeleton on return
  // Also hide content immediately when losing focus to prevent flash
  useEffect(() => {
    const unsubscribeBlur = navigation.addListener('blur', () => {
      // Check if we're navigating to EventDetails or FiltersScreen
      setTimeout(() => {
        const state = navigation.getState();

        // Check directly in the current stack's routes
        const routes = state?.routes || [];

        const hasEventDetails = routes.some((r: any) => r.name === 'EventDetails' || r.name === 'EventDetailsScreen');
        const hasFilters = routes.some((r: any) => r.name === 'FiltersScreen');

        if (hasEventDetails || hasFilters) {
          // Navigating to EventDetails/Filters - mark it so we don't show skeleton on return
          cameFromSameStackRef.current = true;

          // Save current scroll position when navigating to EventDetails
          if (hasEventDetails) {
            savedScrollPositionRef.current = currentScrollOffset.current;
          }
        } else {
          // Leaving the stack completely
          isNavigatingAwayRef.current = true;
          setIsLoading(true);
        }

        if (hasFilters) {
          cameFromFiltersRef.current = true;
        }
      }, 0);
    });

    return () => {
      unsubscribeBlur();
    };
  }, [navigation]);

  // On focus: show skeleton unless we came from EventDetails/Filters
  useEffect(() => {
    if (!isFocused) return;

    // Always reset the navigating away flag when screen gains focus (we've arrived)
    isNavigatingAwayRef.current = false;

    // Check if we came from same stack BEFORE resetting the flag
    const cameFromEventDetailsOrFilters = cameFromSameStackRef.current;

    if (cameFromEventDetailsOrFilters) {
      // Coming back from EventDetails/Filters - DO NOTHING
      // Keep everything as is to preserve scroll position
      setIsLoading(false);

      // Restore scroll position aggressively
      const savedPos = savedScrollPositionRef.current;
      if (savedPos > 0) {
        // Multiple attempts to ensure it works
        requestAnimationFrame(() => {
          flatListRef.current?.scrollToOffset({ offset: savedPos, animated: false });

          setTimeout(() => {
            flatListRef.current?.scrollToOffset({ offset: savedPos, animated: false });
          }, 100);

          setTimeout(() => {
            flatListRef.current?.scrollToOffset({ offset: savedPos, animated: false });
          }, 300);
        });
      }
    } else {
      // Coming from elsewhere - enable filtering and maybe show skeleton
      setShouldRunFiltering(true);

      if (lastDataRef.current.length === 0) {
        setIsLoading(true);
      } else {
        setIsLoading(false);
      }

      // Scroll to top when entering fresh
      setTimeout(() => {
        flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
      }, 0);
    }

    // Reset flags AFTER using them
    cameFromSameStackRef.current = false;
    cameFromFiltersRef.current = false;
  }, [isFocused]);

  // Only run expensive filtering and sorting when screen is focused AND ready
  // Use deferred value to prevent blocking UI during filtering
  const filteredEvents = useFilteredEvents({
    shouldFilter: shouldRunFiltering && (formState.isSubmitted || !formState.isDirty),
    events,
    venues,
    categoryId,
    isAllEvents,
    selectedSubCategoryIds: deferredSelectedSubCategoryIds,
    selectedAreas: selectedCities,
    range,
    hasSelectedNearMe,
    nearbyVenues: nearbyVenueIds,
    selectedAccessibility,
    hasSelectedParking,
    hasSelectedSeats,
    eventSettings,
    tags: tags ?? [],
    scopeTags: selectedTags,
  });
  const sortedEvents = useSortEvents({
    sorting,
    filteredEvents: shouldRunFiltering ? filteredEvents : [],
    events,
  });

  const [page, setPage] = useState(1);
  const paginatedEvents = useMemo(() => sortedEvents.slice(0, page * PAGE_SIZE), [sortedEvents, page]);

  // Keep the last data to preserve scroll position when navigating away
  const lastDataRef = useRef<number[]>([]);
  const displayData = useMemo(() => {
    if (shouldRunFiltering) {
      // When filtering is active, always use current results (even if empty)
      lastDataRef.current = paginatedEvents;
      return paginatedEvents;
    }
    // Return last known data to preserve scroll position only when not filtering
    return lastDataRef.current;
  }, [shouldRunFiltering, paginatedEvents]);

  useEffect(() => {
    // Hide skeleton when we have data
    if (paginatedEvents.length > 0) {
      setIsLoading(false);
    }
  }, [paginatedEvents.length]);

  // Clear category filtering when data arrives AND the deferred subcategory value has caught
  // up with the current store value (i.e. filtering has actually run with the new IDs).
  // Without the deferred check, this effect would fire immediately on old paginatedEvents
  // (before the new subcategory filter has been applied) and hide the skeleton too early.
  useEffect(() => {
    const isDeferredReady = JSON.stringify(deferredSelectedSubCategoryIds) === JSON.stringify(selectedSubCategoryIds);
    if (isCategoryFiltering && isDeferredReady && paginatedEvents.length > 0) {
      setIsCategoryFiltering(false);
    }
  }, [
    isCategoryFiltering,
    paginatedEvents.length,
    deferredSelectedSubCategoryIds,
    selectedSubCategoryIds,
    setIsCategoryFiltering,
  ]);

  // Clear filtering state when FlatList has finished rendering the new content
  const handleContentSizeChange = useCallback(() => {
    if (isCategoryFiltering) {
      // FlatList has rendered - clear the loading state
      setIsCategoryFiltering(false);
    }
  }, [isCategoryFiltering, setIsCategoryFiltering]);

  // Track previous selectedSubCategoryIds to detect when the store has actually updated
  const prevSelectedSubCategoryIdsRef = useRef<string[]>(selectedSubCategoryIds);
  const hasStoreUpdatedRef = useRef(false);

  useEffect(() => {
    if (isCategoryFiltering) {
      // Check if the store has updated (selectedSubCategoryIds changed)
      const hasChanged =
        JSON.stringify(prevSelectedSubCategoryIdsRef.current) !== JSON.stringify(selectedSubCategoryIds);

      if (hasChanged) {
        hasStoreUpdatedRef.current = true;
        prevSelectedSubCategoryIdsRef.current = selectedSubCategoryIds;
      }

      // Clear filtering when:
      // 1. For subcategory changes: store updated and deferred value caught up
      // 2. For general filter changes: just when filtering is ready and has run
      if (shouldRunFiltering) {
        if (hasStoreUpdatedRef.current) {
          // Subcategory filtering - wait for deferred value
          const isDeferredValueReady =
            JSON.stringify(deferredSelectedSubCategoryIds) === JSON.stringify(selectedSubCategoryIds);

          if (isDeferredValueReady) {
            // Filtering is complete, clear the loading state
            hasStoreUpdatedRef.current = false;
            setIsCategoryFiltering(false);
          }
        } else {
          // General filter changes (from FiltersScreen) or deeplink changes
          // Only clear after timeout if we have data, otherwise rely on handleContentSizeChange
          const timeoutId = setTimeout(() => {
            if (isCategoryFiltering && paginatedEvents.length > 0) {
              setIsCategoryFiltering(false);
            }
          }, 500);
          return () => clearTimeout(timeoutId);
        }
      }
    } else {
      // Reset tracking when not filtering
      hasStoreUpdatedRef.current = false;
      prevSelectedSubCategoryIdsRef.current = selectedSubCategoryIds;
    }
  }, [
    isCategoryFiltering,
    shouldRunFiltering,
    deferredSelectedSubCategoryIds,
    selectedSubCategoryIds,
    setIsCategoryFiltering,
  ]);

  const onPressFilters = () => {
    cameFromSameStackRef.current = true;
    cameFromFiltersRef.current = true;
    navigation.navigate(SEARCH_ROUTES.FILTERS_SCREEN);
  };

  const keyExtractor = useCallback((item: number) => item.toString(), []);

  // Optimize FlatList with getItemLayout (card height + separator)
  const CARD_HEIGHT = 88; // GenericCard approximate height
  const SEPARATOR_HEIGHT = 8;
  const ITEM_HEIGHT = CARD_HEIGHT + SEPARATOR_HEIGHT;

  const getItemLayout = useCallback(
    (_: any, index: number) => ({
      length: ITEM_HEIGHT,
      offset: ITEM_HEIGHT * index,
      index,
    }),
    [],
  );

  const renderItem = useCallback(
    ({ item }: { item: number }) => {
      const event = events.byId[item];
      if (!event) return null;

      const isFavorite = favourites.ids?.includes(item);
      const url = `${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}/tickets${
        event.redirectUrl
      }`;

      return (
        <View style={{ paddingHorizontal: 16 }}>
          <GenericCard
            id={item}
            code={event.code}
            imageUrl={event.imageUrl}
            title={event.name}
            dates={event.dates}
            venue={event.venue}
            isFavorite={isFavorite}
            isLoading={false}
            style={{ width: '100%' }}
            url={url}
            onHeartPress={onHeartPress}
          />
        </View>
      );
    },
    [events.byId, favourites.ids, selectedCountry, selectedLanguage, onHeartPress],
  );

  const shouldShowSkeleton = (isLoading && !isCategoryFiltering) || isNavigatingAwayRef.current;

  return (
    <>
      <View style={[styles.container]}>
        {shouldShowSkeleton ? (
          <ExploreSkeleton />
        ) : (
          <>
            <AnimatedHeader
              navigation={navigation}
              categoryId={categoryId}
              isAllEvents={isAllEvents}
              onPressFilters={onPressFilters}
              scrollY={scrollY}
              listPaddingTop={listPaddingTop}
            />
            <>
              <Animated.FlatList
                ref={flatListRef}
                data={displayData}
                extraData={favourites.ids}
                bounces={false}
                keyExtractor={keyExtractor}
                renderItem={renderItem}
                getItemLayout={getItemLayout}
                ListEmptyComponent={isCategoryFiltering ? null : EmptyState}
                ListHeaderComponent={AnimatedSpacer}
                onEndReached={() => setPage((p) => p + 1)}
                onEndReachedThreshold={0.5}
                showsVerticalScrollIndicator={false}
                ItemSeparatorComponent={Separator}
                ListFooterComponent={Footer}
                initialNumToRender={15}
                maxToRenderPerBatch={10}
                windowSize={10}
                removeClippedSubviews={false}
                updateCellsBatchingPeriod={50}
                keyboardShouldPersistTaps="handled"
                onScroll={scrollHandler}
                scrollEventThrottle={16}
                onMomentumScrollEnd={handleMomentumScrollEnd}
                onScrollEndDrag={handleScrollEndDrag}
                onContentSizeChange={handleContentSizeChange}
                style={{ opacity: isCategoryFiltering ? 0 : 1 }}
              />
              {isCategoryFiltering ? <CategorySkeleton /> : null}
            </>
          </>
        )}
        <LoginPrompt ref={favsRef} onDismiss={() => favsRef?.current?.hide()} />
      </View>
      <MapButton />
    </>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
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
    color: Theme.colors.grey[900],
  },
});

export default ExploreScreen;
