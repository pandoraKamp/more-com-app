import { useNavigation } from '@react-navigation/native';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import IconButton from '@components/buttons/IconButton';

import { Theme } from '@theme';

const ReservationSkeleton = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const width = useWindowDimensions().width;
  const SKELETON_WIDTH = 176;

  const onBackPress = () => {
    // Handle back button press
    navigation.goBack();
  };

  return (
    <View style={[styles.centered, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <IconButton name="chevron-left" size={24} color={Theme.colors.darkBlue[900]} onPress={onBackPress} />
        <SkeletonContent
          boneColor={Theme.colors.grey[600]}
          isLoading={true}
          layout={[{ key: 'header_title', width: 178, height: 17, borderRadius: 4 }]}
        />
      </View>
      <View style={styles.ticketContainer}>
        <View style={{ flexDirection: 'row' }}>
          <SkeletonContent
            containerStyle={{ left: 0 }}
            isLoading={true}
            boneColor={Theme.colors.grey[600]}
            layout={[{ key: 'photo', width: 69, height: 69, borderRadius: 4 }]}
          />
          <Spacer spacing={8} horizontal />
          <>
            <SkeletonContent
              containerStyle={{ left: 0 }}
              isLoading={true}
              boneColor={Theme.colors.grey[600]}
              layout={[
                { key: 'title1', width: SKELETON_WIDTH, height: 16, borderRadius: 4 },
                { key: 'spacer2', width: 0, height: 16 },
                { key: 'calendar', width: SKELETON_WIDTH, height: 16 },
                { key: 'spacer4', width: 0, height: 4 },
                { key: 'location', width: SKELETON_WIDTH, height: 16 },
              ]}
            />
          </>
        </View>
        <Spacer spacing={12} />
        <Divider color={Theme.colors.grey[600]} />
        <Spacer spacing={12} />
        <SkeletonContent
          containerStyle={{ left: 0 }}
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'status', width: SKELETON_WIDTH, height: 16, borderRadius: 4 }]}
        />
      </View>
      <Spacer spacing={24} />
      <SkeletonContent
        containerStyle={{ left: 16 }}
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        layout={[
          { key: 'title2', width: SKELETON_WIDTH, height: 16, borderRadius: 4 },
          { key: 'spacer5', width: 0, height: 16 },
          { key: 'title3', width: SKELETON_WIDTH, height: 16 },
          { key: 'spacer6', width: 0, height: 8 },
          { key: 'title4', width: SKELETON_WIDTH, height: 16 },
        ]}
      />
      <View style={{ paddingHorizontal: 16 }}>
        <Spacer spacing={18} />
        <Divider color={Theme.colors.grey[600]} />
        <Spacer spacing={20} />
        <SkeletonContent
          containerStyle={{ left: 0 }}
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'footer2', width: SKELETON_WIDTH, height: 16, borderRadius: 4 }]}
        />
      </View>
      <View style={{ flex: 1 }} />
      <View style={[styles.bottomContainer, { paddingBottom: insets.bottom + 16 }]}>
        <SkeletonContent
          containerStyle={{ left: 16 }}
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'button1', width: 104, height: 32, borderRadius: 4 }]}
        />
        <SkeletonContent
          containerStyle={{ right: 16 }}
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'button2', width: SKELETON_WIDTH, height: 32, borderRadius: 4 }]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  centered: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  ticketContainer: {
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    borderRadius: 8,
    padding: 12,
    marginHorizontal: 16,
  },
  bottomContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 16,
    borderTopWidth: 1,
    borderColor: Theme.colors.grey[600],
  },
});

export default ReservationSkeleton;
