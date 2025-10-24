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
    width: 40,
    height: 40,
    backgroundColor: Theme.colors.purple[500],
    borderRadius: 9999,
    opacity: 0.2,
    position: 'absolute',
    overflow: 'hidden',
  },
  middleCircle: {
    width: 28,
    height: 28,
    backgroundColor: Theme.colors.purple[900],
    borderRadius: 9999,
    opacity: 0.3,
    position: 'absolute',
    overflow: 'hidden',
  },
  innerCicle: {
    width: 16,
    height: 16,
    backgroundColor: Theme.colors.grey[500],
    borderRadius: 9999,
    position: 'absolute',
    overflow: 'hidden',
  },
});

export default CustomUserMarker;
