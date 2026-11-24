import React from 'react';
import Svg, { Path } from 'react-native-svg';

type SendTicketsIconProps = {
  color: string;
  size?: number;
};

// Paper-plane glyph from the Figma "Manage your order" menu (node 9127:16899): a 14x14 path centred in a 24x24 frame.
const SendTicketsIcon = ({ color, size = 24 }: SendTicketsIconProps) => (
  <Svg width={size} height={size} viewBox="-5 -5 24 24" fill="none">
    <Path
      fillRule="evenodd"
      clipRule="evenodd"
      fill={color}
      d="M13.9628 0.88086C14.0468 0.640786 13.9859 0.373803 13.8061 0.193947C13.6262 0.0140913 13.3592 -0.0468362 13.1191 0.0371922L0.665104 4.39611C-0.1839 4.69327 -0.232132 5.87577 0.589835 6.24106L5.55306 8.44695L7.75896 13.4102C8.12425 14.2321 9.30678 14.1839 9.60394 13.3349L13.9628 0.88086ZM5.90804 7.15563L1.89071 5.37012L12.2587 1.74135L8.6299 12.1093L6.84439 8.09199L9.17131 5.76507C9.42987 5.50651 9.42987 5.08728 9.17131 4.8287C8.91276 4.57014 8.49351 4.57014 8.23495 4.8287L5.90804 7.15563Z"
    />
  </Svg>
);

export default SendTicketsIcon;
