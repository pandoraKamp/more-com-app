import React from 'react';
import { StyleSheet, Text, TextInput, SafeAreaView, View, FlatList, TouchableOpacity, Dimensions } from 'react-native';
import { useT } from '@transifex/react';

import useEventStore from '../../store/useEventsStore';

import Spacer from '@components/Spacer';
import IconButton from '@components/buttons/IconButton';

import { Theme } from '@theme';
import Container from '@components/Container';
import { MoreIcons } from '@components/icons';

const SearchScreen = () => {
  const t = useT();
  const { categories } = useEventStore((state) => ({
    categories: state.categories,
    fetchData: state.fetchData,
    loading: state.loading,
    error: state.error,
  }));
  const { width: screenWidth } = Dimensions.get('window');

  const CategoryTile = (props) => {
    const { categoryId } = props;
    return (
      <TouchableOpacity style={[{ maxWidth: screenWidth / 2 - 18 - 8 }, styles.tile]}>
        <View style={styles.row}>
          <Text style={styles.tileTitle}>{categories.byId[categoryId]?.name}</Text>
          <IconButton name="chevron-right" size={24} color={Theme.colors.darkBlue[900]} />
        </View>
        <Spacer spacing={6} />
        <Text style={styles.tileSubtitle}>{categories.byId[categoryId]?.hashtag}</Text>
      </TouchableOpacity>
    );
  };

  const renderCategory = ({ item }) => <CategoryTile categoryId={item} />;

  return (
    <Container>
      <Spacer spacing={24} />
      <View style={{ flexDirection: 'row', alignItems: 'center'}}>
        <MoreIcons size={24} name={'chevron-left'} color={Theme.colors.darkBlue[900]}/>
        <Spacer spacing={12} horizontal/>
        <View style={styles.inputContainer}>
          <IconButton name="search" size={24} color={Theme.colors.darkBlue[900]} />
          <Spacer spacing={4} horizontal />
          <TextInput
            style={styles.input}
            placeholder={t('Search anything ')}
            placeholderTextColor={Theme.colors.darkBlue[300]}
          />
        </View>
      </View>
      <Spacer spacing={24} />
      <Text style={styles.title}>{t('Browse all')}</Text>
      <Spacer spacing={8} />
      <FlatList
        data={categories.ids}
        renderItem={renderCategory}
        keyExtractor={(item) => item.toString()}
        numColumns={2}
      />
    </Container>
  );
};

const styles = StyleSheet.create({
  inputContainer: {
    flex: 1,
    backgroundColor: Theme.colors.white,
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
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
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
});

export default SearchScreen;
