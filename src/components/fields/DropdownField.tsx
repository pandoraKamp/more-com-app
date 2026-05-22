import { Platform, Pressable, StyleSheet } from 'react-native';

import { Theme } from '@theme';
import Spacer from '@components/Spacer';

export interface DropdownFieldProps {
  isExpanded: boolean;
  children: React.ReactNode;
  onPress?: () => void;
}

const DropdownField = (props: DropdownFieldProps) => {
  const { isExpanded, children, onPress } = props;

  return (
    <>
      <Pressable style={styles.inputContainer} onPress={onPress}>
        {children}
      </Pressable>
    </>
  );
};

const styles = StyleSheet.create({
  inputContainer: {
    height: 48,
    borderWidth: 1,
    borderColor: Theme.colors.darkBlue[300],
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    backgroundColor: Theme.colors.white,
  },
});

export default DropdownField;
