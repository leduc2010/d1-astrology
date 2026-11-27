import { createAdTheme, type AdTheme } from 'rn-ads';

import { OrtusColors } from './colors';
import { OrtusSizes, OrtusSpacing, OrtusStroke } from './dimens';
import { OrtusRadii } from './shapes';
import { OrtusTypography as T } from './typography';

/**
 * The rn-ads templates in Ortus clothes (C13): the neutral grey ad card, Ortus type, radii and
 * spacing, so ads match the app's rhythm yet never pass for a reading. Ads keep their own colours
 * (`OrtusColors.ad`), never the app's gold.
 */
export const ortusAdTheme: AdTheme = createAdTheme({
  colors: {
    surface: OrtusColors.ad.surface,
    border: OrtusColors.ad.border,
    control: OrtusColors.ad.control,
    media: OrtusColors.ad.media,
    title: OrtusColors.ad.title,
    body: OrtusColors.ad.body,
    caption: OrtusColors.ad.caption,
    cta: OrtusColors.ad.cta,
    onCta: OrtusColors.ad.onCta,
    scrim: OrtusColors.scrim,
    panel: OrtusColors.surfaceSolid,
    panelText: OrtusColors.textSecondary,
  },
  radius: {
    card: OrtusRadii.ad,
    media: OrtusRadii.adMedia,
    pill: OrtusRadii.pill,
    icon: OrtusRadii.iconBox,
    badge: OrtusRadii.pill,
  },
  spacing: {
    hair: OrtusSpacing.hair,
    tight: OrtusSpacing.tight,
    xs: OrtusSpacing.xs,
    sm: OrtusSpacing.sm,
    md: OrtusSpacing.screen,
  },
  sizes: {
    icon: OrtusSizes.listIconBox,
    compactIcon: OrtusSizes.avatar,
    ctaHeight: OrtusSizes.buttonHeightSmall,
    ctaMinWidth: OrtusSizes.buttonMinWidth,
    touch: OrtusSizes.minTouch,
    border: OrtusStroke.hairline,
  },
  text: {
    badge: T.label,
    advertiser: T.captionSmall,
    headline: T.title,
    body: T.caption,
    cta: T.buttonSmall,
    loading: T.caption,
  },
});
