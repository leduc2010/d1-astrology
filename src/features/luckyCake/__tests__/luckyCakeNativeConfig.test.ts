import { SUPPORTED_LANGUAGES } from '@/i18n/languages';
import { LUCKY_CAKE_ANDROID_PICTURE } from '../luckyCakeNotifications';

jest.mock('../luckyCakePicture', () => ({ luckyCakeAttachmentUri: jest.fn() }));

/** Node's fs under Jest (the app's TypeScript has no Node types); paths are from the repo root, Jest's cwd. */
const fs = jest.requireActual<{
  existsSync(path: string): boolean;
  readFileSync(path: string, encoding: 'utf8'): string;
}>('fs');
const join = (...parts: string[]) => parts.join('/');
const ROOT = '.';
const { existsSync } = fs;
const readFileSync = (path: string, encoding: 'utf8') => fs.readFileSync(path, encoding);
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');

/**
 * The Android big picture needs three pieces that no unit test runs: the drawable the config plugin
 * copies, the expo-notifications patch that draws it, and Gradle building that module from source
 * (Expo links a prebuilt AAR by default, which would leave the patch out).
 */
describe('lucky cake native wiring', () => {
  test('the config plugin copies the drawable the notifications name', () => {
    expect(read('plugins', 'withLuckyCakePicture.js')).toContain(`const DRAWABLE = '${LUCKY_CAKE_ANDROID_PICTURE}';`);
    expect(existsSync(join(ROOT, 'assets', 'lucky-cake', 'lucky-cake.jpg'))).toBe(true);
    const app = JSON.parse(read('app.json')) as { expo: { plugins: unknown[] } };
    expect(app.expo.plugins).toContain('./plugins/withLuckyCakePicture');
  });

  test('expo-notifications is pinned, patched and built from source on Android', () => {
    const pkg = JSON.parse(read('package.json')) as {
      dependencies: Record<string, string>;
      expo: { autolinking: { android: { buildFromSource: string[] } } };
    };
    const version = pkg.dependencies['expo-notifications'];
    expect(version).toMatch(/^\d+\.\d+\.\d+$/);
    const patch = join(ROOT, 'patches', `expo-notifications+${version}.patch`);
    expect(existsSync(patch)).toBe(true);
    expect(readFileSync(patch, 'utf8')).toContain('androidBigPicture');
    expect(pkg.expo.autolinking.android.buildFromSource).toContain('expo-notifications');
  });
});

describe('lucky cake page strings', () => {
  const UI_KEYS = [
    'lucky_cake_action_open',
    'lucky_cake_back',
    'lucky_cake_picture_description',
    'lucky_cake_tip_heading',
    'lucky_cake_see_day',
    'lucky_cake_note',
  ];
  const locale = (code: string) => JSON.parse(read('src', 'i18n', 'locales', `${code}.json`)) as Record<string, string>;

  test('the button and page labels are translated in every language', () => {
    const english = locale('en');
    for (const { code } of SUPPORTED_LANGUAGES.filter((language) => language.code !== 'en')) {
      const strings = locale(code);
      for (const key of UI_KEYS) {
        expect(strings[key]).toBeTruthy();
        expect([code, key, strings[key]]).not.toEqual([code, key, english[key]]);
      }
    }
  });
});
