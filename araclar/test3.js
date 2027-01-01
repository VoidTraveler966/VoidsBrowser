// GitHub ile giriş ve eşitleme (sahte GitHub ile). xvfb-run -a node araclar/test3.js [resim klasörü]
const { _electron } = require('playwright'); const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { execSync } = require('child_process');
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
let hata = 0; const ok = (ad, x, ek = '') => { console.log(x ? 'GECTI ' : 'KALDI ', ad, x ? '' : JSON.stringify(ek)); if (!x) hata++; };
const resim = process.argv[2]; const cek = (ad) => { if (resim) try { execSync(`import -window root ${resim}/${ad}.png`); } catch (e) { console.log('resim yok'); } };
let onay = false, gist = null, yetki = true, istek = [];
const gh = http.createServer(async (q, r) => {
  let b = ''; for await (const p of q) b += p; istek.push(q.method + ' ' + q.url);
  const yaz = (v, k = 200) => { r.writeHead(k, { 'content-type': 'application/json' }); r.end(JSON.stringify(v)); };
  if (q.url === '/login/device/code') return yaz(b.includes('client_id=deneme') && b.includes('scope=gist') ? { device_code: 'dc', user_code: 'WDJB-MJHT', expires_in: 900, interval: 1 } : { error: 'x' });
  if (q.url === '/login/oauth/access_token') return yaz(onay ? { access_token: 'gizlianahtar' } : { error: 'authorization_pending' });
  if (!yetki || q.headers.authorization !== 'Bearer gizlianahtar') return yaz({}, 401);
  if (q.url === '/user') return yaz({ login: 'deneyici' });
  if (q.url.startsWith('/gists?')) return yaz(gist ? [{ id: 'g1', files: { 'voids-browser.json': {} } }] : [{ id: 'baska', files: { 'a.txt': {} } }]);
  const dosya = () => ({ id: 'g1', files: { 'voids-browser.json': { content: gist } } });
  if (q.method === 'POST' || q.method === 'PATCH') { const v = JSON.parse(b); if (q.method === 'POST' && v.public !== false) return yaz({}, 500); gist = v.files['voids-browser.json'].content; return yaz(dosya()); }
  yaz(gist ? dosya() : {}, gist ? 200 : 404);
});
(async () => {
  await new Promise((r) => gh.listen(0, '127.0.0.1', r));
  const ac = async (kimlik = 'deneme') => {
    const veri = fs.mkdtempSync(path.join(os.tmpdir(), 'voids-'));
    const app = await _electron.launch({ executablePath: require('electron'), args: ['--no-sandbox', '--no-proxy-server', '--password-store=basic', path.join(__dirname, '..')], env: { ...process.env, NODE_OPTIONS: '', VOIDS_TEST: '1', VOIDS_VERI: veri, VOIDS_GITHUB_KIMLIK: kimlik, VOIDS_GITHUB_ADRESI: `http://127.0.0.1:${gh.address().port}` } });
    let ui; for (let i = 0; i < 80 && !(ui = app.windows().find((w) => w.url().includes('ui/index.html'))); i++) await bekle(100);
    await bekle(700); ui.on('pageerror', (e) => ok('arayüz hatası', false, e.message));
    return { app, ui, veri, K: (ad, v) => app.evaluate((_, [a, x]) => { __voids.KOMUT[a](x); }, [ad, v]), D: () => app.evaluate(() => { const d = __voids.durum(); return { g: d.giris.d, tarz: d.depo.v.tarz, renk: d.depo.v.renk, saat: d.depo.v.saat, sab: d.depo.v.sabitler.map((x) => x.url) }; }), esitle: () => app.evaluate(() => __voids.durum().giris.esitle()), sabitle: (u) => app.evaluate((_, u) => { __voids.durum().depo.v.sabitler.push({ id: Date.now() + Math.floor(Math.random() * 1e6), url: u, baslik: u, fav: '' }); }, u) };
  };
  const z = await ac(''); await z.K('ayarlar'); await bekle(400); ok('Client ID yokken görünmüyor', !(await z.ui.textContent('#ayarlar')).includes('GitHub') && !await z.ui.isVisible('#profil')); await z.app.close();
  const a = await ac(); await a.sabitle('https://a.test/'); await a.K('ayar', { ad: 'tarz', deger: 'orman' }); await a.K('ayar', { ad: 'renk', deger: 'mor' });
  ok('profil giriş düğmesi', await a.ui.isVisible('#profil svg')); await a.ui.click('#profil'); await bekle(400); await a.ui.click('text=Giriş yap'); await bekle(500); ok('kod göründü', (await a.ui.textContent('.girisKodu')) === 'WDJB-MJHT'); cek('30-kod');
  await a.ui.click('text=Vazgeç'); await bekle(1300); ok('vazgeçildi', (await a.D()).g.durum === 'yok');
  await a.ui.click('text=Giriş yap'); await bekle(1500); onay = true; await bekle(1600); let d = await a.D(); ok('girildi', d.g.durum === 'girildi' && d.g.ad === 'deneyici' && d.g.son > 0, d); cek('31-girildi'); ok('profil', (await a.ui.getAttribute('#profil', 'title')) === 'Hesabın: deneyici' && await a.ui.locator('#profil .fav').count() === 1);
  ok('buluta yazıldı', gist && JSON.parse(gist).ayar.tarz === 'orman' && JSON.parse(gist).sabitler[0].url === 'https://a.test/', gist); ok('geçmiş, oturum, izin gitmedi', JSON.stringify(Object.keys(JSON.parse(gist))) === '["ayar","sabitler"]' && !/gecmis|oturum|izin|istisna/.test(gist));
  const disk = fs.readdirSync(a.veri, { withFileTypes: true }).filter((x) => x.isFile()).map((x) => fs.readFileSync(a.veri + '/' + x.name, 'latin1')).join(''); ok('anahtar diskte açık durmuyor', !disk.includes('gizlianahtar'));
  const b = await ac(); await b.sabitle('https://b.test/'); await b.K('gir'); await bekle(2500); d = await b.D(); ok('ikinci bilgisayar aynı oldu', d.tarz === 'orman' && d.renk === 'mor' && d.sab.join() === 'https://a.test/,https://b.test/', d);
  await a.esitle(); d = await a.D(); ok('birincisi ikincinin sabitini aldı', d.sab.length === 2, d);
  await a.app.evaluate(() => { const v = __voids.durum().depo.v; v.sabitler = v.sabitler.filter((x) => !x.url.includes('a.test')); }); await a.K('ayar', { ad: 'saat', deger: false }); await a.esitle(); await b.esitle(); d = await b.D(); ok('silme ve ayar geçti', d.sab.join() === 'https://b.test/' && d.saat === false, d);
  await a.sabitle('https://c.test/'); await b.sabitle('https://d.test/'); await a.esitle(); await b.esitle(); await a.esitle(); ok('aynı anda ekleneni kaybetmedi', (await a.D()).sab.length === 3 && (await b.D()).sab.length === 3, [await a.D(), await b.D()]);
  istek = []; await a.esitle(); ok('değişiklik yokken yazmıyor', istek.join() === 'GET /gists/g1', istek);
  gist = JSON.stringify({ ayar: { tarz: '<script>', arama: 'bing' }, sabitler: [{ url: 'javascript:alert(1)' }, { url: 'file:///c:/x' }, { url: 'https://iyi.test/', baslik: 'İyi', fav: 'data:x' }] }); await b.esitle(); d = await b.D(); ok('bozuk bilgi alınmadı', d.tarz === 'orman' && d.sab.join() === 'https://iyi.test/', d);
  yetki = false; await b.esitle(); d = await b.D(); ok('izin kalkınca çıktı', d.g.durum === 'yok' && d.g.hata.includes('yeniden giriş') && d.tarz === 'orman', d); yetki = true;
  await a.K('girisCik'); await bekle(200); ok('çıkış', (await a.D()).g.durum === 'yok' && !fs.existsSync(a.veri + '/giris.bin'));
  await a.app.close(); await b.app.close(); gh.close(); console.log('hata:', hata); process.exit(hata ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
