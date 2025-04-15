import React, { useMemo } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  FlatList,
  TouchableOpacity,
  Dimensions,
  Pressable,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { useT } from '@transifex/react';
import { useNavigation } from '@react-navigation/native';

import useEventStore from '../../store/useEventsStore';

import Spacer from '@components/Spacer';
import IconButton from '@components/buttons/IconButton';

import { Theme } from '@theme';
import { MoreIcons } from '@components/icons';

const SearchLandingScreen = () => {
  const t = useT();
  const navigation = useNavigation();
  const { categories, venues } = useEventStore();
  const { width: screenWidth } = Dimensions.get('window');

  const CategoryTile = (props) => {
    const { categoryId } = props;
    return (
      <TouchableOpacity style={[styles.tile]}>
        <View style={styles.row}>
          <Text style={styles.tileTitle}>{categories.byId[categoryId]?.name}</Text>
          <IconButton name="chevron-right" size={24} color={Theme.colors.darkBlue[900]} />
        </View>
        <Spacer spacing={6} />
        <Text style={styles.tileSubtitle}>{categories.byId[categoryId]?.hashtag}</Text>
      </TouchableOpacity>
    );
  };

  const renderCategory = ({ item }: { item: string }) => <CategoryTile categoryId={item} />;

  const Header = useMemo(
    () => () => {
      return (
        <>
          <Text style={styles.title}>{t('Browse categories')}</Text>
          <Spacer spacing={8} />
        </>
      );
    },
    [navigation],
  );

  const renderVenue = useMemo(
    () => (item: string) => {
      return (
        <TouchableOpacity
          style={{
            backgroundColor: Theme.colors.white,
            padding: 8,
            borderRadius: 8,
            marginRight: 8,
            marginBottom: 8,
          }}
        >
          <Text
            style={{ fontFamily: Theme.fonts.fontFamily.normal, color: Theme.colors.darkBlue[900] }}
            numberOfLines={1}
          >
            {venues.byId[item].name}
          </Text>
        </TouchableOpacity>
      );
    },
    [],
  );

  const Footer = useMemo(
    () => () => {
      return (
        <>
          <Spacer spacing={24} />
          <Text style={styles.title}>{t('Browse venues')}</Text>
          <Spacer spacing={8} />
          <ScrollView
            showsHorizontalScrollIndicator={false}
            horizontal
            contentContainerStyle={[{ maxWidth: screenWidth - 16 }, styles.venueContainer]}
          >
            {venues.ids.map((venueId: string) => renderVenue(venueId))}
          </ScrollView>
          <Spacer spacing={300} />
        </>
      );
    },
    [navigation],
  );

  return (
    <SafeAreaView style={styles.container}>
      <Spacer spacing={24} />
      <View style={styles.header}>
        <IconButton
          size={24}
          name={'chevron-left'}
          color={Theme.colors.darkBlue[900]}
          onPress={() => navigation.goBack()}
        />
        <Spacer spacing={12} horizontal />
        <Pressable style={styles.inputContainer} onPress={() => navigation.navigate('SearchScreen')}>
          <MoreIcons name="search" size={24} color={Theme.colors.darkBlue[900]} />
          <Spacer spacing={4} horizontal />
          <Text style={styles.input}>{t('Search anything ')}</Text>
        </Pressable>
      </View>
      <Spacer spacing={24} />
      <FlatList
        contentContainerStyle={{ paddingHorizontal: 8 }}
        data={categories.ids}
        renderItem={renderCategory}
        keyExtractor={(item) => item.toString()}
        numColumns={2}
        ListHeaderComponent={Header}
        ListFooterComponent={Footer}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { backgroundColor: Theme.colors.grey[300] },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  inputContainer: {
    backgroundColor: Theme.colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: Theme.colors.darkBlue[300],
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: 4,
    height: 32,
    width: '90%',
  },
  input: {
    flex: 1,
    color: Theme.colors.darkBlue[300],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    paddingVertical: 0,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    lineHeight: 24,
    paddingHorizontal: 8,
  },
  tile: {
    flex: 1,
    backgroundColor: Theme.colors.white,
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
    marginRight: 8,
    marginLeft: 8,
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
  venueContainer: { flexWrap: 'wrap', paddingHorizontal: 8 },
});

export default SearchLandingScreen;
