import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Controller, useForm } from 'react-hook-form';

import Header from '../components/Header';
import Spacer from '@components/Spacer';
import CustomField from '@components/fields/CustomField';
import { Theme } from '@theme';
import { PrimaryButton } from '@components/buttons';

const ChangePassword = ({ navigation }) => {
  const {
    control,
    trigger,
    handleSubmit,
    formState: { isValid, errors },
  } = useForm({ mode: 'onBlur' });

  const handleOnBlur = (name: string, onBlur: () => void) => {
    onBlur();
    trigger(name);
  };

  const onSubmit = () => {
    navigation.navigate('OTP');
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header title="Change password" canGoBack={true} />
      <Spacer spacing={16} />
      <View style={styles.subContainer}>
        <Controller
          control={control}
          rules={{
            minLength: 8,
            maxLength: 16,
            required: true,
            pattern: {
              value: /^(?=.*[A-Za-z])(?=.*\d)(?=.*[!@#$%^&*]).+$/,
              message:
                'Ο κωδικός πρέπει να είναι από 8 έως 16 χαρακτήρες χωρίς κενά, να συμπεριλαμβάνει τουλάχιστον έναν λεκτικό χαρακτήρα, έναν αριθμό και έναν ειδίκο χαρακτήρα (π.χ. !@#$%^&*)',
            },
          }}
          name={'newPassword'}
          render={({ field: { name, onBlur, onChange, value } }) => (
            <CustomField
              value={value}
              onBlur={() => handleOnBlur(name, onBlur)}
              onChangeText={(text) => onChange(text)}
              label={'New password'}
              placeholder={'New password'}
              status="default"
              keyboardType="default"
              secureTextEntry={true}
              helperText={errors[name]?.message}
            />
          )}
        />
        <View>
          <PrimaryButton primaryLabel={'Done'} onPress={handleSubmit(onSubmit)} isDisabled={!isValid} />
          <Spacer spacing={40} />
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.grey[300],
  },
  subContainer: { justifyContent: 'space-between', flex: 1 },
});

export default ChangePassword;
