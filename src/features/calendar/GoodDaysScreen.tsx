import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  capitalized,
  datePattern,
  fullDateText,
  OrtusScreen,
  Reveal,
  stemBranchName,
  type UiText,
  useAdOpen,
  useResumedOnly,
  weekdayText,
} from '@/core/ui';
import {
  DateBadge,
  Disclaimer,
  OrtusBottomSheet,
  OrtusCard,
  OrtusChip,
  OrtusColors as c,
  OrtusPressable,
  OrtusRadioOption,
  OrtusSpacing,
  OrtusStroke,
  OrtusTag,
  OrtusText,
  OrtusTopBar,
  SectionLabel,
} from '@/designsystem';
import { type CivilDate, DAY_PURPOSES, type DayJudgement, DayPurpose, isoDate } from '@/engine';
import { useT } from '@/i18n';
import { goBack, navigateToDayFor } from '@/navigation/routes';

import {
  DAY_SPANS,
  type GoodDaysMonth,
  type GoodDaysState,
  mainSignals,
  monthChoices,
  personIdKey,
  type PickPerson,
  type PickRange,
  purposeKey,
} from './goodDaysModel';
import { hoursText, levelName, levelTone, lunarDayText, personLabel, purposeName, signalText } from './goodDaysText';
import { type GoodDaysModel, useGoodDaysModel } from './useGoodDaysModel';

type Ready = Extract<GoodDaysState, { kind: 'Ready' }>;

/** Pick a good day for an undertaking, read the traditional way (P14). */
export function GoodDaysScreen({ initialPurpose, initialPeople }: { initialPurpose?: string; initialPeople?: string }) {
  const model = useGoodDaysModel(initialPurpose, initialPeople);
  const onBack = useResumedOnly(goBack);
  const openDay = useAdOpen(navigateToDayFor);
  return <GoodDaysContent model={model} onBack={onBack} onOpenDay={openDay} />;
}

export type GoodDaysContentProps = {
  model: GoodDaysModel;
  onBack: () => void;
  onOpenDay: (date: CivilDate, purpose: string, people: readonly string[]) => void;
};

export function GoodDaysContent({ model, onBack, onOpenDay }: GoodDaysContentProps) {
  const t = useT();
  const { state } = model;
  return (
    <OrtusScreen
      header={<OrtusTopBar title={t.tf('good_days_title')} onBack={onBack} backAccessibilityLabel={t.tf('good_days_back')} />}
    >
      <Reveal index={0}>
        <OrtusText variant="body" color={c.textSecondary}>
          {t.tf('good_days_intro')}
        </OrtusText>
      </Reveal>
      {state.kind === 'NoProfile' ? (
        <OrtusCard gap={OrtusSpacing.xs}>
          <OrtusText variant="title" color={c.textPrimary}>
            {t.tf('good_days_no_profile_title')}
          </OrtusText>
          <OrtusText variant="caption" color={c.textBody}>
            {t.tf('good_days_no_profile_body')}
          </OrtusText>
        </OrtusCard>
      ) : null}
      {state.kind === 'Ready' ? (
        <>
          <Reveal index={1}>
            <Choices state={state} model={model} />
          </Reveal>
          <Reveal index={2}>
            <Results state={state} onOpenDay={onOpenDay} />
          </Reveal>
        </>
      ) : null}
      <Disclaimer text={t.tf('good_days_disclaimer')} />
    </OrtusScreen>
  );
}

function Choices({ state, model }: { state: Ready; model: GoodDaysModel }) {
  const t = useT();
  const [pickingMonth, setPickingMonth] = useState(false);
  return (
    <OrtusCard gap={OrtusSpacing.md}>
      <ChipGroup label={t.tf('good_days_purpose_label')}>
        {DAY_PURPOSES.map((p) => (
          <OrtusChip key={p} text={purposeName(t, p)} selected={p === state.purpose} onPress={() => model.onPurpose(p)} style={styles.chip} />
        ))}
      </ChipGroup>
      <ChipGroup label={t.tf('good_days_person_label')}>
        {state.people.map((p) => (
          <OrtusChip
            key={personIdKey(p.id)}
            text={personLabel(t, p)}
            selected={p.id === state.first.id}
            onPress={() => model.onFirst(p.id)}
            style={styles.chip}
          />
        ))}
      </ChipGroup>
      {state.purpose === DayPurpose.WEDDING && state.people.length > 1 ? (
        <ChipGroup label={t.tf('good_days_second_label')} hint={t.tf('good_days_second_hint')}>
          <OrtusChip text={t.tf('good_days_second_none')} selected={state.second === null} onPress={() => model.onSecond(null)} />
          {state.people
            .filter((p) => p.id !== state.first.id)
            .map((p) => (
              <OrtusChip
                key={personIdKey(p.id)}
                text={personLabel(t, p)}
                selected={state.second?.id === p.id}
                onPress={() => model.onSecond(p.id)}
                style={styles.chip}
              />
            ))}
        </ChipGroup>
      ) : null}
      <ChipGroup label={t.tf('good_days_range_label')}>
        {DAY_SPANS.map((days) => (
          <OrtusChip
            key={days}
            text={t.tf('good_days_range_days', days)}
            selected={state.range.kind === 'days' && state.range.days === days}
            onPress={() => model.onRange({ kind: 'days', days })}
          />
        ))}
        <OrtusChip
          text={state.range.kind === 'month' ? monthName(t, state.range) : t.tf('good_days_range_month')}
          selected={state.range.kind === 'month'}
          onPress={() => setPickingMonth(true)}
        />
      </ChipGroup>
      {pickingMonth ? (
        <MonthSheet today={state.today} range={state.range} onPick={model.onRange} onDismiss={() => setPickingMonth(false)} />
      ) : null}
    </OrtusCard>
  );
}

const monthName = (t: UiText, month: { year: number; month: number }): string =>
  capitalized(datePattern(t, 'date_month_year_pattern', { year: month.year, month: month.month, day: 1 }), t.language);

function ChipGroup({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <SectionLabel text={label} />
      <View style={styles.chips}>{children}</View>
      {hint ? (
        <OrtusText variant="footnote" color={c.textMuted}>
          {hint}
        </OrtusText>
      ) : null}
    </View>
  );
}

type MonthSheetProps = { today: CivilDate; range: PickRange; onPick: (r: PickRange) => void; onDismiss: () => void };

function MonthSheet({ today, range, onPick, onDismiss }: MonthSheetProps) {
  const t = useT();
  const months = monthChoices(today);
  return (
    <OrtusBottomSheet onDismiss={onDismiss} title={t.tf('good_days_month_sheet_title')}>
      {(close) => (
        <View style={styles.options}>
          {months.map((m) => (
            <OrtusRadioOption
              key={isoDate(m)}
              text={monthName(t, m)}
              selected={range.kind === 'month' && range.year === m.year && range.month === m.month}
              onPress={() => {
                onPick({ kind: 'month', year: m.year, month: m.month });
                close();
              }}
            />
          ))}
        </View>
      )}
    </OrtusBottomSheet>
  );
}

function Results({ state, onOpenDay }: { state: Ready; onOpenDay: GoodDaysContentProps['onOpenDay'] }) {
  const t = useT();
  const total = state.months.reduce((n, m) => n + m.days.length, 0);
  if (total === 0) {
    return (
      <OrtusCard gap={OrtusSpacing.xs}>
        <OrtusText variant="title" color={c.textPrimary}>
          {t.tf('good_days_empty_title')}
        </OrtusText>
        <OrtusText variant="caption" color={c.textBody}>
          {t.tf('good_days_empty_body')}
        </OrtusText>
      </OrtusCard>
    );
  }
  const open = (date: CivilDate) => onOpenDay(date, purposeKey(state.purpose), state.readFor.map((p) => personIdKey(p.id)));
  return (
    <View style={styles.results}>
      <OrtusText variant="captionStrong" color={c.accent}>
        {t.tf('good_days_count', total)}
      </OrtusText>
      {state.months.map((month) => (
        <MonthBlock key={isoDate(month.first)} month={month} people={state.readFor} onOpen={open} />
      ))}
    </View>
  );
}

function MonthBlock({ month, people, onOpen }: { month: GoodDaysMonth; people: readonly PickPerson[]; onOpen: (d: CivilDate) => void }) {
  const t = useT();
  return (
    <View style={styles.group}>
      <SectionLabel text={monthName(t, month.first)} />
      <OrtusCard contentPadding={OrtusSpacing.none}>
        {month.days.map((j, i) => (
          <DayRow key={isoDate(j.day.date)} judgement={j} people={people} divider={i < month.days.length - 1} onOpen={onOpen} />
        ))}
      </OrtusCard>
    </View>
  );
}

function DayRow({
  judgement,
  people,
  divider,
  onOpen,
}: {
  judgement: DayJudgement;
  people: readonly PickPerson[];
  divider: boolean;
  onOpen: (d: CivilDate) => void;
}) {
  const t = useT();
  const { day, level } = judgement;
  const title = t.tf('good_days_row_detail', weekdayText(day.date, t.language), lunarDayText(t, day.lunar));
  const reasons = mainSignals(judgement)
    .map((s) => signalText(t, s, people, day.dayPillar.branch))
    .filter((s) => s !== '')
    .join(' · ');
  const hours = hoursText(t, judgement.hours);
  const levelText = level === null ? '' : levelName(t, level);
  return (
    <View>
      <OrtusPressable
        onPress={() => onOpen(day.date)}
        style={styles.row}
        accessibilityLabel={[fullDateText(day.date, t.language), title, stemBranchName(t, day.dayPillar), levelText, reasons, hours].join('. ')}
      >
        <DateBadge day={String(day.date.day)} month={datePattern(t, 'date_month_short_pattern', day.date)} />
        <View style={styles.rowTexts}>
          <View style={styles.titleRow}>
            <OrtusText variant="title" color={c.textPrimary} numberOfLines={2} style={styles.shrink}>
              {title}
            </OrtusText>
            {level !== null ? <OrtusTag text={levelText} tone={levelTone(level)} /> : null}
          </View>
          <OrtusText variant="captionSmall" color={c.textSecondary}>
            {`${stemBranchName(t, day.dayPillar)} · ${reasons}`}
          </OrtusText>
          <OrtusText variant="footnote" color={c.textMuted}>
            {hours}
          </OrtusText>
        </View>
      </OrtusPressable>
      {divider ? <View style={styles.divider} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: OrtusSpacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: OrtusSpacing.xs },
  chip: { maxWidth: '100%' },
  options: { gap: OrtusSpacing.xs },
  results: { gap: OrtusSpacing.cardGap },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: OrtusSpacing.sm,
    paddingHorizontal: OrtusSpacing.md,
    paddingVertical: OrtusSpacing.sm,
  },
  rowTexts: { flex: 1, gap: OrtusSpacing.hair },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: OrtusSpacing.xs },
  shrink: { flexShrink: 1 },
  divider: { height: OrtusStroke.hairline, marginHorizontal: OrtusSpacing.md, backgroundColor: c.divider },
});
