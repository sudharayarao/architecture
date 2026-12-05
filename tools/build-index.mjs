// Rebuilds index.html and diagrams.json from diagrams/<project>/<slug>.{html,json,png}.
// Run: node tools/build-index.mjs
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'diagrams');

const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const diagrams = [];
for (const project of readdirSync(dir).sort()) {
  const pdir = join(dir, project);
  if (!statSync(pdir).isDirectory()) continue;
  for (const file of readdirSync(pdir).filter(f => f.endsWith('.html')).sort()) {
    const slug = file.slice(0, -5);
    const metaPath = join(pdir, `${slug}.json`);
    const meta = existsSync(metaPath) ? JSON.parse(readFileSync(metaPath, 'utf8')) : {};
    if (!meta.title) {
      const m = readFileSync(join(pdir, file), 'utf8').match(/<title>([^<]*)<\/title>/);
      meta.title = m ? m[1].replace(/\s+Diagram$/, '') : slug;
    }
    diagrams.push({
      project: meta.project || project,
      title: meta.title,
      summary: meta.summary || '',
      type: meta.type || '',
      repository: meta.repository || '',
      revision: meta.revision || '',
      added: meta.added || '',
      href: `diagrams/${project}/${file}`,
      thumb: existsSync(join(pdir, `${slug}.png`)) ? `diagrams/${project}/${slug}.png` : '',
    });
  }
}

writeFileSync(join(root, 'diagrams.json'), JSON.stringify(diagrams, null, 2) + '\n');

const groups = new Map();
for (const d of diagrams) (groups.get(d.project) ?? groups.set(d.project, []).get(d.project)).push(d);

const card = d => `      <article class="card">
        <a class="thumb" href="${esc(d.href)}">${d.thumb
          ? `<img src="${esc(d.thumb)}" alt="" loading="lazy">`
          : `<span class="nothumb">${esc(d.type || 'diagram')}</span>`}</a>
        <div class="body">
          <p class="meta">${esc(d.type)}${d.added ? ` · ${esc(d.added)}` : ''}</p>
          <h3><a href="${esc(d.href)}">${esc(d.title)}</a></h3>
          ${d.summary ? `<p>${esc(d.summary)}</p>` : ''}
          <p class="links"><a href="${esc(d.href)}">Open diagram →</a>${d.repository
            ? ` <a href="${esc(d.repository)}${d.revision ? `/tree/${esc(d.revision)}` : ''}">Source code</a>` : ''}</p>
        </div>
      </article>`;

const sections = [...groups].map(([project, items]) => `    <section>
      <h2>${esc(project)} <span>${items.length} diagram${items.length === 1 ? '' : 's'}</span></h2>
      <div class="grid">
${items.map(card).join('\n')}
      </div>
    </section>`).join('\n');

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Architecture · Sudha Rayarao</title>
  <meta name="description" content="Interactive architecture diagrams for Sudha Rayarao's projects.">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%230f766e'/%3E%3Cg fill='%23fff'%3E%3Crect x='12' y='14' width='16' height='12' rx='2'/%3E%3Crect x='36' y='14' width='16' height='12' rx='2'/%3E%3Crect x='24' y='38' width='16' height='12' rx='2'/%3E%3C/g%3E%3Cpath d='M20 26v6h24v-6M32 32v6' stroke='%23fff' stroke-width='3' fill='none'/%3E%3C/svg%3E">
  <style>
    :root { --bg:#f6f7f9; --card:#fff; --ink:#14181f; --mute:#5b6472; --line:#e2e6ec; --accent:#0f766e; color-scheme: light dark; }
    @media (prefers-color-scheme: dark) { :root { --bg:#0e1116; --card:#161b22; --ink:#e6edf3; --mute:#8b95a3; --line:#262d36; --accent:#2dd4bf; } }
    * { box-sizing: border-box; }
    body { margin:0; background:var(--bg); color:var(--ink); font:16px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; }
    main { max-width:1120px; margin:0 auto; padding:48px 24px 64px; }
    header h1 { font-size:2.4rem; margin:0 0 6px; letter-spacing:-.02em; }
    header p { color:var(--mute); margin:0 0 36px; max-width:680px; }
    a { color:var(--accent); }
    h2 { font-size:1.25rem; margin:32px 0 16px; border-bottom:1px solid var(--line); padding-bottom:8px; }
    h2 span { color:var(--mute); font-weight:400; font-size:.9rem; margin-left:8px; }
    .grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(320px, 1fr)); gap:20px; }
    .card { background:var(--card); border:1px solid var(--line); border-radius:12px; overflow:hidden; display:flex; flex-direction:column; }
    .thumb { display:block; aspect-ratio:16/10; background:#0b0f14; overflow:hidden; }
    .thumb img { width:100%; height:100%; object-fit:cover; object-position:top left; transition:transform .3s; }
    .card:hover .thumb img { transform:scale(1.03); }
    .nothumb { display:grid; place-items:center; height:100%; color:#8b95a3; text-transform:uppercase; letter-spacing:.1em; font-size:.8rem; }
    .body { padding:16px 18px 18px; }
    .body h3 { margin:2px 0 8px; font-size:1.05rem; line-height:1.35; }
    .body h3 a { color:inherit; text-decoration:none; }
    .body p { margin:0 0 10px; color:var(--mute); font-size:.93rem; }
    .meta { text-transform:uppercase; letter-spacing:.08em; font-size:.72rem !important; }
    .links { display:flex; gap:16px; margin:0 !important; }
    .links a { font-weight:600; text-decoration:none; }
    footer { margin-top:48px; color:var(--mute); font-size:.85rem; }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>Architecture</h1>
      <p>Interactive architecture diagrams for my projects. Each one is drawn from the project's source code: open a diagram to explore it, follow a component to its code, and switch between light and dark themes.</p>
    </header>
${sections || '    <p>No diagrams yet.</p>'}
    <footer>${diagrams.length} diagram${diagrams.length === 1 ? '' : 's'} · made with <a href="https://github.com/tt-a1i/archify">Archify</a> · <a href="https://sudharayarao.dev/">sudharayarao.dev</a></footer>
  </main>
</body>
</html>
`;
writeFileSync(join(root, 'index.html'), html);
console.log(`index.html: ${diagrams.length} diagram(s) in ${groups.size} project(s)`);
