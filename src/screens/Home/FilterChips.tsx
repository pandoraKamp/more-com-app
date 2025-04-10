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
        title: '# DJ Sets',
        type: ['category'],
        url: null,
      },
      {
        title: '# Φεστιβάλ Αθηνών',
        type: ['event'],
        url: '/tickets/happenings/festibal-athinon-epidaurou-2025/',
      },
      {
        title: '# Κωμοδίες Αθήνα',
        type: ['category', 'city'],
      },
      {
        title: '# Παιδικά',
        type: ['category'],
        url: null,
      },
    ];
  }, [isLoading]);

  const renderItem = useMemo(
    () =>
      ({ item }: { item: any }) => {
        return <FilterChip title={item?.title} isLoading={false} />;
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
          <Separator/>
          <FilterChip isLoading={isLoading} />
          <FilterChip isLoading={isLoading} />
          <FilterChip isLoading={isLoading} />
          <FilterChip isLoading={isLoading} />
          <FilterChip isLoading={isLoading} />
        </View>
      ) : (
        <FlatList
          contentContainerStyle={{ paddingLeft: 16 }}
          style={{ paddingBottom: 24 }}
          data={filters}
          horizontal={true}
          renderItem={renderItem}
          ItemSeparatorComponent={Separator}
          showsHorizontalScrollIndicator={false}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  skeletonContainer: { flexDirection: 'row' },
});

export default FilterChips;
