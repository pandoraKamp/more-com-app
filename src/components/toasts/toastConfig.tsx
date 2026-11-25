import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { StyleSheet, Text, View } from 'react-native';

import { Theme } from '@theme';
import { IconButton } from '@components/buttons';

export const getToastConfig = (t) => ({
  success: ({ text1 = '' }) => (
    <View
      style={[
        styles.container,
        {
          backgroundColor: Theme.colors.green[500],
        },
      ]}
    >
      <Text style={styles.title}>{t(text1)}</Text>
    </View>
  ),
  error: ({ text1 = '' }) => (
    <View
      style={[
        styles.container,
        {
          backgroundColor: Theme.colors.red[500],
        },
      ]}
    >
      <Text style={styles.title}>{t(text1)}</Text>
    </View>
  ),
  info: ({ text1 = '' }) => (
    <View
      style={[
        styles.container,
        {
          backgroundColor: Theme.colors.darkBlue[600],
          padding: 16,
        },
      ]}
    >
      <Text style={styles.title}>{t(text1)}</Text>
    </View>
  ),
});

const styles = StyleSheet.create({
  container: {
    paddingVertical: 4,
    paddingHorizontal: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 32,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.white,
    textAlign: 'center',
  },
});
