import { useLocalSearchParams } from 'expo-router';

import { MatchReadingScreen } from '@/features/match';

/** One AI reading of a pair; an unknown kind opens the free portrait. RN-only (P13). */
export default function MatchReadingRoute() {
  const { id, kind } = useLocalSearchParams<{ id: string; kind: string }>();
  return <MatchReadingScreen partnerId={Number(id)} kind={kind ?? ''} />;
}
