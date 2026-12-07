// Renders the lucky cake picture from assets/lucky-cake/lucky-cake.svg with headless Chrome:
//   assets/lucky-cake/lucky-cake.jpg       1024x512, the Android big picture, iOS attachment and in-app page
//   assets/lucky-cake/lucky-cake-icon.png  512x512 centre crop, the Android large icon (expo-notifications plugin)
// Usage: npm run art:lucky-cake  (CHROME=/path/to/chrome to override the browser). macOS only for the
// JPEG step (`sips`); the picture is a JPEG because iOS gets one copy per booked morning.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const folder = join(root, 'assets', 'lucky-cake');
const source = readFileSync(join(folder, 'lucky-cake.svg'), 'utf8');
const chrome =
  process.env.CHROME ??
  (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'google-chrome');

const work = mkdtempSync(join(tmpdir(), 'lucky-cake-'));
try {
  const render = (svg, width, height, out) => {
    const file = join(work, `${width}x${height}.svg`);
    writeFileSync(file, svg);
    execFileSync(
      chrome,
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--force-device-scale-factor=1',
        `--window-size=${width},${height}`,
        `--screenshot=${out}`,
        `file://${file}`,
      ],
      { stdio: 'ignore' },
    );
    console.log(`wrote ${out}`);
  };
  const png = join(work, 'lucky-cake.png');
  render(source, 1024, 512, png);
  const jpg = join(folder, 'lucky-cake.jpg');
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '86', png, '--out', jpg], { stdio: 'ignore' });
  console.log(`wrote ${jpg}`);
  const square = source.replace(
    'width="1024" height="512" viewBox="0 0 1024 512"',
    'width="512" height="512" viewBox="256 32 512 448"',
  );
  render(square, 512, 512, join(folder, 'lucky-cake-icon.png'));
} finally {
  rmSync(work, { recursive: true, force: true });
}
