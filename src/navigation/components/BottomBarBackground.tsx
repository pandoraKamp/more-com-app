/* eslint-disable react/react-in-jsx-scope */
import {
  Blur,
  Canvas,
  Group,
  LinearGradient,
  Path,
  RadialGradient,
  fitbox,
  rect,
  vec,
} from '@shopify/react-native-skia';
import { useWindowDimensions } from 'react-native';

export default function BottomBarBackground() {
  const dimensions = useWindowDimensions();

  const src = rect(0, 0, 390, 74);
  const dst = rect(0, 0, dimensions.width, 82);

  return (
    <Canvas style={{ flex: 1 }}>
      <Group transform={fitbox('none', src, dst)}>
        <Path
          path="M195.5 41C213.173 41 227.5 26.6731 227.5 9V9C227.5 4.4406 230.779 0 235.339 0H382C386.418 0 390 3.58172 390 8V66C390 70.4183 386.418 74 382 74H8C3.58172 74 0 70.4183 0 66V8C0 3.58172 3.58172 0 8 0H155.661C160.221 0 163.5 4.4406 163.5 9V9C163.5 26.6731 177.827 41 195.5 41Z"
          color="#fff"
          style="fill"
          fillType="evenOdd"
        >
          <Blur blur={4} />
          <LinearGradient
            start={vec(dst.width, 0)}
            end={vec(dst.width, dimensions.height)}
            colors={['transparent', 'rgba(232, 232, 236, 0.5)']}
          />
        </Path>
      </Group>
      <Group transform={fitbox('none', src, dst)}>
        <Path
          path="M195.5 41C213.173 41 227.5 26.6731 227.5 9V9C227.5 4.4406 230.779 0 235.339 0H382C386.418 0 390 3.58172 390 8V66C390 70.4183 386.418 74 382 74H8C3.58172 74 0 70.4183 0 66V8C0 3.58172 3.58172 0 8 0H155.661C160.221 0 163.5 4.4406 163.5 9V9C163.5 26.6731 177.827 41 195.5 41Z"
          color="#fff"
          style="fill"
          fillType="evenOdd"
        >
          <Blur blur={4} />
          <RadialGradient c={vec(dst.width / 2, 0)} r={0} colors={['transparent', 'rgba(232, 232, 236, 0.5)']} />
        </Path>
      </Group>
      <Group transform={fitbox('fitWidth', src, dst)}>
        <Path
          path="M195.5 41C213.173 41 227.5 26.6731 227.5 9V9C227.5 4.4406 230.779 0 235.339 0H382C386.418 0 390 3.58172 390 8V66C390 70.4183 386.418 74 382 74H8C3.58172 74 0 70.4183 0 66V8C0 3.58172 3.58172 0 8 0H155.661C160.221 0 163.5 4.4406 163.5 9V9C163.5 26.6731 177.827 41 195.5 41Z"
          color="#fff"
          style="fill"
          fillType="evenOdd"
          transform={[{ translateY: 4 }]}
        />
      </Group>
    </Canvas>
  );
}
