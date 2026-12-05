// Adds (or updates) an Archify HTML diagram in the gallery, then rebuilds the index.
//
//   node tools/add-diagram.mjs <path/to/diagram.html> --project <Project-Name>
//        [--slug name] [--summary "one or two sentences"] [--thumb image.png] [--no-thumb]
//
// Without --thumb, a thumbnail is taken with headless Chrome or Edge if one is installed.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const valued = new Set(['--project', '--slug', '--summary', '--thumb']);
const src = args.find((a, i) => !a.startsWith('--') && !valued.has(args[i - 1]));
const projectName = opt('project');
if (!src || !projectName || !existsSync(src)) {
  console.error('Usage: node tools/add-diagram.mjs <diagram.html> --project <Project-Name> [--slug s] [--summary "..."] [--thumb png] [--no-thumb]');
  process.exit(1);
}

const folder = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const slug = opt('slug') || basename(src, '.html');
const outDir = join(root, 'diagrams', folder);
mkdirSync(outDir, { recursive: true });
const outHtml = join(outDir, `${slug}.html`);
copyFileSync(src, outHtml);

const html = readFileSync(outHtml, 'utf8');
const title = (html.match(/<title>([^<]*)<\/title>/)?.[1] || slug).replace(/\s+Diagram$/, '');
// Archify writes the candidate next to the HTML: take the diagram type and repository from it.
let type = '', repository = '', revision = '';
const candidate = join(dirname(resolve(src)), 'candidate.json');
if (existsSync(candidate)) {
  try {
    const c = JSON.parse(readFileSync(candidate, 'utf8'));
    type = c.diagram_type || '';
    repository = (c.meta?.repository?.url || '').replace(/\.git$/, '');
    revision = c.meta?.repository?.revision || '';
  } catch {}
}
// Otherwise use the repository the diagram's source links point to most often (other GitHub
// links in the viewer are credits, such as icon sets, and appear only once or twice).
if (!repository) {
  const counts = {};
  for (const m of html.matchAll(/https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/(?:tree|blob)\/([0-9a-f]{7,40})/g)) {
    const k = `${m[1]}@${m[2]}`; counts[k] = (counts[k] || 0) + 1;
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (top) [repository, revision] = top[0].split('@').map((v, i) => (i ? v : `https://github.com/${v}`));
}

const metaPath = join(outDir, `${slug}.json`);
const old = existsSync(metaPath) ? JSON.parse(readFileSync(metaPath, 'utf8')) : {};
const meta = {
  title,
  project: projectName,
  summary: opt('summary') ?? old.summary ?? '',
  repository: repository || old.repository || '',
  revision: revision || old.revision || '',
  type: type || old.type || '',
  added: old.added || new Date().toISOString().slice(0, 10),
};
writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n');

const png = join(outDir, `${slug}.png`);
if (opt('thumb')) copyFileSync(opt('thumb'), png);
else if (!args.includes('--no-thumb')) {
  const browsers = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium',
  ].filter(existsSync);
  if (browsers.length) {
    try {
      execFileSync(browsers[0], ['--headless=new', '--hide-scrollbars', '--window-size=1600,1000',
        '--virtual-time-budget=4000', `--screenshot=${png}`, pathToFileURL(outHtml).href], { stdio: 'ignore', timeout: 60000 });
    } catch { console.warn('Thumbnail failed; the card will show a placeholder.'); }
  } else console.warn('No Chrome or Edge found; the card will show a placeholder.');
}

console.log(`Added diagrams/${folder}/${slug}.html (${title})`);
execFileSync(process.execPath, [join(root, 'tools', 'build-index.mjs')], { stdio: 'inherit' });
