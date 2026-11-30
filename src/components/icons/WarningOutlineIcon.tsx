import React from 'react';
import Svg, { Path } from 'react-native-svg';

import { Theme } from '@theme';

const STROKE = {
  stroke: Theme.colors.orange[500],
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

// Outline warning triangle of the prototype's notices (`ICONS.warnOutline` in docs/design/prototype.html), 40x40.
const WarningOutlineIcon = () => (
  <Svg width={40} height={40} viewBox="0 0 40 40" fill="none">
    <Path
      {...STROKE}
      d="M8.04595 28.2829L17.9447 9.56995C18.1424 9.19625 18.4382 8.88353 18.8004 8.66541C19.1626 8.44729 19.5774 8.33203 20.0002 8.33203C20.423 8.33203 20.8377 8.44729 21.1999 8.66541C21.5621 8.88353 21.858 9.19625 22.0557 9.56995L31.9544 28.2829C32.1402 28.6361 32.2314 29.0313 32.219 29.4302C32.2066 29.829 32.0911 30.2178 31.8838 30.5588C31.6764 30.8997 31.3843 31.1811 31.0359 31.3756C30.6874 31.5701 30.2946 31.6709 29.8955 31.6684H10.1004C9.70171 31.6702 9.30939 31.5687 8.96157 31.3739C8.61374 31.1792 8.32224 30.8977 8.11543 30.5569C7.90862 30.216 7.79353 29.8275 7.78135 29.429C7.76918 29.0306 7.86033 28.6357 8.04595 28.2829Z"
    />
    <Path {...STROKE} d="M19.998 16.1133V22.7798" />
    <Path
      fill={Theme.colors.orange[500]}
      stroke={Theme.colors.orange[500]}
      d="M19.998 25.5C20.6422 25.5002 21.1641 26.0228 21.1641 26.667C21.1639 27.311 20.6421 27.8328 19.998 27.833C19.3539 27.833 18.8312 27.3111 18.8311 26.667C18.8311 26.0227 19.3537 25.5 19.998 25.5Z"
    />
  </Svg>
);

export default WarningOutlineIcon;
