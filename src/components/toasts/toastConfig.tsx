import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { StyleSheet, Text, View } from 'react-native';

import { Theme } from '@theme';
import { IconButton } from '@components/buttons';

export const getToastConfig = (t) => ({
  success: ({ text1, onPress, props }) => (
    <View
      style={[
        styles.container,
        {
          backgroundColor: Theme.colors.green[500],
        },
      ]}
    >
      <Text style={styles.title}>{t(text1)}</Text>
      <Spacer horizontal spacing={8} />
      <IconButton name="cross" size={24} color={Theme.colors.white} onPress={onPress} />
    </View>
  ),
  error: ({ text1, onPress, props }) => (
    <View
      style={[
        styles.container,
        {
          backgroundColor: Theme.colors.red[500],
        },
      ]}
    >
      <Text style={styles.title}>{t(text1)}</Text>
      <Spacer horizontal spacing={8} />
      <IconButton name="cross" size={24} color={Theme.colors.white} onPress={onPress} />
    </View>
  ),
  info: ({ text1, props }) => (
    <View
      style={[
        styles.container,
        {
          backgroundColor: Theme.colors.darkBlue[600],
          padding: 16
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
    paddingRight: 8,
    paddingLeft: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  title: {
    fontWeight: Theme.fonts.fontWeight.regular,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.white,
  },
});
