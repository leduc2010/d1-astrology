import { act, render, screen } from '@testing-library/react-native';
import { AdManager, AdsProvider, DEFAULT_ADS_CONFIG, type AdNetwork, type FullScreenAd } from 'rn-ads';

import { AdLoadingLayer } from '../adLoadingLayer';

const A = 'ca-app-pub-1111111111111111/1111111111';

function manager(): AdManager {
  const network: AdNetwork = {
    start: () => Promise.resolve(true),
    loadNative: () => Promise.reject(new Error('unused')),
    loadFullScreen: (_format, unitId) => {
      const ad: FullScreenAd = { unitId, show: () => Promise.resolve({ shown: true, earned: false }), destroy: () => undefined };
      return Promise.resolve(ad);
    },
  };
  const m = new AdManager(network);
  m.setConfig({ ...DEFAULT_ADS_CONFIG, enabled: true, interIntervalMs: 0, placements: { inter: { enabled: true, unitIds: [A] } } });
  return m;
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('AdLoadingLayer', () => {
  test('says the ad is loading while a full-screen ad gets ready, then goes', async () => {
    const m = manager();
    await m.start();
    await render(
      <AdsProvider manager={m}>
        <AdLoadingLayer />
      </AdsProvider>,
    );
    expect(screen.queryByText('Loading ad…')).toBeNull();
    let show!: Promise<boolean>;
    await act(async () => {
      show = m.showInter('inter', { loadingMs: 800 });
    });
    expect(screen.getByText('Loading ad…')).toBeTruthy();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(900);
      await show;
    });
    expect(screen.queryByText('Loading ad…')).toBeNull();
  });
});
