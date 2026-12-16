import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Position } from './types';

const PERMISSION_DENIED = 1;

const POSITION_OPTIONS: PositionOptions = { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 };

export type LocationStatus = 'idle' | 'busy' | 'found' | 'denied' | 'failed';

type LocationState = {
  supported: boolean;
  status: LocationStatus;
  position: Position | null;
  locate: () => void;
};

const LocationContext = createContext<LocationState | null>(null);

function canLocate(): boolean {
  return window.isSecureContext === true && Boolean(navigator.geolocation);
}

export function MasterLocationProvider({ children }: { children: ReactNode }) {
  const [supported] = useState(canLocate);
  const [status, setStatus] = useState<LocationStatus>('idle');
  const [position, setPosition] = useState<Position | null>(null);
  const attempt = useRef(0);
  const busy = useRef(false);

  useEffect(
    () => () => {
      attempt.current += 1;
    },
    [],
  );

  const locate = useCallback(() => {
    if (!supported || busy.current) {
      return;
    }
    attempt.current += 1;
    const run = attempt.current;
    busy.current = true;
    setStatus('busy');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        busy.current = false;
        if (run !== attempt.current) {
          return;
        }
        setPosition({ latitude: coords.latitude, longitude: coords.longitude });
        setStatus('found');
      },
      (error) => {
        busy.current = false;
        if (run === attempt.current) {
          setStatus(error.code === PERMISSION_DENIED ? 'denied' : 'failed');
        }
      },
      POSITION_OPTIONS,
    );
  }, [supported]);

  const value = useMemo(
    () => ({ supported, status, position, locate }),
    [supported, status, position, locate],
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useMasterLocation(): LocationState {
  const state = useContext(LocationContext);
  if (!state) {
    throw new Error('useMasterLocation must be used inside MasterLocationProvider');
  }
  return state;
}
