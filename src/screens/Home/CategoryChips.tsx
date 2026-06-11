import Spacer from '@components/Spacer';
import { useEventStore } from '@store';
import { HEADER_CATEGORIES } from '../../constants/search';
import { useCallback, useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import CategoryChip from './CategoryChip';
import { useNavigation } from '@react-navigation/native';
import { SEARCH_ROUTES } from '../../constants/routes';

type CategoryChipsProps = {
  isLoading: boolean;
};

const CategoryChips = (props: CategoryChipsProps) => {
  const { isLoading } = props;
  const { keyWords } = useEventStore();
  const categories = useEventStore((state) => state.categories.ids);
  const setSelectedCategory = useEventStore((state) => state.setSelectedCategory);
  const navigation = useNavigation();

  const menuItems = useMemo(() => {
    const filteredCategories = categories.filter((categoryId: string) => HEADER_CATEGORIES.includes(categoryId));
    // Sort by CATEGORIES array order
    return filteredCategories.sort((a, b) => HEADER_CATEGORIES.indexOf(a) - HEADER_CATEGORIES.indexOf(b));
  }, [categories]);

  const handleNavigateToCategory = useCallback((categoryId: string) => {
    setSelectedCategory(categoryId);
    (navigation as any).navigate(SEARCH_ROUTES.EXPLORE_SCREEN);
  }, []);

  const renderItem = useMemo(
    () =>
      ({ item }: { item: string }) => {
        const onPress = () => handleNavigateToCategory(item);
        return <CategoryChip categoryId={item} onPress={onPress} isLoading={isLoading} />;
      },
    [menuItems],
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
          <CategoryChip isLoading={isLoading} />
          <CategoryChip isLoading={isLoading} />
          <CategoryChip isLoading={isLoading} />
          <CategoryChip isLoading={isLoading} />
          <CategoryChip isLoading={isLoading} />
        </View>
      ) : null}
      {!isLoading && keyWords.ids.length > 0 ? (
        <FlatList
          keyExtractor={(item) => item}
          contentContainerStyle={{ paddingHorizontal: 16 }}
          style={{ paddingBottom: 24 }}
          data={menuItems}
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

export default CategoryChips;
