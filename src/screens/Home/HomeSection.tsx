import { useMemo, memo } from 'react';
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
  const { homeEvents: events, favourites } = useEventStore((state) => ({
    homeEvents: state.homeEvents,
    favourites: state.favourites,
  }));
  const { selectedLanguage, selectedCountry } = useUserStore();

  const renderItem = useMemo(
    () =>
      ({ item }: { item: number }) => {
        const event = events.byId[item];
        return (
          <HomeCard
            id={item}
            imageUrl={event.imageUrl}
            title={event.name}
            dates={event.dates}
            venue={event.venue}
            isFavorite={favourites.ids?.includes(item)}
            isLoading={false}
            onPressHeart={onPressHeart}
            url={`${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${event.redirectUrl}`}
          />
        );
      },
    [sectionEvents, isLoading],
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
    </View>
  ) : (
    <FlatList
      data={sectionEvents}
      renderItem={renderItem}
      horizontal
      showsHorizontalScrollIndicator={false}
      ItemSeparatorComponent={Separator}
      ListFooterComponent={HeaderFooter}
      ListHeaderComponent={HeaderFooter}
    />
  );
};

export default memo(HomeSection);
