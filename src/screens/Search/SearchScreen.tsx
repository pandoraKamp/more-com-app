import React from 'react';
import { StyleSheet, Text, TextInput, SafeAreaView, View, FlatList, TouchableOpacity } from 'react-native';
import { useT } from '@transifex/react';

import useEventStore from '../../store/useEventsStore';

import Spacer from '@components/Spacer';
import IconButton from '@components/buttons/IconButton';

import { Theme } from '@theme';

const SearchScreen = () => {
  const t = useT();
  const { categories } = useEventStore((state) => ({
    categories: state.categories,
    fetchData: state.fetchData,
    loading: state.loading,
    error: state.error,
  }));

  const CategoryTile = (props) => {
    const { categoryId } = props;
    return (
      <TouchableOpacity style={styles.tile}>
        <View style={styles.row}>
          <Text style={styles.tileTitle}>{categories.entities[categoryId]?.name}</Text>
          <IconButton name="chevron-right" size={24} color={Theme.colors.darkBlue[900]} />
        </View>
        <Spacer spacing={6} />
        <Text style={styles.tileSubtitle}>{categories.entities[categoryId]?.hashtag}</Text>
      </TouchableOpacity>
    );
  };

  const renderCategory = ({ item }) => <CategoryTile categoryId={item} />;

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={styles.container}>
        <Spacer spacing={24} />
        <View style={styles.inputContainer}>
          <IconButton name="search" size={24} color={Theme.colors.darkBlue[900]} />
          <Spacer spacing={4} horizontal />
          <TextInput
            style={styles.input}
            placeholder={t('Search anything ')}
            placeholderTextColor={Theme.colors.darkBlue[300]}
          />
        </View>
        <Spacer spacing={24} />
        <Text style={styles.title}>{t('Browse all')}</Text>
        <Spacer spacing={8} />
        <FlatList
          data={categories.ids}
          renderItem={renderCategory}
          keyExtractor={(item) => item.toString()}
          numColumns={2}
          columnWrapperStyle={styles.rowWrapper}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  inputContainer: {
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: Theme.colors.darkBlue[300],
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 8,
    height: 40,
  },
  input: {
    flex: 1,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  tile: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
    marginHorizontal: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tileTitle: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
  },
  tileSubtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.purple[500],
  },
  rowWrapper: {
    justifyContent: 'space-between',
  },
});

export default SearchScreen;
