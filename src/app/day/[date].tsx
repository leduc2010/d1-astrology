import { useLocalSearchParams } from 'expo-router';

import { parseIsoDate } from '@/engine';
import { DayScreen } from '@/features/calendar';

/** `/day/2026-11-01`: an unreadable date opens today; `?purpose=wedding&people=owner,3` reads it for an undertaking. */
export default function DayRoute() {
  const { date, purpose, people } = useLocalSearchParams<{ date?: string; purpose?: string; people?: string }>();
  return (
    <DayScreen
      start={typeof date === 'string' ? parseIsoDate(date) : null}
      purpose={typeof purpose === 'string' ? purpose : undefined}
      people={typeof people === 'string' ? people : undefined}
    />
  );
}
