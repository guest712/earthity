/**
 * LogBox console notifications use `bottom: 20` and overlap the app tab bar.
 * Raise them above the main bottom tabs (dev-only UX).
 */
'use strict';

const fs = require('fs');
const path = require('path');

const file = path.join(
  __dirname,
  '..',
  'node_modules',
  'react-native',
  'Libraries',
  'LogBox',
  'LogBoxNotificationContainer.js'
);

/** ~56dp tab bar + breathing room above the tab icons. */
const TAB_BAR_CLEARANCE_PX = 72;

if (!fs.existsSync(file)) {
  process.exit(0);
}

const src = fs.readFileSync(file, 'utf8');
const patched = src.replace(
  /bottom:\s*20,/,
  `bottom: ${TAB_BAR_CLEARANCE_PX},`
);

if (patched === src) {
  if (src.includes(`bottom: ${TAB_BAR_CLEARANCE_PX},`)) {
    process.exit(0);
  }
  console.warn('[patch-logbox-tab-inset] pattern not found in', file);
  process.exit(0);
}

fs.writeFileSync(file, patched, 'utf8');
console.log('[patch-logbox-tab-inset] raised LogBox notifications to bottom:', TAB_BAR_CLEARANCE_PX);
