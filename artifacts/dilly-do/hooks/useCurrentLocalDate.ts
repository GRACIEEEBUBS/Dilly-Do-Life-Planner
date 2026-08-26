import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

export function useCurrentLocalDate(): Date {
  const [currentDate, setCurrentDate] = useState(() => new Date());

  useEffect(() => {
    let midnightTimer: ReturnType<typeof setTimeout>;

    const scheduleNextMidnight = () => {
      clearTimeout(midnightTimer);
      const now = new Date();
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      midnightTimer = setTimeout(() => {
        setCurrentDate(new Date());
        scheduleNextMidnight();
      }, Math.max(1000, nextMidnight.getTime() - now.getTime() + 1000));
    };

    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        setCurrentDate(new Date());
        scheduleNextMidnight();
      }
    });

    scheduleNextMidnight();
    return () => {
      clearTimeout(midnightTimer);
      subscription.remove();
    };
  }, []);

  return currentDate;
}