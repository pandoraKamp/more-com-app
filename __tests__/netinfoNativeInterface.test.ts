import { NativeModules } from 'react-native';

// Under the New Architecture a native module's methods are not own properties of its JS object.
// netinfo 9.5.0 copied the module with an object spread, which dropped them, so NetInfo never
// learned the launch state (patches/@react-native-community+netinfo+9.5.0.patch).
type NativeInterface = { getCurrentState?: unknown; eventEmitter?: unknown };

const nativeMethods = () => ({
  getCurrentState: jest.fn(),
  configure: jest.fn(),
  addListener: jest.fn(),
  removeListeners: jest.fn(),
});

const loadNativeInterface = (nativeModule: object): NativeInterface => {
  (NativeModules as Record<string, unknown>).RNCNetInfo = nativeModule;
  let nativeInterface: NativeInterface = {};
  jest.isolateModules(() => {
    nativeInterface = require('@react-native-community/netinfo/lib/commonjs/internal/nativeInterface').default;
  });
  return nativeInterface;
};

describe('netinfo native interface', () => {
  afterEach(() => {
    delete (NativeModules as Record<string, unknown>).RNCNetInfo;
  });

  it('keeps getCurrentState from an own-property native module', () => {
    const nativeInterface = loadNativeInterface(nativeMethods());
    expect(typeof nativeInterface.getCurrentState).toBe('function');
    expect(nativeInterface.eventEmitter).toBeDefined();
  });

  it('keeps getCurrentState from a bridgeless-shaped native module', () => {
    const nativeInterface = loadNativeInterface(Object.create(nativeMethods()));
    expect(typeof nativeInterface.getCurrentState).toBe('function');
    expect(nativeInterface.eventEmitter).toBeDefined();
  });
});
