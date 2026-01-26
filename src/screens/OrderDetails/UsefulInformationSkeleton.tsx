import { StyleSheet, View, Platform } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';

const UsefulInformationCardSkeleton = () => {
  return (
    <View>
      <View style={styles.sectionContainer}>
        <View style={styles.row}>
          <SkeletonContent
            containerStyle={{ left: 0 }}
            isLoading={true}
            boneColor={Theme.colors.grey[300]}
            layout={[{ key: 'image', width: 24, height: 24, borderRadius: 4 }]}
          />
          <Spacer spacing={4} horizontal />
          <>
            <SkeletonContent
              isLoading={true}
              containerStyle={{ left: 0 }}
              boneColor={Theme.colors.grey[300]}
              layout={[{ key: 'sectionTitle', width: 150, height: 16, borderRadius: 4 }]}
            />
          </>
        </View>
        <Spacer spacing={8} />
        <SkeletonContent
          isLoading={true}
          containerStyle={{ left: 0 }}
          boneColor={Theme.colors.grey[300]}
          layout={[{ key: 'sectionTitle', width: 150, height: 16, borderRadius: 4 }]}
        />
      </View>
      <Spacer spacing={8} />
    </View>
  );
};

const UsefulInformationSkeleton = () => {
  return (
    <View>
      <SkeletonContent
        isLoading={true}
        boneColor={Theme.colors.grey[300]}
        containerStyle={{ width: '100%' }}
        layout={[{ key: 'title', width: 124, height: 24, marginBottom: 16 }]}
      />
      <UsefulInformationCardSkeleton />
      <UsefulInformationCardSkeleton />
      <UsefulInformationCardSkeleton />
      <UsefulInformationCardSkeleton />
      <UsefulInformationCardSkeleton />
      <UsefulInformationCardSkeleton />
      <UsefulInformationCardSkeleton />
      <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
    </View>
  );
};

const styles = StyleSheet.create({
  semiboldText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  normalText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 24,
  },
  sectionContainer: {
    borderRadius: 8,
    paddingTop: 8,
    paddingHorizontal: 8,
    paddingBottom: 12,
    borderWidth: 1,
    borderColor: Theme.colors.grey[500],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mapContainer: {
    height: 100,
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});

export default UsefulInformationSkeleton;
