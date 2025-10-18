import FilterChip from '@components/chips/FilterChip';
import Spacer from '@components/Spacer';
import { useEventStore } from '@store';
import { useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

const FilterChips = () => {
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

  const Footer = useMemo(
    () => () => {
      return <Spacer spacing={16} horizontal />;
    },
    [],
  );

  return (
    <View>
      {keyWords.ids.length > 0 ? (
        <FlatList
          keyExtractor={(item) => item}
          bounces={false}
          contentContainerStyle={{ paddingLeft: 16 }}
          style={{ paddingBottom: 24 }}
          data={keyWords.ids}
          horizontal={true}
          renderItem={renderItem}
          ItemSeparatorComponent={Separator}
          ListFooterComponent={Footer}
          showsHorizontalScrollIndicator={false}
        />
      ) : null}
    </View>
  );
};

export default FilterChips;
