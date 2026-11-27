import MaskedViewNative from '@react-native-masked-view/masked-view';
import { useEffect, useRef, useState, type ComponentType, type ReactElement } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type ViewProps,
} from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { OrtusFontFamily, OrtusMotion, SplashColors, SplashGradients, useReducedMotion } from '@/designsystem';
import { useT } from '@/i18n';

import {
  DESIGN_FRAME,
  DIAL,
  SPLASH_MIN_MS,
  SPLASH_STARS,
  SplashTimeline,
  dotOpacity,
  halo,
  inner,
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
  type CssAnimation,
  type SplashStar,
} from './splashTimeline';

// The package ships pre-React-19 class typings (NativeMethods mixin); its runtime is a plain component.
const MaskedView = MaskedViewNative as unknown as ComponentType<ViewProps & { maskElement: ReactElement }>;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Layout from the design file (dp). */
const LAYOUT = {
  columnTop: 190,
  wordGap: 38,
  wordSize: 58,
  wordLine: 61,
  tagGap: 14,
  tagSize: 12,
  tagLine: 17,
  tagSpacing: 3,
  loaderBottom: 72,
  loaderGap: 14,
  loaderWidth: 120,
  loaderHeight: 2,
  loaderText: 13,
  meteorLeft: 250,
  meteorTop: 110,
  meteorLength: 90,
  meteorAngle: '-28deg',
  nebulaBleed: 40,
} as const;
/** How long the clock runs; far past any real start-up, after which the scene simply holds. */
const CLOCK_SPAN_MS = 10 * 60 * 1000;
/** The bar is 40% of the track. */
const BAR_WIDTH = LAYOUT.loaderWidth * 0.4;
/** Room either side so the wordmark never clips while its letters spread at the start. */
const WORD_BLEED = 80;
/** CSS `background-size: 250%` of the wordmark's sheen. */
const SHEEN_SIZE = 2.5;
/** Scripts whose letters join or carry marks: tracking would break them. */
const NO_TRACKING = new Set(['ar', 'hi', 'bn']);
/**
 * The moon glow (CSS `drop-shadow`, blur 10 ↔ 18px) as a fixed ring around the disc at the mean
 * blur; it breathes through its opacity. Clear inside the disc so the shaded side stays dark.
 */
const GLOW_RADIUS = DIAL.moon.r + 2 * 14;
const GLOW_EDGE = Math.round((DIAL.moon.r / GLOW_RADIUS) * 100);

export type AppSplashProps = {
  /** Start-up data (fonts, settings, profile) is loaded. */
  ready: boolean;
  /** The splash has drawn its first frame, so the native launch screen can go. */
  onShown?: () => void;
  /** Leaving finished: at least `SPLASH_MIN_MS` on screen, data ready, fade done. */
  onFinished: () => void;
};

/**
 * The launch scene from `lich-viet-splash_2.html`: a night sky, a gold compass dial drawing itself
 * around a waxing moon, then the wordmark and tagline. Everything is vector and runs on the UI
 * thread from one clock; under reduced motion it shows the settled frame. It leaves once it has
 * been up for `SPLASH_MIN_MS` and the app's start-up data is ready.
 */
export function AppSplash({ ready, onShown, onFinished }: AppSplashProps) {
  const reduced = useReducedMotion();
  const { tf, language } = useT();
  const { width, height } = useWindowDimensions();
  const sx = width / DESIGN_FRAME.width;
  const sy = height / DESIGN_FRAME.height;

  // One clock in ms, ticking on the UI thread; every element reads its values from it.
  const clock = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    clock.set(0);
    clock.set(withTiming(CLOCK_SPAN_MS, { duration: CLOCK_SPAN_MS, easing: Easing.linear }));
    return () => cancelAnimation(clock);
  }, [clock, reduced]);

  const [minElapsed, setMinElapsed] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setMinElapsed(true), SPLASH_MIN_MS);
    return () => clearTimeout(timer);
  }, []);

  const finished = useRef(onFinished);
  useEffect(() => {
    finished.current = onFinished;
  }, [onFinished]);
  const leaving = minElapsed && ready;
  const fade = useSharedValue(1);
  useEffect(() => {
    if (!leaving) return;
    const done = () => finished.current();
    if (reduced) {
      done();
      return;
    }
    fade.set(
      withTiming(0, { duration: OrtusMotion.STANDARD, easing: OrtusMotion.exit }, (complete) => {
        if (complete) scheduleOnRN(done);
      }),
    );
  }, [leaving, reduced, fade]);
  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.get() }));

  const shown = useRef(false);
  const onLayout = () => {
    if (shown.current) return;
    shown.current = true;
    onShown?.();
  };

  const name = tf('app_name');
  const loading = tf('splash_loading');

  return (
    <Animated.View
      style={[styles.sky, fadeStyle]}
      onLayout={onLayout}
      accessibilityViewIsModal
      testID="app-splash"
    >
      <Sky clock={clock} reduced={reduced} width={width} height={height} sx={sx} sy={sy} />
      <View style={[styles.column, { top: LAYOUT.columnTop * sy }]}>
        <Dial clock={clock} reduced={reduced} />
        <Wordmark clock={clock} reduced={reduced} name={name} screenWidth={width} />
        <Tagline clock={clock} reduced={reduced} text={tf('splash_tagline')} tracking={!NO_TRACKING.has(language)} />
      </View>
      <Loader clock={clock} reduced={reduced} label={loading} bottom={LAYOUT.loaderBottom * sy} />
    </Animated.View>
  );
}

type Clocked = { clock: SharedValue<number>; reduced: boolean };

// ---------------------------------------------------------------- sky

function Sky({ clock, reduced, width, height, sx, sy }: Clocked & { width: number; height: number; sx: number; sy: number }) {
  const nebulaStyle = useAnimatedStyle(() => {
    const n = nebula(clock.get(), reduced);
    return { opacity: n.opacity, transform: [{ translateX: n.x }, { translateY: n.y }, { scale: n.scale }] };
  });
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View
        style={[
          styles.nebula,
          { width: width + 2 * LAYOUT.nebulaBleed, height: height + 2 * LAYOUT.nebulaBleed },
          nebulaStyle,
        ]}
      />
      {SPLASH_STARS.map((star, i) => (
        <Star key={i} star={star} clock={clock} reduced={reduced} sx={sx} sy={sy} />
      ))}
      <Meteor clock={clock} reduced={reduced} left={LAYOUT.meteorLeft * sx} top={LAYOUT.meteorTop * sy} />
    </View>
  );
}

function Star({ star, clock, reduced, sx, sy }: Clocked & { star: SplashStar; sx: number; sy: number }) {
  const style = useAnimatedStyle(() => ({
    opacity: starOpacity(star, clock.get(), reduced),
    transform: [{ scale: starScale(star, clock.get(), reduced) }],
  }));
  return (
    <Animated.View
      style={[
        styles.star,
        {
          left: star.x * sx,
          top: star.y * sy,
          width: star.size,
          height: star.size,
          borderRadius: star.size / 2,
          boxShadow: star.glow > 0 ? `0 0 ${star.glow}px ${SplashColors.starGlow}` : undefined,
        },
        style,
      ]}
    />
  );
}

function Meteor({ clock, reduced, left, top }: Clocked & { left: number; top: number }) {
  const style = useAnimatedStyle(() => {
    const m = meteor(clock.get(), reduced);
    return {
      opacity: m.opacity,
      transform: [{ rotate: LAYOUT.meteorAngle }, { translateX: m.x }, { scaleX: m.scaleX }],
    };
  });
  return <Animated.View style={[styles.meteor, { left, top }, style]} />;
}

// ---------------------------------------------------------------- dial

const { center: C } = DIAL;
const DEG = Math.PI / 180;
const polar = (radius: number, degrees: number) => ({
  x: C + radius * Math.sin(degrees * DEG),
  y: C - radius * Math.cos(degrees * DEG),
});

const TICKS = Array.from({ length: 360 / DIAL.tickStep }, (_, k) => {
  const spec = k % 6 === 0 ? DIAL.majorTick : DIAL.minorTick;
  const from = polar(spec.from, k * DIAL.tickStep);
  const to = polar(spec.to, k * DIAL.tickStep);
  return { from, to, opacity: spec.opacity, width: spec.width };
});

const DOTS = Array.from({ length: 12 }, (_, i) => {
  const spec = i % 3 === 0 ? DIAL.largeDot : DIAL.smallDot;
  return { ...polar(DIAL.dotRadius, DIAL.dotStart + 30 * i), r: spec.r, opacity: spec.opacity };
});

function Dial({ clock, reduced }: Clocked) {
  const haloStyle = useAnimatedStyle(() => {
    const h = halo(clock.get(), reduced);
    return { opacity: h.opacity, transform: [{ scale: h.scale }] };
  });
  const ticksStyle = useAnimatedStyle(() => {
    const k = ticks(clock.get(), reduced);
    return { opacity: k.opacity, transform: [{ rotate: `${k.rotate}deg` }] };
  });
  const innerStyle = useAnimatedStyle(() => {
    const n = inner(clock.get(), reduced);
    return { opacity: n.opacity, transform: [{ scale: n.scale }] };
  });
  const moonStyle = useAnimatedStyle(() => {
    const m = moon(clock.get(), reduced);
    return { opacity: m.opacity, transform: [{ scale: m.scale }] };
  });
  const glowStyle = useAnimatedStyle(() => {
    const g = moonGlow(clock.get(), reduced);
    const m = moon(clock.get(), reduced);
    return {
      opacity: g.alpha * m.opacity,
      transform: [{ scale: m.scale }],
    };
  });
  const moonProps = useAnimatedProps(() => ({
    d: moonPath(C, C, DIAL.moon.r, DIAL.moon.shadeR, moon(clock.get(), reduced).shade),
  }));

  return (
    <View style={styles.dial} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.halo, haloStyle]} />
      <Svg width={DIAL.size} height={DIAL.size} style={StyleSheet.absoluteFill}>
        <G rotation={-90} origin={`${C}, ${C}`}>
          <Ring animation={SplashTimeline.ringOuter} spec={DIAL.ringOuter} clock={clock} reduced={reduced} />
          <Ring animation={SplashTimeline.ringInner} spec={DIAL.ringInner} clock={clock} reduced={reduced} />
        </G>
      </Svg>
      <Animated.View style={[styles.layer, ticksStyle]}>
        <Svg width={DIAL.size} height={DIAL.size}>
          {TICKS.map((tick, i) => (
            <Line
              key={i}
              x1={tick.from.x}
              y1={tick.from.y}
              x2={tick.to.x}
              y2={tick.to.y}
              stroke={SplashColors.dialGold}
              strokeOpacity={tick.opacity}
              strokeWidth={tick.width}
            />
          ))}
          {DOTS.map((dot, i) => (
            <Dot key={i} index={i} dot={dot} clock={clock} reduced={reduced} />
          ))}
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.layer, innerStyle]}>
        <Svg width={DIAL.size} height={DIAL.size}>
          <Circle
            cx={C}
            cy={C}
            r={DIAL.inner.r}
            fill={SplashColors.innerFill}
            stroke={SplashColors.dialGold}
            strokeOpacity={DIAL.inner.strokeOpacity}
            strokeWidth={DIAL.inner.width}
          />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.glow, glowStyle]} />
      <Animated.View style={[styles.layer, moonStyle]}>
        <Svg width={DIAL.size} height={DIAL.size}>
          <Defs>
            <LinearGradient id="splashMoon" x1={0} y1={C - DIAL.moon.r} x2={0} y2={C + DIAL.moon.r} gradientUnits="userSpaceOnUse">
              <Stop offset={0} stopColor={SplashColors.moonTop} />
              <Stop offset={1} stopColor={SplashColors.moonBottom} />
            </LinearGradient>
          </Defs>
          <Circle cx={C} cy={C} r={DIAL.moon.r} fill={SplashColors.dotGold} fillOpacity={DIAL.moon.baseOpacity} />
          <AnimatedPath fill="url(#splashMoon)" fillRule="evenodd" animatedProps={moonProps} />
        </Svg>
      </Animated.View>
    </View>
  );
}

type RingSpec = { readonly r: number; readonly opacity: number; readonly width: number };

function Ring({ animation, spec, clock, reduced }: Clocked & { animation: CssAnimation; spec: RingSpec }) {
  const length = 2 * Math.PI * spec.r;
  const props = useAnimatedProps(() => {
    const drawn = ringDrawn(animation, clock.get(), reduced);
    return { strokeDashoffset: length * (1 - drawn), strokeOpacity: drawn > 0 ? spec.opacity : 0 };
  });
  return (
    <AnimatedCircle
      cx={C}
      cy={C}
      r={spec.r}
      fill="none"
      stroke={SplashColors.dialGold}
      strokeWidth={spec.width}
      strokeDasharray={[length, length]}
      animatedProps={props}
    />
  );
}

type DotSpec = { x: number; y: number; r: number; opacity: number };

function Dot({ index, dot, clock, reduced }: Clocked & { index: number; dot: DotSpec }) {
  const props = useAnimatedProps(() => ({ opacity: dotOpacity(index, clock.get(), reduced) }));
  return (
    <AnimatedCircle cx={dot.x} cy={dot.y} r={dot.r} fill={SplashColors.dotGold} fillOpacity={dot.opacity} animatedProps={props} />
  );
}

// ---------------------------------------------------------------- words

function Wordmark({ clock, reduced, name, screenWidth }: Clocked & { name: string; screenWidth: number }) {
  // The sheen gradient is sized from the settled word, as CSS sizes it from the heading's box.
  const [textWidth, setTextWidth] = useState(0);
  const boxWidth = screenWidth + 2 * WORD_BLEED;
  const onMeasure = (event: LayoutChangeEvent) => setTextWidth(event.nativeEvent.layout.width);

  const wrapStyle = useAnimatedStyle(() => {
    const w = word(clock.get(), reduced);
    return {
      opacity: w.opacity,
      transform: [{ translateY: w.y }],
      // Android only: iOS views have no blur filter.
      ...(Platform.OS === 'android' ? { filter: [{ blur: w.blur }] } : {}),
    };
  });
  const spacingStyle = useAnimatedStyle(() => ({ letterSpacing: word(clock.get(), reduced).letterSpacing }));
  const sheenStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -(SHEEN_SIZE - 1) * textWidth * (word(clock.get(), reduced).sheen / 100) }],
  }));

  return (
    <Animated.View
      style={[styles.wordWrap, { width: boxWidth }, wrapStyle]}
      accessible
      accessibilityRole="header"
      accessibilityLabel={name}
    >
      <Text style={[styles.word, styles.measure]} onLayout={onMeasure} accessible={false} importantForAccessibility="no">
        {name}
      </Text>
      <MaskedView
        style={{ width: boxWidth, height: LAYOUT.wordLine }}
        maskElement={
          <View style={styles.wordMask}>
            <Animated.Text numberOfLines={1} style={[styles.word, spacingStyle]}>
              {name}
            </Animated.Text>
          </View>
        }
      >
        {/* CSS repeats the gradient; letters spread past the settled word meet the next tile's gold. */}
        <View style={styles.sheenTile} />
        <Animated.View
          style={[
            styles.sheen,
            { left: (boxWidth - textWidth) / 2, width: textWidth * SHEEN_SIZE },
            sheenStyle,
          ]}
        />
      </MaskedView>
    </Animated.View>
  );
}

function Tagline({ clock, reduced, text, tracking }: Clocked & { text: string; tracking: boolean }) {
  const style = useAnimatedStyle(() => {
    const g = tagline(clock.get(), reduced);
    return { opacity: g.opacity, transform: [{ translateY: g.y }] };
  });
  return (
    <Animated.Text
      numberOfLines={2}
      style={[styles.tagline, { letterSpacing: tracking ? LAYOUT.tagSpacing : 0 }, style]}
    >
      {text}
    </Animated.Text>
  );
}

function Loader({ clock, reduced, label, bottom }: Clocked & { label: string; bottom: number }) {
  const blockStyle = useAnimatedStyle(() => ({ opacity: loader(clock.get(), reduced).opacity }));
  const barStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: loader(clock.get(), reduced).bar * BAR_WIDTH }],
  }));
  return (
    <Animated.View
      style={[styles.loader, { bottom }, blockStyle]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
    >
      <View style={styles.track}>
        <Animated.View style={[styles.bar, barStyle]} />
      </View>
      <Text style={styles.loaderText} importantForAccessibility="no">
        {label}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sky: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    backgroundColor: SplashColors.skyMiddle,
    backgroundImage: SplashGradients.sky,
  },
  nebula: {
    position: 'absolute',
    top: -LAYOUT.nebulaBleed,
    left: -LAYOUT.nebulaBleed,
    backgroundImage: SplashGradients.nebula,
  },
  star: { position: 'absolute', backgroundColor: SplashColors.star },
  meteor: {
    position: 'absolute',
    width: LAYOUT.meteorLength,
    height: 1,
    transformOrigin: '100% 50%',
    backgroundImage: SplashGradients.meteor,
  },
  column: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  dial: { width: DIAL.size, height: DIAL.size },
  layer: { ...StyleSheet.absoluteFill },
  halo: {
    position: 'absolute',
    left: DIAL.haloInset,
    top: DIAL.haloInset,
    width: DIAL.size - 2 * DIAL.haloInset,
    height: DIAL.size - 2 * DIAL.haloInset,
    borderRadius: (DIAL.size - 2 * DIAL.haloInset) / 2,
    overflow: 'hidden',
    backgroundImage: SplashGradients.halo,
  },
  glow: {
    position: 'absolute',
    left: C - GLOW_RADIUS,
    top: C - GLOW_RADIUS,
    width: 2 * GLOW_RADIUS,
    height: 2 * GLOW_RADIUS,
    borderRadius: GLOW_RADIUS,
    overflow: 'hidden',
    backgroundImage: `radial-gradient(circle closest-side, ${SplashColors.moonGlowClear} ${GLOW_EDGE - 1}%, ${SplashColors.moonGlowEdge} ${GLOW_EDGE}%, ${SplashColors.moonGlowClear} 100%)`,
  },
  wordWrap: { marginTop: LAYOUT.wordGap, height: LAYOUT.wordLine },
  wordMask: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  word: {
    fontFamily: OrtusFontFamily.cormorantSemiBold,
    fontSize: LAYOUT.wordSize,
    lineHeight: LAYOUT.wordLine,
    letterSpacing: 0.5,
    color: 'black',
    textAlign: 'center',
    includeFontPadding: false,
  },
  measure: { position: 'absolute', alignSelf: 'center', opacity: 0 },
  sheenTile: { ...StyleSheet.absoluteFill, backgroundColor: SplashColors.wordLight },
  sheen: { position: 'absolute', top: 0, bottom: 0, backgroundImage: SplashGradients.word },
  tagline: {
    marginTop: LAYOUT.tagGap,
    paddingHorizontal: 24,
    fontFamily: OrtusFontFamily.beVietnamMedium,
    fontSize: LAYOUT.tagSize,
    lineHeight: LAYOUT.tagLine,
    textTransform: 'uppercase',
    textAlign: 'center',
    color: SplashColors.tagline,
  },
  loader: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: LAYOUT.loaderGap },
  track: {
    width: LAYOUT.loaderWidth,
    height: LAYOUT.loaderHeight,
    borderRadius: LAYOUT.loaderHeight,
    overflow: 'hidden',
    backgroundColor: SplashColors.loaderTrack,
  },
  bar: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: BAR_WIDTH,
    height: LAYOUT.loaderHeight,
    borderRadius: LAYOUT.loaderHeight,
    backgroundImage: SplashGradients.loaderBar,
  },
  loaderText: { fontFamily: OrtusFontFamily.beVietnamRegular, fontSize: LAYOUT.loaderText, color: SplashColors.loaderText },
});
