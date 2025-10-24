import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import Spacer from '@components/Spacer';
import { useFocusEffect } from '@react-navigation/native';


const SelectLanguage = ({ navigation }) => {
  const t = useT();
  const [languages, setLanguages] = useState<ILanguage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [changedLanguage, setChangedLanguage] = useState(false);
  const { selectedLanguage, setSelectedLanguage } = useUserStore();
  const [selectedLanguageLocal, setSelectedLanguageLocal] = useState(selectedLanguage);
  const { resetStore } = useEventStore();

  // Use refs to store current values without triggering callback re-creation
  const changedLanguageRef = useRef(changedLanguage);
  const selectedLanguageLocalRef = useRef(selectedLanguageLocal);

  // Keep refs in sync with state
  useEffect(() => {
    changedLanguageRef.current = changedLanguage;
  }, [changedLanguage]);

  useEffect(() => {
    selectedLanguageLocalRef.current = selectedLanguageLocal;
  }, [selectedLanguageLocal]);

  // recreate toastConfig when t changes so it picks up current translations
  const toastConfig = useMemo(() => getToastConfig(t), [t]);

  useFocusEffect(
    useCallback(() => {
      // Reset the flag when entering the screen
      setChangedLanguage(false);

      return () => {
        // when leaving screen, persist selection (if changed)
        changedLanguageRef.current && setSelectedLanguage(selectedLanguageLocalRef.current);
      };
    }, [setSelectedLanguage]),
  );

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
    if (changedLanguage) {
      // Make sure toast text uses the latest t (SettingsToastTypes must be built with current t)
      Toast.show(SettingsToastTypes[TOAST_TYPES.SUCCESS]);
      // Don't reset changedLanguage here - we need it to persist the selection when leaving the screen
    }
  }, [changedLanguage]);

  // When user taps a language:
  const handleOnLanguagePress = async (item: ILanguage) => {
    // set locale first
    // tx.setCurrentLocale might be async — await if it returns a promise
    await tx.setCurrentLocale(item.code);

    // Immediately re-fetch language list so names are in the new locale
    try {
      const newLangs = await tx.getLanguages();
      setLanguages(newLangs);
    } catch (e) {
      // ignore or log
      console.warn('Failed to reload languages after locale change', e);
    }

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
    [selectedLanguageLocal, t, isLoading],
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
        extraData={selectedLanguageLocal.code}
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
