import { Platform, StyleSheet, View } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import Spacer from '@components/Spacer';
import { Theme } from '@theme';

const TITLE_HEIGHT = 24;
const TITLE_GAP = 16;
// A 20 high bar is centred in a 32 high row slot (6 above, 6 below); slots sit 45.2 apart
const BAR_HEIGHT = 20;
const BAR_MARGIN_TOP = 6;
const BAR_MARGIN_BOTTOM = 19;

/** The Manage menu while the owner's share status loads: a title bar and one bar per row. */
const ManageOrderSkeleton = ({ rows }: { rows: number }) => {
  const layout = [
    { key: 'title', width: 124, height: TITLE_HEIGHT, borderRadius: 4, marginBottom: TITLE_GAP - BAR_MARGIN_TOP },
    ...Array.from({ length: rows }, (_, index) => ({
      key: `row${index}`,
      width: '100%',
      height: BAR_HEIGHT,
      borderRadius: 4,
      marginTop: BAR_MARGIN_TOP,
      marginBottom: BAR_MARGIN_BOTTOM,
    })),
  ];

  return (
    <View style={styles.container}>
      <SkeletonContent
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        containerStyle={styles.content}
        layout={layout}
      />
      {/* The bottom space DrawerContent gives the loaded menu, so the sheet keeps its height */}
      <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  content: {
    flex: 1,
  },
});

export default ManageOrderSkeleton;
