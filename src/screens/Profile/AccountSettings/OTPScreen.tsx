import { SafeAreaView } from 'react-native-safe-area-context';
import Header from '../components/Header';
import OTP from '@components/otp/OTP';

const OTPScreen = () => {
  return (
    <SafeAreaView style={{paddingHorizontal: 25}}>
      <Header title="Verification required" canGoBack={true} />
      <OTP />
    </SafeAreaView>
  );
};

export default OTPScreen;
