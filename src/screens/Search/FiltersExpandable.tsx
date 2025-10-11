import React, { ReactNode, useState } from 'react';
import { LayoutAnimation, StyleSheet, Text, Pressable, View } from 'react-native';
import { useT } from '@transifex/react';

import { Theme } from '@theme';

type FiltersExpandableProps = {
  label: string;
  selectedValue: string | Date | null;
  defaultValue: string;
  children?: ReactNode;
  expanded?: boolean;
  onToggle?: () => void;
};

const FiltersExpandable = (props: FiltersExpandableProps) => {
  const t = useT();
  const { label, selectedValue, children, defaultValue, expanded: controlledExpanded, onToggle } = props;
  const [internalExpanded, setInternalExpanded] = useState(false);

  const isControlled = controlledExpanded !== undefined;
  const expanded = isControlled ? controlledExpanded : internalExpanded;

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (onToggle) {
      onToggle();
    } else {
      setInternalExpanded(!internalExpanded);
    }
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
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  selected: { fontFamily: Theme.fonts.fontFamily.normal, width: '70%', textAlign: 'right' },
});

export default FiltersExpandable;
