import { useRef, useState } from 'react';
import { Animated, ScrollView } from 'react-native';

export const useEventDetailsScroll = () => {
  const scrollRef = useRef<ScrollView>(null);
  const bookingPanelY = useRef(0);
  const scrollY = useRef(new Animated.Value(0)).current;
  const [showButton, setShowButton] = useState(true);

  const handleScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    {
      useNativeDriver: false,
      listener: (e: any) => {
        setShowButton(e.nativeEvent.contentOffset.y <= bookingPanelY.current - 16);
      },
    },
  );

  const scrollToBookingPanel = () => {
    scrollRef.current?.scrollTo({ y: bookingPanelY.current, animated: true });
  };

  return { scrollRef, scrollY, bookingPanelY, showButton, setShowButton, handleScroll, scrollToBookingPanel };
};
