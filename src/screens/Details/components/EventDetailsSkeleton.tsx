import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { Theme } from '@theme';
import Divider from '@components/Divider';

const EventDetailsSkeleton = () => {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <SkeletonContent
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        layout={[{ key: 'banner1', width: '100%', height: 309 }]}
        containerStyle={{ paddingTop: insets.top + 60 }}
      />
      <SkeletonContent
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        layout={[
          { key: 'title1', width: 176, height: 24, borderRadius: 4 },
          { key: 'spacer1', width: 0, height: 8 },
          { key: 'title2', width: 176, height: 20, borderRadius: 4 },
          { key: 'spacer2', width: 0, height: 4 },
          { key: 'title3', width: 176, height: 20, borderRadius: 4 },
          { key: 'spacer3', width: 0, height: 24 },
          { key: 'title4', width: 176, height: 22, borderRadius: 4 },
          { key: 'spacer4', width: 0, height: 8 },
          { key: 'details1', width: '100%', height: 16, borderRadius: 4 },
          { key: 'spacer5', width: 0, height: 4 },
          { key: 'details2', width: '100%', height: 16, borderRadius: 4 },
          { key: 'spacer6', width: 0, height: 4 },
          { key: 'details3', width: '100%', height: 16, borderRadius: 4 },
          { key: 'spacer7', width: 0, height: 4 },
          { key: 'details4', width: '100%', height: 16, borderRadius: 4 },
          { key: 'spacer8', width: 0, height: 4 },
          { key: 'details5', width: '100%', height: 16, borderRadius: 4 },
          { key: 'spacer9', width: 0, height: 4 },
          { key: 'details6', width: '100%', height: 16, borderRadius: 4 },
          { key: 'spacer10', width: 0, height: 4 },
          { key: 'details7', width: '100%', height: 16, borderRadius: 4 },
          { key: 'spacer11', width: 0, height: 4 },
          { key: 'details8', width: '100%', height: 16, borderRadius: 4 },
          { key: 'spacer12', width: 0, height: 8 },
          { key: 'details9', width: 176, height: 20, borderRadius: 4 },
        ]}
        containerStyle={{ paddingTop: 16, paddingHorizontal: 16, paddingBottom: 24 }}
      />
      <View style={{ paddingHorizontal: 16 }}>
        <Divider color={Theme.colors.grey[600]} />
        <SkeletonContent
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'details10', width: 176, height: 22, borderRadius: 4 }]}
          containerStyle={{ paddingVertical: 12 }}
        />
        <Divider color={Theme.colors.grey[600]} />
        <SkeletonContent
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'details11', width: 176, height: 22, borderRadius: 4 }]}
          containerStyle={{ paddingVertical: 12 }}
        />
        <Divider color={Theme.colors.grey[600]} />
        <SkeletonContent
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'details12', width: 176, height: 22, borderRadius: 4 }]}
          containerStyle={{ paddingVertical: 12 }}
        />
        <Divider color={Theme.colors.grey[600]} />
        <SkeletonContent
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'banner2', width: '100%', height: 170, borderRadius: 4 }]}
          containerStyle={{ paddingVertical: 24 }}
        />
        <SkeletonContent
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'title5', width: 176, height: 24, borderRadius: 4 }]}
          containerStyle={{ paddingBottom: 12 }}
        />
        <View style={{ flexDirection: 'row', gap: 4 }}>
          <SkeletonContent
            isLoading={true}
            boneColor={Theme.colors.grey[600]}
            layout={[{ key: 'image1', height: 158, width: 237, borderRadius: 4 }]}
            containerStyle={{ width: 237 }}
          />
          <View style={{ flex: 1, flexDirection: 'column', gap: 4 }}>
            <SkeletonContent
              isLoading={true}
              boneColor={Theme.colors.grey[600]}
              layout={[{ key: 'image2', height: 77, width: '100%', borderRadius: 4 }]}
            />
            <SkeletonContent
              isLoading={true}
              boneColor={Theme.colors.grey[600]}
              layout={[{ key: 'image3', height: 77, width: '100%', borderRadius: 4 }]}
            />
          </View>
        </View>
      </View>
      <SkeletonContent
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        layout={[{ key: 'title5', width: 176, height: 24, borderRadius: 4 }]}
        containerStyle={{ paddingBottom: 12, paddingTop: 24, paddingLeft: 16 }}
      />
      <View style={{ flexDirection: 'row' }}>
        <SkeletonContent
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'image4', height: 138, width: 140, borderRadius: 4 }]}
          containerStyle={{ paddingLeft: 16 }}
        />
        <SkeletonContent
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'image5', height: 138, width: 140, borderRadius: 4 }]}
          containerStyle={{ paddingLeft: 16 }}
        />
        <SkeletonContent
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'image6', height: 138, width: 140, borderRadius: 4 }]}
          containerStyle={{ paddingLeft: 16 }}
        />
      </View>
      <SkeletonContent
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        layout={[{ key: 'title6', height: 24, width: 176, borderRadius: 4 }]}
        containerStyle={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 12 }}
      />
      <SkeletonContent
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        layout={[{ key: 'banner3', height: 176, width: '100%', borderRadius: 4 }]}
        containerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
      />
      <Divider color={Theme.colors.grey[600]} />
      <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingVertical: 16 }}>
        <View style={{ flex: 1, flexDirection: 'column', gap: 4 }}>
          <SkeletonContent
            isLoading={true}
            boneColor={Theme.colors.grey[600]}
            layout={[{ key: 'button1', height: 20, width: '100%', borderRadius: 4 }]}
          />
          <SkeletonContent
            isLoading={true}
            boneColor={Theme.colors.grey[600]}
            layout={[{ key: 'button2', height: 20, width: '100%', borderRadius: 4 }]}
          />
        </View>
        <SkeletonContent
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'button3', height: 44, width: '100%', borderRadius: 4 }]}
          containerStyle={{ flex: 1 }}
        />
      </View>
    </ScrollView>
  );
};

export default EventDetailsSkeleton;
