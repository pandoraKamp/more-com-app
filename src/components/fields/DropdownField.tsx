import { useEffect, useRef, useState } from 'react';
import { Animated, Keyboard, Modal, Pressable, StyleSheet, Text, TouchableWithoutFeedback, View } from 'react-native';

import { Theme } from '@theme';
import Spacer from '@components/Spacer';

export interface DropdownFieldProps {
  children: (isExpanded: boolean, chevronRotation: Animated.AnimatedInterpolation<string>) => React.ReactNode;
  expandedComponent?: (close: () => void) => React.ReactNode;
  expandedWidth?: number;
  expandedHeight?: number;
  onDropdownOpen?: (dropdownBottomY: number) => void;
  onExpandedChange?: (isExpanded: boolean) => void;
  editable?: boolean;
  helperText?: string;
}

const DropdownField = ({
  children,
  expandedComponent,
  expandedWidth = 170,
  expandedHeight = 290,
  onDropdownOpen,
  onExpandedChange,
  editable = true,
  helperText,
}: DropdownFieldProps) => {
  const [isExpanded, setExpanded] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const buttonRef = useRef<View>(null);
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const styles = createStyles(helperText);

  const rotateInterpolation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const animateOpen = (duration: number) =>
    Animated.timing(rotateAnim, { toValue: 1, duration, useNativeDriver: true }).start();

  const animateClose = () => Animated.timing(rotateAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start();

  const handlePress = () => {
    if (!editable) return;
    Keyboard.dismiss();
    buttonRef.current?.measureInWindow((x, y, _w, h) => {
      const dropdownBottom = y + h + 4 + expandedHeight;
      if (onDropdownOpen) {
        animateOpen(350);
        onDropdownOpen(dropdownBottom);
        setTimeout(() => {
          buttonRef.current?.measureInWindow((x2, y2, _w2, h2) => {
            setPosition({ x: x2, y: y2 + h2 + 4 });
            setExpanded(true);
            onExpandedChange?.(true);
          });
        }, 350);
      } else {
        animateOpen(200);
        setPosition({ x, y: y + h + 4 });
        setExpanded(true);
        onExpandedChange?.(true);
      }
    });
  };

  const handleClose = () => {
    animateClose();
    setExpanded(false);
    onExpandedChange?.(false);
  };

  useEffect(() => {
    if (!editable && isExpanded) handleClose();
  }, [editable]);

  return (
    <>
      <View ref={buttonRef} collapsable={false}>
        <Pressable style={[styles.inputContainer, !editable && styles.disabledInput]} onPress={handlePress}>
          {children(isExpanded, rotateInterpolation)}
        </Pressable>
        {helperText && editable ? (
          <View>
            <Spacer spacing={4} />
            <Text style={styles.helper}>{helperText}</Text>
          </View>
        ) : null}
      </View>

      <Modal visible={isExpanded} transparent animationType="none" onRequestClose={handleClose}>
        <TouchableWithoutFeedback onPress={handleClose}>
          <View style={{ flex: 1 }}>
            <TouchableWithoutFeedback>
              <View
                style={[
                  styles.expandedContainer,
                  { top: position.y, left: position.x, width: expandedWidth, height: expandedHeight },
                ]}
              >
                {expandedComponent?.(handleClose)}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </>
  );
};

const createStyles = (helperText?: string) =>
  StyleSheet.create({
    inputContainer: {
      height: 48,
      borderWidth: 1,
      borderColor: helperText ? Theme.colors.red[500] : Theme.colors.darkBlue[300],
      borderRadius: 8,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      backgroundColor: Theme.colors.white,
    },
    disabledInput: {
      backgroundColor: Theme.colors.grey[200],
      borderColor: Theme.colors.grey[600],
    },
    expandedContainer: {
      position: 'absolute',
      padding: 12,
      borderWidth: 1,
      borderColor: Theme.colors.darkBlue[300],
      borderRadius: 8,
      backgroundColor: Theme.colors.white,
    },
    helper: {
      color: Theme.colors.red[500],
      fontFamily: Theme.fonts.fontFamily.normal,
      fontSize: Theme.fonts.fontSize.overline,
    },
  });

export default DropdownField;
