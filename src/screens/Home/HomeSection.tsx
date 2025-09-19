import { useMemo } from 'react';
import { FlatList, View } from 'react-native';
import HomeCard from './HomeCard';
import { useEventStore, useUserStore } from '@store';
import Spacer from '@components/Spacer';

type HomeSectionProps = {
  sectionEvents: number[];
  favourites: string[];
  isLoading: boolean;
};

const HomeSection = (props: HomeSectionProps) => {
  const { sectionEvents, favourites, isLoading } = props;
  const { homeEvents: events } = useEventStore((state) => ({
    homeEvents: state.homeEvents,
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
            isFavorite={favourites.includes(item)}
            isLoading={false}
            url={`https://www.more.com/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${event.redirectUrl}`}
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

export default HomeSection;
