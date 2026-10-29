import React from 'react';
import { View, StyleSheet } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { Theme } from '@theme';

const BONE = Theme.colors.grey[600];

const SkeletonOfferRow: React.FC<{ index: number }> = ({ index: i }) => (
  <View style={styles.row}>
    <SkeletonContent
      isLoading
      boneColor={BONE}
      layout={[{ key: `thumb-${i}`, width: 44, height: 44, borderRadius: 8 }]}
      containerStyle={{ width: 44 }}
    />
    <View style={styles.rowMid}>
      <SkeletonContent
        isLoading
        boneColor={BONE}
        layout={[{ key: `t1-${i}`, width: '75%', height: 14, borderRadius: 4 }]}
        containerStyle={{ paddingLeft: 0 }}
      />
      <SkeletonContent
        isLoading
        boneColor={BONE}
        layout={[{ key: `t2-${i}`, width: '45%', height: 12, borderRadius: 4 }]}
        containerStyle={{ marginTop: 6 }}
      />
    </View>
    <SkeletonContent
      isLoading
      boneColor={BONE}
      layout={[{ key: `price-${i}`, width: 32, height: 18, borderRadius: 4 }]}
      containerStyle={{ width: 32 }}
    />
  </View>
);

const SectionSkeleton: React.FC = () => (
  <View style={styles.root}>
    {/* Floorplan placeholder */}
    <View style={styles.floorplanArea} />

    {/* Bottom drawer skeleton */}
    <View style={styles.drawer}>
      <SkeletonContent
        isLoading
        boneColor={BONE}
        layout={[{ key: 'sort', width: 100, height: 14, borderRadius: 4 }]}
        containerStyle={styles.sortRow}
      />
      {[0, 1, 2, 3, 4].map((i) => (
        <SkeletonOfferRow key={i} index={i} />
      ))}
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Theme.colors.grey[200],
  },
  floorplanArea: {
    flex: 1,
  },
  drawer: {
    height: '62%',
    backgroundColor: Theme.colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 20,
    paddingHorizontal: 16,
  },
  sortRow: {
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Theme.colors.grey[600],
  },
  rowMid: {
    flex: 1,
  },
});

export default SectionSkeleton;
