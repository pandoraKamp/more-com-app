import { StyleSheet, Text, View } from 'react-native';

import { Theme } from '@theme';

const WarningBanner = ({ title, text }: { title: string; text: string }) => (
  <View style={styles.container}>
    <Text style={styles.title}>{title}</Text>
    <Text style={styles.text}>{text}</Text>
  </View>
);

// Prototype `.banner` (owner, 2026-11-25): theme orange 50 and 500, padding 16, gap 8, ink 900 text; body2 stays
const styles = StyleSheet.create({
  container: {
    backgroundColor: Theme.colors.orange[50],
    borderWidth: 1,
    borderColor: Theme.colors.orange[500],
    borderRadius: 8,
    padding: 16,
    gap: 8,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  text: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default WarningBanner;
