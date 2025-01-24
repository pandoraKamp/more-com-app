import FilterChip from '@components/chips/FilterChip';
import Spacer from '@components/Spacer';
import { useMemo } from 'react';
import { FlatList, View } from 'react-native';

const FilterChips = () => {
  const filters = useMemo(() => {
    const today = new Date();
    const startOfWeek = new Date(today);
    const day = today.getDay(); 
    const diffToMonday = day === 0 ? -6 : 1 - day;
    startOfWeek.setDate(today.getDate() + diffToMonday);
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    return [
      {
        icon: 'today',
        title: 'Today',
        value: { start: today.getTime(), end: today.getTime() },
      },
      {
        icon: 'calendar',
        title: 'This week',
        value: { start: startOfWeek.getTime(), end: endOfWeek.getTime() },
      },
      {
        title: 'Athens',
        value: { location: 'Athens' },
      },
      {
        title: 'Kids',
        value: { catecory: 'Kids' },
      },
    ];
  }, []);

  return (
    <FlatList
      data={filters}
      horizontal={true}
      renderItem={({ item }) => <FilterChip iconName={item?.icon} title={item?.title} />}
      ItemSeparatorComponent={() => <Spacer spacing={8} horizontal />}
    />
  );
};
export default FilterChips;
