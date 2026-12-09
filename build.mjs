// INFINITY build: concatenates src/ fragments into ONE self-contained index.html.
// Dependency-free: `node build.mjs`. No minification (readable output).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const src = (p) => join(root, 'src', p);

const shell = readFileSync(src('shell.html'), 'utf8');
let css = readFileSync(src('style.css'), 'utf8');
const font = (w) => readFileSync(src(`fonts/rubik-${w}.woff2`)).toString('base64');
const fontCss =
  `/* Rubik by Hubert & Fischer, SIL Open Font License 1.1 (embedded) */\n` +
  `@font-face{font-family:Rubik;font-style:normal;font-weight:400;font-display:block;src:url(data:font/woff2;base64,${font(400)}) format("woff2")}\n` +
  `@font-face{font-family:Rubik;font-style:normal;font-weight:700;font-display:block;src:url(data:font/woff2;base64,${font(700)}) format("woff2")}\n`;
css = fontCss + css;

const files = readdirSync(src('js')).filter((f) => /^\d\d.*\.js$/.test(f)).sort();
let js = `/* INFINITY — endless live-generated instrumental music. Single-file build of src/js/*.js (${files.join(', ')}) */\n` +
  `(function () {\n'use strict';\nvar IM = window.IM = {};\n`;
for (const f of files) js += `\n/* ===== ${f} ===== */\n` + readFileSync(src('js/' + f), 'utf8') + '\n';
js += '\n})();\n';
// guard against an accidental </script> inside the code
js = js.replace(/<\/script/gi, '<\\/script');

const out = shell.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
writeFileSync(join(root, 'index.html'), out);
const kb = (Buffer.byteLength(out) / 1024).toFixed(1);
console.log(`index.html written: ${kb} KB, ${files.length} js fragments`);
if (Buffer.byteLength(out) > 600 * 1024) { console.error('ERROR: over the 600 KB hard cap'); process.exit(1); }
