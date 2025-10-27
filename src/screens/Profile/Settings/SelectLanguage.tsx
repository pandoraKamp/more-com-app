import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ILanguage, tx } from '@transifex/native';
import { useT } from '@transifex/react';
import Toast from 'react-native-toast-message';
import { useFocusEffect } from '@react-navigation/native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { useUserStore } from '@store';
import useInitialize from '../../../hooks/useInitialize';

import Header from '../Header';
import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';
import { getToastConfig } from '@components/toasts/toastConfig';
import Container from '@components/Container';

import { Theme } from '@theme';
import { SettingsToastTypes } from '../../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

const SelectLanguage = ({ navigation }) => {
  const t = useT();
  const [languages, setLanguages] = useState<ILanguage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [changedLanguage, setChangedLanguage] = useState(false);
  const { selectedLanguage, setSelectedLanguage } = useUserStore();
  const [selectedLanguageLocal, setSelectedLanguageLocal] = useState(selectedLanguage);

  // recreate toastConfig when t changes so it picks up current translations
  const toastConfig = useMemo(() => getToastConfig(t), [t]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', () => setSelectedLanguage(selectedLanguageLocal));
    return unsubscribe;
  }, [navigation, selectedLanguageLocal, setSelectedLanguage]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setIsLoading(true);
        const lang = await tx.getLanguages();
        if (mounted) setLanguages(lang);
      } finally {
        setTimeout(() => mounted && setIsLoading(false), 150);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (selectedLanguageLocal.code !== selectedLanguage.code) {
      // Make sure toast text uses the latest t (SettingsToastTypes must be built with current t)
      Toast.show(SettingsToastTypes[TOAST_TYPES.SUCCESS]);
    }
  }, [selectedLanguageLocal, selectedLanguage]);

  // When user taps a language:
  const handleOnLanguagePress = async (item: ILanguage) => {
    // set locale first
    // tx.setCurrentLocale might be async — await if it returns a promise
    await tx.setCurrentLocale(item.code);

    // update local selection and trigger toast
    setSelectedLanguageLocal(item);
    setChangedLanguage(true);
  };

  const LanguageItem = useMemo(
    () =>
      ({ item }: { item: ILanguage }) =>
        isLoading ? (
          <View style={styles.sectionContainer}>
            <SkeletonContent
              containerStyle={styles.skeletonText}
              isLoading={true}
              boneColor={Theme.colors.grey[600]}
              layout={[{ key: 'line', width: 200, height: 18, borderRadius: 4 }]}
            />
          </View>
        ) : (
          <TouchableOpacity style={styles.sectionContainer} onPress={() => handleOnLanguagePress(item)}>
            <Text style={styles.sectionTitle}>{t(item.name)}</Text>
            {selectedLanguageLocal.code === item.code ? (
              <MoreIcons name="check" size={24} color={Theme.colors.purple[500]} />
            ) : null}
          </TouchableOpacity>
        ),
    [selectedLanguageLocal, isLoading, tx],
  );

  const Separator = useMemo(
    () => () => {
      return (
        <>
          <Spacer spacing={16} />
          <Divider />
          <Spacer spacing={16} />
        </>
      );
    },
    [],
  );

  return (
    <Container>
      <Header title={t('Language')} canGoBack={true} />
      <FlatList
        data={languages}
        keyExtractor={(item) => item.code}
        ItemSeparatorComponent={Separator}
        ListFooterComponent={Separator}
        renderItem={LanguageItem}
        // ensure FlatList re-renders items when selected language (or locale) changes
        // extraData={selectedLanguage.code}
      />
      <Toast config={toastConfig} />
    </Container>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    lineHeight: 24,
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  skeletonText: {
    width: 200,
    height: 20,
    borderRadius: 4,
    backgroundColor: Theme.colors.grey[600],
  },
});

export default SelectLanguage;
