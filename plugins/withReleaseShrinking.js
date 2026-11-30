// Release builds are shrunk with R8 (minify) to keep the APK small. WorkManager, pulled in by
// Google Mobile Ads and Firebase, opens its Room database by looking up the generated
// WorkDatabase_Impl class by name, which R8 would otherwise rename or drop (crash at launch:
// "Failed to create an instance of androidx.work.impl.WorkDatabase"). This keeps both settings
// when `expo prebuild` regenerates android/.
const { withDangerousMod, withGradleProperties } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const MARKER = '# ortus: keep Room databases for WorkManager';
const RULES = `
${MARKER}
-keep class androidx.work.impl.WorkDatabase { *; }
-keep class androidx.work.impl.WorkDatabase_Impl { *; }
-keep class * extends androidx.room.RoomDatabase { *; }
-keep class androidx.room.** { *; }
`;

function withMinify(config) {
  return withGradleProperties(config, (cfg) => {
    const key = 'android.enableMinifyInReleaseBuilds';
    cfg.modResults = cfg.modResults.filter((p) => !(p.type === 'property' && p.key === key));
    cfg.modResults.push({ type: 'property', key, value: 'true' });
    return cfg;
  });
}

function withKeepRules(config) {
  return withDangerousMod(config, [
    'android',
    (cfg) => {
      const file = path.join(cfg.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      if (!current.includes(MARKER)) fs.writeFileSync(file, `${current.trimEnd()}\n${RULES}`);
      return cfg;
    },
  ]);
}

module.exports = (config) => withKeepRules(withMinify(config));
