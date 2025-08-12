import React, { ReactNode, useState } from 'react';
import { LayoutAnimation, StyleSheet, Text, Pressable, View } from 'react-native';
import { useT } from '@transifex/react';

import { Theme } from '@theme';
import { MoreIcons } from '@components/icons';
import { IconButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import Divider from '@components/Divider';

type CookiesExpandableProps = {
  label: string;
  selected: boolean;
  disabled?: boolean;
  children?: ReactNode;
};

const CookiesExpandable = (props: CookiesExpandableProps) => {
  const t = useT();
  const { label, selected, children, disabled } = props;
  const [expanded, setExpanded] = useState(false);
  const [isCookieSelected, setCookieSelected] = useState(selected);

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  return (
    <View style={styles.container}>
      <Pressable onPress={toggleExpand}>
        <Spacer spacing={12} />
        <View style={styles.row}>
          <View style={styles.row}>
            <MoreIcons name={expanded ? 'chevron-up' : 'chevron-down'} size={24} color={Theme.colors.darkBlue[900]} />
            <Spacer spacing={4} horizontal />
            <Text style={styles.title}>{label}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.accept} numberOfLines={1}>
              {t('Accept')}
            </Text>
            <Spacer spacing={8} horizontal />
            <IconButton
              name={isCookieSelected ? 'checkbox-true' : 'checkbox-false'}
              size={16}
              disabled={disabled}
              onPress={disabled ? () => {} : () => setCookieSelected(!isCookieSelected)}
              color={isCookieSelected && !disabled ? Theme.colors.purple[600] : Theme.colors.grey[600]}
            />
          </View>
        </View>
      </Pressable>
      {expanded && (
        <React.Fragment key={label}>
          <Spacer spacing={12} />
          <View
            style={{
              borderWidth: 1,
              borderRadius: 8,
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderColor: Theme.colors.grey[500],
            }}
          >
            {children}
          </View>
          <Spacer spacing={12} />
          <Spacer spacing={8} />
          <Divider />
          <Spacer spacing={8} />
        </React.Fragment>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    lineHeight: 24,
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  accept: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
});

export default CookiesExpandable;
