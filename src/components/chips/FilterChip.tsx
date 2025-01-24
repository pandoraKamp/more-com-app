import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';

type Props = {
  title: string;
  iconName?: string;
};

const FilterChip = (props: Props) => {
  const { title, iconName } = props;
  return (
    <TouchableOpacity style={styles.container}>
      {iconName ? (
        <>
          <MoreIcons name={iconName} size={24} color={'#212121'} />
          <Spacer spacing={4} horizontal />
        </>
      ) : null}
      <Text style={styles.title}>{title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 8,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
    title: {
      fontFamily: Theme.fonts.fontFamily.normal,
      fontSize: Theme.fonts.fontSize.body2,
      color: Theme.colors.darkBlue[900],
    },
});

export default FilterChip;
