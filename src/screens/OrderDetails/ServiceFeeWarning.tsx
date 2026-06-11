import { useState } from 'react';
import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useAuthStore, useOrdersStore, useUserStore } from '@store';
import { getServiceFeePaymentUrl } from '@utils/orderDetailsHelpers';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import WhitePrimaryButton from '@components/buttons/WhitePrimaryButton';

import { Theme } from '@theme';
import { COMMON_ROUTES, TAB_ROUTES } from '../../constants/routes';

const ServiceFeeWarning = () => {
  const t = useT();
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const setCurrentUrl = useUserStore()?.setCurrentUrl;
  const orderPayment = useOrdersStore()?.orderPayment;
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const handlePayServiceFee = async () => {
    const ticketContentId = orderPayment?.id || '';
    const paymentUrl = getServiceFeePaymentUrl(ticketContentId);
    setCurrentUrl(paymentUrl);
    if (isAuthenticated) {
      navigation.push(COMMON_ROUTES.EVENT_DETAILS);
    } else {
      navigation.navigate(TAB_ROUTES.HOME_STACK, {
        screen: COMMON_ROUTES.EVENT_DETAILS,
        params: {
          url: paymentUrl,
          returnTo: 'OrdersStack',
        },
      });
    }
  };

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
            onPress={handlePayServiceFee}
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
    paddingTop: 8,
    paddingBottom: 12,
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
