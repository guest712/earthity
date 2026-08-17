// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // R3F host props (`args`, `object`, `intensity`, `position` on <mesh>…) are
    // valid Three.js attributes, not DOM. Scoped so RN/React screens still get
    // react/no-unknown-property. Do not widen this to the whole repo.
    files: [
      'components/three/**/*.{ts,tsx}',
      'components/map/MapARScene.tsx',
      'components/dom/DomMiniRoomCanvas.native.tsx',
    ],
    rules: {
      'react/no-unknown-property': 'off',
    },
  },
]);
