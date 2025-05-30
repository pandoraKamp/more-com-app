/* eslint-disable react/react-in-jsx-scope */
import {
  Blur,
  Box,
  Canvas,
  Group,
  LinearGradient,
  Path,
  RadialGradient,
  fitbox,
  rect,
  rrect,
  vec,
} from '@shopify/react-native-skia';
import { Theme } from '@theme';
import { Platform, useWindowDimensions } from 'react-native';

export default function BottomBarBackground() {
  const dimensions = useWindowDimensions();
  const bottomTabHeight = Platform.OS === 'ios' ? 90 : 82; // Adjust height for iOS and Android

  const src = rect(0, 0, 390, 74);
  const dst = rect(0, 0, dimensions.width, bottomTabHeight);
  return (
    // eslint-disable-next-line react-native/no-inline-styles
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
            colors={['transparent', Theme.colors.darkBlue[50]]}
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
          <RadialGradient c={vec(dst.width / 2, 0)} r={0} colors={['transparent', Theme.colors.darkBlue[50]]} />
        </Path>
      </Group>
      <Group transform={[{ translateY: 6 }]}>
        <Path
          path="M53.5 41C71.1731 41 85.5 26.6731 85.5 9C85.5 4.4406 88.7794 0 93.3388 0H99C103.418 0 107 3.58172 107 8V74C107 78.4183 103.418 82 99 82H8C3.58172 82 0 78.4183 0 74V8C0 3.58172 3.58172 0 8 0H13.6612C18.2206 0 21.5 4.4406 21.5 9C21.5 26.6731 35.8269 41 53.5 41Z"
          color="#fff"
          style="fill"
          fillType="evenOdd"
          transform={[{ translateX: dimensions.width / 2 - 53.5 }]}
        />
      </Group>
      <Box box={rrect(rect(0, 0, dimensions.width / 2 - 35, bottomTabHeight), 8, 8)} color="#fff" transform={[{ translateY: 6 }]} />
      <Box
        box={rrect(rect(dimensions.width / 2 + 35, 0, dimensions.width / 2 - 35, bottomTabHeight), 8, 8)}
        color="#fff"
        transform={[{ translateY: 6 }]}
      />
    </Canvas>
  );
}
