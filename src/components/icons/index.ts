import { createIconSetFromIcoMoon } from 'react-native-vector-icons';
import moreIconConfig from './selection.json';
import { Platform } from 'react-native';

export const MoreIcons =
  Platform.OS === 'ios'
    ? createIconSetFromIcoMoon(moreIconConfig)
    : createIconSetFromIcoMoon(moreIconConfig, 'MoreIcons', 'MoreIcons.ttf');

MoreIcons.loadFont();
