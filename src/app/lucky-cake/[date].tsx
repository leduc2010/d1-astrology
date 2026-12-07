import { useLocalSearchParams } from 'expo-router';

import { LuckyCakeScreen, luckyCakeDayOfParam } from '@/features/luckyCake';

/** `/lucky-cake/2026-12-07`: one morning's lucky cake, opened from its notification; an unreadable date shows today. */
export default function LuckyCakeRoute() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  return <LuckyCakeScreen day={luckyCakeDayOfParam(date)} />;
}
