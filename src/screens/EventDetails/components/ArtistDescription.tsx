import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import RenderHTML from 'react-native-render-html';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';

type Props = {
  description: string;
};

/** "Description" section rendering the artist's HTML bio. */
const ArtistDescription: React.FC<Props> = ({ description }) => {
  const t = useT();
  const { width } = useWindowDimensions();

  return (
    <>
      <Spacer spacing={24} />
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionHeaderText}>{t('Description')}</Text>
      </View>
      <RenderHTML
        contentWidth={width - 32}
        enableExperimentalMarginCollapsing
        source={{ html: description }}
        baseStyle={styles.baseText}
        tagsStyles={tagsStyles}
        systemFonts={[Theme.fonts.fontFamily.normal, Theme.fonts.fontFamily.semibold]}
      />
    </>
  );
};

const tagsStyles = {
  p: { marginTop: 0, marginBottom: 12 },
  body: { margin: 0, padding: 0 },
};

const styles = StyleSheet.create({
  sectionHeader: { paddingBottom: 8 },
  sectionHeaderText: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  baseText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default ArtistDescription;
