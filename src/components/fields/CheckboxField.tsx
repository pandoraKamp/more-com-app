import React from 'react';
import { Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import RenderHTML from 'react-native-render-html';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

export interface CheckboxFieldProps {
  content: string;
  value: boolean;
  required?: boolean;
  helperText?: string;
  onChange: (value: boolean) => void;
}

const CheckboxField: React.FC<CheckboxFieldProps> = ({ content, helperText, value, onChange, required }) => {
  const { width: contentWidth } = useWindowDimensions();

  return (
    <Pressable
      style={[styles.checkboxRow, helperText ? {} : { alignItems: 'center' }]}
      onPress={() => onChange(!value)}
    >
      <MoreIcons
        name={helperText ? 'checkbox-light' : value ? 'checkbox-true' : 'checkbox-false'}
        size={18}
        color={helperText ? Theme.colors.red[500] : value ? Theme.colors.purple[500] : Theme.colors.grey[600]}
      />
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
        {helperText ? (
          <View>
            <Spacer spacing={4} />
            <Text style={styles.helper}>{helperText}</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  checkboxRow: {
    flexDirection: 'row',
  },
  labelContainer: {
    flex: 1,
  },
  helper: {
    color: Theme.colors.red[500],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.overline,
  },
});

export default CheckboxField;
