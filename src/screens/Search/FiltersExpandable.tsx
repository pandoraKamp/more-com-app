import React, { ReactNode, useState } from 'react';
import { LayoutAnimation, StyleSheet, Text, Pressable, View } from 'react-native';
import { useT } from '@transifex/react';

import { Theme } from '@theme';

type FiltersExpandableProps = {
  label: string;
  selectedValue: string | Date | null;
  defaultValue: string;
  children?: ReactNode;
};

const FiltersExpandable = (props: FiltersExpandableProps) => {
  const t = useT();
  const { label, selectedValue, children, defaultValue } = props;
  const [expanded, setExpanded] = useState(false);

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  return (
    <View style={styles.container}>
      <Pressable onPress={toggleExpand}>
        <View style={styles.row}>
          <Text style={styles.title}>{label}</Text>
          <Text style={[styles.title, styles.selected]} numberOfLines={1}>
            {!expanded ? selectedValue ?? t(defaultValue) : null}
          </Text>
        </View>
      </Pressable>
      {expanded && <View>{children}</View>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: Theme.colors.grey[500],
    borderRadius: 8,
    padding: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    lineHeight: 24,
    fontWeight: Theme.fonts.fontWeight.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  selected: { fontWeight: Theme.fonts.fontWeight.regular, width: '70%', textAlign: 'right' },
});

export default FiltersExpandable;
