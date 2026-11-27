import {
  DIAL,
  SPLASH_MIN_MS,
  SPLASH_STARS,
  SplashEasing,
  SplashTimeline as T,
  cssProgress,
  cubicBezier,
  dotOpacity,
  halo,
  keyframes,
  loader,
  meteor,
  moon,
  moonGlow,
  moonPath,
  nebula,
  ringDrawn,
  starOpacity,
  starScale,
  tagline,
  ticks,
  word,
  type Bezier,
} from '../splashTimeline';

/** Brute-force cubic-bezier: sample the curve finely and read y where x is closest. */
function referenceBezier([x1, y1, x2, y2]: Bezier, x: number): number {
  let best = 0;
  let bestError = Infinity;
  for (let i = 0; i <= 20000; i++) {
    const s = i / 20000;
    const bx = 3 * (1 - s) ** 2 * s * x1 + 3 * (1 - s) * s ** 2 * x2 + s ** 3;
    const error = Math.abs(bx - x);
    if (error < bestError) {
      bestError = error;
      best = 3 * (1 - s) ** 2 * s * y1 + 3 * (1 - s) * s ** 2 * y2 + s ** 3;
    }
  }
  return best;
}

describe('cubicBezier', () => {
  test.each(Object.entries(SplashEasing))('%s matches the CSS curve', (_, curve) => {
    for (const x of [0, 0.05, 0.25, 0.5, 0.75, 0.95, 1]) {
      expect(cubicBezier(curve, x)).toBeCloseTo(referenceBezier(curve, x), 3);
    }
  });
});

describe('CSS animation semantics', () => {
  const both = T.wordIn; // 1900 ms delay, 1200 ms, fill both
  const forwards = T.ringOuter; // 350 ms delay, fill forwards
  const loop = T.loaderBar; // 2900 ms delay, 2200 ms, infinite, no fill

  test('before the delay: backwards fill shows the first keyframe, otherwise nothing', () => {
    expect(cssProgress(both, 0, false)).toBe(0);
    expect(cssProgress(forwards, 0, false)).toBe(-1);
    expect(cssProgress(loop, 0, false)).toBe(-1);
  });

  test('after the end: forwards fill holds the last keyframe', () => {
    expect(cssProgress(both, 5000, false)).toBe(1);
    expect(cssProgress(forwards, 5000, false)).toBe(1);
  });

  test('loops repeat, and alternate loops run back', () => {
    expect(cssProgress(loop, 2900 + 1100, false)).toBeCloseTo(0.5);
    expect(cssProgress(loop, 2900 + 2200 + 550, false)).toBeCloseTo(0.25);
    const drift = T.nebulaDrift; // 1400 ms delay, 22 s, alternate
    expect(cssProgress(drift, 1400 + 22000 + 5500, false)).toBeCloseTo(0.75);
  });

  test('reduced motion: one-shots end at once, loops stay at rest', () => {
    expect(cssProgress(both, 0, true)).toBe(1);
    expect(cssProgress(forwards, 0, true)).toBe(1);
    expect(cssProgress(loop, 0, true)).toBe(-1);
  });

  test('keyframes ease inside each interval', () => {
    // breathe 1 → 1.08 → 1: at a quarter it is ease-in-out at 0.5 of the first half.
    const quarter = T.haloBreathe.delay + T.haloBreathe.duration / 4;
    expect(keyframes(T.haloBreathe, quarter, false, [0, 0.5, 1], [1, 1.08, 1], 1)).toBeCloseTo(1.04, 3);
  });
});

describe('the design file timeline', () => {
  test('at 0 ms the sky is empty', () => {
    expect(ringDrawn(T.ringOuter, 0, false)).toBe(0);
    expect(ticks(0, false).opacity).toBe(0);
    expect(dotOpacity(0, 0, false)).toBe(0);
    expect(moon(0, false).opacity).toBe(0);
    expect(halo(0, false).opacity).toBe(0);
    expect(word(0, false).opacity).toBe(0);
    expect(tagline(0, false).opacity).toBe(0);
    expect(loader(0, false).opacity).toBe(0);
    expect(meteor(0, false).opacity).toBe(0);
    expect(nebula(0, false).opacity).toBe(0);
    for (const star of SPLASH_STARS) expect(starOpacity(star, 0, false)).toBe(0);
  });

  test('rings draw from 350 ms and 600 ms over 1.5 s and 1.3 s', () => {
    expect(ringDrawn(T.ringOuter, 349, false)).toBe(0);
    expect(ringDrawn(T.ringOuter, 350 + 750, false)).toBeCloseTo(0.5, 5);
    expect(ringDrawn(T.ringOuter, 1850, false)).toBe(1);
    expect(ringDrawn(T.ringInner, 599, false)).toBe(0);
    expect(ringDrawn(T.ringInner, 1900, false)).toBe(1);
  });

  test('ticks turn 24° into place from 700 ms, then spin once every 2 minutes from 2 s', () => {
    expect(ticks(700, false).rotate).toBe(-24);
    // At 2.1 s the turn-in has ended and the spin has run 100 ms of its 120 s.
    expect(ticks(2100, false).rotate).toBeCloseTo(0.3, 5);
    expect(ticks(2000 + 60000, false).rotate).toBeCloseTo(180, 5);
  });

  test('dots fade in 60 ms apart from 1 s', () => {
    expect(dotOpacity(0, 1000, false)).toBe(0);
    expect(dotOpacity(0, 1600, false)).toBe(1);
    expect(dotOpacity(11, 1000 + 11 * 60, false)).toBe(0);
    expect(dotOpacity(11, 1000 + 11 * 60 + 600, false)).toBe(1);
  });

  test('the moon grows in from 1.2 s and its shade slides 11 units over 1.8 s', () => {
    expect(moon(1200, false)).toEqual({ opacity: 0, scale: 0.85, shade: 0 });
    const settled = moon(3000, false);
    expect(settled.opacity).toBeCloseTo(1, 2);
    expect(settled.shade).toBe(DIAL.moon.shadeTravel);
  });

  test('the halo rises from 1.1 s, then breathes from 2.7 s', () => {
    expect(halo(1100, false)).toEqual({ opacity: 0, scale: 0.4 });
    expect(halo(2700, false)).toEqual({ opacity: 1, scale: 1 });
    expect(halo(2700 + 2250, false).scale).toBeCloseTo(1.08, 5);
    expect(halo(2700 + 2250, false).opacity).toBeCloseTo(0.75, 5);
  });

  test('the moon glow only starts at 2.7 s', () => {
    expect(moonGlow(2699, false).alpha).toBe(0);
    expect(moonGlow(2700, false)).toEqual({ blur: 10, alpha: 0.55 });
    expect(moonGlow(2700 + 2250, false).blur).toBeCloseTo(18, 5);
  });

  test('the wordmark settles from 1.9 s over 1.2 s, its sheen sweeps from 2.9 s', () => {
    expect(word(1900, false)).toEqual({ opacity: 0, y: 14, letterSpacing: 10, blur: 6, sheen: 100 });
    expect(word(2900, false).sheen).toBe(100);
    expect(word(3100, false)).toMatchObject({ opacity: 1, y: 0, letterSpacing: 0.5, blur: 0 });
    expect(word(2900 + 800, false).sheen).toBeCloseTo(50, 5);
    expect(word(4500, false).sheen).toBe(0);
  });

  test('the tagline rises from 2.5 s; the loader fades in from 2.9 s', () => {
    expect(tagline(2500, false)).toEqual({ opacity: 0, y: 8 });
    expect(tagline(3400, false)).toEqual({ opacity: 1, y: 0 });
    expect(loader(2900, false).opacity).toBe(0);
    expect(loader(3700, false).opacity).toBe(1);
    expect(loader(2900, false).bar).toBe(-1);
  });

  test('the meteor flashes at 2.4 s and every 9 s after', () => {
    expect(meteor(2399, false).opacity).toBe(0);
    // The streak is gone before the splash may leave.
    expect(2400 + 900).toBeLessThan(SPLASH_MIN_MS);
    expect(meteor(2400 + 270, false).opacity).toBeCloseTo(0.9, 5);
    expect(meteor(2400 + 900, false).opacity).toBe(0);
    expect(meteor(2400 + 900, false).x).toBe(-170);
    expect(meteor(2400 + 9000 + 270, false).opacity).toBeCloseTo(0.9, 5);
  });

  test('stars fade in to their own brightness, then twinkle down to 0.15', () => {
    const star = SPLASH_STARS[0];
    expect(starScale(star, star.inDelay, false)).toBeCloseTo(0.2, 5);
    expect(starOpacity(star, star.inDelay + 1200, false)).toBe(star.opacity);
    expect(starOpacity(star, star.twinkleDelay + 2500, false)).toBeCloseTo(0.15, 5);
  });

  test('the nebula fades in over 1.4 s, then drifts', () => {
    expect(nebula(1400, false)).toEqual({ opacity: 1, x: 0, y: 0, scale: 1 });
    const far = nebula(1400 + 22000, false);
    expect(far.x).toBeCloseTo(-18, 5);
    expect(far.y).toBeCloseTo(14, 5);
  });
});

describe('reduced motion shows the settled frame', () => {
  test('one-shots are done and loops rest', () => {
    expect(ringDrawn(T.ringOuter, 0, true)).toBe(1);
    expect(ticks(0, true)).toEqual({ opacity: 1, rotate: 0 });
    expect(moon(0, true)).toEqual({ opacity: 1, scale: 1, shade: DIAL.moon.shadeTravel });
    expect(halo(0, true)).toEqual({ opacity: 1, scale: 1 });
    expect(moonGlow(0, true).alpha).toBe(0);
    expect(word(0, true)).toEqual({ opacity: 1, y: 0, letterSpacing: 0.5, blur: 0, sheen: 0 });
    expect(tagline(0, true)).toEqual({ opacity: 1, y: 0 });
    expect(loader(0, true)).toEqual({ opacity: 1, bar: 0 });
    expect(meteor(0, true).opacity).toBe(0);
    for (const star of SPLASH_STARS) expect(starOpacity(star, 0, true)).toBe(star.opacity);
  });

  test('the clock is ignored', () => {
    expect(word(123456, true)).toEqual(word(0, true));
  });
});

describe('moonPath', () => {
  const { r, shadeR } = DIAL.moon;

  test('with the shade centred, only a thin ring is lit (two sub-paths)', () => {
    expect(moonPath(120, 120, r, shadeR, 0).match(/M/g)).toHaveLength(2);
  });

  test('with the shade moved 11 units, a crescent opens on the left', () => {
    const d = moonPath(120, 120, r, shadeR, 11);
    // The circles cross at x = 120 + 8.67, y = 120 ∓ 22.379.
    expect(d).toBe('M128.67 97.621A24 24 0 1 0 128.67 142.379A22.5 22.5 0 0 1 128.67 97.621Z');
  });
});

describe('star data', () => {
  test('all 38 stars of the design file, inside its frame', () => {
    expect(SPLASH_STARS).toHaveLength(38);
    for (const star of SPLASH_STARS) {
      expect(star.x).toBeLessThanOrEqual(390);
      expect(star.y).toBeLessThanOrEqual(844);
      expect(star.opacity).toBeGreaterThan(0);
    }
  });
});
