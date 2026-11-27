/**
 * Splash art direction, copied from the design file `lich-viet-splash_2.html`. The splash is a
 * one-off scene with its own sky and gold, so its colours live here rather than in `Palette`;
 * only the splash reads them.
 */
export const SplashColors = {
  skyTop: '#1C1240',
  skyMiddle: '#150D33',
  skyBottom: '#100A28',
  star: '#FFF3D6',
  starGlow: 'rgba(255, 236, 190, 0.5)',
  dialGold: '#D9BC7A',
  dotGold: '#E9D29A',
  innerFill: 'rgba(110, 80, 190, 0.16)',
  moonTop: '#FFF1CC',
  moonBottom: '#D3AE66',
  /** A drop-shadow is about half strength at the shape's edge. */
  moonGlowEdge: 'rgba(246, 220, 160, 0.5)',
  moonGlowClear: 'rgba(246, 220, 160, 0)',
  wordLight: '#DDBE7C',
  wordSheen: '#FFF6DC',
  wordDeep: '#B8904C',
  tagline: '#CBBFE6',
  loaderText: '#B7AAD6',
  loaderTrack: 'rgba(217, 188, 122, 0.16)',
  meteor: '#FFF3D6',
} as const;

/** CSS gradient strings for the RN `backgroundImage` style, as written in the design file. */
export const SplashGradients = {
  sky: `linear-gradient(180deg, ${SplashColors.skyTop} 0%, ${SplashColors.skyMiddle} 50%, ${SplashColors.skyBottom} 100%)`,
  nebula: [
    'radial-gradient(60% 34% at 78% 10%, rgba(92, 58, 170, 0.75) 0%, rgba(92, 58, 170, 0) 100%)',
    'radial-gradient(55% 30% at 8% 52%, rgba(64, 40, 138, 0.7) 0%, rgba(64, 40, 138, 0) 100%)',
    'radial-gradient(70% 30% at 62% 98%, rgba(52, 32, 118, 0.8) 0%, rgba(52, 32, 118, 0) 100%)',
  ].join(', '),
  halo: 'radial-gradient(circle, rgba(178, 140, 255, 0.38) 0%, rgba(120, 80, 220, 0.12) 45%, rgba(0, 0, 0, 0) 72%)',
  word: `linear-gradient(100deg, ${SplashColors.wordLight} 0%, ${SplashColors.wordLight} 38%, ${SplashColors.wordSheen} 50%, ${SplashColors.wordLight} 62%, ${SplashColors.wordDeep} 100%)`,
  loaderBar: 'linear-gradient(90deg, rgba(233, 210, 154, 0) 0%, #E9D29A 50%, rgba(233, 210, 154, 0) 100%)',
  meteor: 'linear-gradient(90deg, rgba(255, 243, 214, 0) 0%, rgba(255, 243, 214, 0.85) 100%)',
} as const;
