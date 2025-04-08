import { useFocusEffect } from '@react-navigation/native';
import { ReactNode, useCallback } from 'react';
import { Platform } from 'react-native';
import { AvoidSoftInput } from 'react-native-avoid-softinput';
import KeyboardManager from 'react-native-keyboard-manager';

export default function KeyboardBehaviorWrapper({ children }: { children?: ReactNode }) {
  const onFocusEffect = useCallback(() => {
    if (Platform.OS !== 'ios') {
      AvoidSoftInput.setAdjustResize();
    } else {
      KeyboardManager.setEnable(true);
    }

    return () => {
      if (Platform.OS !== 'ios') {
        AvoidSoftInput.setDefaultAppSoftInputMode();
      } else {
        KeyboardManager.setEnable(false);
      }
    };
  }, []);

  useFocusEffect(onFocusEffect);

  return children;
}
