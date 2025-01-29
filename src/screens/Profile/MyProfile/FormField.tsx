import { Theme } from '@theme';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { Controller } from 'react-hook-form';


interface FormFieldProps extends TextInputProps {
    name: string;
    rules?: {
        isRequired?: boolean;
        pattern?: RegExp;
        minLength?: number;
        maxLength?: number;
        message?: string;
    };
}

const FormField = (props: FormFieldProps) => {

  return (
    <View style={{flex: 1}}>
      <Controller
        control={props.control}
        rules={props.rules}
        render={({field: {onBlur, onChange, value}}) => (
          <TextInput
            {...props}
            onChangeText={onChange}
            onBlur={onBlur}
            value={value}
            style={styles.input}
            placeholderTextColor={Theme.colors.darkBlue[100]}
            cursorColor={Theme.colors.purple[500]}
            selectionColor={Theme.colors.purple[300]}
          />
        )}
        name={props.name}
      />
      </View>
  );
};

const styles = StyleSheet.create({
  input: {
    width: 'auto',
    paddingVertical: 8,
    fontSize: 16,
    fontWeight: Theme.fonts.fontWeight.regular,
    textAlign: 'right'
  },
});

export default FormField;
