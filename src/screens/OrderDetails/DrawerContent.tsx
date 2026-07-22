import { Platform, StyleSheet, Text, View } from 'react-native';
import { ScrollView } from 'react-native-actions-sheet';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';

interface DrawerContentProps {
  title: string;
  children: React.ReactNode;
}

const DrawerContent = ({ title, children }: DrawerContentProps) => {
  return (
    <ScrollView showsVerticalScrollIndicator={false} stickyHeaderIndices={[0]}>
      <View style={styles.headerContainer}>
        <Text style={styles.title}>{title}</Text>
        <Spacer spacing={16} />
      </View>
      {children}
      <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    backgroundColor: Theme.colors.white,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default DrawerContent;
