import React from 'react';
import { View, StyleSheet } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Divider from '@components/Divider';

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

const SkeletonCartSheet: React.FC = () => {
  const insetBottom = useSafeAreaInsets()?.bottom;
  return (
    <View style={[styles.sheetContainer, { paddingBottom: 16 + insetBottom, minHeight: 58 + insetBottom }]}>
      <View style={{ flex: 1 }}>
        <SkeletonContent
          isLoading
          boneColor={BONE}
          layout={[{ key: `t1`, width: '100%', height: 20, borderRadius: 4 }]}
          containerStyle={{ paddingLeft: 0 }}
        />
        <SkeletonContent
          isLoading
          boneColor={BONE}
          layout={[{ key: `t2`, width: '100%', height: 20, borderRadius: 4 }]}
          containerStyle={{ marginTop: 2 }}
        />
      </View>
      <View style={{ flex: 1 }}>
        <SkeletonContent
          isLoading
          boneColor={BONE}
          layout={[{ key: `button`, width: '100%', height: 40, borderRadius: 4 }]}
          containerStyle={{ paddingLeft: 0 }}
        />
      </View>
    </View>
  );
};

const NonNumberedSection: React.FC<{ index: number }> = ({ index: i }) => (
  <View style={styles.ticketRow}>
    <SkeletonContent
      isLoading
      boneColor={BONE}
      layout={[{ key: `tt1-${i}`, width: 120, height: 28, borderRadius: 4 }]}
      containerStyle={{ marginBottom: 16 }}
    />
    <Divider color={BONE} />
    <View style={styles.ticketRowLeft}>
      <View>
        <SkeletonContent
          isLoading
          boneColor={BONE}
          layout={[{ key: `tt2-${i}`, width: 180, height: 16, borderRadius: 4 }]}
          containerStyle={{ marginTop: 6 }}
        />
        <SkeletonContent
          isLoading
          boneColor={BONE}
          layout={[{ key: `tt3-${i}`, width: 48, height: 16, borderRadius: 4 }]}
          containerStyle={{ marginTop: 6 }}
        />
      </View>
      <SkeletonContent
        isLoading
        boneColor={BONE}
        layout={[{ key: `tprice-${i}`, width: 92, height: 40, borderRadius: 4 }]}
        containerStyle={{ width: 92 }}
      />
    </View>
    <Divider color={BONE} />
    <View style={styles.ticketRowLeft}>
      <View>
        <SkeletonContent
          isLoading
          boneColor={BONE}
          layout={[{ key: `tt2-${i}`, width: 180, height: 16, borderRadius: 4 }]}
          containerStyle={{ marginTop: 6 }}
        />
        <SkeletonContent
          isLoading
          boneColor={BONE}
          layout={[{ key: `tt3-${i}`, width: 48, height: 16, borderRadius: 4 }]}
          containerStyle={{ marginTop: 6 }}
        />
      </View>
      <SkeletonContent
        isLoading
        boneColor={BONE}
        layout={[{ key: `tprice-${i}`, width: 92, height: 40, borderRadius: 4 }]}
        containerStyle={{ width: 92 }}
      />
    </View>
  </View>
);

const NonNumberedSkeleton: React.FC = () => {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.nonNumberedRoot}>
      <SkeletonContent
        isLoading
        boneColor={BONE}
        layout={[{ key: `title`, width: 159, height: 18, borderRadius: 4 }]}
        containerStyle={{ paddingLeft: 16 }}
      />
      <View style={styles.nonNumberedList}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={styles.nonNumberedCard}>
            <NonNumberedSection index={i} />
          </View>
        ))}
      </View>
      <View style={[styles.nonNumberedFooter, { paddingBottom: insets.bottom }]}>
        <Divider fullWidth color={Theme.colors.grey[600]} />
        <SkeletonCartSheet />
      </View>
    </View>
  );
};

const SectionSkeleton: React.FC<{ isNonNumbered?: boolean }> = ({ isNonNumbered }) => {
  if (isNonNumbered) return <NonNumberedSkeleton />;

  return (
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
        {[0, 1, 2].map((i) => (
          <SkeletonOfferRow key={i} index={i} />
        ))}
        <SkeletonCartSheet />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Theme.colors.grey[200],
  },
  floorplanArea: {
    flex: 1,
  },
  drawer: {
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
  sheetContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 14,
    gap: 6,
    backgroundColor: Theme.colors.white,
  },
  rowMid: {
    flex: 1,
  },
  ticketRow: {
    padding: 16,
    marginTop: 16,
    borderColor: Theme.colors.grey[600],
    borderWidth: 1,
    borderRadius: 8,
  },
  ticketRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  nonNumberedRoot: {
    flex: 1,
    backgroundColor: Theme.colors.white,
    paddingTop: 16,
  },
  nonNumberedList: {
    gap: 10,
  },
  nonNumberedCard: {
    backgroundColor: Theme.colors.white,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  nonNumberedFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Theme.colors.white,
  },
});

export default SectionSkeleton;
