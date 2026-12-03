import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useT } from '@transifex/react';
import { useNavigation } from '@react-navigation/native';

import ErrorScreen from '@components/errorHandling/ErrorScreen';
import EventDetailsHeader from './EventDetailsHeader';

import { TAB_ROUTES } from '../../../constants/routes';

type Props = {
  onRetry: () => void;
};

/** Event details couldn't be loaded (code lookup or content failed): error + back button. */
const EventDetailsError: React.FC<Props> = ({ onRetry }) => {
  const t = useT();
  const navigation = useNavigation<any>();

  // Deeplinks can open this screen as the only route in its stack.
  const handleBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate(TAB_ROUTES.HOME_STACK);
  };

  return (
    <View style={styles.container}>
      <ErrorScreen
        title={t('Oops! Something went wrong while loading the screen.')}
        subtitle={t('Try again in a few seconds.')}
        label={t('Try again')}
        onPressTryAgain={onRetry}
      />
      <EventDetailsHeader onBackPress={handleBack} isDarkImage={false} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default EventDetailsError;
