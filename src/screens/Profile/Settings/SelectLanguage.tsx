import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
  const toastConfig = getToastConfig(t);

  useFocusEffect(
    useCallback(() => {
      // This runs when screen is focused
      return () => {
        // This runs when screen is unfocused (blur)
        changedLanguage && setSelectedLanguage(selectedLanguageLocal);
      };
    }, [selectedLanguageLocal]),
  );

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setIsLoading(true);
        const lang = await tx.getLanguages();
        if (mounted) setLanguages(lang);
      } finally {
        // small delay prevents blink when load is very fast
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
      Toast.show(SettingsToastTypes[TOAST_TYPES.SUCCESS]);
      setChangedLanguage(false);
    }
  }, [changedLanguage]);

  const handleOnLanguagePress = (item: ILanguage) => {
    tx.setCurrentLocale(item.code);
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
