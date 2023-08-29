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
  useSVG,
  vec,
} from '@shopify/react-native-skia';
import { useWindowDimensions } from 'react-native';

export default function BottomBarBackground() {
  const dimensions = useWindowDimensions();
  const svg = useSVG(require('../../../assets/navigation/bottom-nav.svg'));

  if (svg) {
    const srcBg = rect(0, 0, svg.width(), svg.height());
    const dstBg = rect(0, 0, dimensions.width, 106);

    const src = rect(0, 0, svg.width(), svg.height());
    const dst = rect(0, 0, dimensions.width, 106);

    return (
      <Canvas style={{ flex: 1 }}>
        <Group transform={fitbox('contain', srcBg, dstBg)}>
          <Path
            path="M195.5 41C213.173 41 227.5 26.6731 227.5 9V9C227.5 4.4406 230.779 0 235.339 0H382C386.418 0 390 3.58172 390 8V66C390 70.4183 386.418 74 382 74H8C3.58172 74 0 70.4183 0 66V8C0 3.58172 3.58172 0 8 0H155.661C160.221 0 163.5 4.4406 163.5 9V9C163.5 26.6731 177.827 41 195.5 41Z"
            color="#fff"
            style="fill"
            fillType="evenOdd"
          >
            <Blur blur={4} />
            <LinearGradient
              start={vec(dstBg.width, 0)}
              end={vec(dstBg.width, dimensions.height)}
              colors={['transparent', '#E9E8EC']}
            />
          </Path>
        </Group>
        <Group transform={fitbox('contain', srcBg, dstBg)}>
          <Path
            path="M195.5 41C213.173 41 227.5 26.6731 227.5 9V9C227.5 4.4406 230.779 0 235.339 0H382C386.418 0 390 3.58172 390 8V66C390 70.4183 386.418 74 382 74H8C3.58172 74 0 70.4183 0 66V8C0 3.58172 3.58172 0 8 0H155.661C160.221 0 163.5 4.4406 163.5 9V9C163.5 26.6731 177.827 41 195.5 41Z"
            color="#fff"
            style="fill"
            fillType="evenOdd"
          >
            <Blur blur={4} />
            <RadialGradient c={vec(dstBg.width / 2, 0)} r={20} colors={['transparent', '#E9E8EC']} />
          </Path>
        </Group>
        <Group transform={fitbox('contain', src, dst)}>
          <Path
            path="M195.5 41C213.173 41 227.5 26.6731 227.5 9V9C227.5 4.4406 230.779 0 235.339 0H382C386.418 0 390 3.58172 390 8V66C390 70.4183 386.418 74 382 74H8C3.58172 74 0 70.4183 0 66V8C0 3.58172 3.58172 0 8 0H155.661C160.221 0 163.5 4.4406 163.5 9V9C163.5 26.6731 177.827 41 195.5 41Z"
            color="#fff"
            style="fill"
            fillType="evenOdd"
          />
        </Group>
      </Canvas>
    );
  }

  return null;
}
