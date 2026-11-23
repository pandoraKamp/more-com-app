// react-native-svg-transformer (metro.config.js) turns each imported .svg into a react-native-svg component.
declare module '*.svg' {
  import type { FC } from 'react';
  import type { SvgProps } from 'react-native-svg';

  const content: FC<SvgProps>;
  export default content;
}
