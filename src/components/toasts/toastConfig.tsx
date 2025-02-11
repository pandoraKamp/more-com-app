import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { StyleSheet, Text, View } from 'react-native';

import { Theme } from '@theme';

export const toastConfig = {
  success: ({ text1, props }) => (
    <View
      style={[
        styles.container,
        {
          backgroundColor: Theme.colors.green[50],
          borderColor: Theme.colors.green[500],
        },
      ]}
    >
      <View style={{ width: 15, height: 15, borderRadius: 7, backgroundColor: Theme.colors.green[500] }}>
        <MoreIcons name="check" size={14} color={Theme.colors.green[200]} />
      </View>
      <Spacer horizontal spacing={8} />
      <Text style={styles.title}>{text1}</Text>
    </View>
  ),
  error: ({ text1, props }) => (
    <View
      style={[
        styles.container,
        {
          backgroundColor: Theme.colors.red[50],
          borderColor: Theme.colors.red[500],
        },
      ]}
    >
      <MoreIcons name="warning-sign" size={24} color={Theme.colors.red[200]} />
      <Spacer horizontal spacing={8} />
      <Text style={styles.title}>{text1}</Text>
    </View>
  ),
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    width: '90%',
  },
  title: {
    fontweight: Theme.fonts.fontWeight.regular,
    fontSize: Theme.fonts.fontSize.body2,
  },
});
