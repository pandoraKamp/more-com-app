import React from 'react';
import { Linking, View, StyleSheet, Text, useWindowDimensions } from 'react-native';
import RenderHTML from 'react-native-render-html';

import Spacer from '@components/Spacer';
import { IconButton } from '@components/buttons';

import { Theme } from '@theme';

export interface CheckboxFieldProps {
  content: string;
  value: boolean;
  required?: boolean;
  helperText?: string;
  onChange: (value: boolean) => void;
}

const LINE_HEIGHT = 20;

const CheckboxField: React.FC<CheckboxFieldProps> = ({ content, helperText, value, onChange, required }) => {
  const { width: contentWidth } = useWindowDimensions();

  return (
    <View>
      <View style={styles.checkboxRow}>
        <View style={styles.iconWrapper}>
          <IconButton
            onPress={() => onChange(!value)}
            name={value ? 'checkbox-true' : helperText ? 'checkbox-light' : 'checkbox-false'}
            size={18}
            color={value ? Theme.colors.purple[500] : helperText ? Theme.colors.red[500] : Theme.colors.grey[600]}
          />
        </View>
        <Spacer spacing={8} horizontal />
        <View style={styles.labelContainer}>
          <RenderHTML
            contentWidth={contentWidth}
            source={{
              html: required
                ? content
                  ? content.replace(/(<\/\w+>)\s*$/, `<span>*</span>$1`)
                  : '<span>*</span>'
                : content,
            }}
            baseStyle={{
              color: Theme.colors.darkBlue[900],
              fontFamily: Theme.fonts.fontFamily.normal,
              fontSize: Theme.fonts.fontSize.caption,
              lineHeight: LINE_HEIGHT,
            }}
            tagsStyles={{
              p: { margin: 0, padding: 0 },
              body: { margin: 0, padding: 0 },
              a: { color: Theme.colors.purple[500] },
              span: { color: Theme.colors.red[500] },
            }}
            renderersProps={{
              a: {
                onPress: (_: unknown, href: string, htmlAttribs: Record<string, string>) =>
                  Linking.openURL(htmlAttribs?.href ?? href),
              },
            }}
            systemFonts={[Theme.fonts.fontFamily.normal, Theme.fonts.fontFamily.semibold]}
          />
        </View>
      </View>
      {!value && helperText ? (
        <>
          <Spacer spacing={4} />
          <Text style={styles.helper}>{helperText}</Text>
        </>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconWrapper: {
    height: LINE_HEIGHT,
    justifyContent: 'center',
  },
  labelContainer: {
    flex: 1,
  },
  helper: {
    color: Theme.colors.red[500],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.overline,
    paddingLeft: 28,
  },
});

export default CheckboxField;
