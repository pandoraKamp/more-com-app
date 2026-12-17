import { useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';

/**
 * While the selection strands a single seat, the screen can't be left: the header's
 * back button is disabled (see NativeBookingHeader `backDisabled`), and this blocks the
 * other ways out — Android's back button, any goBack/replace (e.g. picking another
 * date) and the iOS swipe-back gesture, which native-stack can't cancel from
 * `beforeRemove`, so it is switched off instead. Leaving shows the orphan tooltip.
 */
export function useBlockLeaveWithOrphans(hasOrphanSeats: boolean, showOrphanTooltip: () => void) {
  const navigation = useNavigation();

  useEffect(() => {
    navigation.setOptions({ gestureEnabled: !hasOrphanSeats });
    if (!hasOrphanSeats) return;
    return navigation.addListener('beforeRemove', (e) => {
      e.preventDefault();
      showOrphanTooltip();
    });
  }, [navigation, hasOrphanSeats, showOrphanTooltip]);

  // Give the gesture back if the screen unmounts some other way
  useEffect(() => () => navigation.setOptions({ gestureEnabled: true }), [navigation]);
}
