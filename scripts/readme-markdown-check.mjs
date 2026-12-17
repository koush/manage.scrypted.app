// Render check for the plugin README view (src/components/interfaces/Readme.vue).
//
// The README renderer uses markdown-it with the 'commonmark' preset, which
// does not include the table rule (tables are a GFM extension). Without
// `.enable('table')` a GFM table renders as raw pipes inside a paragraph.
// This check renders the exact "Printer support" table from the
// scrypted-bambu README plus a column-alignment table, using the same
// preset/options as Readme.vue, and asserts tables, headers, rows and
// alignment styles come out. It also asserts Readme.vue still enables the
// table rule and still carries the scoped table styles, so the fix cannot
// silently drift from the component it guards.
//
// Run: `npm test` (requires node_modules; markdown-it is a runtime dep).
// Fixtures are public README text only; no secrets.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readmeVue = readFileSync(join(root, 'src/components/interfaces/Readme.vue'), 'utf8');

const failures = [];
function check(name, ok) {
  console.log((ok ? 'PASS ' : 'FAIL ') + name);
  if (!ok) failures.push(name);
}

// Guard against drift: the component must keep the commonmark preset with
// the table rule enabled, and the scoped table styles.
check('Readme.vue uses commonmark preset', readmeVue.includes("markdownit('commonmark'"));
check('Readme.vue enables table rule', readmeVue.includes(".enable('table')"));
check('Readme.vue styles tables', readmeVue.includes(':deep(table)'));
check('Readme.vue styles th/td', readmeVue.includes(':deep(th)') && readmeVue.includes(':deep(td)'));

// Same preset/options as Readme.vue, plus the table rule.
const mdit = MarkdownIt('commonmark', { html: true, linkify: true, typographer: true }).enable('table');

const fixture = [
  '## Printer support',
  '',
  '| Model | Camera | Stream |',
  '| --- | --- | --- |',
  '| P1P, P1S, A1, A1 mini | Chamber image | JPEG frames over TLS, port 6000 |',
  '| X1, X1C, X1E, H2C, H2D, H2D Pro, H2S, P2S, X2D | RTSP | H.264 over RTSPS, port 322 |',
  '',
  '- **Chamber image**: see [open an issue](https://github.com/tetra-fox/scrypted-bambu/issues/new).',
  '',
].join('\n');

const html = mdit.render(fixture);
check('table renders as <table>', html.includes('<table>'));
check('table has thead/tbody', html.includes('<thead>') && html.includes('<tbody>'));
check('header row renders as th', html.includes('<th>Model</th>') && html.includes('<th>Camera</th>') && html.includes('<th>Stream</th>'));
check('data rows render as td', html.includes('<td>P1P, P1S, A1, A1 mini</td>') && html.includes('<td>RTSP</td>') && html.includes('H.264 over RTSPS, port 322'));
check('no raw pipes remain', !html.includes('| Model |'));
check('heading still renders', html.includes('<h2>Printer support</h2>'));
check('bold and link still render', html.includes('<strong>Chamber image</strong>') && html.includes('<a href='));

const aligned = mdit.render('| Left | Center | Right |\n| :--- | :---: | ---: |\n| a | b | c |\n');
check('left alignment', aligned.includes('text-align:left'));
check('center alignment', aligned.includes('text-align:center'));
check('right alignment', aligned.includes('text-align:right'));

if (failures.length) {
  console.error('readme-markdown-check: ' + failures.length + ' check(s) failed');
  process.exit(1);
}
console.log('readme-markdown-check: all checks passed');
