import React from 'react';
import { Linking, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import RenderHTML from 'react-native-render-html';

import { IconButton } from '@components/buttons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

export interface CheckboxFieldProps {
  content: string;
  value: boolean;
  required?: boolean;
  onChange: (value: boolean) => void;
}

const CheckboxField: React.FC<CheckboxFieldProps> = ({ content, value, onChange, required }) => {
  const { width: contentWidth } = useWindowDimensions();

  return (
    <View style={styles.checkboxRow}>
      <IconButton
        onPress={() => onChange(!value)}
        name={value ? 'checkbox-true' : 'checkbox-false'}
        size={20}
        color={value ? Theme.colors.purple[500] : Theme.colors.grey[600]}
      />
      <Spacer spacing={8} horizontal />
      <RenderHTML
        contentWidth={contentWidth}
        source={{ html: content }}
        baseStyle={{
          color: Theme.colors.darkBlue[900],
          fontFamily: Theme.fonts.fontFamily.normal,
          fontSize: Theme.fonts.fontSize.body2,
        }}
        tagsStyles={{
          p: { margin: 0, padding: 0 },
          body: { margin: 0, padding: 0 },
          a: { color: Theme.colors.purple[500] },
        }}
        renderersProps={{
          a: {
            onPress: (_: unknown, href: string, htmlAttribs: Record<string, string>) =>
              Linking.openURL(htmlAttribs?.href ?? href),
          },
        }}
        systemFonts={[Theme.fonts.fontFamily.normal, Theme.fonts.fontFamily.semibold]}
      />
      {required && <Text style={styles.required}>*</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
  },
  required: {
    color: Theme.colors.red[500],
  },
});

export default CheckboxField;
