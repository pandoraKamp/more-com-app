import React, { useMemo } from 'react';
import { Image, ImageSourcePropType, StyleSheet, Text, useColorScheme, View, Pressable } from 'react-native';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import AnimatedSpinner from '@components/spinners/AnimatedSpinner';

type Props = {
  label: string;
  outline?: boolean;
  isDisabled?: boolean;
  isLoading?: boolean;
  fitContent?: boolean;
  icon?: string;
  image?: ImageSourcePropType;
  onPress: () => void;
};

const SecondaryButton = (props: Props) => {
  const {
    outline = false,
    label,
    isDisabled = false,
    isLoading = false,
    fitContent = false,
    icon,
    image,
    onPress,
  } = props;
  const t = useT();
  const mode = useColorScheme();
  const styles = useMemo(() => createStyles(isDisabled || isLoading), [isDisabled, isLoading]);
  const buttonStyle = fitContent ? styles.containerFitContent : styles.container;

  return (
    <Pressable style={buttonStyle} disabled={isDisabled || isLoading} onPress={onPress}>
      {({ pressed }) => (
        <View
          style={[
            styles.innerContainer,
            outline && {
              borderWidth: 1,
              borderColor:
                isDisabled || isLoading
                  ? Theme.colors.darkBlue[50]
                  : pressed
                  ? Theme.colors.purple[900]
                  : Theme.colors.purple[500],
            },
          ]}
        >
          {image != null ? (
            <>
              <Image source={image} style={styles.image} />
              <Spacer spacing={8} horizontal />
            </>
          ) : null}
          <Text style={[styles.label, pressed && styles.labelPressed]} numberOfLines={1}>
            {t(label)}
          </Text>
          {icon && icon !== '' ? (
            <>
              <Spacer spacing={2} horizontal />
              <MoreIcons
                name={icon}
                size={20}
                color={isDisabled || isLoading ? Theme.colors.darkBlue[200] : Theme.colors.purple[500]}
              />
            </>
          ) : null}
          {isLoading ? (
            <View style={{ height: 18 }}>
              <Spacer spacing={8} horizontal />
              <AnimatedSpinner />
            </View>
          ) : null}
        </View>
      )}
    </Pressable>
  );
};

const createStyles = (isDisabled: boolean) =>
  StyleSheet.create({
    container: {
      width: '100%',
    },
    containerFitContent: {
      alignSelf: 'center',
    },
    innerContainer: {
      height: 48,
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: 24,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'transparent',
      flexDirection: 'row',
    },
    label: {
      color: isDisabled ? Theme.colors.darkBlue[200] : Theme.colors.purple[500],
      fontSize: Theme.fonts.fontSize.body2,
      fontFamily: Theme.fonts.fontFamily.semibold,
      includeFontPadding: false,
      textAlignVertical: 'center',
    },
    labelPressed: {
      color: Theme.colors.purple[900],
    },
    image: { height: 24, width: 24 },
  });

export default SecondaryButton;
