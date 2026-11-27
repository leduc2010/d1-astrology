import { AdLoadingOverlay } from 'rn-ads';

import { OrtusSpinner, ortusAdTheme } from '../../designsystem';
import { useAdLabels } from './placementNativeAd';

/**
 * The rn-ads loading overlay in Ortus style, shown for a moment before every full-screen ad
 * (Leansoft `showLoading`). Mounted once at the root, inside `AdsProvider`.
 */
export function AdLoadingLayer() {
  const labels = useAdLabels();
  return <AdLoadingOverlay theme={ortusAdTheme} labels={labels} indicator={<OrtusSpinner />} />;
}
