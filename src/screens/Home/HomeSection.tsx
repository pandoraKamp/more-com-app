import { useMemo, useCallback } from 'react';
import { FlatList, View } from 'react-native';
import Config from 'react-native-config';

import { useEventStore, useUserStore } from '@store';

import HomeCard from './HomeCard';
import Spacer from '@components/Spacer';

type HomeSectionProps = {
  sectionEvents: number[];
  isLoading: boolean;
  onPressHeart: (id: number) => void;
};

const HomeSection = (props: HomeSectionProps) => {
  const { sectionEvents, onPressHeart, isLoading } = props;
  const { selectedLanguage, selectedCountry } = useUserStore();
  const { homeEvents, favourites } = useEventStore.getState();

  const renderItem = useCallback(
    ({ item }: { item: string }) => {
      // Get fresh state inside render to avoid stale closures
      const event = homeEvents.byId[item];
      const isFav = favourites.ids?.some((id: number) => id?.toString() === item);
      return (
        <HomeCard
          id={item}
          imageUrl={event.imageUrl}
          title={event.name}
          dates={event.dates}
          venue={event.venue}
          isFavorite={isFav}
          isLoading={false}
          onPressHeart={onPressHeart}
          url={`${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${event.redirectUrl}`}
        />
      );
    },
    [onPressHeart, selectedCountry, selectedLanguage, favourites],
  );

  const Separator = useMemo(
    () => () => {
      return <Spacer spacing={8} horizontal />;
    },
    [],
  );

  const HeaderFooter = useMemo(
    () => () => {
      return <Spacer spacing={16} horizontal />;
    },
    [],
  );

  return isLoading ? (
    <View style={{ flexDirection: 'row' }}>
      <HeaderFooter />
      <HomeCard isLoading={true} />
      <Separator />
      <HomeCard isLoading={true} />
      <Separator />
      <HomeCard isLoading={true} />
      <Spacer spacing={24} />
    </View>
  ) : (
    <>
      <FlatList
        data={sectionEvents}
        renderItem={renderItem}
        keyExtractor={(item) => `event-${item}`}
        horizontal
        showsHorizontalScrollIndicator={false}
        ItemSeparatorComponent={Separator}
        ListFooterComponent={HeaderFooter}
        ListHeaderComponent={HeaderFooter}
      />
      <Spacer spacing={24} />
    </>
  );
};

export default HomeSection;
