// Configuration facultative, sans dépendance. Utiliser uniquement l’URL publique définitive.
import { readFileSync, writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';

const input = process.argv[2];
assert(input, 'Indiquez l’URL publique complète après le nom du script.');
const base = new URL(input);
assert(
  base.protocol === 'https:' &&
    !base.username &&
    !base.password &&
    !base.hash &&
    !base.search &&
    !/[&<>"']/.test(base.href),
  'Adresse attendue en HTTPS, sans paramètres, fragment ni identifiants.'
);
if (!base.pathname.endsWith('/')) base.pathname += '/';
const url = base.href;
const image = new URL('photos/partage.jpg', base).href;
const file = (name) => new URL('../public/' + name, import.meta.url);

const page = readFileSync(file('index.html'), 'utf8');
const area = /<!-- public-url:start -->[\s\S]*?<!-- public-url:end -->/;
const json = /(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/;
assert(area.test(page) && json.test(page), 'Repères de référencement manquants dans index.html.');
const meta = [
  '<!-- public-url:start -->',
  '<link rel="canonical" href="' + url + '" />',
  '<meta property="og:url" content="' + url + '" />',
  '<meta property="og:image" content="' + image + '" />',
  '<meta property="og:image:width" content="1200" />',
  '<meta property="og:image:height" content="630" />',
  '<meta property="og:image:alt" content="Les petits pieds sur les dalles colorées de la MAM Pas Za Pas" />',
  '<meta name="twitter:card" content="summary_large_image" />',
  '<!-- public-url:end -->',
].join('\n    ');
const html = page
  .replace(area, () => meta)
  .replace(json, (_, open, content, close) => {
    const data = { ...JSON.parse(content), url, image };
    const pretty = JSON.stringify(data, null, 2)
      .split('\n')
      .map((line) => '      ' + line)
      .join('\n');
    return open + '\n' + pretty + '\n    ' + close;
  });
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  '  <url><loc>' + url + '</loc></url>',
  '</urlset>',
  '',
].join('\n');
const robots = readFileSync(file('robots.txt'), 'utf8')
  .replace(/^Sitemap:.*$/gm, '')
  .trimEnd();
writeFileSync(file('index.html'), html);
writeFileSync(file('sitemap.xml'), sitemap);
writeFileSync(file('robots.txt'), robots + '\n\nSitemap: ' + new URL('sitemap.xml', base).href + '\n');
console.log('URL publique enregistrée pour ' + url);
