import { StyleSheet, Text, View } from 'react-native';

import { Theme } from '@theme';

// Figma banner 9127:21363; no Theme token matches these two colours.
const BANNER_BACKGROUND = '#fff4e5';
const BANNER_BORDER = '#f5c26b';

const WarningBanner = ({ title, text }: { title: string; text: string }) => (
  <View style={styles.container}>
    <Text style={styles.title}>{title}</Text>
    <Text style={styles.text}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    backgroundColor: BANNER_BACKGROUND,
    borderWidth: 1,
    borderColor: BANNER_BORDER,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 4,
  },
  title: {
    color: Theme.colors.darkBlue[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  text: {
    color: Theme.colors.darkBlue[500],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default WarningBanner;
