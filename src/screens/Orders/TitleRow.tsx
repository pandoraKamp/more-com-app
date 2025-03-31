import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';
import { StyleSheet, Text, View } from 'react-native';

const TitleRow = ({ from, to }) => (
  <View style={styles.singleRow}>
    <Text style={styles.title}>{from}</Text>
    <MoreIcons name="chevron-right" size={24} color={Theme.colors.darkBlue[900]} />
    <Text style={styles.title}>{to}</Text>
  </View>
);

const styles = StyleSheet.create({
  singleRow: {
    flexDirection: 'row',
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
  },
});

export default TitleRow;
