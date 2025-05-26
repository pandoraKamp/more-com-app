import React from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import Divider from '@components/Divider';

const LocationFilter = ({onPress}) => {
  const t = useT();

  const PressableSection = ({ title, onPress }: { title: string; onPress: () => void }) => {
    return (
      <>
        <Spacer spacing={16} />
        <Pressable style={{ flexDirection: 'row', justifyContent: 'space-between' }} onPress={onPress}>
          <Text style={styles.title}>{title}</Text>
          <MoreIcons name="chevron-right" size={24} color={Theme.colors.darkBlue[900]} />
        </Pressable>
      </>
    );
  };

  return (
    <View>
      <Spacer spacing={8} />
      <Pressable style={styles.inputContainer} onPress={onPress}>
        <MoreIcons name="search" size={24} color={Theme.colors.darkBlue[900]} />
        <Spacer spacing={4} horizontal />
        <Text style={styles.input}>{t('Search location')}</Text>
      </Pressable>
      <PressableSection title={t('Country')} onPress={() => {}} />
      <Spacer spacing={16} />
      <Divider />
      <PressableSection title={t('Regions')} onPress={() => {}} />
      <Spacer spacing={16} />
      <Divider />
      <PressableSection title={t('Venues')} onPress={() => {}} />
    </View>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  inputContainer: {
    backgroundColor: Theme.colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: Theme.colors.darkBlue[300],
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: 4,
    height: 32,
  },
  input: {
    flex: 1,
    color: Theme.colors.darkBlue[300],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    paddingVertical: 0,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default LocationFilter;
