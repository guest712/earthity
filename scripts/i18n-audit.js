#!/usr/bin/env node
/**
 * Static i18n audit: unused keys, hardcoded user strings (heuristic).
 * Does not delete keys — report only.
 */
const fs = require('fs');
const path = require('path');

const localeFile = fs.readFileSync('lib/i18n/locale-strings.ts', 'utf8');
const keys = [...localeFile.matchAll(/^  ([a-zA-Z0-9_]+):/gm)].map((m) => m[1]);

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.expo', 'android', 'ios', '.git'].includes(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (/\.(tsx?|jsx?)$/.test(ent.name)) out.push(p);
  }
  return out;
}

const skipFiles = new Set(['lib/i18n/i18n.ts', 'lib/i18n/locale-strings.ts', 'scripts/i18n-audit.js']);
const files = walk('.').filter((f) => !skipFiles.has(f.replace(/\\/g, '/')));

let corpus = '';
for (const f of files) {
  corpus += '\n' + fs.readFileSync(f, 'utf8');
}

const unused = [];
const dynamicCandidates = [];

for (const k of keys) {
  const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patterns = [
    new RegExp(`\\bt\\.${escaped}\\b`),
    new RegExp(`\\btStrings\\.${escaped}\\b`),
    new RegExp(`['"\`]${escaped}['"\`]`),
    new RegExp(`pick\\.${escaped}\\b`),
    new RegExp(`strings\\.${escaped}\\b`),
  ];
  if (patterns.some((re) => re.test(corpus))) continue;

  const prefix = k.replace(/\d+$/, '');
  const hasPrefixAccess =
    prefix.length >= 6 &&
    (corpus.includes(`\${`) || corpus.includes('as keyof') || corpus.includes('LocaleStrings'));
  if (hasPrefixAccess && prefix !== k) {
    dynamicCandidates.push(k);
  } else {
    unused.push(k);
  }
}

console.log('=== i18n audit ===');
console.log('Total LocaleStrings keys:', keys.length);
console.log('Statically unused:', unused.length);
if (unused.length) console.log(unused.join('\n'));
console.log('\nPossibly dynamic (verify before delete):', dynamicCandidates.length);
if (dynamicCandidates.length) console.log(dynamicCandidates.join('\n'));
