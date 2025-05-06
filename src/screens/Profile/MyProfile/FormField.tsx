import { Theme } from '@theme';
import { StyleSheet, TextInput, TextInputProps } from 'react-native';
import { Control, Controller, UseFormTrigger } from 'react-hook-form';

interface FormFieldProps extends TextInputProps {
  control: Control<any>;
  name: string;
  rules?: {
    required?: boolean;
    pattern?: RegExp;
    minLength?: number;
    maxLength?: number;
    message?: string;
  };
  trigger: UseFormTrigger<FormData>;
}

const FormField = (props: FormFieldProps) => {
  const { trigger, control } = props;
  return (
    <Controller
      control={control}
      rules={props.rules}
      render={({ field: { onBlur, onChange, value, name } }) => (
        <TextInput
          {...props}
          onChangeText={onChange}
          onBlur={() => {
            onBlur();
            trigger(name);
          }}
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
    fontSize: Theme.fonts.fontSize.body2,
    fontWeight: Theme.fonts.fontWeight.regular,
    includeFontPadding: false,
    minWidth: 150,
    textAlign: 'right',
  },
});

export default FormField;
