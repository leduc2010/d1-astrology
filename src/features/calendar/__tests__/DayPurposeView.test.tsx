import { fireEvent, render, screen } from '@testing-library/react-native';

import { Relationship } from '@/core/model';
import { TestProfiles } from '@/core/testing';
import { DesignSystemProvider } from '@/designsystem';
import { almanacDay, civilDate, DayOfficer, DayPurpose, dayNumber, toCivil, VIETNAM_OFFSET } from '@/engine';
import { i18n } from '@/i18n/instance';

import { DayPurposeView } from '../DayPurposeCard';
import { peopleOf } from '../goodDaysModel';

const wrap = (node: React.ReactNode) => <DesignSystemProvider reducedMotion>{node}</DesignSystemProvider>;
const PAIR = peopleOf(TestProfiles.owner, [{ id: 5, profile: TestProfiles.other, relationship: Relationship.SPOUSE, addedOnEpochDay: 0 }]);
const firstDay = (pred: (d: ReturnType<typeof almanacDay>) => boolean) => {
  for (let i = 0; i < 120; i++) {
    const d = almanacDay(toCivil(dayNumber(civilDate(2027, 1, 1)) + i), VIETNAM_OFFSET);
    if (pred(d)) return d;
  }
  throw new Error('no such day');
};

beforeAll(() => i18n.changeLanguage('en'));

describe('"this day for" card', () => {
  test('a Phá day for a wedding says once that the officer is against it, never that it suits', async () => {
    const pha = firstDay((d) => d.officer === DayOfficer.DESTRUCTION);
    await render(wrap(<DayPurposeView day={pha} initialPurpose={DayPurpose.WEDDING} chosen={PAIR} onFindDays={() => {}} />));
    expect(screen.getByText('Better avoided')).toBeTruthy();
    expect(screen.getAllByText(/officer is against this/)).toHaveLength(1);
    expect(screen.queryByText(/officer suits this/)).toBeNull();
  });

  test('a wedding reads for both people; switching to an opening reads for the first only', async () => {
    const onFind = jest.fn();
    const day = firstDay(() => true);
    await render(wrap(<DayPurposeView day={day} initialPurpose={DayPurpose.WEDDING} chosen={PAIR} onFindDays={onFind} />));
    expect(screen.getByText('Read for Lan, Minh')).toBeTruthy();
    await fireEvent.press(screen.getByText('Opening a business'));
    expect(screen.getByText('Read for Lan')).toBeTruthy();
    await fireEvent.press(screen.getByText('Find good days for this'));
    expect(onFind).toHaveBeenCalledWith('opening', ['owner']);
  });

  test('with no purpose yet it asks for one', async () => {
    await render(wrap(<DayPurposeView day={firstDay(() => true)} initialPurpose={null} chosen={PAIR} onFindDays={() => {}} />));
    expect(screen.getByText('Pick an undertaking to see whether this day suits it.')).toBeTruthy();
  });
});
