import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { NameSeal, stemBranchName } from '@/core/ui';
import {
  asCard,
  insightSourceMarkColor,
  OrtusCard,
  OrtusCardRow,
  OrtusColors,
  OrtusIcons,
  OrtusLinkButton,
  OrtusSizes,
  OrtusSpacing,
  OrtusStroke,
  OrtusTag,
  OrtusText,
  OrtusToneCard,
  SectionLabel,
  type ToneColors,
} from '@/designsystem';
import type { DimensionReading, Signal } from '@/engine';
import { useT } from '@/i18n';

import { MatchRadar } from './MatchRadar';
import type { MatchReading, PairSide } from './matchReading';
import {
  coupleLabel,
  coupleTag,
  levelText,
  dimensionLevelName,
  dimensionName,
  levelTone,
  signalColor,
  signalText,
  systemName,
  systemSource,
} from './matchText';

type ReadingProps = { reading: MatchReading };

/** Both seals joined by a gold thread, the couple label and the five-dimension web. */
export function MatchHero({ reading }: ReadingProps) {
  const { tf } = useT();
  const t = useT();
  return (
    <OrtusCard gap={OrtusSpacing.md}>
      <View style={styles.row}>
        <SealWithName side={reading.first} />
        <View style={[styles.row, styles.fill]}>
          <View style={styles.thread} />
          <OrtusIcons.Sparkle size={OrtusSizes.cardStar} color={OrtusColors.accent} />
          <View style={styles.thread} />
        </View>
        <SealWithName side={reading.second} />
      </View>
      <View style={styles.centred}>
        <OrtusText variant="headerTitle" color={OrtusColors.accentLight} style={styles.center}>
          {coupleLabel(t, reading.couple)}
        </OrtusText>
        <OrtusText variant="caption" color={OrtusColors.textBody} style={styles.center}>
          {coupleTag(t, reading.couple)}
        </OrtusText>
        <OrtusText variant="footnote" color={OrtusColors.textMuted} style={styles.center}>
          {tf('match_couple_hint')}
        </OrtusText>
      </View>
      <MatchRadar dimensions={reading.dimensions.dimensions} romantic={reading.romantic} />
      <OrtusText variant="footnote" color={OrtusColors.textMuted} style={styles.center}>
        {tf('match_hero_hint')}
      </OrtusText>
    </OrtusCard>
  );
}

function SealWithName({ side }: { side: PairSide }) {
  const t = useT();
  return (
    <View style={[styles.fill, styles.seal]}>
      <NameSeal name={side.name} branch={side.lunarYear.branch} />
      <OrtusText variant="title" color={OrtusColors.textPrimary} style={styles.center} numberOfLines={1}>
        {side.name}
      </OrtusText>
      <OrtusText variant="caption" color={OrtusColors.textSecondary}>
        {stemBranchName(t, side.lunarYear)}
      </OrtusText>
    </View>
  );
}

/** The clearest supports and tensions across the five systems. */
export function StrengthsAndCares({ reading }: ReadingProps) {
  const { tf } = useT();
  const c = OrtusColors;
  return (
    <OrtusCardRow>
      <PointsCard
        label={tf('match_strengths')}
        signals={reading.dimensions.strengths}
        empty={tf('match_strengths_empty')}
        tone={asCard(c.auspicious, c.auspicious.content)}
        reading={reading}
      />
      <PointsCard
        label={tf('match_cares')}
        signals={reading.dimensions.cares}
        empty={tf('match_cares_empty')}
        tone={asCard(c.inauspicious, c.inauspicious.content)}
        reading={reading}
      />
    </OrtusCardRow>
  );
}

type PointsCardProps = { label: string; signals: readonly Signal[]; empty: string; tone: ToneColors; reading: MatchReading };

function PointsCard({ label, signals, empty, tone, reading }: PointsCardProps) {
  const t = useT();
  return (
    <OrtusToneCard label={label} tone={tone} style={styles.fill}>
      {signals.length === 0 ? (
        <OrtusText variant="caption" color={OrtusColors.textMuted}>
          {empty}
        </OrtusText>
      ) : (
        signals.map((s, i) => (
          <View key={i} style={styles.point}>
            <OrtusText variant="caption" color={OrtusColors.textBody}>
              {signalText(t, s, reading)}
            </OrtusText>
            <OrtusText variant="micro" color={insightSourceMarkColor(systemSource(s.system))}>
              {systemName(t, s.system)}
            </OrtusText>
          </View>
        ))
      )}
    </OrtusToneCard>
  );
}

/** The five dimensions, each with its level, how many systems agree, and what they rest on. */
export function DimensionCards({ reading }: ReadingProps) {
  const { tf } = useT();
  return (
    <View style={styles.stack}>
      <SectionLabel text={tf('match_dimensions_title')} />
      {reading.dimensions.dimensions.map((d) => (
        <DimensionCard key={d.dimension} reading={d} pair={reading} />
      ))}
    </View>
  );
}

function DimensionCard({ reading, pair }: { reading: DimensionReading; pair: MatchReading }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const name = dimensionName(t, reading.dimension, pair.romantic);
  const level = dimensionLevelName(t, reading.level);
  return (
    <OrtusCard gap={OrtusSpacing.sm}>
      <View style={styles.spread} accessible accessibilityLabel={`${name}: ${level}`}>
        <OrtusText variant="title" color={OrtusColors.textPrimary} style={styles.fill}>
          {name}
        </OrtusText>
        <OrtusTag text={level} tone={levelTone(reading.level)} />
      </View>
      <OrtusText variant="caption" color={OrtusColors.textSecondary}>
        {reading.available === 0 ? t.tf('match_no_signals') : t.tf('match_agree', String(reading.agreeing), String(reading.available))}
      </OrtusText>
      {reading.available > 0 ? (
        <OrtusText variant="callout" color={OrtusColors.textBody}>
          {levelText(t, reading.dimension, reading.level, pair.romantic)}
        </OrtusText>
      ) : null}
      {open
        ? reading.signals.map((s, i) => (
            <View key={i} style={styles.signal}>
              <View style={[styles.dot, { backgroundColor: signalColor(s.value) }]} />
              <View style={styles.fill}>
                <OrtusText variant="caption" color={OrtusColors.textBody}>
                  {signalText(t, s, pair)}
                </OrtusText>
                <OrtusText variant="micro" color={insightSourceMarkColor(systemSource(s.system))}>
                  {systemName(t, s.system)}
                </OrtusText>
              </View>
            </View>
          ))
        : null}
      {reading.signals.length > 0 ? (
        <OrtusLinkButton
          text={t.tf(open ? 'match_reasons_hide' : 'match_reasons_show')}
          onPress={() => setOpen(!open)}
          trailingIcon={open ? undefined : OrtusIcons.ChevronDown}
        />
      ) : null}
    </OrtusCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  fill: { flex: 1 },
  center: { textAlign: 'center' },
  centred: { alignItems: 'center', gap: OrtusSpacing.xxs },
  seal: { alignItems: 'center', gap: OrtusSpacing.xs },
  thread: { flex: 1, height: OrtusStroke.hairline, backgroundColor: OrtusColors.accent },
  stack: { gap: OrtusSpacing.sm },
  spread: { flexDirection: 'row', alignItems: 'center', gap: OrtusSpacing.sm },
  point: { gap: OrtusSpacing.xxs },
  signal: { flexDirection: 'row', gap: OrtusSpacing.sm, alignItems: 'flex-start' },
  dot: { width: OrtusSizes.dot, height: OrtusSizes.dot, borderRadius: OrtusSizes.dot / 2, marginTop: OrtusSpacing.xs },
});
