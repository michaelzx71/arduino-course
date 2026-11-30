// Prefix local links in static tutorial pages for project sites hosted under /repository/.
import fs from 'node:fs';
import path from 'node:path';
const repo = process.env.PAGES_REPO;
const owner = process.env.PAGES_OWNER;
if (!repo || !owner) throw new Error('PAGES_REPO and PAGES_OWNER are required');
const base = repo.toLowerCase() === `${owner.toLowerCase()}.github.io` ? '/' : `/${repo}/`;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (file.endsWith('.html')) {
      let html = fs.readFileSync(file, 'utf8');
      html = html.replace(/\b(href|src|action)=(['"])\/(?!\/)([^'"]*)\2/g, (_, attr, quote, url) => `${attr}=${quote}${base}${url}${quote}`);
      fs.writeFileSync(file, html);
    }
  }
}
// Match the local app shell: no tutorial text before the app mounts.
const indexFile = 'dist/index.html';
const indexHtml = fs.readFileSync(indexFile, 'utf8')
  .replace(/<main id="home-text">[\s\S]*?<\/main>/, '')
  .replace(/<style>[^<]*#home-text[\s\S]*?<\/style>/g, '')
  .replace(/(<meta name="theme-color" content=")#[0-9a-f]+/i, '$1#EDEAFB')
  .replace('</head>', '<style>html { background-color: #EDEAFB; }</style>\n</head>');
fs.writeFileSync(indexFile, indexHtml);
// Rewrite links in generated static pages.

for (const entry of fs.readdirSync('dist', { withFileTypes: true })) {
  if (entry.isDirectory() && entry.name === 'learn') walk(path.join('dist', entry.name));
  else if (entry.isFile() && entry.name.endsWith('.html') && entry.name !== 'index.html') {
    const file = path.join('dist', entry.name);
    let html = fs.readFileSync(file, 'utf8');
    html = html.replace(/\b(href|src|action)=(['"])\/(?!\/)([^'"]*)\2/g, (_, attr, quote, url) => `${attr}=${quote}${base}${url}${quote}`);
    fs.writeFileSync(file, html);
  }
}
