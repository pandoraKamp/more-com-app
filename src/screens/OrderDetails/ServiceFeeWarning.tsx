import WhitePrimaryButton from '@components/buttons/WhitePrimaryButton';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';

const ServiceFeeWarning = () => {
  const t = useT();

  return (
    <View style={styles.container}>
      <View style={styles.warningContainer}>
        <MoreIcons name={'warning-sign'} color={Theme.colors.orange[500]} size={24} />
        <Spacer spacing={8} horizontal />
        <View style={{ flex: 1 }}>
          <Text style={styles.semiboldText}>{t('The payment of the service fee was not completed!')}</Text>
          <Spacer spacing={8} />
          <Text style={styles.normalText}>
            {t(
              'Although the ticket payment was successful, the payment of the service fee failed. Please complete the payment in order to download your ticket. ',
            )}
          </Text>
          <Spacer spacing={8} />
          <WhitePrimaryButton
            primaryLabel={t('Pay now')}
            onPress={() => {}}
            fitContent={true}
            containerStyle={{ alignSelf: 'flex-start' }}
          />
        </View>
      </View>
      <Spacer spacing={24} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
  },
  warningContainer: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.orange[50],
    borderWidth: 1,
    borderColor: Theme.colors.orange[500],
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: 12,
    borderRadius: 8,
  },
  semiboldText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  normalText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default ServiceFeeWarning;
