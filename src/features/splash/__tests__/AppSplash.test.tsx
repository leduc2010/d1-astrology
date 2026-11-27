import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { DesignSystemProvider } from '@/designsystem';

import { AppSplash } from '../AppSplash';
import { SPLASH_MIN_MS } from '../splashTimeline';

type Props = { ready: boolean; onFinished: () => void; onShown?: () => void; reduced?: boolean };

function Splash({ ready, onFinished, onShown, reduced = true }: Props) {
  return (
    <DesignSystemProvider reducedMotion={reduced}>
      <AppSplash ready={ready} onFinished={onFinished} onShown={onShown} />
    </DesignSystemProvider>
  );
}

describe('AppSplash', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('stays for 3.6 s even when the data is ready at once', async () => {
    const onFinished = jest.fn();
    await render(<Splash ready onFinished={onFinished} />);
    await act(async () => jest.advanceTimersByTime(SPLASH_MIN_MS - 1));
    expect(onFinished).not.toHaveBeenCalled();
    await act(async () => jest.advanceTimersByTime(1));
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  test('waits for the data after 3.6 s', async () => {
    const onFinished = jest.fn();
    await render(<Splash ready={false} onFinished={onFinished} />);
    await act(async () => jest.advanceTimersByTime(SPLASH_MIN_MS * 3));
    expect(onFinished).not.toHaveBeenCalled();
    await screen.rerender(<Splash ready onFinished={onFinished} />);
    await act(async () => {});
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  test('with motion on, it fades out before finishing', async () => {
    const onFinished = jest.fn();
    await render(<Splash ready reduced={false} onFinished={onFinished} />);
    await act(async () => jest.advanceTimersByTime(SPLASH_MIN_MS));
    expect(onFinished).not.toHaveBeenCalled();
    await act(async () => jest.advanceTimersByTime(1000));
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  test('tells the root once its first frame is laid out', async () => {
    const onShown = jest.fn();
    await render(<Splash ready={false} onFinished={jest.fn()} onShown={onShown} />);
    const splash = screen.getByTestId('app-splash');
    await fireEvent(splash, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 844 } } });
    await fireEvent(splash, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 844 } } });
    expect(onShown).toHaveBeenCalledTimes(1);
  });

  test('the name, tagline and loading state come from the strings', async () => {
    await render(<Splash ready={false} onFinished={jest.fn()} />);
    expect(screen.getByLabelText('Ortus Destiny').props.accessibilityRole).toBe('header');
    expect(screen.getByText('Calendar · Charts · Purple Star')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Reading the sky…' })).toBeTruthy();
  });
});
