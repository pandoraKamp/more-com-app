import React, { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, StyleSheet, Text, Pressable, View, Platform, Keyboard } from 'react-native';

import { Theme } from '@theme';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { ReservationTicket } from '../../types/reservation';

type ReservationExpandableProps = {
  ticket: ReservationTicket;
  completed: boolean;
  children?: ReactNode;
  expanded?: boolean;
  onToggle?: () => void;
  skipExpandAnimation?: boolean;
};

const ReservationExpandable = (props: ReservationExpandableProps) => {
  const { ticket, completed, children, expanded: controlledExpanded, onToggle, skipExpandAnimation } = props;
  const priceListName = ticket.priceListItem?.name ?? '';
  const discountName = ticket.discount?.name ?? '';
  const section = ticket.seat?.section ?? null;
  const row = ticket.seat?.row ?? null;
  const number = ticket.seat?.number ?? null;
  const isNumbered = ticket?.seat?.isNumbered ?? false;
  const [internalExpanded, setInternalExpanded] = useState(false);

  const isControlled = controlledExpanded !== undefined;
  const expanded = isControlled ? controlledExpanded : internalExpanded;

  const rotation = useRef(new Animated.Value(expanded ? 1 : 0)).current;
  const animatedHeight = useRef(new Animated.Value(0)).current;
  const contentHeightRef = useRef(0);
  const [measured, setMeasured] = useState(false);
  const expandedRef = useRef(expanded);

  useEffect(() => {
    expandedRef.current = expanded;
  });

  useEffect(() => {
    Animated.timing(rotation, {
      toValue: expanded ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [expanded]);

  useEffect(() => {
    if (!measured) return;
    if (skipExpandAnimation && expanded) {
      animatedHeight.setValue(contentHeightRef.current);
      return;
    }
    Animated.timing(animatedHeight, {
      toValue: expanded ? contentHeightRef.current : 0,
      duration: 250,
      useNativeDriver: false,
    }).start();
  }, [expanded, measured, skipExpandAnimation]);

  const handleContentLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    // Ignore 0-height reports — these happen when the collapsed container constrains children
    if (h === 0 || h === contentHeightRef.current) return;

    const isFirstMeasure = contentHeightRef.current === 0;
    contentHeightRef.current = h;

    if (isFirstMeasure) {
      animatedHeight.setValue(expandedRef.current ? h : 0);
      setMeasured(true);
    } else if (expandedRef.current) {
      Animated.timing(animatedHeight, {
        toValue: h,
        duration: 200,
        useNativeDriver: false,
      }).start();
    }
  };

  const chevronRotation = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const toggleExpand = () => {
    if (expanded) Keyboard.dismiss();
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
          <View style={{ flex: 1 }}>
            <View style={styles.simpleRow}>
              <View>
                <MoreIcons name="ticket" size={24} color={Theme.colors.darkBlue[900]} />
                <View style={{ position: 'absolute', bottom: -1, right: -6 }}>
                  <MoreIcons
                    name={completed ? 'c-check-4' : 'Exclude'}
                    size={14}
                    color={completed ? Theme.colors.green[500] : Theme.colors.grey[900]}
                  />
                </View>
              </View>
              <Spacer spacing={12} horizontal />
              <View style={{ flex: 1 }}>
                <Text style={styles.title} numberOfLines={2}>
                  {priceListName} - <Text style={[styles.title, styles.italics]}>{discountName}</Text>
                </Text>
                {isNumbered ? (
                  <Text style={styles.subtitle} numberOfLines={1}>
                    {section} -{' '}
                    <Text style={styles.subtitle}>
                      {row}/{number}
                    </Text>
                  </Text>
                ) : null}
              </View>
            </View>
          </View>
          <Animated.View style={{ transform: [{ rotate: chevronRotation }] }}>
            <MoreIcons name="chevron-down" size={24} color={Theme.colors.darkBlue[900]} />
          </Animated.View>
        </View>
      </Pressable>
      <Animated.View
        style={
          measured
            ? { height: animatedHeight, overflow: 'hidden' }
            : expanded
            ? { overflow: 'hidden' }
            : { position: 'absolute', left: 0, right: 0, opacity: 0, pointerEvents: 'none' }
        }
      >
        <View onLayout={handleContentLayout}>{children}</View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    borderRadius: 8,
    padding: 16,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  simpleRow: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  title: {
    flex: 1,
    lineHeight: 24,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  italics: {
    fontFamily: Theme.fonts.fontFamily.italic,
    fontStyle: Platform.OS === 'ios' ? 'italic' : 'normal',
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[300],
  },
});

export default ReservationExpandable;
