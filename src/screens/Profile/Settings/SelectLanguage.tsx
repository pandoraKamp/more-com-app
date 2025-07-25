import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, SafeAreaView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { ILanguage, tx } from '@transifex/native';
import { useT } from '@transifex/react';
import Toast from 'react-native-toast-message';

import { useEventStore, useUserStore } from '@store';

import Header from '../Header';
import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';
import { getToastConfig } from '@components/toasts/toastConfig';
import Container from '@components/Container';

import { Theme } from '@theme';
import { SettingsToastTypes } from '../../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { set } from 'react-hook-form';

const SelectLanguage = () => {
  const t = useT();
  const txLocale = tx.getCurrentLocale();
  const [languages, setLanguages] = useState<ILanguage[]>([]);
  const [changedLanguage, setChangedLanguage] = useState<boolean>(false);
  const { selectedLanguage, setSelectedLanguage } = useUserStore();
  const { resetStore } = useEventStore();
  const toastConfig = getToastConfig(t);

  useEffect(() => {
    tx.getLanguages().then((lang) => {
      setLanguages(lang);
    });
  }, [tx]);

  useEffect(() => {
    changedLanguage && Toast.show(SettingsToastTypes[TOAST_TYPES.SUCCESS]);
    setChangedLanguage(false);
  }, [changedLanguage]);

  const handleOnLanguagePress = (item: ILanguage) => {
    tx.setCurrentLocale(item.code);
    setSelectedLanguage(item);
    setTimeout(() => setChangedLanguage(true), 1000);
    resetStore();
  };

  const LanguageItem = useMemo(
    () =>
      ({ item }: { item: ILanguage }) => {
        return (
          <TouchableOpacity style={styles.sectionContainer} onPress={() => handleOnLanguagePress(item)}>
            <Text style={styles.sectionTitle}>{t(item.name)}</Text>
            {selectedLanguage.code === item.code ? (
              <MoreIcons name="check" size={24} color={Theme.colors.purple[500]} />
            ) : null}
          </TouchableOpacity>
        );
      },
    [selectedLanguage, languages, t],
  );

  return (
    <Container>
      <Header title={t('Language')} canGoBack={true} />
      <FlatList data={languages} ItemSeparatorComponent={Divider} renderItem={LanguageItem} />
      <Toast config={toastConfig} />
    </Container>
  );
};

const styles = StyleSheet.create({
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
