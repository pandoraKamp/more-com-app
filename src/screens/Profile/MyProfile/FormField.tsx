import { Theme } from '@theme';
import { StyleSheet, TextInput, TextInputProps } from 'react-native';
import { Controller } from 'react-hook-form';


interface FormFieldProps extends TextInputProps {
    name: string;
    disabled?: boolean;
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
      <Controller
        control={props.control}
        rules={props.rules}
        render={({field: {onBlur, onChange, value}}) => (
          <TextInput
            {...props}
            editable={!props.disabled}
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
  );
};

const styles = StyleSheet.create({
  input: {
    fontSize: 16,
    fontWeight: Theme.fonts.fontWeight.regular,
  },
});

export default FormField;
