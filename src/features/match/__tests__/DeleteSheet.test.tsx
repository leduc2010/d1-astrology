import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { DesignSystemProvider } from '@/designsystem';
import { i18n } from '@/i18n/instance';

import { DeleteSheet } from '../MatchResultScreen';

const wrap = (node: React.ReactNode) => <DesignSystemProvider reducedMotion>{node}</DesignSystemProvider>;

beforeAll(() => i18n.changeLanguage('en'));

describe('delete sheet', () => {
  test('Keep closes the sheet and deletes nothing', async () => {
    const onConfirm = jest.fn();
    const onDismiss = jest.fn();
    await render(wrap(<DeleteSheet name="Dt" onConfirm={onConfirm} onDismiss={onDismiss} />));
    await fireEvent.press(screen.getByText('Keep'));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 600));
    });
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onDismiss).toHaveBeenCalled();
  });

  test('Remove deletes', async () => {
    const onConfirm = jest.fn();
    await render(wrap(<DeleteSheet name="Dt" onConfirm={onConfirm} onDismiss={() => {}} />));
    await fireEvent.press(screen.getByText('Remove'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
