import React, { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, LayoutAnimation, StyleSheet, Text, Pressable, View } from 'react-native';

import { Theme } from '@theme';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';

type ReservationExpandableProps = {
  priceListName: string;
  discountName: string | null;
  completed: boolean;
  children?: ReactNode;
  expanded?: boolean;
  onToggle?: () => void;
};

const ReservationExpandable = (props: ReservationExpandableProps) => {
  const { priceListName, discountName, completed, children, expanded: controlledExpanded, onToggle } = props;
  const [internalExpanded, setInternalExpanded] = useState(false);

  const isControlled = controlledExpanded !== undefined;
  const expanded = isControlled ? controlledExpanded : internalExpanded;

  const rotation = useRef(new Animated.Value(expanded ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(rotation, {
      toValue: expanded ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [expanded]);

  const chevronRotation = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (onToggle) {
      onToggle();
    } else {
      setInternalExpanded((prev) => !prev);
    }
  };

  return (
    <View style={styles.container}>
      <Pressable onPress={toggleExpand}>
        <View style={styles.row}>
          <View style={styles.simpleRow}>
            <View>
              <MoreIcons name="ticket" size={24} color={Theme.colors.darkBlue[900]} />
              <View style={{ position: 'absolute', bottom: -1, right: -6,  }}>
                <MoreIcons name={completed ? "c-check-4" : "Exclude"} size={14} color={completed ? Theme.colors.green[500] : Theme.colors.grey[900]} />
              </View>
            </View>
            <Spacer spacing={8} horizontal />
            <Text style={styles.title} numberOfLines={1}>
              {priceListName} - <Text style={[styles.title, styles.italics]}>{discountName}</Text>
            </Text>
          </View>
          <Animated.View style={{ transform: [{ rotate: chevronRotation }] }}>
            <MoreIcons name="chevron-down" size={24} color={Theme.colors.darkBlue[900]} />
          </Animated.View>
        </View>
      </Pressable>
      {expanded && <View>{children}</View>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    borderRadius: 8,
    padding: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  simpleRow: { flexDirection: 'row', alignItems: 'center' },
  title: {
    lineHeight: 24,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  italics: {
    fontFamily: Theme.fonts.fontFamily.italic,
    fontStyle: 'italic',
  },
});

export default ReservationExpandable;
