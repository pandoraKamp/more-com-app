import React, { useMemo } from 'react';
import { Dimensions, FlatList, StyleSheet, View } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { Theme } from '@theme';
import FilterChip from '@components/chips/FilterChip';
import Spacer from '@components/Spacer';

interface SearchSkeletonProps {
  topInset: number;
}

const SearchSkeleton: React.FC<SearchSkeletonProps> = ({ topInset }) => {
  const { width: screenWidth } = Dimensions.get('window');

  const TileSkeleton = useMemo(
    () => () => {
      return (
        <View style={[styles.tile, { maxWidth: screenWidth / 2 - 16 - 4, height: 66 }]}>
          <SkeletonContent
            containerStyle={{ flex: 1 }}
            boneColor={Theme.colors.grey[600]}
            isLoading={true}
            layout={[{ key: 'title', width: 73, height: 18, borderRadius: 4 }]}
          />
        </View>
      );
    },
    [screenWidth],
  );

  const BannerTileSkeleton = useMemo(
    () => () => {
      return (
        <View style={[styles.tile, { maxWidth: screenWidth / 2 - 16 - 4, height: 100 }]}>
          <SkeletonContent
            containerStyle={{ flex: 1 }}
            boneColor={Theme.colors.grey[600]}
            isLoading={true}
            layout={[{ key: 'title', width: 73, height: 18, borderRadius: 4 }]}
          />
        </View>
      );
    },
    [screenWidth],
  );

  const ListHeader = useMemo(
    () => () =>
      (
        <View>
          <SkeletonContent
            containerStyle={{ flex: 1, paddingLeft: 16 }}
            boneColor={Theme.colors.grey[600]}
            isLoading={true}
            layout={[
              { key: 'spacer_1', width: 0, height: 32, borderRadius: 4 },
              { key: 'title', width: screenWidth - 32, height: 32, borderRadius: 4 },
              { key: 'spacer_3', width: 0, height: 24, borderRadius: 4 },
            ]}
          />
          <View style={styles.skeletonContainer}>
            <FilterChip isLoading={true} />
            <FilterChip isLoading={true} />
            <FilterChip isLoading={true} />
            <FilterChip isLoading={true} />
            <FilterChip isLoading={true} />
          </View>
          <SkeletonContent
            containerStyle={{ paddingLeft: 16 }}
            boneColor={Theme.colors.grey[600]}
            isLoading={true}
            layout={[
              { key: 'spacer_4', width: 0, height: 16, borderRadius: 4 },
              { key: 'subtitle', width: 134, height: 20, borderRadius: 4 },
              { key: 'spacer_5', width: 0, height: 8, borderRadius: 4 },
            ]}
          />
        </View>
      ),
    [screenWidth],
  );

  const ListFooter = useMemo(
    () => () =>
      (
        <View>
          <SkeletonContent
            containerStyle={{ paddingLeft: 16 }}
            boneColor={Theme.colors.grey[600]}
            isLoading={true}
            layout={[
              { key: 'spacer_4', width: 0, height: 40, borderRadius: 4 },
              { key: 'subtitle', width: 134, height: 20, borderRadius: 4 },
              { key: 'spacer_5', width: 0, height: 8, borderRadius: 4 },
            ]}
          />
          <FlatList
            data={Array.from({ length: 6 }).map((_, i) => i.toString())}
            keyExtractor={(item) => item}
            numColumns={2}
            renderItem={() => <BannerTileSkeleton />}
            columnWrapperStyle={{ justifyContent: 'space-between', flex: 1, paddingHorizontal: 16 }}
          />
          <SkeletonContent
            containerStyle={{ paddingLeft: 16 }}
            boneColor={Theme.colors.grey[600]}
            isLoading={true}
            layout={[
              { key: 'spacer_6', width: 0, height: 40, borderRadius: 4 },
              { key: 'title_2', width: 134, height: 20, borderRadius: 4 },
              { key: 'spacer_7', width: 0, height: 8, borderRadius: 4 },
            ]}
          />
          <View style={styles.skeletonContainer}>
            <FilterChip isLoading={true} />
            <FilterChip isLoading={true} />
            <FilterChip isLoading={true} />
            <FilterChip isLoading={true} />
            <FilterChip isLoading={true} />
          </View>
          <View style={styles.skeletonContainer}>
            <FilterChip isLoading={true} />
            <FilterChip isLoading={true} />
            <FilterChip isLoading={true} />
            <FilterChip isLoading={true} />
            <FilterChip isLoading={true} />
          </View>
          <View style={styles.skeletonContainer}>
            <FilterChip isLoading={true} />
            <FilterChip isLoading={true} />
            <FilterChip isLoading={true} />
            <FilterChip isLoading={true} />
            <FilterChip isLoading={true} />
          </View>
          <Spacer spacing={140}/>
        </View>
      ),
    [],
  );

  return (
    <View style={{ paddingTop: topInset }}>
      <FlatList
        data={Array.from({ length: 12 }).map((_, i) => i.toString())}
        keyExtractor={(item) => item}
        numColumns={2}
        renderItem={() => <TileSkeleton />}
        columnWrapperStyle={{ justifyContent: 'space-between', flex: 1, paddingHorizontal: 16 }}
        ListHeaderComponent={ListHeader}
        ListFooterComponent={ListFooter}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    backgroundColor: Theme.colors.white,
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  skeletonContainer: {
    flexDirection: 'row',
    paddingLeft: 8,
  },
});

export default SearchSkeleton;
