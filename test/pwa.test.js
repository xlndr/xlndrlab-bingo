// Contrôles statiques de la PWA Bingo : manifest, service worker, icônes, kit, CSP, mode mesure.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const lire = f => fs.readFileSync(path.join(root, f), 'utf8');
const png = f => { const b = fs.readFileSync(path.join(root, f)); return { ok: b.slice(1, 4).toString() === 'PNG', w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };

test('manifest : champs, scope relatif, icônes 192 et 512', () => {
  const m = JSON.parse(lire('manifest.webmanifest'));
  assert.ok(m.name && m.short_name && m.lang === 'fr' && m.display === 'standalone');
  assert.ok(!/^\//.test(m.start_url) && !/^\//.test(m.scope), 'start_url et scope relatifs (sous-dossier GitHub Pages)');
  for (const t of [192, 512]) {
    const i = m.icons.find(x => x.sizes === t + 'x' + t); assert.ok(i, 'icône ' + t);
    const p = png(i.src); assert.ok(p.ok && p.w === t && p.h === t, i.src);
  }
  const a = png('apple-touch-icon.png'); assert.ok(a.ok && a.w === 180 && a.h === 180, 'apple-touch-icon 180x180');
});

test('service worker : VERSION identique à package.json, tous les fichiers du cache existent', () => {
  const sw = lire('sw.js');
  const v = sw.match(/const VERSION='bingo-([0-9.]+)'/);
  assert.ok(v, 'VERSION'); assert.strictEqual(v[1], JSON.parse(lire('package.json')).version);
  const liste = sw.match(/const FILES=\[([\s\S]*?)\];/)[1].match(/'([^']+)'/g).map(s => s.slice(1, -1));
  for (const f of liste) if (f !== './') assert.ok(fs.existsSync(path.join(root, f)), 'manquant : ' + f);
  assert.ok(!liste.some(f => f.startsWith('/')), 'chemins relatifs seulement');
});

test('pages : CSP, manifest lié, service worker enregistré, pas de ressource externe', () => {
  for (const f of ['index.html', 'legal.html']) {
    const h = lire(f);
    assert.match(h, /http-equiv="Content-Security-Policy"/, f + ' sans CSP');
    const csp = h.match(/Content-Security-Policy" content="([^"]*)"/)[1];
    for (const d of ["default-src 'self'", "connect-src 'self' https://compte.xlndrlab.online", "object-src 'none'", "base-uri 'self'"]) assert.ok(csp.includes(d), f + ' CSP sans ' + d);
    assert.ok(!/(src|href)="https?:\/\/(?!xlndr\.github\.io)/.test(h.replace(/<a [^>]*>/g, '')), f + ' charge une ressource externe');
  }
  const i = lire('index.html');
  assert.match(i, /rel="manifest"/); assert.match(i, /rel="icon"/); assert.match(i, /serviceWorker"\s*in navigator|serviceWorker" in navigator/);
});

test('mesure : collecte.json valide, envoi automatique coupé', () => {
  const c = JSON.parse(lire('kit/collecte.json'));
  assert.strictEqual(c.app, 'bingo'); assert.strictEqual(c.envoi_auto_n1, false);
  for (const d of c.donnees) { assert.ok([1, 2, 3].includes(d.niveau) && d.cle && d.finalite && d.duree, d.cle); }
});

test('thèmes : chaque thème du catalogue a ses fichiers', () => {
  const t = JSON.parse(lire('kit/themes/themes.json')).themes;
  for (const x of t) for (const f of ['theme.json', 'theme.css']) assert.ok(fs.existsSync(path.join(root, 'kit/themes', x.id, f)), x.id + '/' + f);
});

test('dépôt : pas de secret évident', () => {
  const sel = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (['.git', 'node_modules'].includes(e.name)) continue; const p = path.join(d, e.name); e.isDirectory() ? walk(p) : /\.(js|html|json|md|css|webmanifest)$/.test(e.name) && sel.push(p); } })(root);
  for (const f of sel) assert.ok(!/(AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY|ghp_[A-Za-z0-9]{30,}|sk-[A-Za-z0-9]{30,})/.test(fs.readFileSync(f, 'utf8')), f);
});
