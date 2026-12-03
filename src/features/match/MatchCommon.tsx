import type { StyleProp, ViewStyle } from 'react-native';

import { PlaceholderSection } from '@/core/ui';
import { useT } from '@/i18n';

/** Missing owner profile or a date outside the supported range. */
export function MatchNotice({ isMissingProfile, style }: { isMissingProfile: boolean; style?: StyleProp<ViewStyle> }) {
  const { tf } = useT();
  return isMissingProfile ? (
    <PlaceholderSection
      label={tf('match_no_profile_label')}
      title={tf('match_no_profile_title')}
      body={tf('match_no_profile_body')}
      style={style}
    />
  ) : (
    <PlaceholderSection
      label={tf('match_unavailable_label')}
      title={tf('match_unavailable_title')}
      body={tf('match_unavailable_body')}
      style={style}
    />
  );
}
