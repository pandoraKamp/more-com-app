import React, { useMemo } from 'react';
import { Animated, StyleSheet } from 'react-native';

type Props = {
  drawerHeight: Animated.Value;
  side: 'left' | 'right';
  pointerEvents?: 'box-none' | 'none' | 'auto';
  children: React.ReactNode;
};

/**
 * Pins its children 16px above the drawer, in a bottom corner. Follows the drawer
 * with a transform rather than `bottom`, so tracking the drawer's height doesn't
 * trigger a layout pass every frame.
 */
const FloatAboveDrawer: React.FC<Props> = ({ drawerHeight, side, pointerEvents, children }) => {
  const lift = useMemo(() => Animated.multiply(drawerHeight, -1), [drawerHeight]);
  return (
    <Animated.View
      pointerEvents={pointerEvents}
      style={[styles.base, side === 'left' ? styles.left : styles.right, { transform: [{ translateY: lift }] }]}
    >
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  base: { position: 'absolute', bottom: 16 },
  left: { left: 16, zIndex: 20 },
  right: { right: 16, zIndex: 10 },
});

export default FloatAboveDrawer;
