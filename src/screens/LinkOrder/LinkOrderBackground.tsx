import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

// Static copy of the Figma vending-flow background (frame "1", node 7729:55683). The viewBox is the part of the
// 414x896 artwork that the 390x844 Figma frame shows, so `slice` crops it the same way on every screen size.
const LinkOrderBackground = () => (
  <Svg style={StyleSheet.absoluteFill} viewBox="12 0 390 844" preserveAspectRatio="xMidYMin slice">
    <Defs>
      <RadialGradient
        id="linkOrderPurple"
        cx="0"
        cy="0"
        r="1"
        gradientUnits="userSpaceOnUse"
        gradientTransform="matrix(-713.891 -556.59 -626.242 803.338 502.134 -514.071)"
      >
        <Stop offset="0.25" stopColor="#703EFF" />
        <Stop offset="0.5" stopColor="#703EFF" stopOpacity="0.8" />
        <Stop offset="0.68" stopColor="#703EFF" stopOpacity="0.4" />
        <Stop offset="0.88" stopColor="#FE9EA1" stopOpacity="0" />
      </RadialGradient>
      <RadialGradient
        id="linkOrderLime"
        cx="0"
        cy="0"
        r="1"
        gradientUnits="userSpaceOnUse"
        gradientTransform="matrix(-506.88 -395.192 -444.647 570.389 -360.979 154.059)"
      >
        <Stop offset="0.25" stopColor="#DAFF33" />
        <Stop offset="0.5" stopColor="#DAFF33" stopOpacity="0.8" />
        <Stop offset="0.68" stopColor="#DAFF33" stopOpacity="0.4" />
        <Stop offset="0.88" stopColor="#DAFF33" stopOpacity="0" />
      </RadialGradient>
    </Defs>
    <Rect width="414" height="896" fill="white" />
    <Path
      d="M-287.509 -973.172C-447.083 -758.596 -482.942 -479.46 -435.734 -221.935C-391.995 16.6699 -241.859 212.879 -45.2701 348.289C139.632 475.65 367.319 530.301 592.268 486.15C806.44 444.113 963.281 282.05 1115.26 120.509C1291.66 -66.98 1504.77 -247.65 1521.49 -501.524C1540.44 -789.263 1430.59 -1087.69 1205.97 -1256.79C983.723 -1424.1 679.052 -1398.77 400.039 -1345.78C136.575 -1295.75 -124.794 -1191.97 -287.509 -973.172Z"
      fill="url(#linkOrderPurple)"
      fillRule="evenodd"
      clipRule="evenodd"
    />
    <Path
      d="M-921.644 -171.914C-1034.94 -19.5597 -1060.41 178.633 -1026.89 361.482C-995.832 530.897 -889.231 670.211 -749.648 766.355C-618.363 856.784 -456.701 895.587 -296.982 864.239C-144.914 834.392 -33.5531 719.324 74.3576 604.625C199.601 471.504 350.919 343.224 362.79 162.967C376.245 -41.3341 298.249 -253.221 138.76 -373.288C-19.0392 -492.084 -235.363 -474.098 -433.469 -436.477C-620.534 -400.953 -806.113 -327.266 -921.644 -171.914Z"
      fill="url(#linkOrderLime)"
      fillRule="evenodd"
      clipRule="evenodd"
    />
  </Svg>
);

export default LinkOrderBackground;
