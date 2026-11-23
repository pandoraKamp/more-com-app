import type { ComponentType } from 'react';
import type { KeyboardAwareScrollViewProps } from 'react-native-keyboard-aware-scroll-view';

declare module 'react-native-keyboard-aware-scroll-view' {
  export function listenToKeyboardEvents<P extends object>(
    component: ComponentType<P>,
  ): ComponentType<P & KeyboardAwareScrollViewProps>;
}
