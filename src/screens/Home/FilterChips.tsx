import FilterChip from '@components/chips/FilterChip';
import Spacer from '@components/Spacer';
import { useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

type FilterChipsProps = {
  isLoading: boolean;
};

const FilterChips = (props: FilterChipsProps) => {
  const { isLoading } = props;

  const filters = useMemo(() => {
    return [
      {
        id: 1,
        title: 'Techno & House Parties',
        type: 'category',
        value: [316, 317, 318],
      },
      {
        id: 2,
        title: 'Aκτοπλοϊκά Εισιτήρια',
        type: 'link',
        value: [`https://travel.more.com/`],
      },
      {
        id: 3,
        title: 'EuroBasket',
        type: 'link',
        value: [`/tickets/sports/fiba-eurobasket-2025/`],
      },
      {
        id: 4,
        title: 'Thessaloniki',
        type: 'city',
        value: ['Θεσσαλονίκη'],
      },
      {
        id: 5,
        title: 'Κωμωδίες Αθήνα',
        type: 'category',
        value: ['Αθήνα', 320],
      },
    ];
  }, [isLoading]);

  const renderItem = useMemo(
    () =>
      ({ item }: { item: any }) => {
        return <FilterChip title={item?.title} value={item?.value} type={item?.type} isLoading={false} />;
      },
    [filters],
  );

  const Separator = useMemo(
    () => () => {
      return <Spacer spacing={8} horizontal />;
    },
    [filters],
  );

  return (
    <View>
      {isLoading ? (
        <View style={styles.skeletonContainer}>
          <Separator />
          <FilterChip isLoading={isLoading} />
          <FilterChip isLoading={isLoading} />
          <FilterChip isLoading={isLoading} />
          <FilterChip isLoading={isLoading} />
          <FilterChip isLoading={isLoading} />
        </View>
      ) : null}
      {!isLoading && filters.length > 0 ? (
        <FlatList
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingLeft: 16 }}
          style={{ paddingBottom: 24 }}
          data={filters}
          horizontal={true}
          renderItem={renderItem}
          ItemSeparatorComponent={Separator}
          showsHorizontalScrollIndicator={false}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  skeletonContainer: { flexDirection: 'row' },
});

export default FilterChips;
