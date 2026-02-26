import React from 'react';
import { View, ViewProps } from 'react-native';

export const SafeView: React.FC<ViewProps> = ({ children, ...props }) => {
  return (
    <View
      {...props}
      // Prevent subview clipping optimization that causes IndexOutOfBounds
      // when views are removed/re-added during scrolling or animations
      removeClippedSubviews={false}
      // Ensure View stays in hierarchy even if it has no styling
      // Prevents view collapse that causes index shifts
      collapsable={false}
    >
      {children}
    </View>
  );
};

export default SafeView;
