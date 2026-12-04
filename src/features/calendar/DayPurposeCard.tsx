import { useMemo, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { usePartners, usePrimaryProfile } from '@/core/data';
import { listText } from '@/core/ui';
import {
  ColorDot,
  OrtusCard,
  OrtusChip,
  OrtusColors as c,
  OrtusLinkButton,
  OrtusSizes,
  OrtusSpacing,
  OrtusTag,
  OrtusText,
  SectionLabel,
  TagTone,
} from '@/designsystem';
import { DAY_PURPOSES, type DayAlmanac, type DayPurpose, judgeDay } from '@/engine';
import { useT } from '@/i18n';

import { OWNER, peopleOf, personIdKey, personIdsOf, type PickPerson, purposeKey, readFor } from './goodDaysModel';
import { blockText, hoursText, levelName, levelTone, purposeName, signalText } from './goodDaysText';

export type DayPurposeCardProps = {
  day: DayAlmanac;
  /** The purpose the page was opened for, if any. */
  initialPurpose: DayPurpose | null;
  /** Person keys the page was opened for ("owner,5"); none reads for the owner. */
  peopleKeys: string | undefined;
  /** Opens the picker for a purpose key and the person keys the card reads for. */
  onFindDays: (purpose: string, people: readonly string[]) => void;
  style?: StyleProp<ViewStyle>;
};

/** "This day for…": pick an undertaking and see whether the day suits it, and why (P14). */
export function DayPurposeCard({ peopleKeys, ...rest }: DayPurposeCardProps) {
  const profile = usePrimaryProfile();
  const partners = usePartners();
  const chosen = useMemo(() => {
    // Wait for both, so a card never reads for a partner alone while the owner loads.
    if (profile === undefined || partners === undefined) return [];
    const all = peopleOf(profile, partners);
    const picked = personIdsOf(peopleKeys)
      .map((id) => all.find((p) => p.id === id))
      .filter((p): p is PickPerson => p !== undefined);
    if (picked.length > 0) return picked;
    const owner = all.find((p) => p.id === OWNER);
    return owner ? [owner] : [];
  }, [profile, partners, peopleKeys]);
  if (chosen.length === 0) return null;
  return <DayPurposeView chosen={chosen} {...rest} />;
}

export type DayPurposeViewProps = Omit<DayPurposeCardProps, 'peopleKeys'> & {
  /** The people the page was opened for (a wedding pair, or one person). */
  chosen: readonly PickPerson[];
};

export function DayPurposeView({ day, initialPurpose, chosen, onFindDays, style }: DayPurposeViewProps) {
  const t = useT();
  const [purpose, setPurpose] = useState<DayPurpose | null>(initialPurpose);
  return (
    <OrtusCard gap={OrtusSpacing.sm} style={style}>
      <SectionLabel text={t.tf('day_purpose_label')} />
      <View style={styles.chips}>
        {DAY_PURPOSES.map((p) => (
          <OrtusChip key={p} text={purposeName(t, p)} selected={p === purpose} onPress={() => setPurpose(p)} style={styles.chip} />
        ))}
      </View>
      {purpose === null ? (
        <OrtusText variant="caption" color={c.textSecondary}>
          {t.tf('day_purpose_hint')}
        </OrtusText>
      ) : (
        <Verdict
          day={day}
          purpose={purpose}
          people={readFor(purpose, chosen[0] ?? null, chosen[1] ?? null)}
          onFindDays={onFindDays}
        />
      )}
    </OrtusCard>
  );
}

function Verdict({
  day,
  purpose,
  people,
  onFindDays,
}: {
  day: DayAlmanac;
  purpose: DayPurpose;
  people: readonly PickPerson[];
  onFindDays: DayPurposeCardProps['onFindDays'];
}) {
  const t = useT();
  const j = judgeDay(day, purpose, people.map((p) => p.year.branch));
  const branch = day.dayPillar.branch;
  const tag =
    j.level !== null
      ? { text: levelName(t, j.level), tone: levelTone(j.level) }
      : j.blocks.length > 0
        ? { text: t.tf('day_purpose_avoid'), tone: TagTone.Inauspicious }
        : { text: t.tf('day_purpose_plain'), tone: TagTone.Neutral };
  // An officer against the purpose is said once, as the block that rules the day out.
  const signals = j.signals.filter((s) => !(s.kind === 'officer' && s.value < 0));
  return (
    <View style={styles.verdict}>
      <View style={styles.tagRow}>
        <OrtusTag text={tag.text} tone={tag.tone} />
        <OrtusText variant="caption" color={c.textSecondary} style={styles.shrink}>
          {t.tf('day_purpose_for', listText(t, people.map((p) => p.name)))}
        </OrtusText>
      </View>
      {j.blocks.map((b, i) => (
        <Reason key={`b${i}`} text={blockText(t, b, people, branch)} value={-1} />
      ))}
      {signals.map((s, i) => (
        <Reason key={`s${i}`} text={signalText(t, s, people, branch)} value={s.value} />
      ))}
      {j.blocks.length === 0 ? (
        <OrtusText variant="footnote" color={c.textMuted}>
          {hoursText(t, j.hours)}
        </OrtusText>
      ) : null}
      <OrtusLinkButton
        text={t.tf('day_purpose_find')}
        onPress={() => onFindDays(purposeKey(purpose), people.map((p) => personIdKey(p.id)))}
        style={styles.link}
      />
    </View>
  );
}

function Reason({ text, value }: { text: string; value: number }) {
  if (text === '') return null;
  const color = value > 0 ? c.auspicious.content : value < 0 ? c.inauspicious.content : c.textMuted;
  return (
    <View style={styles.reason}>
      <ColorDot color={color} size={OrtusSizes.dotSmall} style={styles.dot} />
      <OrtusText variant="caption" color={c.textBody} style={styles.shrink}>
        {text}
      </OrtusText>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: OrtusSpacing.xs },
  chip: { maxWidth: '100%' },
  verdict: { gap: OrtusSpacing.xs },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: OrtusSpacing.xs },
  reason: { flexDirection: 'row', alignItems: 'flex-start', gap: OrtusSpacing.xs },
  dot: { marginTop: OrtusSpacing.tight },
  shrink: { flexShrink: 1 },
  link: { alignSelf: 'flex-start' },
});
