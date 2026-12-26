import { useCallback, useEffect, useRef, useState } from 'react';

export function useTimedMessage(initialMessage = '', durationMs = 5000) {
  const [message, setMessage] = useState(initialMessage);
  const timerRef = useRef(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const showMessage = useCallback(
    (nextMessage) => {
      clearTimer();
      setMessage(nextMessage);
      if (nextMessage) {
        timerRef.current = setTimeout(() => {
          setMessage('');
          timerRef.current = null;
        }, durationMs);
      }
    },
    [clearTimer, durationMs]
  );

  useEffect(() => {
    if (initialMessage) {
      window.history.replaceState({}, '');
      timerRef.current = setTimeout(() => {
        setMessage('');
        timerRef.current = null;
      }, durationMs);
    }

    return () => clearTimer();
  }, [initialMessage, durationMs, clearTimer]);

  return [message, showMessage];
}
