// The morning lucky cake shows its picture when the notification is expanded on Android. Local
// notifications in expo-notifications have no image field, so a patch-package patch
// (patches/expo-notifications+*.patch) draws the drawable named in the notification's
// `data.androidBigPicture` as a BigPictureStyle. This plugin puts that drawable into the native
// project on `expo prebuild`, and keeps it if resource shrinking is ever turned on (it is only
// looked up by name). The collapsed thumbnail is expo-notifications' own `largeIcon` option.
const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const SOURCE = path.join('assets', 'lucky-cake', 'lucky-cake.jpg');
/** Must match LUCKY_CAKE_ANDROID_PICTURE in src/features/luckyCake/luckyCakeNotifications.ts. */
const DRAWABLE = 'lucky_cake_picture';

const KEEP = `<?xml version="1.0" encoding="utf-8"?>
<resources xmlns:tools="http://schemas.android.com/tools" tools:keep="@drawable/${DRAWABLE}" />
`;

function withLuckyCakePicture(config) {
  return withDangerousMod(config, [
    'android',
    (cfg) => {
      const res = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res');
      const drawables = path.join(res, 'drawable-nodpi');
      const raw = path.join(res, 'raw');
      fs.mkdirSync(drawables, { recursive: true });
      fs.mkdirSync(raw, { recursive: true });
      fs.copyFileSync(path.join(cfg.modRequest.projectRoot, SOURCE), path.join(drawables, `${DRAWABLE}.jpg`));
      fs.writeFileSync(path.join(raw, 'lucky_cake_keep.xml'), KEEP);
      return cfg;
    },
  ]);
}

module.exports = withLuckyCakePicture;
