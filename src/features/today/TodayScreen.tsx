import { useState } from "react";
import type { StyleProp, ViewStyle } from "react-native";

import { AdPlacement } from "@/core/model";
import {
  fullDateText,
  OrtusScreen,
  PlacementNativeAd,
  ReadingDisclaimer,
  Reveal,
  useAdOpen,
  useResumedOnly,
} from "@/core/ui";
import {
  OrtusCard,
  OrtusIconButton,
  OrtusIcons,
  OrtusListRow,
  OrtusRootHeader,
  OrtusSpacing,
} from "@/designsystem";
import type { CivilDate } from "@/engine";
import { useT } from "@/i18n";
import { navigateToDay, navigateToGoodDays, navigateToTab } from "@/navigation/routes";
import { DayCard } from "./DayCard";
import { PersonalGrid, PersonalMessage } from "./PersonalCards";
import type { TodayUiState } from "./todayModel";
import { useTodayModel } from "./useTodayModel";
import { YearCard, YearSheet } from "./YearCards";

const openCalendar = () => navigateToTab("calendar");
const openCharts = () => navigateToTab("charts");

/** The Today tab, wired to its model and the app's navigation. */
export function TodayScreen() {
  const state = useTodayModel();
  const openDay = useAdOpen(navigateToDay);
  const openGoodDays = useResumedOnly(() => navigateToGoodDays());
  return (
    <TodayContent
      state={state}
      onOpenCalendar={openCalendar}
      onOpenDay={openDay}
      onOpenCharts={openCharts}
      onOpenGoodDays={openGoodDays}
    />
  );
}

export type TodayContentProps = {
  state: TodayUiState;
  onOpenCalendar: () => void;
  onOpenDay: (date: CivilDate) => void;
  onOpenCharts: () => void;
  /** The good-day picker (P14); the row is left out without it. */
  onOpenGoodDays?: () => void;
};

export function TodayContent({
  state,
  onOpenCalendar,
  onOpenDay,
  onOpenCharts,
  onOpenGoodDays,
}: TodayContentProps) {
  const t = useT();
  const [showYear, setShowYear] = useState(false);
  const openDay = () => onOpenDay(state.day.date);
  const personal = state.personal;
  const year = personal?.year ?? null;
  return (
    <OrtusScreen
      header={
        <OrtusRootHeader
          label={fullDateText(state.day.date, t.language)}
          title={t.tf("today_title")}
          actions={
            <OrtusIconButton
              icon={OrtusIcons.Calendar}
              accessibilityLabel={t.tf("today_open_calendar")}
              onPress={onOpenCalendar}
            />
          }
        />
      }
    >
      <Reveal index={0}>
        <DayCard day={state.day} nowHour={state.nowHour} onPress={openDay} />
      </Reveal>
      {personal ? (
        <>
          <Reveal index={1}>
            <PersonalMessage
              personal={personal}
              dayPillar={state.day.dayPillar}
            />
          </Reveal>
          <Reveal index={2}>
            <PersonalGrid personal={personal} direction={state.goodDirection} />
          </Reveal>
          {/* Spec §16.3 kept Today ad-free; the owner chose a native mid-page (2026-11-17), between
              two content blocks, and remote config can switch it off. */}
          <PlacementNativeAd placement={AdPlacement.NATIVE_MEDIA_TODAY} />
          {year ? (
            <Reveal index={3}>
              <YearCard year={year} onPress={() => setShowYear(true)} />
            </Reveal>
          ) : null}
        </>
      ) : (
        <PlacementNativeAd placement={AdPlacement.NATIVE_MEDIA_TODAY} />
      )}
      <Reveal index={4}>
        <TodayLinks onOpenDay={openDay} onOpenCharts={onOpenCharts} onOpenGoodDays={onOpenGoodDays} />
      </Reveal>
      <Reveal index={5}>
        <ReadingDisclaimer />
      </Reveal>
      {year && showYear ? (
        <YearSheet year={year} onDismiss={() => setShowYear(false)} />
      ) : null}
    </OrtusScreen>
  );
}

function TodayLinks({
  onOpenDay,
  onOpenCharts,
  onOpenGoodDays,
  style,
}: {
  onOpenDay: () => void;
  onOpenCharts: () => void;
  onOpenGoodDays?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useT();
  return (
    <OrtusCard contentPadding={OrtusSpacing.none} style={style}>
      <OrtusListRow
        title={t.tf("today_link_day")}
        subtitle={t.tf("today_link_day_hint")}
        icon={OrtusIcons.Calendar}
        showDivider
        onPress={onOpenDay}
      />
      <OrtusListRow
        title={t.tf("today_link_chart")}
        subtitle={t.tf("today_link_chart_hint")}
        icon={OrtusIcons.Chart}
        showDivider={onOpenGoodDays !== undefined}
        onPress={onOpenCharts}
      />
      {onOpenGoodDays ? (
        <OrtusListRow
          title={t.tf("good_days_title")}
          subtitle={t.tf("good_days_entry_hint")}
          icon={OrtusIcons.CalendarCheck}
          onPress={onOpenGoodDays}
        />
      ) : null}
    </OrtusCard>
  );
}
