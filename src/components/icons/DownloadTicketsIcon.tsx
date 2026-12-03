import React from 'react';
import Svg, { Path } from 'react-native-svg';

type DownloadTicketsIconProps = {
  color: string;
  size?: number;
};

// Download glyph from the Send Tickets & Holder Details prototype (ICONS.download): a stroked tray and arrowhead with a
// filled shaft, drawn in a 24x24 frame.
const DownloadTicketsIcon = ({ color, size = 24 }: DownloadTicketsIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M6 14.7V17.1C6 17.4182 6.12643 17.7234 6.35147 17.9485C6.57652 18.1735 6.88174 18.3 7.2 18.3H16.8C17.1183 18.3 17.4235 18.1735 17.6485 17.9485C17.8736 17.7234 18 17.4182 18 17.1V14.7"
      stroke={color}
      strokeWidth={1.2}
      strokeMiterlimit={10}
      strokeLinecap="round"
    />
    <Path
      d="M12.6 5.69995C12.6 5.36858 12.3314 5.09995 12 5.09995C11.6686 5.09995 11.4 5.36858 11.4 5.69995H12.6ZM11.4 5.69995V14.7H12.6V5.69995H11.4Z"
      fill={color}
    />
    <Path d="M9 11.7L12 14.7L15 11.7" stroke={color} strokeWidth={1.2} strokeMiterlimit={10} strokeLinecap="round" />
  </Svg>
);

export default DownloadTicketsIcon;
