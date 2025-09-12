import { StyleSheet, useWindowDimensions, View } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import Divider from '@components/Divider';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

const OrderHistorySkeleton = () => {
  const { width } = useWindowDimensions();
  const SKELETON_WIDTH = width - 32 - 16 - 84 - 8;

  return (
    <View style={styles.container}>
      <SkeletonContent
        containerStyle={{ flex: 1 }}
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        layout={[{ key: 'status', width: width - 32 - 16, height: 16, borderRadius: 4 }]}
      />
      <Spacer spacing={12} />
      <View style={{ flexDirection: 'row' }}>
        <SkeletonContent
          containerStyle={{ flex: 1 }}
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'photo', width: 84, height: 84, borderRadius: 8 }]}
        />
        <Spacer spacing={8} horizontal />
        <>
          <SkeletonContent
            containerStyle={{ flex: 3 }}
            isLoading={true}
            boneColor={Theme.colors.grey[600]}
            layout={[
              { key: 'title1', width: SKELETON_WIDTH, height: 18, borderRadius: 4 },
              { key: 'spacer2', width: 0, height: 34 },
              { key: 'calendar', width: SKELETON_WIDTH, height: 12 },
              { key: 'spacer4', width: 0, height: 8 },
              { key: 'location', width: SKELETON_WIDTH, height: 12 },
            ]}
          />
        </>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 132,
    backgroundColor: Theme.colors.white,
    borderRadius: 8,
    padding: 8,
  },
});

export default OrderHistorySkeleton;
