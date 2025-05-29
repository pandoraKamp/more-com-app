import { StyleSheet, View } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import Divider from '@components/Divider';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

const OrderHistorySkeleton = () => {
  return (
    <View style={styles.container}>
      <SkeletonContent
        containerStyle={{ flex: 1 }}
        isLoading={true}
        useAnimatedDriver={true}
        boneColor={Theme.colors.grey[600]}
        layout={[
          { key: 'status', width: 72, height: 23, borderRadius: 4 },
          { key: 'spacer1', width: 0, height: 8 },
          { key: 'orderNo', width: 164, height: 16, borderRadius: 4 },
        ]}
      />
      <Spacer spacing={16} />
      <Divider />
      <Spacer spacing={16} />
      <View style={{ flexDirection: 'row' }}>
        <SkeletonContent
          containerStyle={{ flex: 1 }}
          isLoading={true}
          useAnimatedDriver={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'photo', width: 96, height: 96, borderRadius: 8 }]}
        />
        <Spacer spacing={8} horizontal />
        <>
          <SkeletonContent
            containerStyle={{ flex: 2 }}
            isLoading={true}
            useAnimatedDriver={true}
            boneColor={Theme.colors.grey[600]}
            layout={[
              { key: 'title1', width: 200, height: 20, borderRadius: 4 },
              { key: 'spacer2', width: 0, height: 2 },
              { key: 'title2', width: 100, height: 20, borderRadius: 4 },
              { key: 'spacer3', width: 0, height: 8 },
              { key: 'calendar', width: 103, height: 16 },
              { key: 'spacer4', width: 0, height: 8 },
              { key: 'location', width: 190, height: 16 },
            ]}
          />
        </>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 211,
    backgroundColor: Theme.colors.white,
    borderRadius: 8,
    padding: 16,
  },
});

export default OrderHistorySkeleton;
