import { useRef, useState } from 'react';
import { Animated, Dimensions, ScrollView } from 'react-native';

export const useEventDetailsScroll = (headerOffset: number) => {
  const scrollRef = useRef<ScrollView>(null);
  const bookingPanelY = useRef(0);
  const scrollY = useRef(new Animated.Value(0)).current;
  const [showButton, setShowButton] = useState(true);
  const handleScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    {
      useNativeDriver: false,
      listener: (e: any) => {
        const currentScrollY = e.nativeEvent.contentOffset.y;
        const visibleHeight = Dimensions.get('window').height - headerOffset;
        const threshold = bookingPanelY.current - visibleHeight;
        const nextShow = currentScrollY < threshold;
        setShowButton(nextShow);
      },
    },
  );

  const scrollToBookingPanel = () => {
    scrollRef.current?.scrollTo({ y: bookingPanelY.current - headerOffset, animated: true });
  };

  return { scrollRef, scrollY, bookingPanelY, showButton, setShowButton, handleScroll, scrollToBookingPanel };
};
