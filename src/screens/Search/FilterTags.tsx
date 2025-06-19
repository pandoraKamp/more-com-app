import React, { useMemo } from 'react';
import { useT } from '@transifex/react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useController, useFormContext } from 'react-hook-form';

import { useEventStore } from '@store';
import { getColorPairForTag } from '../../helpers/search';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import { IconButton } from '@components/buttons';

import { Theme } from '@theme';
import { FORM_FIELDS } from '../../constants/search';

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
          const { light, dark } = getColorPairForTag(tag);

          return (
            <React.Fragment key={tag}>
              <Pressable
                style={[
                  styles.tagTile,
                  {
                    backgroundColor: light,
                    borderWidth: 1,
                    borderColor: isSelected ? dark : 'transparent',
                  },
                ]}
                key={tag}
                onPress={() => !isSelected && handleSelectTag(tag)}
              >
                <Text style={styles.label}>{tag}</Text>
                {isSelected ? (
                  <IconButton
                    name="cross"
                    size={16}
                    color={Theme.colors.darkBlue[900]}
                    onPress={() => handleDeselectTag(tag)}
                  />
                ) : null}
              </Pressable>
              <Spacer spacing={8} horizontal />
            </React.Fragment>
          );
        })}
      </View>
      <Spacer spacing={32} />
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
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    flexDirection: 'row',
    alignItems: 'center',
    height: 24
  },
});

export default FilterTags;
