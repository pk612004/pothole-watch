import { useCallback, useState } from 'react';

/**
 * useGeolocation
 *
 * Wraps navigator.geolocation.getCurrentPosition with loading/error
 * state so components don't each re-implement the same try/catch.
 * Never fabricates a location — if the browser can't provide one,
 * `error` is set and `position` stays null.
 */
export function useGeolocation() {
  const [position, setPosition] = useState(null); // { latitude, longitude, accuracy }
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [error, setError] = useState(null);

  const locate = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setStatus('error');
      setError('Your browser does not support geolocation.');
      return;
    }

    setStatus('loading');
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setStatus('success');
      },
      (err) => {
        let message = 'Unable to determine your location.';
        if (err.code === err.PERMISSION_DENIED) {
          message =
            'Location permission was denied. Enable location access for this site in your browser settings to use "Locate Me".';
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          message = 'Your location is currently unavailable. Try again in a moment.';
        } else if (err.code === err.TIMEOUT) {
          message = 'Locating you took too long. Check your GPS/network signal and try again.';
        }
        setStatus('error');
        setError(message);
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      }
    );
  }, []);

  return { position, status, error, locate };
}
