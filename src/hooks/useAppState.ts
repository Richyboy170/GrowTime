import { useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

interface AppStateInfo {
  /** Whether the app is currently in the foreground */
  isActive: boolean;
  /** When the app was last active (came to foreground), null if never backgrounded */
  lastActiveTime: Date | null;
}

/**
 * Detects app foreground/background transitions.
 * Useful for resuming timers, refreshing data when the app comes back to foreground.
 */
export function useAppState(): AppStateInfo {
  const [isActive, setIsActive] = useState(true);
  const [lastActiveTime, setLastActiveTime] = useState<Date | null>(null);
  const appState = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (appState.current.match(/inactive|background/) && nextState === 'active') {
        // App came to foreground
        setIsActive(true);
        setLastActiveTime(new Date());
      } else if (nextState.match(/inactive|background/)) {
        // App went to background
        setIsActive(false);
      }
      appState.current = nextState;
    });

    return () => {
      subscription.remove();
    };
  }, []);

  return { isActive, lastActiveTime };
}
