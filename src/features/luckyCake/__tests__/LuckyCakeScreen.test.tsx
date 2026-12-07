import { fireEvent, render, screen } from '@testing-library/react-native';

import { DesignSystemProvider } from '@/designsystem';
import { i18n } from '@/i18n/instance';
import en from '@/i18n/locales/en.json';
import { navigateToDay } from '@/navigation/routes';

import { LuckyCakeScreen, luckyCakeDayOfParam } from '../LuckyCakeScreen';
import { luckyCakeEpochDay, luckyCakeLineKey, luckyCakeTipKey } from '../luckyCakePlan';

jest.mock('expo-asset', () => ({ Asset: { loadAsync: jest.fn(() => Promise.resolve([])) } }));
jest.mock('expo-file-system', () => ({ Directory: jest.fn(), File: jest.fn(), Paths: {} }));
jest.mock('@/navigation/routes', () => ({ goBack: jest.fn(), navigateToDay: jest.fn() }));

const english = en as unknown as Record<string, string>;
const MAY_9 = { year: 2031, month: 5, day: 9 };
const wrap = (node: React.ReactNode) => <DesignSystemProvider reducedMotion>{node}</DesignSystemProvider>;

beforeAll(() => i18n.changeLanguage('en'));
beforeEach(() => jest.clearAllMocks());

describe('LuckyCakeScreen', () => {
  test("shows the picture, that day's line and the small step that goes with it", async () => {
    await render(wrap(<LuckyCakeScreen day={MAY_9} />));

    const epochDay = luckyCakeEpochDay(MAY_9);
    expect(screen.getByTestId('lucky-cake-line')).toHaveTextContent(english[luckyCakeLineKey(epochDay)]!);
    expect(screen.getByTestId('lucky-cake-tip')).toHaveTextContent(english[luckyCakeTipKey(epochDay)]!);
    expect(screen.getByLabelText(english.lucky_cake_picture_description!)).toBeTruthy();
    expect(screen.getByText(/May 9, 2031|9 May 2031/)).toBeTruthy();
    expect(screen.getByText(english.lucky_cake_note!)).toBeTruthy();
  });

  test('another day shows another line', async () => {
    await render(wrap(<LuckyCakeScreen day={{ year: 2031, month: 5, day: 10 }} />));
    const line = english[luckyCakeLineKey(luckyCakeEpochDay({ year: 2031, month: 5, day: 10 }))]!;
    expect(screen.getByTestId('lucky-cake-line')).toHaveTextContent(line);
    expect(line).not.toBe(english[luckyCakeLineKey(luckyCakeEpochDay(MAY_9))]);
  });

  test('"See this day in the calendar" opens the day page of that date', async () => {
    await render(wrap(<LuckyCakeScreen day={MAY_9} />));
    await fireEvent.press(screen.getByText(english.lucky_cake_see_day!));
    expect(navigateToDay).toHaveBeenCalledWith(MAY_9);
  });
});

describe('luckyCakeDayOfParam', () => {
  test('reads the route date, and falls back to today when it is unreadable', () => {
    expect(luckyCakeDayOfParam('2031-05-09')).toEqual(MAY_9);
    const now = new Date();
    const today = { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
    expect(luckyCakeDayOfParam('2031-02-30')).toEqual(today);
    expect(luckyCakeDayOfParam(undefined)).toEqual(today);
  });
});
