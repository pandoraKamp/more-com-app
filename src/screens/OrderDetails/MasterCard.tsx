import Spacer from '@components/Spacer';
import { useOrdersStore } from '@store';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import LottieView from 'lottie-react-native';
import { useRef } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import FastImage from 'react-native-fast-image';

const MASTERCOARD_LOGO = require('../../../assets/images/mastercard.png');
const ANIMATION = require('../../../assets/animations/Celebration.json');

const MasterCard = ({ isLoading }: { isLoading: boolean }) => {
  const t = useT();
  const ref = useRef<LottieView>(null);
  const loopCount = useRef(0);
  const mastercardUrl = useOrdersStore().orderDetails?.mastercardLandingPageUrl ?? '';
  const mastercardCoupon = useOrdersStore().orderDetails?.mastercardCoupon ?? '';

  const handlePressLink = () => {
    Linking.openURL(mastercardUrl);
  };

  const handleAnimationFinish = () => {
    loopCount.current += 1;
    if (loopCount.current >= 3) {
      ref.current?.reset();
      ref.current?.play();
    }
  };

  return (
    <>
      <LottieView ref={ref} source={ANIMATION} autoPlay loop={false} onAnimationFinish={handleAnimationFinish} style={styles.animation} />
      <View style={styles.container}>
        <Text style={styles.semiboldText}>{t('Congratulations')}</Text>
        <Spacer spacing={16} />
        <Text style={styles.normalText}>
          {t(`The National Bank and Mastercard reward you for your transaction and give you a double invitation as a gift for one of the upcoming performances of the Athens & Epidaurus Festival.

With your unique code, and by following the instructions you’ll find `)}
          <Text style={styles.pressableText} onPress={handlePressLink}>
            {t('here')}
          </Text>
          <Text style={styles.normalText}>{t(`, you can easily book the invitations you want!`)}</Text>
        </Text>
        <Spacer spacing={16} />
        <View style={styles.subContainer}>
          <View style={styles.codeContainer}>
            <Text style={[styles.normalText, { alignSelf: 'center' }]}>{t('Unique coupon')}</Text>
            <Spacer spacing={4} />
            <Text style={[styles.semiboldText, { alignSelf: 'center' }]}>{mastercardCoupon}</Text>
          </View>
          <FastImage source={MASTERCOARD_LOGO} style={{ width: 136, height: 44 }} />
        </View>
      </View>
      <Spacer spacing={24} />
    </>
  );
};

const styles = StyleSheet.create({
  animation: {
    width: 400,
    height: 400,
    alignSelf: 'center',
    position: 'absolute',
    zIndex: 1000,
  },
  container: {
    backgroundColor: Theme.colors.white,
    borderWidth: 1,
    borderColor: Theme.colors.purple[500],
    borderRadius: 8,
    padding: 16,
    marginHorizontal: 16,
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
  pressableText: {
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    textDecorationLine: 'underline',
  },
  subContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeContainer: {
    backgroundColor: Theme.colors.grey[300],
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
});

export default MasterCard;
