import { strict as assert } from 'node:assert';
import { readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('../public/', import.meta.url);
const file = (name) => new URL(name, root);
const read = (name) => readFileSync(file(name), 'utf8');
const html = read('index.html');
const css = read('style.css');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(ids.length, new Set(ids).size, 'Identifiants HTML dupliqués');
const paths = new Set(['robots.txt', 'photos/partage.jpg', 'fonts/OFL.txt']);
function check(reference) {
  if (reference.startsWith('#')) {
    assert(ids.includes(reference.slice(1)), 'Ancre inconnue ' + reference);
  } else if (!/^(https:|tel:|mailto:|data:)/.test(reference)) {
    assert(
      !reference.startsWith('/') && file(reference).href.startsWith(root.href),
      'Chemin non portable ' + reference
    );
    paths.add(reference);
  }
}
for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) check(match[1]);
for (const match of html.matchAll(/srcset="([^"]+)"/g)) {
  for (const candidate of match[1].split(',')) check(candidate.trim().split(/\s+/)[0]);
}
for (const match of css.matchAll(/url\(\s*['"]?([^'")]+)/g)) check(match[1]);
for (const match of html.matchAll(/data-photo="([^"]+)"/g)) {
  for (const ext of ['webp', 'avif']) {
    for (const width of [480, 800, 1280]) check('photos/' + match[1] + '-' + width + '.' + ext);
  }
}
for (const match of html.matchAll(/<img\b[^>]*>/g)) {
  for (const attr of ['alt', 'width', 'height'])
    assert(match[0].includes(attr + '='), 'Image sans attribut ' + attr);
}
const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
assert.equal(data['@type'], 'ChildCare');
assert(
  html.includes('mailto:' + data.email) && html.includes('tel:' + data.telephone),
  'Coordonnées incohérentes'
);
assert.equal((html.match(/<h1\b/g) || []).length, 1);
if (data.url) {
  assert(html.includes('rel="canonical" href="' + data.url + '"'));
  assert(read('sitemap.xml').includes('<loc>' + data.url + '</loc>'));
  assert(read('robots.txt').includes('Sitemap: ' + data.url + 'sitemap.xml'));
  assert.equal(data.image, data.url + 'photos/partage.jpg');
}
for (const path of paths) {
  const info = statSync(file(path));
  assert(info.isFile() && info.size > 0, 'Fichier vide ou introuvable ' + path);
}
execFileSync(process.execPath, ['--check', fileURLToPath(file('site.js'))]);
console.log(
  'Vérification réussie pour ' +
    paths.size +
    ' ressources locales, les ancres HTML, les métadonnées et la syntaxe JavaScript.'
);
