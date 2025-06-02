import React, { useMemo } from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import Divider from '@components/Divider';
import { useFormContext } from 'react-hook-form';
import { IconButton } from '@components/buttons';
import { getSelectedAreas } from '../../helpers/calendarUtils';
import { useEventStore } from '@store';

const LocationFilter = ({ onPress }) => {
  const t = useT();
  const { setValue, watch } = useFormContext();
  const { venues } = useEventStore();
  const areas = watch('selectedAreas');
  const selectedAreas = useMemo(() => getSelectedAreas(areas, venues), [areas, venues]);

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
      {selectedAreas.length > 0 ? (
        <View>
          <Spacer spacing={16} />
          <Spacer spacing={8} />
          <View style={styles.chipsContainer}>
            {selectedAreas.map((area: string) => (
              <View style={styles.filterChip} key={area}>
                <Text style={styles.label}>{area}</Text>
                <IconButton
                  name="cross"
                  size={16}
                  onPress={() => {
                    const newValue = selectedAreas.filter((v) => v !== area);
                    setValue('selectedAreas', newValue, { shouldDirty: true });
                  }}
                />
              </View>
            ))}
          </View>
        </View>
      ) : null}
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
  chipsContainer: { flexDirection: 'row', flexWrap: 'wrap' },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.purple[50],
    borderColor: Theme.colors.purple[500],
    borderWidth: 1,
    borderRadius: 24,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginTop: 8,
    marginRight: 8,
  },
  label: {
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    includeFontPadding: false,
  },
});

export default LocationFilter;
