import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Relationship } from '@/core/model';
import { TestProfiles } from '@/core/testing';
import { DesignSystemProvider } from '@/designsystem';
import { civilDate, DayPurpose } from '@/engine';
import { i18n } from '@/i18n/instance';

import { DEFAULT_RANGE, goodDaysState, OWNER, peopleOf } from '../goodDaysModel';
import { GoodDaysContent } from '../GoodDaysScreen';
import type { GoodDaysModel } from '../useGoodDaysModel';

const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const wrap = (node: React.ReactNode) => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <DesignSystemProvider reducedMotion>{node}</DesignSystemProvider>
  </SafeAreaProvider>
);
const TODAY = civilDate(2026, 12, 4);
const PEOPLE = peopleOf(TestProfiles.owner, [{ id: 5, profile: TestProfiles.other, relationship: Relationship.SPOUSE, addedOnEpochDay: 0 }]);

const model = (purpose: DayPurpose, range = DEFAULT_RANGE): GoodDaysModel => ({
  state: goodDaysState(PEOPLE, { purpose, firstId: OWNER, secondId: undefined, range }, TODAY),
  onPurpose: jest.fn(),
  onFirst: jest.fn(),
  onSecond: jest.fn(),
  onRange: jest.fn(),
});

beforeAll(() => i18n.changeLanguage('en'));

describe('good-day picker screen', () => {
  test('a wedding shows the second-person choice; tapping a day opens it for the purpose and both people', async () => {
    const m = model(DayPurpose.WEDDING);
    const onOpenDay = jest.fn();
    await render(wrap(<GoodDaysContent model={m} onBack={() => {}} onOpenDay={onOpenDay} />));
    expect(screen.getByText(/together with/i)).toBeTruthy();
    const rows = screen.getAllByText(/^Good hours|^No good hour/);
    expect(rows.length).toBeGreaterThan(0);
    await fireEvent.press(rows[0]!);
    expect(onOpenDay).toHaveBeenCalledWith(expect.anything(), 'wedding', ['owner', '5']);
  });

  test('other purposes read for one person and hide the second-person choice', async () => {
    const m = model(DayPurpose.OPENING);
    await render(wrap(<GoodDaysContent model={m} onBack={() => {}} onOpenDay={() => {}} />));
    expect(screen.queryByText(/together with/i)).toBeNull();
    await fireEvent.press(screen.getByText('Setting out'));
    expect(m.onPurpose).toHaveBeenCalledWith(DayPurpose.JOURNEY);
  });

  test('the month chip opens the month list', async () => {
    const m = model(DayPurpose.JOURNEY);
    await render(wrap(<GoodDaysContent model={m} onBack={() => {}} onOpenDay={() => {}} />));
    await fireEvent.press(screen.getByText('Another month'));
    expect(screen.getByText('Pick a month')).toBeTruthy();
  });
});
