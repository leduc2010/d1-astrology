import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { civilOfEpochDay, resolveBirth, usePrimaryProfile } from '@/core/data';
import { Gender, todayEpochDay } from '@/core/model';
import { OrtusScreen, Reveal, stemBranchName, useResumedOnly } from '@/core/ui';
import {
  ButtonStyle,
  Disclaimer,
  OrtusCard,
  OrtusColors,
  OrtusSegmentedControl,
  OrtusSpacing,
  OrtusText,
  OrtusTopBar,
  OrtusWheelPicker,
  OrtusWheelRow,
  OrtusWideButton,
  SectionLabel,
} from '@/designsystem';
import { toLunar, yearPillar } from '@/engine';
import { useT } from '@/i18n';
import { goBack, navigateToAddPartner } from '@/navigation/routes';

import { Line, Note, WeddingYears } from './MatchSystemCards';
import { branchBondText, mansionText, naYinText, yearStemsText } from './matchText';
import { quickMatchOf, quickYears, type QuickPerson } from './quickMatch';

/** Used until the owner's profile says otherwise. */
const DEFAULT_ME: QuickPerson = { year: 1995, male: false };
const DEFAULT_THEM: QuickPerson = { year: 1993, male: true };

/** The quick age match: two lunar birth years and genders, read the folk way. RN-only (P13). */
export function QuickMatchScreen() {
  const t = useT();
  const onBack = useResumedOnly(goBack);
  const onAdd = useResumedOnly(navigateToAddPartner);
  const profile = usePrimaryProfile();
  // Lunar: before Tết the running year is still last year's.
  const thisYear = toLunar(civilOfEpochDay(todayEpochDay())).year;
  const years = useMemo(() => quickYears(thisYear), [thisYear]);
  const owner = useMemo((): QuickPerson | null => {
    if (!profile) return null;
    try {
      return { year: resolveBirth(profile).lunarDate.year, male: profile.gender === Gender.MALE };
    } catch {
      return null;
    }
  }, [profile]);
  const [mine, setMine] = useState<QuickPerson | null>(null);
  const [theirs, setTheirs] = useState<QuickPerson>(DEFAULT_THEM);
  const me = mine ?? owner ?? DEFAULT_ME;
  const match = useMemo(() => quickMatchOf(me, theirs, thisYear), [me, theirs, thisYear]);
  const items = useMemo(() => years.map(String), [years]);
  const value = (kind: string) => match.signals.find((s) => s.reason.kind === kind)?.value;
  const genders = [t.tf('match_gender_male'), t.tf('match_gender_female')];
  return (
    <OrtusScreen
      header={<OrtusTopBar title={t.tf('match_quick_title')} onBack={onBack} backAccessibilityLabel={t.tf('match_back')} />}
    >
      <Reveal index={0}>
        <OrtusText variant="body" color={OrtusColors.textSecondary}>
          {t.tf('match_quick_intro')}
        </OrtusText>
      </Reveal>
      <Reveal index={1}>
        <OrtusCard gap={OrtusSpacing.sm}>
          <View style={styles.row}>
            <OrtusText variant="captionStrong" color={OrtusColors.textSecondary} style={styles.half}>
              {t.tf('match_detail', t.tf('match_quick_you'), stemBranchName(t, yearPillar(me.year)))}
            </OrtusText>
            <OrtusText variant="captionStrong" color={OrtusColors.textSecondary} style={styles.half}>
              {t.tf('match_detail', t.tf('match_quick_them'), stemBranchName(t, yearPillar(theirs.year)))}
            </OrtusText>
          </View>
          <OrtusWheelRow>
            <OrtusWheelPicker
              items={items}
              selectedIndex={me.year - years[0]!}
              onSelect={(i) => setMine({ ...me, year: years[i]! })}
              label={t.tf('match_quick_your_year')}
              style={styles.half}
            />
            <OrtusWheelPicker
              items={items}
              selectedIndex={theirs.year - years[0]!}
              onSelect={(i) => setTheirs({ ...theirs, year: years[i]! })}
              label={t.tf('match_quick_their_year')}
              style={styles.half}
            />
          </OrtusWheelRow>
          <View style={styles.row}>
            <OrtusSegmentedControl
              options={genders}
              selectedIndex={me.male ? 0 : 1}
              onSelect={(i) => setMine({ ...me, male: i === 0 })}
              compact
              style={styles.half}
            />
            <OrtusSegmentedControl
              options={genders}
              selectedIndex={theirs.male ? 0 : 1}
              onSelect={(i) => setTheirs({ ...theirs, male: i === 0 })}
              compact
              style={styles.half}
            />
          </View>
          <OrtusText variant="footnote" color={OrtusColors.textMuted}>
            {t.tf('match_quick_year_hint')}
          </OrtusText>
        </OrtusCard>
      </Reveal>
      <Reveal index={2}>
        <OrtusCard gap={OrtusSpacing.sm}>
          <SectionLabel text={t.tf('match_sys_folk')} />
          <Line text={yearStemsText(t, match.folk.yearStems, match.first, match.second)} value={value('yearStems')} />
          <Line text={branchBondText(t, match.folk.yearBranches, match.first, match.second)} value={value('yearBranches')} />
          <Line text={naYinText(t, match.folk.naYin, match.first, match.second)} value={value('naYin')} />
          <Line text={mansionText(t, match.folk.mansion)} value={value('mansion')} />
          <Note text={t.tf('match_folk_mansion_meaning')} />
          {match.wedding ? <WeddingYears years={match.wedding} /> : null}
        </OrtusCard>
      </Reveal>
      <Reveal index={3}>
        <OrtusCard gap={OrtusSpacing.sm}>
          <OrtusText variant="title" color={OrtusColors.textPrimary}>
            {t.tf('match_quick_full_title')}
          </OrtusText>
          <OrtusText variant="caption" color={OrtusColors.textBody}>
            {t.tf('match_quick_full_body')}
          </OrtusText>
          <OrtusWideButton text={t.tf('match_add_partner')} onPress={onAdd} variant={ButtonStyle.Outline} />
        </OrtusCard>
      </Reveal>
      <Disclaimer text={t.tf('match_disclaimer')} />
    </OrtusScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: OrtusSpacing.sm },
  half: { flex: 1 },
});
