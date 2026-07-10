import React from 'react';
import { StyleSheet, View } from 'react-native';
import SecondaryButton from './SecondaryButton';
import PrimaryButton from './PrimaryButton';
import Spacer from '../Spacer';

type Props = {
  secondaryLabel: string;
  primaryLabel: string;
  isSecondaryDisabled?: boolean;
  isPrimaryDisabled?: boolean;
  horizontal?: boolean;
  outline?: boolean;
  isLoading?: boolean;
  primaryFirst?: boolean;
  onSecondaryPress: () => void;
  onPrimaryPress: () => void;
};

const ButtonPair = (props: Props) => {
  const {
    horizontal = false,
    outline = true,
    isLoading = false,
    primaryFirst = false,
    secondaryLabel,
    primaryLabel,
    isPrimaryDisabled,
    onPrimaryPress,
    isSecondaryDisabled,
    onSecondaryPress,
  } = props;

  return horizontal ? (
    <View style={styles.container}>
      {primaryFirst ? (
        <>
          <View style={styles.buttonContainer}>
            <PrimaryButton
              primaryLabel={primaryLabel}
              isDisabled={isPrimaryDisabled}
              onPress={onPrimaryPress}
              isLoading={isLoading}
            />
          </View>
          <Spacer spacing={16} horizontal />
          <View style={styles.buttonContainer}>
            <SecondaryButton
              label={secondaryLabel}
              isDisabled={isSecondaryDisabled}
              onPress={onSecondaryPress}
              outline={outline}
            />
          </View>
        </>
      ) : (
        <>
          <View style={styles.buttonContainer}>
            <SecondaryButton
              label={secondaryLabel}
              isDisabled={isSecondaryDisabled}
              onPress={onSecondaryPress}
              outline={outline}
            />
          </View>
          <Spacer spacing={16} horizontal />
          <View style={styles.buttonContainer}>
            <PrimaryButton
              primaryLabel={primaryLabel}
              isDisabled={isPrimaryDisabled}
              onPress={onPrimaryPress}
              isLoading={isLoading}
            />
          </View>
        </>
      )}
    </View>
  ) : (
    <View>
      <SecondaryButton label={secondaryLabel} isDisabled={isSecondaryDisabled} onPress={onSecondaryPress} />
      <Spacer spacing={16} horizontal />
      <PrimaryButton
        primaryLabel={primaryLabel}
        isDisabled={isPrimaryDisabled}
        onPress={onPrimaryPress}
        isLoading={isLoading}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonContainer: {
    flex: 1,
  },
});

export default ButtonPair;
