import FilterChip from '@components/chips/FilterChip';
import Spacer from '@components/Spacer';
import { useEventStore } from '@store';
import { useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

type FilterChipsProps = {
  isLoading: boolean;
};

const FilterChips = (props: FilterChipsProps) => {
  const { isLoading } = props;
  const { keyWords } = useEventStore();

  const renderItem = useMemo(
    () =>
      ({ item }: { item: string }) => {
        const filter = keyWords.byId[item];
        return (
          <FilterChip
            url={filter.url}
            title={filter.title}
            value={filter.mobileLinkUrl}
            type={filter.type}
            filters={filter.filters}
            isLoading={false}
          />
        );
      },
    [keyWords],
  );

  const Separator = useMemo(
    () => () => {
      return <Spacer spacing={8} horizontal />;
    },
    [keyWords],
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
      {!isLoading && keyWords.ids.length > 0 ? (
        <FlatList
          keyExtractor={(item) => item}
          contentContainerStyle={{ paddingLeft: 16 }}
          style={{ paddingBottom: 24 }}
          data={keyWords.ids}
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
