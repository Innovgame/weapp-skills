#!/usr/bin/env node
/**
 * Static WebView styling & alignment auditor for native WeChat Mini Programs.
 * Usage: node audit_webview_style.mjs <miniprogram-dir> [--allow-skyline]
 */

import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const allowSkyline = args.includes('--allow-skyline');
const targetArg = args.find((a) => !a.startsWith('-')) || '.';
const mpRoot = path.resolve(targetArg);

if (!fs.existsSync(path.join(mpRoot, 'app.json'))) {
  console.error(`Error: app.json not found in ${mpRoot}`);
  process.exit(2);
}

const errors = [];
const warnings = [];
const IGNORE_DIRS = new Set(['node_modules', 'tests', '.git', 'miniprogram_npm', 'dist']);

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const files = walk(mpRoot);
const rel = (p) => path.relative(mpRoot, p);

// 1. Check app.json style:v2 & Skyline
const appJson = JSON.parse(fs.readFileSync(path.join(mpRoot, 'app.json'), 'utf8'));
const appWxssPath = path.join(mpRoot, 'app.wxss');
const appWxss = fs.existsSync(appWxssPath) ? fs.readFileSync(appWxssPath, 'utf8') : '';

if (!allowSkyline) {
  for (const f of files.filter((x) => x.endsWith('.json'))) {
    try {
      const raw = fs.readFileSync(f, 'utf8');
      const obj = JSON.parse(raw);
      if (obj.renderer === 'skyline' || obj.componentFramework === 'glass-easel') {
        errors.push(`[skyline] ${rel(f)} enables Skyline/glass-easel (pass --allow-skyline to ignore)`);
      }
    } catch {
      // Ignore non-standard JSON
    }
  }
}

if (appJson.style === 'v2' && !/button:not\(\[size=['"]mini['"]\]\)/.test(appWxss)) {
  errors.push(`[button-v2] app.json uses "style": "v2" but app.wxss does not reset button:not([size='mini'])`);
}
if (!/box-sizing\s*:\s*border-box/.test(appWxss)) {
  errors.push(`[box-sizing] app.wxss missing box-sizing: border-box`);
}

// 2. Discover custom components (custom-tab-bar + any directory with "component": true in *.json)
const compDirs = new Set();
if (fs.existsSync(path.join(mpRoot, 'custom-tab-bar', 'index.js'))) {
  compDirs.add(path.join(mpRoot, 'custom-tab-bar'));
}
for (const f of files.filter((x) => x.endsWith('.json'))) {
  try {
    const obj = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (obj && obj.component === true) {
      compDirs.add(path.dirname(f));
    }
  } catch {
    // Skip invalid JSON
  }
}

for (const dir of compDirs) {
  const jsFiles = fs.readdirSync(dir).filter((n) => n.endsWith('.js'));
  const wxssFiles = fs.readdirSync(dir).filter((n) => n.endsWith('.wxss'));
  if (jsFiles.length > 0) {
    const jsPath = path.join(dir, jsFiles[0]);
    const js = fs.readFileSync(jsPath, 'utf8');
    if (!/styleIsolation\s*:\s*['"](?:apply-shared|shared)['"]/.test(js) && !/addGlobalClass\s*:\s*true/.test(js)) {
      errors.push(`[component-isolation] ${rel(jsPath)} missing styleIsolation: 'apply-shared' (or addGlobalClass: true)`);
    }
  }
  if (wxssFiles.length > 0) {
    const wxssPath = path.join(dir, wxssFiles[0]);
    const wxss = fs.readFileSync(wxssPath, 'utf8');
    if (!/:host\b/.test(wxss)) {
      errors.push(`[component-host] ${rel(wxssPath)} missing :host layout rule`);
    }
    if (!/box-sizing\s*:\s*border-box/.test(wxss)) {
      errors.push(`[component-box-sizing] ${rel(wxssPath)} missing box-sizing: border-box`);
    }
  }
}

// 3. Check all WXSS files
for (const f of files.filter((x) => x.endsWith('.wxss'))) {
  const s = fs.readFileSync(f, 'utf8');
  if (/(^|[}\s,])\*\s*\{/.test(s)) {
    errors.push(`[wxss-wildcard] ${rel(f)} uses unsupported wildcard * selector`);
  }
  if (/\binset\s*:/.test(s)) {
    errors.push(`[wxss-inset] ${rel(f)} uses CSS inset shorthand (use top/right/bottom/left for WebView compatibility)`);
  }
  if (/backdrop-filter\s*:/.test(s) && !/@supports\s+not/.test(s) && !/@supports\s+not/.test(appWxss)) {
    warnings.push(`[glass-fallback] ${rel(f)} uses backdrop-filter; verify @supports not fallback exists`);
  }
}

// 4. Check all WXML files for multiline <text> and indented white-space:pre* blocks
for (const f of files.filter((x) => x.endsWith('.wxml'))) {
  const wxml = fs.readFileSync(f, 'utf8');
  const textRe = /<text\b[^>]*>([\s\S]*?)<\/text>/g;
  let m;
  while ((m = textRe.exec(wxml))) {
    if (m[1].includes('\n')) {
      const line = wxml.slice(0, m.index).split('\n').length;
      errors.push(`[multiline-text] ${rel(f)}:${line} contains newline inside <text> (renders extra blank line in WebView)`);
    }
  }

  const pairedWxss = f.replace(/\.wxml$/, '.wxss');
  if (fs.existsSync(pairedWxss)) {
    const wxss = fs.readFileSync(pairedWxss, 'utf8');
    const ruleRe = /\.([a-zA-Z0-9_-]+)[^{]*\{[^}]*white-space\s*:\s*pre(?:-[a-z]+)?\s*;/g;
    let rm;
    while ((rm = ruleRe.exec(wxss))) {
      const cls = rm[1];
      const tagRe = new RegExp(`<([a-zA-Z0-9-]+)\\b[^>]*class="[^"]*\\b${cls}\\b[^"]*"[^>]*>([\\s\\S]*?)<\\/\\1>`, 'g');
      let tm;
      while ((tm = tagRe.exec(wxml))) {
        if (/^\s*\n|\n\s*$/.test(tm[2])) {
          const line = wxml.slice(0, tm.index).split('\n').length;
          errors.push(`[pre-indent] ${rel(f)}:${line} has leading/trailing newline inside white-space:pre* element .${cls}`);
        }
      }
    }
  }
}

console.log(`Audited ${mpRoot} (${files.length} files, ${compDirs.size} custom components)`);
for (const w of warnings) console.log(`WARN  ${w}`);
for (const e of errors) console.error(`ERROR ${e}`);

if (errors.length > 0) {
  console.error(`\nFAIL: ${errors.length} WebView styling issue(s) found.`);
  process.exit(1);
}
console.log(`\nPASS: 0 WebView styling errors.`);
