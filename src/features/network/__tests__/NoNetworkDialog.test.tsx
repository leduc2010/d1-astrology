import { fireEvent, render, screen } from '@testing-library/react-native';

import { DesignSystemProvider } from '@/designsystem';
import { i18n } from '@/i18n/instance';

import { NoNetworkDialog } from '../NoNetworkDialog';

const wrap = (node: React.ReactNode) => <DesignSystemProvider reducedMotion>{node}</DesignSystemProvider>;

beforeAll(() => i18n.changeLanguage('en'));

describe('NoNetworkDialog', () => {
  test('shows the message with Settings and Try again', async () => {
    const onOpenSettings = jest.fn();
    const onRetry = jest.fn();
    await render(wrap(<NoNetworkDialog visible onOpenSettings={onOpenSettings} onRetry={onRetry} />));

    expect(screen.getByText('No internet connection')).toBeTruthy();
    await fireEvent.press(screen.getByText('Open settings'));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByText('Try again'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  test('renders nothing while online', async () => {
    await render(wrap(<NoNetworkDialog visible={false} onOpenSettings={() => {}} onRetry={() => {}} />));
    expect(screen.queryByText('No internet connection')).toBeNull();
  });
});
