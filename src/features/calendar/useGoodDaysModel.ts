import { useMemo, useState } from 'react';

import { civilOfEpochDay, usePartners, usePrimaryProfile } from '@/core/data';
import { todayEpochDay } from '@/core/model';
import { DayPurpose } from '@/engine';

import {
  DEFAULT_RANGE,
  goodDaysState,
  type GoodDaysState,
  OWNER,
  peopleOf,
  type PersonId,
  personIdsOf,
  type PickRange,
  purposeOfKey,
} from './goodDaysModel';

export type GoodDaysModel = {
  readonly state: GoodDaysState;
  readonly onPurpose: (purpose: DayPurpose) => void;
  readonly onFirst: (id: PersonId) => void;
  /** null: no second person. */
  readonly onSecond: (id: PersonId | null) => void;
  readonly onRange: (range: PickRange) => void;
};

/**
 * The picker's choices and the days they give; days are read again only when a choice or the date
 * changes. [initialPeople] ("owner,5") starts it on those people, as a day page passes them back.
 */
export function useGoodDaysModel(initialPurpose: string | undefined, initialPeople?: string): GoodDaysModel {
  const profile = usePrimaryProfile();
  const partners = usePartners();
  const [purpose, setPurpose] = useState<DayPurpose>(() => purposeOfKey(initialPurpose) ?? DayPurpose.WEDDING);
  const [initial] = useState(() => personIdsOf(initialPeople));
  const [firstId, setFirstId] = useState<PersonId>(initial[0] ?? OWNER);
  const [secondId, setSecondId] = useState<PersonId | null | undefined>(initial[1]);
  const [range, setRange] = useState<PickRange>(DEFAULT_RANGE);
  const epochDay = todayEpochDay();
  const people = useMemo(
    () => (profile === undefined || partners === undefined ? undefined : peopleOf(profile, partners)),
    [profile, partners],
  );
  const state = useMemo(
    () => goodDaysState(people, { purpose, firstId, secondId, range }, civilOfEpochDay(epochDay)),
    [people, purpose, firstId, secondId, range, epochDay],
  );
  return { state, onPurpose: setPurpose, onFirst: setFirstId, onSecond: setSecondId, onRange: setRange };
}
