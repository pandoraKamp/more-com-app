import React, { ReactNode } from 'react';
import { View, Text, Image, StyleSheet, ImageSourcePropType, Platform } from 'react-native';

import Spacer from '@components/Spacer';
import { Theme } from '@theme';

type ActionSheetContentProps = {
  title: string;
  titleAlign?: 'left' | 'center';
  /** Local image asset shown above title (centered variant) */
  image?: ImageSourcePropType;
  imageSize?: number;
  /** React element shown above title instead of image (centered variant) */
  icon?: ReactNode;
  children?: ReactNode;
};

const ActionSheetContent = ({
  title,
  titleAlign = 'left',
  image,
  imageSize = 84,
  icon,
  children,
}: ActionSheetContentProps) => {
  const isCentered = titleAlign === 'center';
  const hasTopElement = isCentered && (image || icon);

  return (
    <View style={[styles.container, isCentered && styles.containerCentered]}>
      {hasTopElement ? (
        <>
          {icon ?? <Image source={image!} resizeMode="contain" style={{ width: imageSize, height: imageSize }} />}
          <Spacer spacing={8} />
        </>
      ) : null}
      <Text style={[styles.title, isCentered && styles.titleCenter]}>{title}</Text>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: Platform.OS === 'ios' ? 48 : 32,
    alignItems: 'flex-start',
  },
  containerCentered: {
    alignItems: 'center',
  },
  title: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  titleCenter: {
    textAlign: 'center',
  },
});

export default ActionSheetContent;
