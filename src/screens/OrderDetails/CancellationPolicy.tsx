import { useT } from '@transifex/react';

import CancellationPolicyContent from '@components/CancellationPolicyContent';
import DrawerContent from './DrawerContent';

interface Props {
  allowCancel?: boolean;
  allowUpdate?: boolean;
  cancellationPolicy?: number;
}

const CancellationPolicy = ({ allowCancel, allowUpdate, cancellationPolicy }: Props) => {
  const t = useT();

  return (
    <DrawerContent title={t('Ticket cancellation and change policy')}>
      <CancellationPolicyContent
        allowCancel={allowCancel}
        allowUpdate={allowUpdate}
        cancellationPolicy={cancellationPolicy}
      />
    </DrawerContent>
  );
};

export default CancellationPolicy;
