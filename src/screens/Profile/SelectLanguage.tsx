import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import Header from './components/Header';
import { useNavigation } from '@react-navigation/native';

import { tx } from '@transifex/native';
import { Theme } from '@theme';

const SelectLanguage = () => {
  const navigation = useNavigation();
  const txLocale = tx.getCurrentLocale();

  console.log({ txLocale });
  tx.getLocales().then(async (locales) => {
  });
  return (
    <SafeAreaView style={styles.container}>
      <Header title={'Language'} canGoBack={true} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontFamily: 'AvertaPE-Regular',
    lineHeight: 24,
    fontSize: Theme.fonts.fontSize.body2,
    fontWeight: '400',
    color: Theme.colors.darkBlue[900],
  },
  subContainer: { backgroundColor: '#FFFFFF', padding: 16, borderRadius: 8 },
});

export default SelectLanguage;
