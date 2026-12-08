import { useCallback, useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import RenderHTML, {
  RenderHTMLProps,
  defaultHTMLElementModels,
  HTMLContentModel,
  isDomElement,
} from 'react-native-render-html';
import type { DomVisitorCallbacks, Element, MixedStyleDeclaration } from 'react-native-render-html';

import { Theme } from '@theme';

const customHTMLElementModels = {
  p: defaultHTMLElementModels.p.extend({ contentModel: HTMLContentModel.block }),
};

/**
 * Bold text uses the Semibold face with an explicit 600 weight. The user-agent "bold" (700) sits
 * between Semibold (600) and Extrabold (800), so iOS could pick either.
 */
const semibold: MixedStyleDeclaration = { fontFamily: Theme.fonts.fontFamily.semibold, fontWeight: '600' };

const TABLE_TAGS = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th']);
const CELL_TAGS = new Set(['td', 'th']);
// Inline sizes/borders from the CMS editor: fixed px sizes clip wrapped text and per-cell borders double up
const TABLE_INLINE_STYLE_TO_DROP = /^\s*(width|height|min-width|min-height|border[\w-]*)\s*:/i;

/**
 * Normalizes CMS tables so the layout comes from `tagsStyles` (full-width table, equal columns,
 * single hairline grid): drops inline sizes/borders and the paragraph margins inside cells.
 */
const normalizeTableElement = (element: Element) => {
  if (TABLE_TAGS.has(element.name)) {
    const style = element.attribs.style
      ?.split(';')
      .filter((declaration) => declaration.trim() && !TABLE_INLINE_STYLE_TO_DROP.test(declaration))
      .join(';');
    if (style) element.attribs.style = style;
    else delete element.attribs.style;
    return;
  }
  const parent = element.parent;
  if (element.name === 'p' && parent && isDomElement(parent) && CELL_TAGS.has(parent.name)) {
    element.attribs.style = `${element.attribs.style ? `${element.attribs.style};` : ''}margin:0`;
  }
};

const tableBorder = { borderColor: Theme.colors.grey[600], borderStyle: 'solid' } as const;

// RenderHTML rebuilds its render engine (and renderer registry) whenever any of these change by
// reference, so they're module constants / memoized below instead of inline objects.
// Inline font-weight would bypass the Semibold mapping (see `semibold`)
const IGNORED_STYLES: RenderHTMLProps['ignoredStyles'] = ['fontWeight'];
const SYSTEM_FONTS = [Theme.fonts.fontFamily.normal, Theme.fonts.fontFamily.semibold];
const BASE_STYLE: MixedStyleDeclaration = {
  color: Theme.colors.darkBlue[900],
  fontFamily: Theme.fonts.fontFamily.normal,
  fontSize: Theme.fonts.fontSize.body2,
};
const TAGS_STYLES: NonNullable<RenderHTMLProps['tagsStyles']> = {
  p: { marginTop: 0, marginBottom: 12 },
  body: { margin: 0, padding: 0 },
  hr: { backgroundColor: Theme.colors.grey[600], height: 0.5, marginVertical: 24 },
  b: semibold,
  strong: semibold,
  h1: semibold,
  h2: semibold,
  h3: semibold,
  h4: semibold,
  h5: semibold,
  h6: semibold,
  // Outer top/left edges here + right/bottom on every cell = one hairline grid
  table: { ...tableBorder, borderTopWidth: 1, borderLeftWidth: 1, marginBottom: 12 },
  td: { ...tableBorder, borderRightWidth: 1, borderBottomWidth: 1, padding: 8 },
  th: { ...tableBorder, ...semibold, borderRightWidth: 1, borderBottomWidth: 1, padding: 8 },
};

type HTMLTextProps = {
  html: string;
  /** Pass a stable object (module constant / useMemo): a new one each render rebuilds the engine. */
  baseStyle?: RenderHTMLProps['baseStyle'];
  /** Pass a stable object (module constant / useMemo): a new one each render rebuilds the engine. */
  tagsStyles?: RenderHTMLProps['tagsStyles'];
  /** Hooks to adjust the parsed DOM before rendering. */
  domVisitors?: RenderHTMLProps['domVisitors'];
  /** Props passed to every rendered <Text> (e.g. onTextLayout to measure lines). */
  defaultTextProps?: RenderHTMLProps['defaultTextProps'];
};

const HTMLText = ({ html, baseStyle, tagsStyles, domVisitors, defaultTextProps }: HTMLTextProps) => {
  const { width } = useWindowDimensions();
  const visitors = useMemo<DomVisitorCallbacks>(
    () => ({
      ...domVisitors,
      onElement: (element) => {
        normalizeTableElement(element);
        domVisitors?.onElement?.(element);
      },
    }),
    [domVisitors],
  );
  const mergedBaseStyle = useMemo(() => (baseStyle ? { ...BASE_STYLE, ...baseStyle } : BASE_STYLE), [baseStyle]);
  const mergedTagsStyles = useMemo(() => (tagsStyles ? { ...TAGS_STYLES, ...tagsStyles } : TAGS_STYLES), [tagsStyles]);
  // Real available width, so images scale down to fit the container (e.g. a padded/bordered box).
  // Until the first layout: screen width minus the page gutters.
  const [measuredWidth, setMeasuredWidth] = useState<number | null>(null);
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const layoutWidth = e.nativeEvent.layout.width;
    setMeasuredWidth((prev) => (prev === layoutWidth ? prev : layoutWidth));
  }, []);

  return (
    <View onLayout={onLayout}>
      <RenderHTML
        contentWidth={measuredWidth ?? width - 32}
        enableExperimentalMarginCollapsing
        source={{ html }}
        domVisitors={visitors}
        defaultTextProps={defaultTextProps}
        customHTMLElementModels={customHTMLElementModels}
        // React 19 ignores RenderHTML's defaultProps, which is where these are turned on. Without
        // them inline `style` attributes (e.g. font-size) and tag defaults (h1-h6 sizes, bold) are dropped.
        enableCSSInlineProcessing
        enableUserAgentStyles
        ignoredStyles={IGNORED_STYLES}
        baseStyle={mergedBaseStyle}
        tagsStyles={mergedTagsStyles}
        systemFonts={SYSTEM_FONTS}
      />
    </View>
  );
};

export default HTMLText;
