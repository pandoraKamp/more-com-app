import React, { useRef, useState } from 'react';
import { useEventStore } from '@store';
import { Image, TouchableOpacity, Dimensions, StyleSheet, View } from 'react-native';
import Carousel from 'react-native-snap-carousel';
import * as Progress from 'react-native-progress'; // Install this: npm install react-native-progress
import Spacer from '@components/Spacer';
import { Theme } from '@theme';

type Props = {
  campaignEvents: string[];
};

const HomeCarousel = (props: Props) => {
  const { campaignEvents } = props;
  const [activeIndex, setActiveIndex] = useState(0); 
  const progressValues = useRef(new Array(campaignEvents.length).fill(0));
  const { events } = useEventStore((state) => ({
    events: state.events,
  }));

  const { width: screenWidth } = Dimensions.get('window');

  const renderItem = ({ item, index }) => {
    const event = events.entities[item];

    return (
      <>
        <TouchableOpacity>
          <Image source={{ uri: event.imageUrl }} style={styles.image} />
        </TouchableOpacity>
      </>
    );
  };

  const handleSnapToItem = (index: number) => {
    setActiveIndex(index);
    progressValues.current = progressValues.current.map(
      (_, i) => (i === index ? 0.2 : 0), 
    );
  };

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Carousel
        data={campaignEvents}
        renderItem={renderItem}
        sliderWidth={screenWidth}
        itemWidth={screenWidth - 32}
        onSnapToItem={handleSnapToItem} 
        loop={true}
        autoplay={true}
      />
      <Spacer spacing={16} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
        <Progress.Bar
        //   progress={progressValues.current[index]} 
          width={78} 
          color="#007AFF" 
          unfilledColor={Theme.colors.darkBlue[50]}
          borderWidth={0}
        />
        <Spacer spacing={8} horizontal/>
        <Progress.Bar
        //   progress={progressValues.current[index]} 
          width={78} 
          color="#007AFF" 
          unfilledColor={Theme.colors.darkBlue[50]} 
          borderWidth={0}
        />
        <Spacer spacing={8} horizontal/>
        <Progress.Bar
        //   progress={progressValues.current[index]} 
          width={78} 
          color="#007AFF" 
          unfilledColor={Theme.colors.darkBlue[50]} 
          borderWidth={0}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  image: {
    width: '100%',
    height: 262,
    borderRadius: 8,
  },
});

export default HomeCarousel;
