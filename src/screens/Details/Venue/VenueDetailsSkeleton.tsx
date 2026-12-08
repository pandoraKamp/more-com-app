import React from 'react';
import { ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { Theme } from '@theme';

const BONE_COLOR = Theme.colors.grey[600];

/** Mirrors VenueDetailsInfo: logo, name, location, contact rows, info text and map. */
const VenueDetailsSkeleton = () => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // Square, full-width logo (minus the 16px side gutters), like the event poster
  const logoSize = width - 32;

  return (
    <ScrollView contentContainerStyle={styles.content} scrollEnabled={false} showsVerticalScrollIndicator={false}>
      <SkeletonContent
        isLoading={true}
        boneColor={BONE_COLOR}
        containerStyle={{ ...styles.header, paddingTop: insets.top + 60 }}
        layout={[
          { key: 'logo', width: logoSize, height: logoSize, borderRadius: 8 },
          { key: 'logoSpacer', width: 0, height: 16 },
          { key: 'name', width: 190, height: 24, borderRadius: 4 },
          { key: 'nameSpacer', width: 0, height: 8 },
          { key: 'location', width: 160, height: 16, borderRadius: 4 },
        ]}
      />
      <SkeletonContent
        isLoading={true}
        boneColor={BONE_COLOR}
        containerStyle={styles.section}
        layout={[
          { key: 'contactTitle', width: 120, height: 20, borderRadius: 4 },
          { key: 'contactSpacer', width: 0, height: 12 },
          { key: 'phone', width: 160, height: 18, borderRadius: 4 },
          { key: 'phoneSpacer', width: 0, height: 8 },
          { key: 'email', width: 200, height: 18, borderRadius: 4 },
          { key: 'infoSpacer', width: 0, height: 24 },
          { key: 'infoTitle', width: 120, height: 20, borderRadius: 4 },
          { key: 'infoTitleSpacer', width: 0, height: 12 },
          { key: 'info1', width: '100%', height: 16, borderRadius: 4 },
          { key: 'info1Spacer', width: 0, height: 4 },
          { key: 'info2', width: '100%', height: 16, borderRadius: 4 },
          { key: 'info2Spacer', width: 0, height: 4 },
          { key: 'info3', width: '100%', height: 16, borderRadius: 4 },
          { key: 'info3Spacer', width: 0, height: 4 },
          { key: 'info4', width: '60%', height: 16, borderRadius: 4 },
          { key: 'mapSpacer', width: 0, height: 24 },
          { key: 'mapTitle', width: 120, height: 20, borderRadius: 4 },
          { key: 'mapTitleSpacer', width: 0, height: 12 },
          { key: 'mapAddress', width: 200, height: 32, borderRadius: 4 },
          { key: 'mapAddressSpacer', width: 0, height: 8 },
          { key: 'map', width: '100%', height: 176, borderRadius: 8 },
        ]}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingBottom: 24 },
  header: { alignItems: 'center' },
  section: { paddingHorizontal: 16, paddingTop: 24 },
});

export default VenueDetailsSkeleton;
