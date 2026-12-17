import React from 'react';
import { Circle, Path } from 'react-native-svg';
import { Theme } from '@theme';

type Props = { cx: number; cy: number; r: number; colors: string[] };

const SplitCircle: React.FC<Props> = ({ cx, cy, r, colors }) => {
  if (colors.length === 0) return null;
  if (colors.length === 1) {
    return <Circle cx={cx} cy={cy} r={r} fill={colors[0]} stroke={Theme.colors.white} strokeWidth={1.5} />;
  }
  const sliceAngle = (2 * Math.PI) / colors.length;
  return (
    <>
      {colors.map((color, i) => {
        const startAngle = i * sliceAngle - Math.PI / 2;
        const endAngle = startAngle + sliceAngle;
        const x1 = cx + r * Math.cos(startAngle);
        const y1 = cy + r * Math.sin(startAngle);
        const x2 = cx + r * Math.cos(endAngle);
        const y2 = cy + r * Math.sin(endAngle);
        const largeArc = sliceAngle > Math.PI ? 1 : 0;
        return (
          <Path
            key={i}
            d={`M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`}
            fill={color}
          />
        );
      })}
      <Circle cx={cx} cy={cy} r={r} fill="none" stroke={Theme.colors.white} strokeWidth={1.5} />
    </>
  );
};

export default SplitCircle;
