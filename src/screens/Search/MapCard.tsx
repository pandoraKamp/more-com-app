import { ViewStyle } from 'react-native';
import GenericCard from './GenericCard';

type MapCardProps = {
  id: number;
  imageUrl: string;
  title: string;
  dates: string[];
  venue: string;
  isFavorite: boolean;
  isLoading: boolean;
  style?: ViewStyle;
  url?: string;
  onPress?: () => void;
  onHeartPress: (id: number) => void;
};

const MapCard = (props: MapCardProps) => {
  return <GenericCard {...props} imageSize={94} containerHeight={110} />;
};

export default MapCard;
