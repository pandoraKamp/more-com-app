import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Header from '../components/Header';
import Spacer from '@components/Spacer';

const ChangePassword = ({ navigation }) => {

    return (
    <SafeAreaView style={styles.container}>
      <Header title="Change password" />
      <Spacer spacing={16} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
});

export default ChangePassword;
