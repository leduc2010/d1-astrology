import { useLocalSearchParams } from 'expo-router';

import { GoodDaysScreen } from '@/features/calendar';

/** `/good-days?purpose=wedding&people=owner,5`: the good-day picker (P14). */
export default function GoodDaysRoute() {
  const { purpose, people } = useLocalSearchParams<{ purpose?: string; people?: string }>();
  return (
    <GoodDaysScreen
      initialPurpose={typeof purpose === 'string' ? purpose : undefined}
      initialPeople={typeof people === 'string' ? people : undefined}
    />
  );
}
