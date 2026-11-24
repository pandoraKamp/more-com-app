export const SHARE_TICKETS_FLAG = 'share_tickets_enabled';

/**
 * Reads the Remote Config flag, on by default. Until a native fetch has resolved in this JS runtime every value has
 * source 'static', whose asBoolean() is false, so that source reads as on. The package is required lazily so jest can
 * import modules that reach this helper without loading the native module.
 */
export const isShareTicketsEnabled = (): boolean => {
  const value = require('@react-native-firebase/remote-config').default().getValue(SHARE_TICKETS_FLAG);
  return value.getSource() === 'static' ? true : value.asBoolean();
};
