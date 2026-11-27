import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { VedicChartStyle } from '@/core/model';
import { zodiacSignNameOf } from '@/core/ui';
import {
  OrtusColors as c,
  OrtusBottomSheet,
  OrtusCard,
  OrtusChip,
  OrtusLinkButton,
  OrtusSectionCard,
  OrtusSegmentedControl,
  OrtusSizes,
  OrtusSpacing,
  OrtusStroke,
  OrtusText,
  SectionLabel,
} from '@/designsystem';
import { Dignity, Graha, GRAHAS, Karaka, NAKSHATRA_INFO, Varga, type Mahadasha } from '@/engine';
import { useT } from '@/i18n';

import { VEDIC_PAGE_VARGAS } from '../model/birthCharts';
import type { VedicView } from '../model/chartViews';
import {
  dignityName,
  ganaName,
  grahaMeaning,
  grahaName,
  grahaShort,
  nakshatraDescription,
  nakshatraName,
  nakshatraSymbol,
  pointText,
  vargaHint,
  vargaName,
  VEDIC_TERMS,
  yearOfJd,
  yogaBasis,
  yogaDescription,
  yogaName,
  yoniName,
} from '../vedicText';
import { VedicChartDiagram } from './VedicChartDiagram';

/** The Moon within this many degrees of a nakshatra edge is flagged as birth-time sensitive. */
const NAKSHATRA_EDGE_WARNING = 0.5;

type CardProps = { vedic: VedicView };

/** The chart drawing with its varga switch (D1/D9/D10) and North/South style chips. */
export function VedicChartCard({
  vedic,
  chartStyle,
  onChartStyle,
}: CardProps & { chartStyle: VedicChartStyle; onChartStyle: (s: VedicChartStyle) => void }) {
  const t = useT();
  const [index, setIndex] = useState(0);
  const varga = VEDIC_PAGE_VARGAS[index]!;
  const vchart = vedic.vargas.get(varga)!;
  const moonSign = vchart.signs.get(Graha.MOON)!;
  const firstSign = vchart.lagnaSign ?? moonSign;
  const styleName = t.tf(chartStyle === VedicChartStyle.NORTH ? 'vedic_style_north' : 'vedic_style_south');
  return (
    <OrtusCard gap={OrtusSpacing.sm}>
      <View style={styles.chips}>
        <OrtusChip
          text={t.tf('vedic_style_north')}
          selected={chartStyle === VedicChartStyle.NORTH}
          onPress={() => onChartStyle(VedicChartStyle.NORTH)}
        />
        <OrtusChip
          text={t.tf('vedic_style_south')}
          selected={chartStyle === VedicChartStyle.SOUTH}
          onPress={() => onChartStyle(VedicChartStyle.SOUTH)}
        />
      </View>
      <VedicChartDiagram
        style={chartStyle}
        firstSign={firstSign}
        signs={vchart.signs}
        shortName={(g) => grahaShort(t, g)}
        retrograde={(g) => varga === Varga.D1 && vedic.chart.grahas.get(g)!.retrograde}
        lagnaLabel={vchart.lagnaSign !== null ? t.tf('vedic_lagna_short') : null}
        centreLabel={vargaName(t, varga)}
        description={t.tf('vedic_chart_description', vargaName(t, varga), styleName, vargaHint(t, varga))}
      />
      <OrtusSegmentedControl
        options={VEDIC_PAGE_VARGAS.map((v) => `D${v}`)}
        selectedIndex={index}
        onSelect={setIndex}
        compact
      />
      <OrtusText variant="caption" color={c.textSecondary}>
        <OrtusText variant="caption" color={c.textPrimary}>
          {vargaName(t, varga)}
        </OrtusText>
        {' — '}
        {vargaHint(t, varga)}
      </OrtusText>
      {!vedic.hasTime ? (
        <OrtusText variant="caption" color={c.textSecondary}>
          {t.tf('vedic_moon_chart_note')}
        </OrtusText>
      ) : null}
    </OrtusCard>
  );
}

/** Each graha: sign, degree, nakshatra and pada, then house, dignity and flags. */
export function VedicGrahasCard({ vedic }: CardProps) {
  const t = useT();
  return (
    <OrtusSectionCard title={t.tf('vedic_grahas_title')}>
      {GRAHAS.map((g) => {
        const p = vedic.chart.grahas.get(g)!;
        const flags = [
          p.house !== null ? t.tf('vedic_house', p.house) : null,
          g !== Graha.RAHU && g !== Graha.KETU ? dignityName(t, p.dignity) : null,
          p.retrograde ? t.tf('vedic_retrograde') : null,
          p.combust ? t.tf('vedic_combust') : null,
          vedic.vargottama.includes(g) ? t.tf('vedic_vargottama') : null,
        ].filter((x): x is string => x !== null);
        const strong = p.dignity === Dignity.EXALTED || p.dignity === Dignity.OWN || p.dignity === Dignity.MOOLATRIKONA;
        const weak = p.dignity === Dignity.DEBILITATED;
        return (
          <View key={g} style={styles.grahaRow}>
            <View style={styles.grahaMark}>
              <OrtusText variant="title" color={c.accentLight}>
                {grahaShort(t, g)}
              </OrtusText>
            </View>
            <View style={styles.flex}>
              <OrtusText variant="body" color={c.textPrimary}>
                {grahaName(t, g)}
              </OrtusText>
              <OrtusText variant="caption" color={c.textBody}>
                {pointText(t, p)}
              </OrtusText>
              <OrtusText variant="footnote" color={weak ? c.danger : strong ? c.success : c.textSecondary}>
                {flags.join(' · ')}
              </OrtusText>
            </View>
          </View>
        );
      })}
    </OrtusSectionCard>
  );
}

/** The Moon's nakshatra: name, pada, ruler, gana and yoni. */
export function VedicNakshatraCard({ vedic }: CardProps) {
  const t = useT();
  const moon = vedic.chart.grahas.get(Graha.MOON)!;
  const info = NAKSHATRA_INFO[moon.nakshatra.nakshatra]!;
  const nearEdge = moon.nakshatra.edgeDistance < NAKSHATRA_EDGE_WARNING;
  return (
    <OrtusSectionCard title={t.tf('vedic_nakshatra_title')}>
      <View>
        <OrtusText variant="subtitle" color={c.textPrimary}>
          {nakshatraName(t, info.index)}
        </OrtusText>
        <OrtusText variant="caption" color={c.textSecondary}>
          {t.tf('vedic_pada', moon.nakshatra.pada)} · {zodiacSignNameOf(t, moon.sign)}
        </OrtusText>
      </View>
      <OrtusText variant="body" color={c.textBody}>
        {nakshatraDescription(t, info.index)}
      </OrtusText>
      <Fact label={t.tf('vedic_nakshatra_symbol')} value={nakshatraSymbol(t, info.index)} />
      <Fact label={t.tf('vedic_nakshatra_lord')} value={grahaName(t, info.lord)} />
      <Fact label={t.tf('vedic_gana')} value={ganaName(t, info.gana)} />
      <Fact label={t.tf('vedic_yoni')} value={yoniName(t, info.yoni)} />
      {!vedic.hasTime ? (
        <OrtusText variant="footnote" color={c.textMuted}>
          {t.tf('vedic_nakshatra_no_time')}
        </OrtusText>
      ) : nearEdge ? (
        <OrtusText variant="footnote" color={c.textMuted}>
          {t.tf('vedic_nakshatra_edge')}
        </OrtusText>
      ) : null}
    </OrtusSectionCard>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <OrtusText variant="caption" color={c.textSecondary} style={styles.flex}>
        {label}
      </OrtusText>
      <OrtusText variant="caption" color={c.textPrimary}>
        {value}
      </OrtusText>
    </View>
  );
}

/** A karaka's meaning, quietly under its row. */
function Meaning({ text }: { text: string | null }) {
  return text ? (
    <OrtusText variant="footnote" color={c.textMuted} style={styles.meaning}>
      {text}
    </OrtusText>
  ) : null;
}

/** Vimshottari mahadashas with years; the running one stands out and can show its sub-periods. */
export function VedicDashaCard({ vedic }: CardProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const now = vedic.currentDasha;
  // From the one running at birth to two after today's: enough for a life, without the far future.
  const nowIndex = now ? vedic.dashas.indexOf(now.mahadasha) : 0;
  const shown = vedic.dashas.slice(0, Math.min(vedic.dashas.length, nowIndex + 3));
  return (
    <OrtusSectionCard title={t.tf('vedic_dasha_title')}>
      <OrtusText variant="caption" color={c.textSecondary}>
        {t.tf('vedic_dasha_hint')}
      </OrtusText>
      {now ? (
        <OrtusText variant="body" color={c.accentLight}>
          {t.tf(
            'vedic_dasha_now',
            grahaName(t, now.mahadasha.lord),
            grahaName(t, now.antardasha.lord),
            yearOfJd(now.antardasha.endJd),
          )}
        </OrtusText>
      ) : null}
      {shown.map((md) => (
        <DashaRow key={md.startJd} md={md} current={md === now?.mahadasha} />
      ))}
      {now ? (
        <>
          <OrtusLinkButton text={t.tf('vedic_dasha_show_sub')} onPress={() => setOpen((o) => !o)} />
          {open
            ? now.mahadasha.antardashas.map((ad) => (
                <View key={ad.startJd} style={styles.subRow}>
                  <OrtusText
                    variant="caption"
                    color={ad === now.antardasha ? c.accentLight : c.textBody}
                    style={styles.flex}
                  >
                    {grahaName(t, ad.lord)}
                  </OrtusText>
                  <OrtusText variant="caption" color={c.textSecondary}>
                    {t.tf('vedic_dasha_years', yearOfJd(ad.startJd), yearOfJd(ad.endJd))}
                  </OrtusText>
                </View>
              ))
            : null}
        </>
      ) : null}
    </OrtusSectionCard>
  );
}

function DashaRow({ md, current }: { md: Mahadasha; current: boolean }) {
  const t = useT();
  return (
    <View style={[styles.dashaRow, current ? styles.dashaCurrent : null]}>
      <OrtusText variant="body" color={current ? c.accentLight : c.textPrimary} style={styles.flex}>
        {grahaName(t, md.lord)}
      </OrtusText>
      <OrtusText variant="caption" color={current ? c.accentLight : c.textSecondary}>
        {t.tf('vedic_dasha_years', yearOfJd(md.startJd), yearOfJd(md.endJd))}
      </OrtusText>
    </View>
  );
}

/** Lagna, Atmakaraka, Darakaraka, Upapada and the notable yogas. */
export function VedicMarksCard({ vedic }: CardProps) {
  const t = useT();
  const ak = vedic.karakas.get(Karaka.ATMA)!;
  const dk = vedic.karakas.get(Karaka.DARA)!;
  const degree = (g: Graha) => `${Math.floor(vedic.chart.grahas.get(g)!.degree)}°`;
  const lagna = vedic.chart.lagna;
  return (
    <OrtusSectionCard title={t.tf('vedic_marks_title')}>
      {lagna ? <Fact label={t.tf('vedic_mark_lagna')} value={pointText(t, lagna)} /> : null}
      <Fact label={t.tf('vedic_mark_ak')} value={t.tf('vedic_mark_value', grahaName(t, ak), degree(ak))} />
      <Meaning text={grahaMeaning(t, ak)} />
      <Fact label={t.tf('vedic_mark_dk')} value={t.tf('vedic_mark_value', grahaName(t, dk), degree(dk))} />
      <Meaning text={grahaMeaning(t, dk)} />
      {vedic.upapada !== null ? (
        <Fact label={t.tf('vedic_mark_ul')} value={zodiacSignNameOf(t, vedic.upapada)} />
      ) : null}
      <SectionLabel text={t.tf('vedic_yogas_title')} style={styles.yogasLabel} />
      {vedic.yogas.length === 0 ? (
        <OrtusText variant="caption" color={c.textSecondary}>
          {t.tf('vedic_yogas_none')}
        </OrtusText>
      ) : (
        vedic.yogas.map((m) => (
          <View key={m.yoga}>
            <OrtusText variant="body" color={c.textPrimary}>
              {yogaName(t, m.yoga)}
            </OrtusText>
            <OrtusText variant="caption" color={c.textBody}>
              {yogaDescription(t, m.yoga)}
            </OrtusText>
            <OrtusText variant="footnote" color={c.textSecondary}>
              {yogaBasis(t, m)}
            </OrtusText>
          </View>
        ))
      )}
    </OrtusSectionCard>
  );
}

/** Short meanings of the Sanskrit words the page uses. */
export function VedicGlossarySheet({ onDismiss }: { onDismiss: () => void }) {
  const t = useT();
  return (
    <OrtusBottomSheet title={t.tf('vedic_glossary_title')} onDismiss={onDismiss}>
      <View style={styles.glossary}>
        {VEDIC_TERMS.map((key) => (
          <OrtusText key={key} variant="caption" color={c.textBody}>
            {t.tf(key)}
          </OrtusText>
        ))}
      </View>
    </OrtusBottomSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chips: { flexDirection: 'row', gap: OrtusSpacing.xs },
  grahaRow: { flexDirection: 'row', gap: OrtusSpacing.sm, alignItems: 'flex-start' },
  grahaMark: { width: OrtusSizes.listIconBox, alignItems: 'center', paddingTop: OrtusSpacing.hair },
  fact: { flexDirection: 'row', gap: OrtusSpacing.sm, alignItems: 'baseline' },
  dashaRow: { flexDirection: 'row', alignItems: 'baseline', paddingVertical: OrtusSpacing.hair },
  dashaCurrent: { borderLeftWidth: OrtusStroke.control, borderLeftColor: c.accent, paddingLeft: OrtusSpacing.xs },
  subRow: { flexDirection: 'row', paddingLeft: OrtusSpacing.md },
  yogasLabel: { marginTop: OrtusSpacing.xs },
  meaning: { marginTop: -OrtusSpacing.xs },
  glossary: { gap: OrtusSpacing.sm },
});
