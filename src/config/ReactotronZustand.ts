import Reactotron from './ReactotronConfig';
import { StateCreator, StoreMutatorIdentifier } from 'zustand';

type ReactotronImpl = <
  T,
  Mps extends [StoreMutatorIdentifier, unknown][] = [],
  Mcs extends [StoreMutatorIdentifier, unknown][] = []
>(
  storeInitializer: StateCreator<T, Mps, Mcs>,
  storeName?: string
) => StateCreator<T, Mps, Mcs>;

type ReactotronZustand = ReactotronImpl;

const reactotronZustandImpl: ReactotronImpl = (storeInitializer, storeName = 'Store') => {
  return (set, get, store) => {
    const zustandSet = (
      partial: Parameters<typeof set>[0],
      replace?: Parameters<typeof set>[1]
    ) => {
      if (__DEV__ && console.tron) {
        const newState = typeof partial === 'function' ? partial(get()) : partial;
        console.tron.display({
          name: `${storeName} State Update`,
          value: newState,
          preview: Object.keys(newState || {}).join(', '),
        });
      }
      return set(partial, replace);
    };

    return storeInitializer(zustandSet, get, store);
  };
};

export const reactotronZustand: ReactotronZustand = __DEV__ ? reactotronZustandImpl : (storeInitializer) => storeInitializer;