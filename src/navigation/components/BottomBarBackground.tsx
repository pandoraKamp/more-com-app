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
  const svg = useSVG(require('../../../assets/navigation/bottom-tab-background.svg'));

  if (svg) {
    const srcBg = rect(0, 0, svg.width(), svg.height());
    const dstBg = rect(0, 0, dimensions.width, 106);

    const src = rect(0, 0, svg.width(), svg.height());
    const dst = rect(0, 0, dimensions.width, 106);

    return (
      <Canvas style={{ flex: 1 }}>
        <Group transform={fitbox('none', srcBg, dstBg)}>
          <Path
            path="M211.5 53C229.173 53 243.5 38.6731 243.5 21C243.5 16.4406 246.779 12 251.339 12H398C402.418 12 406 15.5817 406 20V78C406 82.4183 402.418 86 398 86H24C19.5817 86 16 82.4183 16 78V20C16 15.5817 19.5817 12 24 12H171.661C176.221 12 179.5 16.4406 179.5 21C179.5 38.6731 193.827 53 211.5 53Z"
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
        <Group transform={fitbox('none', srcBg, dstBg)}>
          <Path
            path="M211.5 53C229.173 53 243.5 38.6731 243.5 21C243.5 16.4406 246.779 12 251.339 12H398C402.418 12 406 15.5817 406 20V78C406 82.4183 402.418 86 398 86H24C19.5817 86 16 82.4183 16 78V20C16 15.5817 19.5817 12 24 12H171.661C176.221 12 179.5 16.4406 179.5 21C179.5 38.6731 193.827 53 211.5 53Z"
            color="#fff"
            style="fill"
            fillType="evenOdd"
          >
            <Blur blur={4} />
            <RadialGradient c={vec(dstBg.width / 2, 0)} r={20} colors={['transparent', '#E9E8EC']} />
          </Path>
        </Group>
        <Group transform={fitbox('none', src, dst)}>
          <Path
            path="M211.5 53C229.173 53 243.5 38.6731 243.5 21C243.5 16.4406 246.779 12 251.339 12H398C402.418 12 406 15.5817 406 20V78C406 82.4183 402.418 86 398 86H24C19.5817 86 16 82.4183 16 78V20C16 15.5817 19.5817 12 24 12H171.661C176.221 12 179.5 16.4406 179.5 21C179.5 38.6731 193.827 53 211.5 53Z"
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
