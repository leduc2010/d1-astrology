import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { elementName, stemBranchName, zodiacSignName } from '@/core/ui';
import {
  insightSourceMarkColor,
  OrtusCard,
  OrtusColors,
  OrtusIcons,
  OrtusPressable,
  OrtusSizes,
  OrtusSpacing,
  OrtusTag,
  OrtusText,
  SectionLabel,
  TagTone,
} from '@/designsystem';
import { BranchLink, isClearWeddingYear, isHarmonious, MatchSystem, RELATIONSHIP_HOUSES, type HouseOverlay, type SignalReason, type WeddingYear } from '@/engine';
import { grahaName } from '@/features/charts/vedicText';
import { useT, type StringKey } from '@/i18n';

import type { MatchReading, PairSide } from './matchReading';
import {
  aspectMeaning,
  doshaMeaning,
  doshaText,
  kootaMeaning,
  kootaName,
  reasonText,
  signalColor,
  systemName,
  systemSource,
} from './matchText';

type ReadingProps = { reading: MatchReading };

/** Every system's own findings, each in a card that opens on tap. */
export function SystemCards({ reading }: ReadingProps) {
  const { tf } = useT();
  return (
    <View style={styles.stack}>
      <SectionLabel text={tf('match_systems_title')} />
      <SystemCard system={MatchSystem.WESTERN}>
        <WesternBody reading={reading} />
      </SystemCard>
      <SystemCard system={MatchSystem.BAZI}>
        <BaziBody reading={reading} />
      </SystemCard>
      <SystemCard system={MatchSystem.ZIWEI}>
        <ZiweiBody reading={reading} />
      </SystemCard>
      <SystemCard system={MatchSystem.VEDIC}>
        <VedicBody reading={reading} />
      </SystemCard>
      <SystemCard system={MatchSystem.FOLK}>
        <FolkBody reading={reading} />
      </SystemCard>
    </View>
  );
}

function SystemCard({ system, children }: { system: MatchSystem; children: ReactNode }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const source = systemSource(system);
  const name = systemName(t, system);
  return (
    <OrtusCard gap={OrtusSpacing.sm}>
      <OrtusPressable
        onPress={() => setOpen(!open)}
        style={styles.header}
        accessibilityLabel={name}
        accessibilityState={{ expanded: open }}
      >
        <OrtusText variant="title" color={insightSourceMarkColor(source)} style={styles.fill}>
          {name}
        </OrtusText>
        <View style={open ? styles.flipped : undefined}>
          <OrtusIcons.ChevronDown size={OrtusSizes.iconSmall} color={OrtusColors.textMuted} />
        </View>
      </OrtusPressable>
      {open ? children : null}
    </OrtusCard>
  );
}

/** A finding as a line with a coloured dot: green supports, red asks for care. */
export function Line({ text, value }: { text: string; value?: number }) {
  return (
    <View style={styles.line}>
      <View style={[styles.dot, { backgroundColor: value === undefined ? OrtusColors.textMuted : signalColor(value) }]} />
      <OrtusText variant="caption" color={OrtusColors.textBody} style={styles.fill}>
        {text}
      </OrtusText>
    </View>
  );
}

function Sub({ text }: { text: string }) {
  return (
    <OrtusText variant="captionStrong" color={OrtusColors.textSecondary} style={styles.sub}>
      {text}
    </OrtusText>
  );
}

export function Note({ text }: { text: string }) {
  return (
    <OrtusText variant="footnote" color={OrtusColors.textMuted}>
      {text}
    </OrtusText>
  );
}

/** The reason line of a finding, as the dimension cards word it. */
function useReason(reading: MatchReading) {
  const t = useT();
  return (reason: SignalReason) => reasonText(t, reason, reading);
}

const SUPPORT = 1;
const TENSION = -1;

/** The engine's own weight for a finding with a single signal (day masters, cung phi…), for the dot colour. */
function valueOf(reading: MatchReading, system: MatchSystem, kind: SignalReason['kind']): number | undefined {
  const all = reading.dimensions.dimensions.flatMap((d) => d.signals);
  const own = all.filter((s) => s.system === system && s.reason.kind === kind);
  return own.length === 0 ? undefined : own.reduce((sum, s) => sum + s.value, 0);
}

function WesternBody({ reading }: ReadingProps) {
  const t = useT();
  const say = useReason(reading);
  const w = reading.western;
  const relevant = (list: readonly HouseOverlay[]) => list.filter((o) => RELATIONSHIP_HOUSES.includes(o.house));
  const timesKnown = reading.first.hasTime && reading.second.hasTime;
  const overlays = [
    ...relevant(w.overlaysFirstInSecond).map((overlay) => ({ overlay, firstInSecond: true })),
    ...relevant(w.overlaysSecondInFirst).map((overlay) => ({ overlay, firstInSecond: false })),
  ];
  const c = w.composite;
  return (
    <>
      <Sub text={t.tf('match_western_aspects')} />
      {w.aspects.map((aspect, i) => (
        <Line key={i} text={say({ kind: 'aspect', aspect })} value={isHarmonious(aspect) ? SUPPORT : TENSION} />
      ))}
      {[...new Set(w.aspects.map((a) => a.kind))].sort().map((kind) => (
        <Note key={kind} text={aspectMeaning(t, kind)} />
      ))}
      <Sub text={t.tf('match_western_overlays')} />
      <Note text={t.tf('match_western_overlays_meaning')} />
      {!timesKnown && overlays.length === 0 ? <Note text={t.tf('match_needs_times')} /> : null}
      {timesKnown && overlays.length === 0 ? <Note text={t.tf('match_western_overlays_none')} /> : null}
      {overlays.map((o, i) => (
        <Line key={i} text={say({ kind: 'overlay', ...o })} value={SUPPORT} />
      ))}
      <Note
        text={t.tf(
          'match_western_composite',
          zodiacSignName(t, c.sun.longitude),
          zodiacSignName(t, c.moon.longitude),
          zodiacSignName(t, c.venus.longitude),
        )}
      />
    </>
  );
}

function BaziBody({ reading }: ReadingProps) {
  const t = useT();
  const say = useReason(reading);
  const b = reading.bazi;
  const { first, second } = reading;
  const luckLine = (side: PairSide) =>
    side.luck ? t.tf('match_bazi_luck', side.name, stemBranchName(t, side.luck)) : t.tf('match_bazi_no_luck', side.name);
  const anyCrossLink = b.crossLinks.some((c) => c.links.length > 0);
  return (
    <>
      <Line text={say({ kind: 'dayMasters', bond: b.dayMasters })} value={valueOf(reading, MatchSystem.BAZI, 'dayMasters')} />
      <Line text={say({ kind: 'spousePalaces', links: b.spousePalaces })} value={valueOf(reading, MatchSystem.BAZI, 'spousePalaces')} />
      <Note text={t.tf('match_bazi_spouse_palace_meaning')} />
      {anyCrossLink ? <CrossPillars reading={reading} /> : null}
      {reading.romantic && b.firstIsSecondsSpouseStar ? <Line text={say({ kind: 'spouseStar', firstIsSecondsStar: true })} value={SUPPORT} /> : null}
      {reading.romantic && b.secondIsFirstsSpouseStar ? <Line text={say({ kind: 'spouseStar', firstIsSecondsStar: false })} value={SUPPORT} /> : null}
      {b.firstFeedsSecond ? <Line text={say({ kind: 'feeds', firstFeedsSecond: true })} value={SUPPORT} /> : null}
      {b.secondFeedsFirst ? <Line text={say({ kind: 'feeds', firstFeedsSecond: false })} value={SUPPORT} /> : null}
      <Note text={t.tf('match_bazi_useful', first.name, elementName(t, first.usefulElement))} />
      <Note text={t.tf('match_bazi_useful', second.name, elementName(t, second.usefulElement))} />
      <Note text={luckLine(first)} />
      <Note text={luckLine(second)} />
    </>
  );
}

function CrossPillars({ reading }: ReadingProps) {
  const say = useReason(reading);
  const links = reading.bazi.crossLinks.flatMap((c) => c.links);
  const harmonies = links.filter((l) => l === BranchLink.SIX_HARMONY || l === BranchLink.TRINE).length;
  const tensions = links.length - harmonies;
  return <Line text={say({ kind: 'crossPillars', harmonies, tensions })} value={harmonies - tensions} />;
}

function ZiweiBody({ reading }: ReadingProps) {
  const t = useT();
  const say = useReason(reading);
  const z = reading.ziwei;
  if (!z) return <Note text={t.tf('match_needs_times')} />;
  const none = z.firstSpouseInSecondLife.length === 0 && z.secondSpouseInFirstLife.length === 0;
  return (
    <>
      <Note text={t.tf('match_ziwei_truyen_tinh_meaning')} />
      {none ? <Note text={t.tf('match_ziwei_no_truyen_tinh')} /> : null}
      {z.firstSpouseInSecondLife.length > 0 ? (
        <Line text={say({ kind: 'truyenTinh', stars: z.firstSpouseInSecondLife, firstSpouseInSecondLife: true })} value={SUPPORT} />
      ) : null}
      {z.secondSpouseInFirstLife.length > 0 ? (
        <Line text={say({ kind: 'truyenTinh', stars: z.secondSpouseInFirstLife, firstSpouseInSecondLife: false })} value={SUPPORT} />
      ) : null}
      {z.sharedLifeStars.length > 0 ? <Line text={say({ kind: 'sharedLife', stars: z.sharedLifeStars })} value={SUPPORT} /> : null}
      <Line text={say({ kind: 'lifeElements', bond: z.lifeElements })} value={valueOf(reading, MatchSystem.ZIWEI, 'lifeElements')} />
      <Line text={say({ kind: 'bureaus', bond: z.bureaus })} value={valueOf(reading, MatchSystem.ZIWEI, 'bureaus')} />
    </>
  );
}

function VedicBody({ reading }: ReadingProps) {
  const t = useT();
  const v = reading.vedic;
  const { first, second } = reading;
  const groom = v.firstIsGroom ? first : second;
  const manglik = (side: PairSide) => t.tf(side.manglik ? 'match_vedic_manglik' : 'match_vedic_not_manglik', side.name);
  return (
    <>
      <Sub text={t.tf('match_vedic_kootas')} />
      {v.ashtakoot.kootas.map((k) => (
        <View key={k.koota} style={styles.koota}>
          <View style={styles.fill}>
            <OrtusText variant="caption" color={OrtusColors.textBody}>
              {kootaName(t, k.koota)}
            </OrtusText>
            <OrtusText variant="micro" color={OrtusColors.textMuted}>
              {kootaMeaning(t, k.koota)}
            </OrtusText>
          </View>
          <OrtusText variant="captionStrong" color={signalColor((k.points / k.max) * 2 - 1)}>
            {`${k.points}/${k.max}`}
          </OrtusText>
        </View>
      ))}
      {v.ashtakoot.doshas.length === 0 ? <Note text={t.tf('match_vedic_no_dosha')} /> : null}
      {v.ashtakoot.doshas.map((d) => (
        <View key={d.dosha} style={styles.stackTight}>
          <Line text={doshaText(t, d.dosha, d.cancelled)} value={d.cancelled ? undefined : TENSION} />
          <Note text={doshaMeaning(t, d.dosha)} />
        </View>
      ))}
      <Note text={manglik(first)} />
      <Note text={manglik(second)} />
      {first.manglik || second.manglik ? <Note text={t.tf('match_manglik_meaning')} /> : null}
      {first.male === second.male ? <Note text={t.tf('match_vedic_groom', groom.name)} /> : null}
    </>
  );
}

function FolkBody({ reading }: ReadingProps) {
  const t = useT();
  const say = useReason(reading);
  const f = reading.folk;
  return (
    <>
      <Line text={say({ kind: 'yearStems', bond: f.yearStems })} value={valueOf(reading, MatchSystem.FOLK, 'yearStems')} />
      <Line text={say({ kind: 'yearBranches', bond: f.yearBranches })} value={valueOf(reading, MatchSystem.FOLK, 'yearBranches')} />
      <Line text={say({ kind: 'naYin', bond: f.naYin })} value={valueOf(reading, MatchSystem.FOLK, 'naYin')} />
      <Line text={say({ kind: 'mansion', mansion: f.mansion })} value={valueOf(reading, MatchSystem.FOLK, 'mansion')} />
      <Note text={t.tf('match_folk_mansion_meaning')} />
    </>
  );
}

/** Each folk wedding check: the field on a year, its tag and what it means. */
const BLOCKERS: readonly (readonly ['kimLau' | 'tamTai' | 'hoangOc', StringKey, StringKey])[] = [
  ['kimLau', 'match_wedding_kim_lau', 'match_wedding_meaning_kim_lau'],
  ['tamTai', 'match_wedding_tam_tai', 'match_wedding_meaning_tam_tai'],
  ['hoangOc', 'match_wedding_hoang_oc', 'match_wedding_meaning_hoang_oc'],
];

/** Each year ahead with its folk wedding checks, then what each check that comes up means. */
export function WeddingYears({ years }: { years: readonly WeddingYear[] }) {
  const t = useT();
  return (
    <>
      <Sub text={t.tf('match_wedding_title')} />
      {years.map((y) => (
        <View key={y.year} style={styles.koota}>
          <OrtusText variant="captionStrong" color={OrtusColors.textPrimary} style={styles.fill}>
            {String(y.year)}
          </OrtusText>
          <View style={styles.tags}>
            {isClearWeddingYear(y) ? (
              <OrtusTag text={t.tf('match_wedding_clear')} tone={TagTone.Auspicious} />
            ) : (
              BLOCKERS.filter(([field]) => y[field] === true).map(([field, key]) => (
                <OrtusTag key={field} text={t.tf(key)} tone={TagTone.Gold} />
              ))
            )}
          </View>
        </View>
      ))}
      {BLOCKERS.filter(([field]) => years.some((y) => y[field] === true)).map(([field, , meaning]) => (
        <Note key={field} text={t.tf(meaning)} />
      ))}
    </>
  );
}

/** Wedding years ahead (partners) and the luck pillars and dashas both people are in now. */
export function TimingCard({ reading }: ReadingProps) {
  const t = useT();
  const line = (side: PairSide) => {
    const luck = side.luck ? stemBranchName(t, side.luck) : '–';
    return side.dasha === null
      ? t.tf('match_timing_luck_no_dasha', side.name, luck)
      : t.tf('match_timing_luck', side.name, luck, grahaName(t, side.dasha));
  };
  return (
    <OrtusCard gap={OrtusSpacing.sm}>
      <SectionLabel text={t.tf('match_timing_title')} />
      {reading.wedding ? <WeddingYears years={reading.wedding} /> : null}
      <Note text={line(reading.first)} />
      <Note text={line(reading.second)} />
    </OrtusCard>
  );
}

const styles = StyleSheet.create({
  stack: { gap: OrtusSpacing.sm },
  fill: { flex: 1 },
  // The card's own padding already surrounds the header; pull it in so a closed card stays slim.
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: OrtusSpacing.sm,
    minHeight: OrtusSizes.minTouch,
    marginVertical: -OrtusSpacing.sm,
  },
  flipped: { transform: [{ rotate: '180deg' }] },
  line: { flexDirection: 'row', gap: OrtusSpacing.sm, alignItems: 'flex-start' },
  dot: { width: OrtusSizes.dot, height: OrtusSizes.dot, borderRadius: OrtusSizes.dot / 2, marginTop: OrtusSpacing.xs },
  sub: { marginTop: OrtusSpacing.xs },
  koota: { flexDirection: 'row', alignItems: 'center', gap: OrtusSpacing.sm },
  stackTight: { gap: OrtusSpacing.xxs },
  tags: { flexDirection: 'row', gap: OrtusSpacing.xs },
});
