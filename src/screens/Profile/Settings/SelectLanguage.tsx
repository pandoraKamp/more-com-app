import React, { useEffect, useMemo, useState } from 'react';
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

const SelectLanguage = () => {
  const t = useT();
  const [languages, setLanguages] = useState<ILanguage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [changedLanguage, setChangedLanguage] = useState(false);
  const { selectedLanguage, setSelectedLanguage } = useUserStore();
  const { resetStore } = useEventStore();
  const toastConfig = getToastConfig(t);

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

  const handleCloseToast = () => Toast.hide();

  const handleOnLanguagePress = (item: ILanguage) => {
    tx.setCurrentLocale(item.code);
    setSelectedLanguage(item);
    setTimeout(() => setChangedLanguage(true), 1000);
    resetStore();
  };

  const LanguageItem = useMemo(
    () =>
      ({ item }: { item: ILanguage }) =>
        (
          <TouchableOpacity style={styles.sectionContainer} onPress={() => handleOnLanguagePress(item)}>
            <Text style={styles.sectionTitle}>{t(item.name)}</Text>
            {selectedLanguage.code === item.code ? (
              <MoreIcons name="check" size={24} color={Theme.colors.purple[500]} />
            ) : null}
          </TouchableOpacity>
        ),
    [selectedLanguage, t],
  );

  const LanguageSkeleton = () => (
    <View>
      {Array.from({ length: 6 }).map((_, i) => (
        <React.Fragment key={i}>
          <SkeletonContent
            containerStyle={styles.skeletonText}
            isLoading={true}
            boneColor={Theme.colors.grey[600]}
            layout={[{ key: 'line', width: 200, height: 18, borderRadius: 4 }]}
          />
          <Spacer spacing={16} />
          <Divider />
          <Spacer spacing={16} />
        </React.Fragment>
      ))}
    </View>
  );

  return (
    <Container>
      <Header title={t('Language')} canGoBack={true} />
      {isLoading ? (
        <LanguageSkeleton />
      ) : (
        <FlatList
          data={languages}
          keyExtractor={(item) => item.code}
          ItemSeparatorComponent={Divider}
          renderItem={LanguageItem}
        />
      )}
      <Toast config={toastConfig} onPress={handleCloseToast} />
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
  skeletonText: {
    width: 200,
    height: 20,
    borderRadius: 4,
    backgroundColor: Theme.colors.grey[600],
  },
});

export default SelectLanguage;
