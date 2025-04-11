import { useMemo } from 'react';
import { FlatList, View } from 'react-native';
import HomeCard from './HomeCard';
import { useEventStore } from '@store';
import Spacer from '@components/Spacer';

type HomeSectionProps = {
  sectionEvents: number[];
  favorites: number[];
  isLoading: boolean;
};

const HomeSection = (props: HomeSectionProps) => {
  const { sectionEvents, favorites, isLoading } = props;
  const { events } = useEventStore((state) => ({
    events: state.events,
  }));

  const renderItem = useMemo(
    () =>
      ({ item }: { item: number }) => {
        const event = events.entities[item];
        return (
          <HomeCard
            imageUrl={event.imageUrl}
            title={event.name}
            date={event.startDate}
            venue={event.location}
            isFavorite={favorites.includes(item)}
            isLoading={false}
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
