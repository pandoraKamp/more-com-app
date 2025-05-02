import { Theme } from '@theme';
import { StyleSheet, View } from 'react-native';

const CustomUserMarker = () => {
  return (
    <View style={styles.container}>
      <View style={styles.outerCircle} />
      <View style={styles.middleCircle} />
      <View style={styles.innerCicle} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 40,
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerCircle: {
    width: 41,
    height: 41,
    backgroundColor: Theme.colors.purple[500],
    borderRadius: 20,
    opacity: 0.2,
    position: 'absolute',
  },
  middleCircle: {
    width: 29,
    height: 29,
    backgroundColor: Theme.colors.purple[900],
    borderRadius: 15,
    opacity: 0.3,
    position: 'absolute',
  },
  innerCicle: {
    width: 15,
    height: 15,
    backgroundColor: Theme.colors.grey[500],
    borderRadius: 7.5,
    position: 'absolute',
  },
});

export default CustomUserMarker;
