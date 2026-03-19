/**
 * Patches react-native-reanimated's worklets version check
 * to accept worklets 0.5.x (bundled in Expo Go SDK 54).
 */
const fs = require('fs');
const path = require('path');

const versionFile = path.join(
  __dirname,
  '..',
  'node_modules',
  'react-native-reanimated',
  'scripts',
  'worklets-version.json'
);

try {
  if (fs.existsSync(versionFile)) {
    const current = JSON.parse(fs.readFileSync(versionFile, 'utf8'));
    if (current.max === '0.4') {
      fs.writeFileSync(
        versionFile,
        JSON.stringify({ min: '0.4.0', max: '0.5' }, null, 2) + '\n'
      );
      console.log('[patch] Widened reanimated worklets version range to 0.4.0 - 0.5');
    }
  }
} catch (e) {
  console.warn('[patch] Could not patch reanimated:', e.message);
}
