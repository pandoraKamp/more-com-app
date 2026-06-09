import React, { useMemo, useState, useRef, useEffect } from 'react';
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

  // Optimistic UI state - updates instantly
  const [optimisticTags, setOptimisticTags] = useState<string[]>(selectedTags);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const latestTagsRef = useRef<string[]>(selectedTags);

  // Sync optimistic state when form value changes from elsewhere
  useEffect(() => {
    setOptimisticTags(selectedTags);
    latestTagsRef.current = selectedTags;
  }, [selectedTags]);

  const orderedTags = useMemo(
    () => [...optimisticTags, ...tags.filter((tag: string) => !optimisticTags.includes(tag))],
    [optimisticTags, tags],
  );

  const handleSelectTag = (selectedTag: string) => {
    // Update UI instantly
    setOptimisticTags((prev) => {
      const newTags = [...prev, selectedTag];
      latestTagsRef.current = newTags;
      return newTags;
    });

    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Debounce form update briefly to allow for rapid selections
    timeoutRef.current = setTimeout(() => {
      onChange(latestTagsRef.current);
    }, 150);
  };

  const handleDeselectTag = (selectedTag: string) => {
    // Update UI instantly
    setOptimisticTags((prev) => {
      const newTags = prev.filter((tag: string) => tag !== selectedTag);
      latestTagsRef.current = newTags;
      return newTags;
    });

    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Debounce form update briefly to allow for rapid selections
    timeoutRef.current = setTimeout(() => {
      onChange(latestTagsRef.current);
    }, 150);
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        // Ensure final state is committed on unmount
        onChange(latestTagsRef.current);
      }
    };
  }, [onChange]);

  return (
    <View style={{ paddingHorizontal: 16 }}>
      <View style={styles.row}>
        <MoreIcons name="tags" size={24} color={Theme.colors.darkBlue[900]} />
        <Text style={styles.label}>{t('Tags')}</Text>
      </View>
      <Spacer spacing={8} />
      <View style={styles.container}>
        {orderedTags.map((tag: string) => {
          const isSelected = optimisticTags.includes(tag);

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
