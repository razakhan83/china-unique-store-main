import { useCallback, useState, useSyncExternalStore } from 'react';

const subscribeToNothing = () => () => {};

/** false on the server and while hydrating, true afterwards. */
export function useMounted() {
  return useSyncExternalStore(subscribeToNothing, () => true, () => false);
}

/** Follows a CSS media query. false on the server and while hydrating. */
export function useMediaQuery(query) {
  const subscribe = useCallback(
    (notify) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', notify);
      return () => list.removeEventListener('change', notify);
    },
    [query],
  );

  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

/**
 * Runs `onChange` during render when `value` differs from the previous render, so state
 * that depends on a prop is updated before paint instead of in an extra effect pass.
 * It does not run on the first render: seed that through useState. `onChange` may only
 * set state of the calling component.
 * https://react.dev/reference/react/useState#storing-information-from-previous-renders
 */
export function useOnChange(value, onChange) {
  const [previous, setPrevious] = useState(() => value);

  if (!Object.is(previous, value)) {
    setPrevious(() => value);
    onChange(value);
  }
}

const LOCAL_STORAGE_EVENT = 'local-storage-change';

/** Reads a raw localStorage string (null on the server or when unset) and keeps it in sync. */
export function useLocalStorage(key) {
  const subscribe = useCallback((notify) => {
    window.addEventListener('storage', notify);
    window.addEventListener(LOCAL_STORAGE_EVENT, notify);
    return () => {
      window.removeEventListener('storage', notify);
      window.removeEventListener(LOCAL_STORAGE_EVENT, notify);
    };
  }, []);

  const value = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );

  const setValue = useCallback(
    (nextValue) => {
      try {
        localStorage.setItem(key, nextValue);
      } catch (error) {
        console.error(`Failed to save ${key}`, error);
      }
      window.dispatchEvent(new Event(LOCAL_STORAGE_EVENT));
    },
    [key],
  );

  return [value, setValue];
}
