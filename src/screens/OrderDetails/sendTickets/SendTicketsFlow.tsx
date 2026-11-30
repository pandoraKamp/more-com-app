import { Dispatch, SetStateAction, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useT } from '@transifex/react';

import { useAuthStore, useOrdersStore } from '@store';

import Spacer from '@components/Spacer';
import { useSheetBottomInset } from '@components/BottomSheet';
import { PrimaryButton } from '@components/buttons';
import MethodStep from './MethodStep';
import SelectStep, { SelectStepSkeleton } from './SelectStep';
import ShareStep from './ShareStep';
import CancelShareConfirm from './CancelShareConfirm';
import { refreshShareStatus } from './useShareStatus';

import { Theme } from '@theme';
import {
  buildShareRows,
  canOfferSendTickets,
  FlowStep,
  getFlowStart,
  getStepCounter,
  ShareRow,
} from '../../../helpers/ticketShareRules';
import { OrderTicket } from '../../../types/orderDetails';
import { ShareStatus } from '../../../types/ticketShares';

interface FlowState {
  step: FlowStep;
  selected: string[];
  skipSelect: boolean;
  cancelTicketId: string | null;
}

interface Session {
  contentId: string;
  status: ShareStatus;
}

type Start = { kind: 'close' } | { kind: 'error' } | { kind: 'ready'; session: Session; flow: FlowState };
type SetFlow = Dispatch<SetStateAction<FlowState>>;

const signInImage = require('../../../../assets/images/login_3d.png');

const INITIAL_FLOW: FlowState = { step: 'method', selected: [], skipSelect: false, cancelTicketId: null };

/** Handoff §3 rule 2 hides Send tickets for any reason but guest, so a fresh status that refuses it closes the sheet. */
const toStart = (contentId: string | undefined, status: ShareStatus | null, tickets: OrderTicket[]): Start => {
  if (!contentId || !status) return { kind: 'error' };
  if (!canOfferSendTickets(status)) return { kind: 'close' };
  const start = getFlowStart(status.isSignedIn, buildShareRows(tickets, status));
  return { kind: 'ready', session: { contentId, status }, flow: { ...INITIAL_FLOW, ...start } };
};

/** Skipping step 2 selects the one ticket (web sendTicketsMachine.ts:20-24). */
const pickShare = (flow: FlowState, rows: ShareRow[]): FlowState =>
  flow.skipSelect && rows.length === 1
    ? { ...flow, step: 'share', selected: [String(rows[0].ticket.id)] }
    : { ...flow, step: 'select', selected: [] };

const toggleTicket = (flow: FlowState, ticketId: string): FlowState => ({
  ...flow,
  selected: flow.selected.includes(ticketId)
    ? flow.selected.filter((id) => id !== ticketId)
    : [...flow.selected, ticketId],
});

/** Select all toggles across the available tickets. */
const toggleAll = (flow: FlowState, rows: ShareRow[]): FlowState => {
  const available = rows.filter((row) => row.state === 'available').map((row) => String(row.ticket.id));
  return { ...flow, selected: flow.selected.length === available.length ? [] : available };
};

/** Loads a fresh status on open and on sign-in; nothing applies once the sheet has closed. */
const useFlowSession = (onClose: () => void) => {
  const [session, setSession] = useState<Session | 'loading' | 'error'>('loading');
  const [flow, setFlow] = useState<FlowState>(INITIAL_FLOW);
  const onCloseRef = useRef(onClose);
  const mounted = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const apply = useCallback((start: Start) => {
    if (start.kind === 'close') {
      onCloseRef.current();
    } else if (start.kind === 'error') {
      setSession('error');
    } else {
      setSession(start.session);
      setFlow(start.flow);
    }
  }, []);

  const load = useCallback(
    async (requireCanShare: boolean) => {
      const { contentId } = useOrdersStore.getState();
      const status = contentId ? await refreshShareStatus(contentId) : null;
      if (!mounted.current) return;
      const refused = requireCanShare && !status?.canShare;
      apply(refused ? { kind: 'close' } : toStart(contentId, status, useOrdersStore.getState().orderTickets));
    },
    [apply],
  );

  useEffect(() => {
    mounted.current = true;
    load(false);
    return () => {
      mounted.current = false;
    };
  }, [load]);

  // A guest's rows and step 2 skip do not carry over: the signed-in status restarts the flow, or closes it.
  const signIn = async (): Promise<boolean> => {
    const signedIn = await useAuthStore.getState().login();
    if (signedIn && mounted.current) await load(true);
    return Boolean(signedIn);
  };

  return { session, flow, setFlow, signIn };
};

/** login() resolves false on a cancelled or failed sign-in; LoaderOverlay cannot portal out of the sheet. */
const GuestStep = ({ onSignIn }: { onSignIn: () => Promise<boolean> }) => {
  const t = useT();
  const [isLoading, setIsLoading] = useState(false);
  const signIn = async () => {
    setIsLoading(true);
    if (!(await onSignIn())) setIsLoading(false);
  };
  return (
    <View>
      <Image source={signInImage} resizeMode="contain" style={styles.guestImage} />
      <Spacer spacing={16} />
      <Text style={styles.guestTitle}>{t('Sign in or create an account to send tickets.')}</Text>
      <Spacer spacing={16} />
      <PrimaryButton primaryLabel={t('Sign in')} onPress={signIn} isLoading={isLoading} isDisabled={isLoading} />
    </View>
  );
};

const StepHeader = ({ flow }: { flow: FlowState }) => {
  const t = useT();
  const title =
    flow.step === 'method' ? t('Send tickets') : flow.step === 'select' ? t('Select tickets') : t('Share tickets');
  return (
    <View>
      <Text style={styles.title}>{title}</Text>
      <Spacer spacing={4} />
      <Text style={styles.counter}>{t('Step {current} of {total}', getStepCounter(flow.step, flow.skipSelect))}</Text>
      <Spacer spacing={16} />
    </View>
  );
};

interface StepProps {
  session: Session;
  flow: FlowState;
  setFlow: SetFlow;
  rows: ShareRow[];
  onClose: () => void;
}

const StepContent = ({ session, flow, setFlow, rows, onClose }: StepProps) => {
  if (flow.step === 'method') return <MethodStep onPickShare={() => setFlow((current) => pickShare(current, rows))} />;
  if (flow.step === 'share') {
    return <ShareStep contentId={session.contentId} ticketIds={flow.selected} onClose={onClose} />;
  }
  return (
    <SelectStep
      rows={rows}
      selected={flow.selected}
      onToggle={(id) => setFlow((current) => toggleTicket(current, id))}
      onToggleAll={() => setFlow((current) => toggleAll(current, rows))}
      onContinue={() => setFlow((current) => ({ ...current, step: 'share' }))}
      onCancelShare={(id) => setFlow((current) => ({ ...current, step: 'confirmCancel', cancelTicketId: id }))}
    />
  );
};

const FlowBody = (props: StepProps & { onSignIn: () => Promise<boolean> }) => {
  const { session, flow, setFlow, onClose, onSignIn } = props;
  if (flow.step === 'guest') return <GuestStep onSignIn={onSignIn} />;
  if (flow.step === 'confirmCancel' && flow.cancelTicketId) {
    return (
      <CancelShareConfirm
        contentId={session.contentId}
        ticketId={flow.cancelTicketId}
        onNo={() => setFlow((current) => ({ ...current, step: 'select', cancelTicketId: null }))}
        onClose={onClose}
      />
    );
  }
  return (
    <>
      <StepHeader flow={flow} />
      <StepContent {...props} />
    </>
  );
};

/** D6: the owner's Send tickets flow, inside the Manage sheet, with its steps in local state as ReleaseSeat keeps them. */
const SendTicketsFlow = ({ onClose }: { onClose: () => void }) => {
  const t = useT();
  const { height: screenHeight } = useWindowDimensions();
  const bottomInset = useSheetBottomInset();
  // The sheet caps content at 90% of the screen, minus its 24px top padding and the navigation bar inset under it,
  // and scrolls only above 100%
  const maxContainerHeight = screenHeight * 0.9 - 24 - bottomInset;
  const orderTickets = useOrdersStore((state) => state.orderTickets);
  const { session, flow, setFlow, signIn } = useFlowSession(onClose);
  const rows = useMemo(
    () => (typeof session === 'object' ? buildShareRows(orderTickets, session.status) : []),
    [orderTickets, session],
  );

  return (
    <View style={{ maxHeight: maxContainerHeight }}>
      {session === 'loading' ? <SelectStepSkeleton /> : null}
      {session === 'error' ? <Text style={styles.error}>{t('Something went wrong. Please try again.')}</Text> : null}
      {typeof session === 'object' ? (
        <FlowBody session={session} flow={flow} setFlow={setFlow} rows={rows} onClose={onClose} onSignIn={signIn} />
      ) : null}
      <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
    </View>
  );
};

const styles = StyleSheet.create({
  title: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body1,
  },
  counter: {
    color: Theme.colors.darkBlue[300],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
  },
  guestImage: {
    width: 96,
    height: 96,
    alignSelf: 'center',
  },
  guestTitle: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body1,
    textAlign: 'center',
  },
  error: {
    color: Theme.colors.red[500],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default SendTicketsFlow;
