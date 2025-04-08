import FilterChip from '@components/chips/FilterChip';
import Spacer from '@components/Spacer';
import { useMemo } from 'react';
import { FlatList, View } from 'react-native';

const FilterChips = () => {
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
  }, []);

  return (
    <View>
      <FlatList
        contentContainerStyle={{ paddingLeft: 16 }}
        style={{ maxHeight: 32 }}
        data={filters}
        horizontal={true}
        renderItem={({ item }) => <FilterChip title={item?.title} />}
        ItemSeparatorComponent={() => <Spacer spacing={8} horizontal />}
        showsHorizontalScrollIndicator={false}
      />
      <Spacer spacing={24}/>
    </View>
  );
};
export default FilterChips;
