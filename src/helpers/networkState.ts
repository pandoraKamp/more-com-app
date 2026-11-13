// Structural type, so this helper never imports netinfo at runtime; NetInfoState is assignable to it.
type NetworkSnapshot = { type: string; isConnected: boolean | null; isInternetReachable: boolean | null };

// null = the platform has not reported a network yet. Android answers type 'unknown' with
// isConnected false until its first update, which must not count as offline.
export const getOnlineState = ({ type, isConnected, isInternetReachable }: NetworkSnapshot): boolean | null => {
  if (type === 'unknown' || isConnected === null) {
    return null;
  }
  return isConnected && isInternetReachable !== false;
};
