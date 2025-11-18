import React, { useMemo } from 'react';
import { useT } from '@transifex/react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useController, useFormContext } from 'react-hook-form';

import { useEventStore } from '@store';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { FORM_FIELDS, TAG_TITLES, Tag } from '../../constants/search';

const FilterTags = () => {
  const t = useT();
  const { tags } = useEventStore();
  const { control } = useFormContext();

  const {
    field: { value: selectedTags = [], onChange },
  } = useController({ name: FORM_FIELDS.SELECTED_TAGS, control });

  const orderedTags = useMemo(
    () => [...selectedTags, ...tags.filter((tag: string) => !selectedTags.includes(tag))],
    [selectedTags, tags],
  );

  const handleSelectTag = (selectedTag: string) => {
    onChange([...selectedTags, selectedTag]);
  };

  const handleDeselectTag = (selectedTag: string) => {
    onChange(selectedTags.filter((tag: string) => tag !== selectedTag));
  };

  return (
    <View>
      <View style={styles.row}>
        <MoreIcons name="tags" size={24} color={Theme.colors.darkBlue[900]} />
        <Text style={styles.label}>{t('Tags')}</Text>
      </View>
      <Spacer spacing={8} />
      <View style={styles.container}>
        {orderedTags.map((tag: string) => {
          const isSelected = selectedTags.includes(tag);

          return (
            <React.Fragment key={tag}>
              <Pressable
                style={[
                  styles.tagTile,
                  {
                    backgroundColor: Theme.colors.purple[50],
                    borderWidth: 1,
                    borderColor: isSelected ? Theme.colors.darkBlue[900] : 'transparent',
                  },
                ]}
                key={tag}
                onPress={() => (!isSelected ? handleSelectTag(tag) : handleDeselectTag(tag))}
              >
                <Text style={styles.label}>{TAG_TITLES?.[tag as Tag] ? t(TAG_TITLES[tag as Tag]) : t(tag)}</Text>
                {isSelected ? (
                  <MoreIcons name="cross" size={16} color={Theme.colors.darkBlue[900]} />
                ) : (
                  <Spacer spacing={4} horizontal />
                )}
              </Pressable>
            </React.Fragment>
          );
        })}
      </View>
      <Spacer spacing={24} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flexWrap: 'wrap', flexDirection: 'row' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
    textAlignVertical: 'center',
  },
  tagTile: {
    paddingLeft: 12,
    paddingRight: 8,
    borderRadius: 4,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    marginRight: 8,
  },
});

export default FilterTags;
