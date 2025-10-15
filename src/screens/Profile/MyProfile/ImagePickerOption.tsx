import { StyleSheet, Text } from 'react-native';

import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { Pressable } from 'react-native-gesture-handler';

type ImagePickerOptionProps = {
  iconName: string;
  title: string;
  onPress: () => void;
};

const ImagePickerOption = (props: ImagePickerOptionProps) => {
  const { iconName, title, onPress } = props;
  return (
    <Pressable style={styles.container} onPress={onPress}>
      <MoreIcons name={iconName} size={24} color={Theme.colors.black}/>
      <Spacer spacing={8} horizontal />
      <Text style={styles.title}>{title}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.black,
  },
});

export default ImagePickerOption;
