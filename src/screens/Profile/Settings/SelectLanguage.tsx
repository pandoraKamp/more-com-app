import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, SafeAreaView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { ILanguage, tx } from '@transifex/native';
import { useT } from '@transifex/react';
import Toast from 'react-native-toast-message';

import Header from '../Header';
import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';
import { toastConfig } from '@components/toasts/toastConfig';

import { Theme } from '@theme';
import { ProfileToastTypes } from '../../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

const SelectLanguage = () => {
  const t = useT();
  const txLocale = tx.getCurrentLocale();
  const [languages, setLanguages] = useState<ILanguage[]>([]);
  const [selectedLocale, setSelectedLocale] = useState(txLocale);

  useEffect(() => {
    tx.getLanguages().then((lang) => {
      setLanguages(lang);
    });
  }, [tx]);

  const handleOnLanguagePress = (item: ILanguage) => {
    tx.setCurrentLocale(item.code);
    setSelectedLocale(item.code);
    Toast.show(ProfileToastTypes[TOAST_TYPES.INFO]);
  };

  const LanguageItem = useMemo(
    () =>
      ({ item }: { item: ILanguage }) => {
        return (
          <TouchableOpacity style={styles.sectionContainer} onPress={() => handleOnLanguagePress(item)}>
            <Text style={styles.sectionTitle}>{item.name}</Text>
            {selectedLocale === item.code ? (
              <MoreIcons name="check" size={24} color={Theme.colors.purple[500]} />
            ) : null}
          </TouchableOpacity>
        );
      },
    [selectedLocale, languages],
  );

  return (
    <SafeAreaView style={styles.container}>
      <Header title={t('Language')} canGoBack={true} />
      <FlatList data={languages} ItemSeparatorComponent={Divider} renderItem={LanguageItem} />
      <Toast config={toastConfig} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.grey[300],
  },
  sectionContainer: {
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: 'AvertaPE-Regular',
    lineHeight: 24,
    fontSize: Theme.fonts.fontSize.body2,
    fontWeight: '400',
    color: Theme.colors.darkBlue[900],
  },
});

export default SelectLanguage;
