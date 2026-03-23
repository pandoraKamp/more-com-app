import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SvgUri } from 'react-native-svg';

import { FERRY_LOGO_URL } from '../../constants/orders';

const CompanyLogo = ({ companyCode }: { companyCode: string }) => {
  const [hasError, setHasError] = useState(false);

  if (hasError || !companyCode) {
    return <View style={styles.smallImage} />;
  }

  return (
    <View style={styles.smallImage}>
      <SvgUri
        width={76}
        height={76}
        uri={`${FERRY_LOGO_URL}${companyCode}.svg`}
        onError={() => setHasError(true)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  smallImage: {
    height: 76,
    width: 76,
    borderRadius: 8,
    overflow: 'hidden',
  },
});

export default CompanyLogo;
