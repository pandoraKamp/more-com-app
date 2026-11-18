import React from 'react';
import { Animated, StyleSheet } from 'react-native';

import { IconButton } from '@components/buttons';
import FloatAboveDrawer from './FloatAboveDrawer';
import { Theme } from '@theme';

type Props = {
  drawerHeight: Animated.Value;
  /** False while the drawer grows: the button fades out and can't be tapped. */
  visible: boolean;
  opacity: Animated.Value;
  onPress: () => void;
};

/**
 * Floating "reset zoom" button above the drawer's left edge. The fade runs on the
 * native driver on an inner view, because the outer view's position follows the
 * JS-driven drawer height and one view can't mix the two drivers.
 */
const ResetZoomButton: React.FC<Props> = ({ drawerHeight, visible, opacity, onPress }) => (
  <FloatAboveDrawer drawerHeight={drawerHeight} side="left" pointerEvents={visible ? 'box-none' : 'none'}>
    <Animated.View style={[styles.button, { opacity }]}>
      <IconButton name="reset" color={Theme.colors.darkBlue[900]} size={24} onPress={onPress} />
    </Animated.View>
  </FloatAboveDrawer>
);

const styles = StyleSheet.create({
  button: {
    backgroundColor: Theme.colors.white,
    borderRadius: 24,
    padding: 8,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
  },
});

export default ResetZoomButton;
