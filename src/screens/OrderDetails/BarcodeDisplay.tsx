import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import FastImage from 'react-native-fast-image';

interface BarcodeDisplayProps {
  value: string;
  format?: never[] | 'qrcode' | 'barcode';
  showValue?: boolean;
  width?: number;
  height?: number;
}

const BarcodeDisplay: React.FC<BarcodeDisplayProps> = ({
  value,
  format,
  showValue = true,
  width = 88,
  height = 86,
}) => {
  if (!value || value.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <FastImage
        source={{
          uri: `https://travel.viva.gr/cmstemplates/vivatravelaspx/data/common/barcode.ashx?code=${value}&type=${format}&width=${width}&height=${height}&hideText=true&linewidth=4`,
          priority: FastImage.priority.high,
        }}
        style={{ width, height }}
        resizeMode={FastImage.resizeMode.contain}
      />
      {showValue && (
        <>
          <Spacer spacing={8} />
          <Text style={styles.barcodeText}>{value}</Text>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  barcodeText: {
    marginTop: 8,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
    lineHeight: 16,
    top: -10,
  },
});

export default BarcodeDisplay;
