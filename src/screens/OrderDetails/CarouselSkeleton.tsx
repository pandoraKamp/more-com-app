import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { StyleSheet, View } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

const CarouselSkeleton = () => {
  return (
    <View style={{ paddingHorizontal: 16 }}>
      <SkeletonContent
        containerStyle={[{ flex: 1 }]}
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        layout={[{ key: 'title', width: 124, height: 24, borderRadius: 4, marginBottom: 16 }]}
      />
      <View style={styles.container}>
        <View style={styles.simpleRow}>
          <SkeletonContent
            containerStyle={{ left: 0 }}
            isLoading={true}
            boneColor={Theme.colors.grey[600]}
            layout={[{ key: 'image', width: 84, height: 84, borderRadius: 4 }]}
          />
          <Spacer spacing={8} horizontal />
          <View>
            <SkeletonContent
              containerStyle={{ left: 0 }}
              isLoading={true}
              boneColor={Theme.colors.grey[600]}
              layout={[{ key: 'title', width: 176, height: 16, borderRadius: 4 }]}
            />
            <View style={{ flexGrow: 1 }} />
            <SkeletonContent
              containerStyle={{ left: 0 }}
              isLoading={true}
              boneColor={Theme.colors.grey[600]}
              layout={[{ key: 'subtitle1', width: 176, height: 16, borderRadius: 4 }]}
            />
            <Spacer spacing={4} />
            <SkeletonContent
              containerStyle={{ left: 0 }}
              isLoading={true}
              boneColor={Theme.colors.grey[600]}
              layout={[{ key: 'subtitle2', width: 176, height: 16, borderRadius: 4 }]}
            />
          </View>
        </View>
        <Spacer spacing={16} />
        <SkeletonContent
          containerStyle={{ left: 0 }}
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[
            { key: 'label1', width: 176, height: 16, borderRadius: 4, marginBottom: 4 },
            { key: 'label2', width: 176, height: 16, borderRadius: 4, marginBottom: 4 },
            { key: 'label3', width: 176, height: 16, borderRadius: 4, marginBottom: 4 },
            { key: 'label4', width: 176, height: 16, borderRadius: 4, marginBottom: 4 },
          ]}
        />
      </View>
    </View>
  );
};

export default CarouselSkeleton;

const styles = StyleSheet.create({
  container: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: Theme.colors.white,
  },
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});