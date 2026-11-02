import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import LottieView from 'lottie-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';
import LinkOrderTile from './LinkOrderTile';

import { Theme } from '@theme';
import type { LinkOrderSummary } from './useLinkOrder';

const gradient = require('../../../assets/animations/in_app_gradient.json');
const ordersImage = require('../../../assets/images/orders_3d.png');
const paymentImage = require('../../../assets/images/payment_3d.png');

type LinkOrderContentProps = {
  summary?: LinkOrderSummary;
  isLinked: boolean;
  isLinking: boolean;
  onConfirm: () => void;
  onNotMine: () => void;
  onDone: () => void;
};

const LinkOrderContent = (props: LinkOrderContentProps) => {
  const { summary, isLinked, isLinking, onConfirm, onNotMine, onDone } = props;
  const t = useT();
  const { top, bottom } = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: top, paddingBottom: bottom }]}>
      <LottieView
        source={gradient}
        autoPlay
        loop
        renderMode="SOFTWARE"
        style={[StyleSheet.absoluteFillObject, { transform: [{ scale: 1.2 }] }]}
      />
      <Image source={isLinked ? paymentImage : ordersImage} style={styles.image} resizeMode="contain" />
      <Spacer spacing={8} />
      <Text style={styles.title}>{isLinked ? t("You're almost done") : t('Your tickets are almost here')}</Text>
      <Spacer spacing={8} />
      <Text style={styles.subtitle}>
        {isLinked
          ? t('Return to the vending machine to proceed with the payment. Your tickets will appear in your Orders right after.')
          : t('Confirm that you placed this order to add your tickets to your account.')}
      </Text>
      <Spacer spacing={24} />
      {summary ? <LinkOrderTile summary={summary} /> : null}
      <Spacer spacing={27} />
      {isLinked ? (
        <PrimaryButton primaryLabel={t('Done')} onPress={onDone} />
      ) : (
        <>
          <PrimaryButton primaryLabel={t('Confirm')} onPress={onConfirm} isLoading={isLinking} isDisabled={isLinking} />
          <Spacer spacing={16} />
          <SecondaryButton label={t('Not mine')} onPress={onNotMine} outline isDisabled={isLinking} />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  image: {
    height: 84,
    width: 84,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
});

export default LinkOrderContent;
