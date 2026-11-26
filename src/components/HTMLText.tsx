import { useWindowDimensions } from 'react-native';
import RenderHTML, {
  RenderHTMLProps,
  defaultHTMLElementModels,
  HTMLContentModel,
} from 'react-native-render-html';

import { Theme } from '@theme';

const customHTMLElementModels = {
  p: defaultHTMLElementModels.p.extend({ contentModel: HTMLContentModel.block }),
};

type HTMLTextProps = {
  html: string;
  baseStyle?: RenderHTMLProps['baseStyle'];
  tagsStyles?: RenderHTMLProps['tagsStyles'];
  /** Hooks to adjust the parsed DOM before rendering. */
  domVisitors?: RenderHTMLProps['domVisitors'];
  /** Props passed to every rendered <Text> (e.g. onTextLayout to measure lines). */
  defaultTextProps?: RenderHTMLProps['defaultTextProps'];
};

const HTMLText = ({ html, baseStyle, tagsStyles, domVisitors, defaultTextProps }: HTMLTextProps) => {
  const { width } = useWindowDimensions();

  return (
    <RenderHTML
      contentWidth={width - 32}
      enableExperimentalMarginCollapsing
      source={{ html }}
      domVisitors={domVisitors}
      defaultTextProps={defaultTextProps}
      customHTMLElementModels={customHTMLElementModels}
      baseStyle={{
        color: Theme.colors.darkBlue[900],
        fontFamily: Theme.fonts.fontFamily.normal,
        fontSize: Theme.fonts.fontSize.body2,
        ...baseStyle,
      }}
      tagsStyles={{
        p: { marginTop: 0, marginBottom: 12 },
        body: { margin: 0, padding: 0 },
        hr: { backgroundColor: Theme.colors.grey[600], height: 0.5, marginVertical: 24 },
        ...tagsStyles,
      }}
      systemFonts={[Theme.fonts.fontFamily.normal, Theme.fonts.fontFamily.semibold]}
    />
  );
};

export default HTMLText;
