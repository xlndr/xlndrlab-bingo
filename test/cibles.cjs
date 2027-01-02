// Cibles tactiles : tout ce qui se touche mesure au moins 44 x 44 px (revue du 02/01/2027), sur iPhone (WebKit) et Android (Chromium).
// Usage : node test/cibles.cjs [dossier web]   (MOTEURS=chromium,webkit par défaut)
const pw = require('playwright'), { devices } = pw, http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert');
const web = path.resolve(process.argv[2] || path.join(__dirname, '..')), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const site = http.createServer((q, r) => { const f = path.join(web, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(web) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
const mesurer = () => {
  const cibles = [];
  document.querySelectorAll('button,a[href],select,input:not([type=hidden]),textarea,label,[role=button],[data-xs],[data-sg]').forEach(e => {
    const s = getComputedStyle(e), r = e.getBoundingClientRect();
    if (s.display === 'none' || s.visibility === 'hidden' || !r.width || !r.height || e.closest('[hidden]')) return;
    if (e.tagName === 'INPUT' && e.closest('label')) return;          // la case se touche par toute sa ligne
    if (e.tagName === 'LABEL' && !e.control) return;
    if (e.tagName === 'A' && e.closest('p,li') && e.closest('p,li').textContent.trim() !== e.textContent.trim()) return;   // lien dans une phrase
    if (r.width < 43.5 || r.height < 43.5) cibles.push((e.id || e.className || e.tagName) + ' « ' + (e.textContent || e.type || '').trim().slice(0, 24) + ' » ' + Math.round(r.width) + 'x' + Math.round(r.height));
  });
  return cibles;
};
(async () => {
  await new Promise(r => site.listen(0, '127.0.0.1', r)); const SITE = 'http://127.0.0.1:' + site.address().port; let ko = 0;
  for (const moteur of (process.env.MOTEURS || 'chromium,webkit').split(',')) {
    const nav = await pw[moteur].launch();
    for (const nom of moteur === 'webkit' ? ['iPhone 13'] : ['Pixel 7']) {
      const ctx = await nav.newContext({ ...devices[nom] }); await ctx.route(u => !String(u).startsWith(SITE), r => r.abort());
      const p = await ctx.newPage(); await p.goto(SITE + '/'); await p.waitForTimeout(800);
      assert.ok(await p.evaluate(() => document.querySelectorAll('button').length > 3), 'la page ne s’est pas chargée');
      const avant = await p.evaluate(mesurer);                               // avec la fenêtre de consentement
      if (await p.$('#xc-r')) await p.click('#xc-r');
      const apres = await p.evaluate(mesurer);                               // page seule
      const tout = [...new Set([...avant, ...apres])];
      console.log(`${moteur} ${nom} : ${tout.length ? 'TROP PETIT → ' + tout.join(' ; ') : 'toutes les cibles ≥ 44 px'}`); ko += tout.length; await ctx.close();
    }
    await nav.close();
  }
  site.close(); assert.strictEqual(ko, 0, ko + ' cible(s) sous 44 px'); console.log('ok');
})().catch(e => { console.error(e.message); process.exit(1); });
