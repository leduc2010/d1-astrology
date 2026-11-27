import { type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AdLabels } from 'rn-ads';

import { OrtusColors, OrtusIcons, ortusAdTheme, useReducedMotion } from '../../designsystem';
import { useT } from '../../i18n';
import type { AdPlacement } from '../model';
import { useAdPlacements } from './placements';

type GoogleAds = typeof import('rn-ads/google');

let googleAds: GoogleAds | null | undefined;

/** The rn-ads Google templates, loaded on first use: only a build with the SDK ever gets an ad. */
function google(): GoogleAds | null {
  if (googleAds === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      googleAds = require('rn-ads/google') as GoogleAds;
    } catch {
      googleAds = null;
    }
  }
  return googleAds;
}

/** The templates' words, in the app's language. */
export function useAdLabels(): AdLabels {
  const { tf } = useT();
  return { badge: tf('ad_badge'), collapse: tf('ad_collapse'), loading: tf('ad_loading') };
}

export type PlacementNativeAdProps = {
  placement: AdPlacement;
  style?: StyleProp<ViewStyle>;
};

/**
 * The native ad of [placement] in the Ortus ad card (rn-ads template, `ortusAdTheme`), with a
 * same-height skeleton while it loads, or nothing (off, premium, no consent, no fill). Never
 * receives birth data.
 */
export function PlacementNativeAd({ placement, style }: PlacementNativeAdProps) {
  const placements = useAdPlacements();
  const labels = useAdLabels();
  const reduced = useReducedMotion();
  const ads = google();
  if (ads === null || !placements.has(placement)) return null;
  return <ads.PlacementNativeAd placement={placement} theme={ortusAdTheme} labels={labels} reducedMotion={reduced} style={style} />;
}

/**
 * The collapsible native of [placement] (Leansoft `native_collap_*`), to pass as
 * `OrtusScreen.bottomOverlay`: it floats over the very bottom of the page, the content is not
 * padded for it, and it refreshes every `time_reload_collap_ad`.
 */
export function CollapsibleNativeAd({ placement }: { placement: AdPlacement }) {
  const placements = useAdPlacements();
  const labels = useAdLabels();
  const insets = useSafeAreaInsets();
  const ads = google();
  if (ads === null || !placements.has(placement)) return null;
  return (
    <ads.CollapsibleNativeAd
      placement={placement}
      theme={ortusAdTheme}
      labels={labels}
      bottomInset={insets.bottom}
      collapseIcon={<OrtusIcons.ChevronDown color={OrtusColors.ad.title} />}
    />
  );
}
