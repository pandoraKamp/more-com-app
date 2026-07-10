import React, { useEffect, useRef } from 'react';
import { View, ViewProps } from 'react-native';
import { useReservationFieldContext } from './ReservationFieldContext';

type Props = ViewProps & { fieldName: string };

const RegisteredFieldView = ({ fieldName, children, ...rest }: Props) => {
  const ref = useRef<View>(null);
  const { registerField } = useReservationFieldContext();

  useEffect(() => {
    registerField(fieldName, ref);
  }, [fieldName, registerField]);

  return (
    <View ref={ref} {...rest}>
      {children}
    </View>
  );
};

export default RegisteredFieldView;
