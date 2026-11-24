import React from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useT } from '@transifex/react';

import ErrorScreen from '@components/errorHandling/ErrorScreen';

import { ORDERS_ROUTES } from '../../constants/routes';

type SharedOrderNoticeProps = { kind: 'inactive' } | { kind: 'error'; onRetry: () => void };

const SharedOrderNotice = (props: SharedOrderNoticeProps) => {
  const t = useT();
  const navigation = useNavigation<NativeStackNavigationProp<any>>();

  if (props.kind === 'inactive') {
    return (
      <ErrorScreen
        title={t('This link is no longer active')}
        subtitle={t(
          'The tickets may have already been accepted, the share may have been cancelled, or the event may have ended.',
        )}
        label={t('Go to my orders')}
        // OrdersStack may hold only this screen when the accept screen opened it, so there is nothing to pop to
        onPressTryAgain={() => navigation.navigate(ORDERS_ROUTES.ORDERS)}
      />
    );
  }

  return (
    <ErrorScreen
      title={t('Something went wrong. Please try again.')}
      subtitle=""
      label={t('Try again')}
      onPressTryAgain={props.onRetry}
    />
  );
};

export default SharedOrderNotice;
