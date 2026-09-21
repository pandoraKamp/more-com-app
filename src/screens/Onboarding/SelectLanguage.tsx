import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, Platform, View, TouchableOpacity } from 'react-native';
import { BottomSheetFlatList as FlatList } from '@gorhom/bottom-sheet';
import { useT } from '@transifex/react';
import { ILanguage, tx } from '@transifex/native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { useUserStore } from '@store';

import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import { PrimaryButton } from '@components/buttons';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

const SelectLanguage = () => {
  const t = useT();
  const [isLoading, setIsLoading] = useState(true);
  const [languages, setLanguages] = useState<ILanguage[]>([]);
  const selectedLanguage = useUserStore((state) => state.selectedLanguage);
  const setSelectedLanguage = useUserStore((state) => state.setSelectedLanguage);
  const setHasSelectedLanguage = useUserStore((state) => state.setHasSelectedLanguage);
  const [selectedLanguageLocal, setSelectedLanguageLocal] = useState(selectedLanguage);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setIsLoading(true);
        const lang = await tx.getLanguages();
        if (mounted) setLanguages(lang);
      } finally {
        setIsLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const handleOnLanguagePress = async (item: ILanguage) => {
    if (item.code === selectedLanguageLocal.code) return;
    await tx.setCurrentLocale(item.code);
    setSelectedLanguageLocal(item);
  };

  const onConfirmmLanguage = () => {
    setHasSelectedLanguage(true);
    setSelectedLanguage(selectedLanguageLocal);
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
            <Text style={styles.sectionTitle}>{item.localized_name}</Text>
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

  const Footer = useMemo(
    () => () => {
      return (
        <>
          <Spacer spacing={16} />
          <Divider />
          <Spacer spacing={24} />
          <PrimaryButton primaryLabel={t('Save')} onPress={onConfirmmLanguage} />
          <Spacer spacing={Platform.OS === 'android' ? 42 : 48} />
        </>
      );
    },
    [selectedLanguage, t],
  );

  const Header = useMemo(
    () => () => {
      return (
        <>
          <Spacer spacing={24} />
          <Text style={styles.title}>{t('Choose language')}</Text>
          <Spacer spacing={16} />
        </>
      );
    },
    [],
  );

  const skeletonData = useMemo(
    () => Array.from({ length: 8 }, (_, i) => ({ code: `skeleton-${i}`, localized_name: '' }) as ILanguage),
    [],
  );

  return (
    <FlatList
      data={isLoading ? skeletonData : languages}
      contentContainerStyle={styles.container}
      keyExtractor={(item) => item.code}
      ItemSeparatorComponent={Separator}
      ListFooterComponent={Footer}
      renderItem={LanguageItem}
      ListHeaderComponent={Header}
      scrollEnabled={false}
    />
  );
};

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16 },
  title: {
    color: Theme.colors.darkBlue[500],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
    lineHeight: 18,
  },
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
