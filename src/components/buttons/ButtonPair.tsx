import React from 'react';
import { View } from 'react-native';
import SecondaryButton from './SecondaryButton';
import PrimaryButton from './PrimaryButton';
import Spacer from '../Spacer';

type Props = {
  secondaryLabel: string;
  primaryLabel: string;
  isSecondaryDisabled?: boolean;
  isSPrimaryDisabled?: boolean;
  onSecondaryPress: () => void;
  onPrimaryPress: () => void;
};

const ButtonPair = (props: Props) => {
  const { secondaryLabel, primaryLabel, isSPrimaryDisabled, onPrimaryPress, isSecondaryDisabled, onSecondaryPress } =
    props;

  return (
    <View>
        <SecondaryButton label={secondaryLabel} isDisabled={isSecondaryDisabled} onPress={onSecondaryPress} />
      <Spacer spacing={16} horizontal />
        <PrimaryButton primaryLabel={primaryLabel} isDisabled={isSPrimaryDisabled} onPress={onPrimaryPress} />
    </View>
  );
};

export default ButtonPair;
