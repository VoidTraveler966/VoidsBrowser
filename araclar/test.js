// Çalıştırma: xvfb-run -a node araclar/test.js
const { _electron } = require('playwright'); const http = require('http'); const fs = require('fs'); const os = require('os'); const path = require('path');
const { execSync } = require('child_process');
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
let hataSayisi = 0; const ok = (ad, x, ek = '') => { console.log(x ? 'GECTI ' : 'KALDI ', ad, x ? '' : JSON.stringify(ek)); if (!x) hataSayisi++; };
const veri = fs.mkdtempSync(path.join(os.tmpdir(), 'voids-'));
const resim = process.argv[2]; const cek = (ad) => { if (resim) try { execSync(`import -window root ${resim}/${ad}.png`); } catch (e) { console.log('resim yok'); } };
let surumBozuk = false;
// Kurulum dosyası yerine çalışınca iz bırakan küçük bir betik
const KUR = `#!/bin/sh\necho "$@" > "$(dirname "$0")/../kuruldu"\n`;
const sunucu = http.createServer((q, r) => {
  if (q.url === '/surum') return r.end(JSON.stringify({ tag_name: 'v99.0.0', assets: [{ name: 'VoidsBrowser-Kur-99.0.0.exe', size: KUR.length, digest: 'sha256:' + require('crypto').createHash('sha256').update(KUR).digest('hex'), browser_download_url: `http://127.0.0.1:${sunucu.address().port}/kur` }] }));
  if (q.url === '/kur') return r.end(surumBozuk ? KUR + 'x' : KUR);
  if (q.url === '/dosya') { r.setHeader('content-disposition', 'attachment; filename="deneme.txt"'); return r.end('selam'); }
  if (q.url === '/v.webm') { r.setHeader('content-type', 'video/webm'); return r.end(fs.readFileSync('/tmp/v.webm')); }
  r.setHeader('content-type', 'text/html; charset=utf-8');
  if (q.url === '/video') return r.end('<title>Video</title><video id=v src=/v.webm loop autoplay width=640></video>');
  r.end(`<title>Sayfa ${q.url}</title><body style="font:18px sans-serif;padding:40px"><h1>Deneme haberi ${q.url}</h1><p>elma armut elma</p><div class="reklam_ust" id="rek" style="height:90px;background:gold">REKLAM</div>
  <a id="yeni" target="_blank" href="/hedef">yeni sekme</a> <input id="g">
  <script>window.sonuc='bekle';fetch('http://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js',{mode:'no-cors'}).then(()=>sonuc='gecti',()=>sonuc='engel');</script><script src="http://securepubads.g.doubleclick.net/tag/js/gpt.js"></script>`);
});
(async () => {
  await new Promise((r) => sunucu.listen(0, r)); const P = sunucu.address().port;
  const ac = () => _electron.launch({ executablePath: require('electron'), args: ['--no-sandbox', '--no-proxy-server', `--host-resolver-rules=MAP *.test 127.0.0.1, MAP *.googlesyndication.com 127.0.0.1:${P}, MAP *.doubleclick.net 127.0.0.1:${P}, MAP yok.example ~NOTFOUND`, path.join(__dirname, '..')], env: { ...process.env, NODE_OPTIONS: '', VOIDS_TEST: '1', VOIDS_SURUM_ADRESI: `http://127.0.0.1:${P}/surum`, VOIDS_VERI: veri, VOIDS_UYKU_MS: '4000' } });
  let app = await ac(); let ui;
  const uiBul = async () => { for (let i = 0; i < 60; i++) { ui = app.windows().find((w) => w.url().includes('ui/index.html')); if (ui) return; await bekle(100); } };
  await uiBul(); ui.on('pageerror', (e) => ok('arayüz hatası', false, e.message)); ui.on('console', (m) => { if (m.type() === 'error') console.log('ui konsol', m.text()); });
  const D = () => app.evaluate(() => { const d = __voids.durum(); return { aktifId: d.aktifId, s: d.sekmeler.map((x) => ({ id: x.id, url: x.url, baslik: x.baslik, canli: !!x.view, eng: x.engellenen, hata: x.hata, g: x.view && x.view.getVisible() })), ist: d.depo.v.istisnalar, yer: d.depo.v.yerImleri.length }; });
  const JS = (kod) => app.evaluate((_, k) => { const d = __voids.durum(); return d.sekmeler.find((x) => x.id === d.aktifId).view.webContents.executeJavaScript(k, true); }, kod);
  const TUS = (keyCode, modifiers = []) => app.evaluate((_, t) => { const d = __voids.durum(); d.sekmeler.find((x) => x.id === d.aktifId).view.webContents.sendInputEvent({ type: 'keyDown', ...t }); }, { keyCode, modifiers });
  const UTUS = (keyCode, modifiers = []) => app.evaluate(({ BrowserWindow }, t) => BrowserWindow.getAllWindows()[0].webContents.sendInputEvent({ type: 'keyDown', ...t }), { keyCode, modifiers });
  await bekle(800); cek('1-baslangic');
  await ui.fill('#araYazi', `haber.test:${P}/bir`); await ui.press('#araYazi', 'Enter'); await bekle(2500);
  let d = await D(); ok('adres açıldı', d.s[0].hata === null && d.s[0].baslik === 'Sayfa /bir', d);
  if (d.s[0].hata) { await ui.fill('#adres', `http://haber.test:${P}/bir`); await ui.press('#adres', 'Enter'); await bekle(2000); d = await D(); }
  ok('reklam isteği engellendi', (await JS('sonuc')) === 'engel' && d.s[0].eng >= 2, d); ok('reklam kutusu gizli', (await JS('getComputedStyle(rek).display')) === 'none');
  await ui.click('#yildiz'); await bekle(200); ok('yer imi', (await D()).yer === 1); cek('2-engel');
  await ui.click('#kalkan'); await bekle(1800); d = await D();
  ok('tek tuşla kapandı', d.ist[0] === 'haber.test' && (await JS('sonuc')) !== 'engel' && d.s[0].eng === 0, [d, await JS('sonuc')]); ok('kutu göründü', (await JS('getComputedStyle(rek).display')) === 'block'); cek('3-kapali');
  await ui.click('#kalkan'); await bekle(1500); ok('tekrar açıldı', (await JS('sonuc')) === 'engel');
  await JS('document.getElementById("yeni").click()'); await bekle(1200); d = await D(); ok('tıklamasız açılan pencere engellendi', d.s.length === 1, d);
  const yer = await JS('(()=>{const r=document.getElementById("yeni").getBoundingClientRect();return [r.x+5,r.y+5]})()');
  await app.evaluate((_, [x, y]) => { const q = __voids.durum(); const w = q.sekmeler[0].view.webContents; const o = { x: Math.round(x), y: Math.round(y), button: 'left', clickCount: 1 }; w.sendInputEvent({ type: 'mouseDown', ...o }); w.sendInputEvent({ type: 'mouseUp', ...o }); }, yer);
  await bekle(1500); d = await D(); ok('bağlantı yeni sekmede', d.s.length === 2 && d.aktifId === d.s[1].id && d.s[1].baslik === 'Sayfa /hedef', d);
  await TUS('F', ['control']); await bekle(300); await ui.fill('#bulYazi', 'elma'); await bekle(600); ok('sayfada bul', (await ui.textContent('#bulSayi')) === '1/2', await ui.textContent('#bulSayi'));
  await ui.press('#bulYazi', 'Enter'); await bekle(400); ok('sonraki', (await ui.textContent('#bulSayi')) === '2/2', await ui.textContent('#bulSayi')); await UTUS('Escape'); await bekle(300); ok('bul kapandı', await ui.isHidden('#bul'));
  await bekle(8500); d = await D(); ok('arka sekme uyudu', d.s[0].canli === false && d.s[1].canli, d); cek('4-uyku');
  await TUS('1', ['control']); await bekle(1500); d = await D(); ok('uyandı', d.s[0].canli && d.aktifId === d.s[0].id && (await JS('document.title')) === 'Sayfa /bir', d);
  await TUS('T', ['control']); await bekle(500); ok('Ctrl+T', (await D()).s.length === 3);
  await ui.click('#adres'); await ui.keyboard.type('hab'); await bekle(400); ok('tamamlama', (await ui.inputValue('#adres')) === 'haber.test', await ui.inputValue('#adres'));
  await ui.fill('#adres', 'http://yok.example/'); await ui.press('#adres', 'Enter'); await bekle(1500); ok('hata sayfası', await ui.isVisible('#hata') && (await ui.textContent('#hata h1')) === 'Site bulunamadı', await ui.textContent('#hata h1')); cek('5-hata');
  await UTUS('W', ['control']); await bekle(600); ok('Ctrl+W', (await D()).s.length === 2, await D());
  await app.evaluate(({ app: a }, k) => a.setPath('downloads', k), veri); await JS(`location.href='/dosya'`); await bekle(1200); ok('indirme', fs.existsSync(veri + '/deneme.txt') && (await ui.textContent('#indirme')).includes('✓'));
  await app.evaluate(({ session }) => session.fromPartition('persist:voids').protocol.handle('https', () => new Response(`<title>kedi - Google'da Ara</title><link rel=icon href="https://www.google.com/f.ico"><body style="background:#fff"><a href="/webhp"><svg width=90 height=30></svg></a><div id=search><h3>Kedi nedir</h3><p>Evcil hayvan</p></div>`, { headers: { 'content-type': 'text/html; charset=utf-8' } })));
  await ui.fill('#adres', 'kedi'); await ui.press('#adres', 'Enter'); await bekle(1500); d = await D();
  ok('arama sayfası giydirildi', (await JS('getComputedStyle(document.documentElement).filter')).includes('invert'), d);
  ok('çubukta aranan yazı', (await ui.inputValue('#adres')) === 'kedi' && await ui.isVisible('#aramaEtiketi') && d.s.find((x) => x.id === d.aktifId).baslik === 'kedi', d); cek('7-arama');
  // Google koyu gelince (Windows koyu temadayken) gri kalan yer olmasın
  await app.evaluate(({ session, nativeTheme }) => { nativeTheme.themeSource = 'dark'; const p = session.fromPartition('persist:voids').protocol; p.unhandle('https'); p.handle('https', () => new Response(`<title>mama</title><style>body{background:#22242a;color:#eee;margin:0}#yan{background:#272930;width:64px;height:300px}#kutu{background:#363840;border:1px solid #5f6368;padding:20px}#gec{height:60px;background-image:linear-gradient(rgba(34,36,42,0),#22242a)}#ok::before{content:"";display:block;width:40px;height:40px;background:#444746}.acik{background:#363840}#mavi{background:#c2e7ff}</style><div id=yan></div><div id=kutu>Soru sorun</div><div id=gec></div><button id=ok></button><div id=menu>m</div><div id=mavi>Oturum</div>`, { headers: { 'content-type': 'text/html; charset=utf-8' } })); });
  await ui.fill('#adres', 'mama'); await ui.press('#adres', 'Enter'); await bekle(1500); await app.evaluate(() => { const q = __voids.durum(); const w = q.sekmeler.find((x) => x.id === q.aktifId).view.webContents; if (!w.debugger.isAttached()) w.debugger.attach('1.3'); return w.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] }); }); await bekle(400); await JS('menu.className="acik";0'); await bekle(300);
  const g = await JS('[getComputedStyle(yan).backgroundColor,getComputedStyle(kutu).backgroundColor,getComputedStyle(kutu).borderTopColor,getComputedStyle(gec).backgroundImage,getComputedStyle(ok,"::before").backgroundColor,getComputedStyle(menu).backgroundColor,getComputedStyle(mavi).backgroundColor]');
  ok('Google gri kalmadı', g[0] === 'rgb(10, 11, 30)' && g[1] === 'rgb(23, 26, 58)' && g[2] === 'rgb(38, 42, 85)' && !/3[46], /.test(g[3]) && g[3].includes('10, 11, 30') && g[4] === g[1] && g[5] === g[1] && g[6] === 'rgb(194, 231, 255)', g); cek('15-google');
  await app.evaluate(({ nativeTheme }) => { nativeTheme.themeSource = 'system'; });
  await app.evaluate(({ session }) => session.fromPartition('persist:voids').protocol.unhandle('https'));
  const RENK = (x) => app.evaluate(async (_, x) => { const q = __voids.durum(); const im = await q.sekmeler.find((x) => x.id === q.aktifId).view.webContents.capturePage(); const b = im.toBitmap(); const { width: w, height: h } = im.getSize(); const i = ((h - 20) * w + w - 40) * 4; return x === 'hepsi' ? [b[i + 2], b[i + 1], b[i]] : b[i + 2]; }, x);
  await ui.fill('#adres', `http://haber.test:${P}/bir`); await ui.press('#adres', 'Enter'); await bekle(1500);
  ok('koyu mod beyaz siteyi kararttı', (await RENK()) < 60, await RENK()); cek('8-koyu');
  const mavi = (c) => c[2] >= c[0] + 10 && c[2] < 70; ok('zeminsiz site lacivert', String(await RENK('hepsi')) === '10,11,30', await RENK('hepsi'));
  await ui.click('#koyu'); await bekle(700); ok('koyu mod kapandı', (await RENK()) > 240, await RENK()); await ui.click('#koyu'); await bekle(500); ok('koyu mod geri açıldı', (await RENK()) < 60, await RENK());
  for (const [ad, s] of [['beyaz', 'body{background:#fff}#k{background:#f5f5f5}'], ['kendi-koyu', '@media (prefers-color-scheme:dark){body{background:#181818;color:#eee}#k{background:#2a2a2a}}'], ['color-scheme', ':root{color-scheme:light dark}'], ['renkli', 'body{background:#ffd700}']]) {
    await app.evaluate(({ session }, s) => { const p = session.fromPartition('persist:voids').protocol; if (p.isProtocolHandled('https')) p.unhandle('https'); p.handle('https', () => new Response(`<!doctype html><title>x</title><style>${s} html{min-height:100%}</style><body style="min-height:900px"><div id=k style="padding:40px;height:100px">Yazi</div>`, { headers: { 'content-type': 'text/html' } })); }, s);
    await ui.fill('#adres', `https://${ad}.test/`); await ui.press('#adres', 'Enter'); await bekle(1300); const c = await RENK('hepsi'); console.log(ad, c);
    ok('lacivert: ' + ad, ad === 'renkli' ? c[0] < 120 && c[0] > c[2] : mavi(c) && c[0] < 25, c); cek('site-' + ad);
  }
  await app.evaluate(({ session }) => session.fromPartition('persist:voids').protocol.unhandle('https'));
  await ui.fill('#adres', `http://haber.test:${P}/bir`); await ui.press('#adres', 'Enter'); await bekle(1200);
  // Tarzlar: açık siteler ve arayüz aynı tona geçer
  for (const [tarz, renk] of [['orman', '8,24,18'], ['bordo', '32,10,18'], ['siyah', '6,6,6'], ['mor', '23,11,30'], ['okyanus', '5,23,30'], ['gece', '10,11,30']]) {
    await app.evaluate((_, x) => __voids.KOMUT.ayar(x), { ad: 'tarz', deger: tarz }); await bekle(700); const c = await RENK('hepsi');
    ok('tarz ' + tarz, c.every((x, i) => Math.abs(x - renk.split(',')[i]) <= 2), c); if (tarz !== 'gece') cek('16-' + tarz);
  }
  // Void Traveler düğmesi
  await app.evaluate(({ session }) => session.fromPartition('persist:voids').protocol.handle('https', () => new Response('<title>Void Traveler</title>', { headers: { 'content-type': 'text/html' } })));
  const siteGec = async () => { await ui.click('#siteler'); await bekle(400); await Promise.race([app.windows().find((w) => w.url().includes('panel.html')).click('#siteListe button:nth-child(1)'), bekle(900)]); }; const once = await D(); await siteGec(); await bekle(900); d = await D(); const vt = d.aktifId; ok('site düğmesi', d.s.length === once.s.length + 1 && d.s.find((x) => x.id === vt).url === 'https://voidtraveler966.github.io/Void_traveler/', d);
  await app.evaluate((_, i) => __voids.KOMUT.sec(i), once.aktifId); await siteGec(); await bekle(400); d = await D(); ok('açıksa ona geçti', d.aktifId === vt && d.s.length === once.s.length + 1); cek('19-site');
  await app.evaluate((_, i) => __voids.KOMUT.kapat(i), vt); await bekle(500); await app.evaluate((_, i) => __voids.KOMUT.sec(i), once.aktifId); await app.evaluate(({ session }) => session.fromPartition('persist:voids').protocol.unhandle('https')); await bekle(300);
  // Ekran görüntüsü
  await app.evaluate(({ app: a }, k) => a.setPath('pictures', k), veri);
  await ui.click('#ekranDugme'); await bekle(900); const ek = app.windows().find((x) => x.url().includes('ekran.html')); ok('ekran görüntüsü açıldı', !!ek);
  await ek.mouse.move(100, 60); await ek.mouse.down(); await ek.mouse.move(500, 300, { steps: 4 }); await ek.mouse.up(); await ek.click('[data-arac=ok]'); await ek.mouse.move(150, 100); await ek.mouse.down(); await ek.mouse.move(350, 200); await ek.mouse.up();
  await ek.click('[data-renk="#00f3ff"]'); await ek.click('[data-arac=kutu]'); await ek.mouse.move(380, 100); await ek.mouse.down(); await ek.mouse.move(460, 200); await ek.mouse.up(); await bekle(200); cek('17-ekran');
  await Promise.race([ek.click('#kaydet').catch(() => {}), bekle(1500)]); await bekle(300); const res = fs.readdirSync(veri + "/Void's Browser"); const boy = res[0] && execSync(`identify -format "%wx%h" "${veri}/Void's Browser/${res[0]}"`).toString(); ok('kaydedildi', res.length === 1 && boy === '400x240' && (await ui.textContent('#indirme')).includes('✓ Ekran'), [res, boy]); if (resim && res[0]) fs.copyFileSync(`${veri}/Void's Browser/${res[0]}`, resim + '/18-kayit.png');
  await app.evaluate(({ clipboard }) => clipboard.clear()); await TUS('S', ['control', 'shift']); await bekle(900); const e2 = app.windows().find((x) => x.url().includes('ekran.html')); await e2.keyboard.press('Enter'); await bekle(100); await Promise.race([e2.click('#kopyala').catch(() => {}), bekle(1500)]); ok('hepsi kopyalandı', (await app.evaluate(({ clipboard }) => clipboard.has('image/png'))) && !(await app.evaluate(() => __voids.durum().ekran.acik)));
  // Otomatik güncelleme
  const GD = () => app.evaluate(() => __voids.durum().gunc.d);
  ok('güncelleme indi ve doğrulandı', (await GD()).durum === 'hazir' && (await GD()).surum === '99.0.0' && await ui.isVisible('#guncelle'), await GD());
  const inenler = fs.readdirSync(veri + '/guncelleme'); ok('yarım dosya kalmadı', inenler.join() === 'VoidsBrowser-Kur-99.0.0.exe', inenler);
  await app.evaluate(() => { const g = __voids.durum().gunc; g.d.durum = 'bos'; }); surumBozuk = true; fs.rmSync(veri + '/guncelleme', { recursive: true }); await app.evaluate(() => __voids.durum().gunc.bak()); ok('bozuk dosya reddedildi', (await GD()).durum === 'hata' && !fs.readdirSync(veri + '/guncelleme').length, await GD());
  surumBozuk = false; await app.evaluate(() => __voids.durum().gunc.bak()); ok('sonra düzeldi', (await GD()).durum === 'hazir', await GD());
  await ui.click('#daralt'); await bekle(500); cek('9-dar'); await ui.click('#daralt');
  await app.evaluate(() => __voids.KOMUT.ayar({ ad: 'yakinlik', deger: 125 })); await ui.fill('#adres', `http://baska.test:${P}/b`); await ui.press('#adres', 'Enter'); await bekle(1200); ok('sayfa boyutu', Math.abs((await JS('devicePixelRatio')) - 1.25) < 0.01, await JS('devicePixelRatio')); await app.evaluate(() => __voids.KOMUT.ayar({ ad: 'yakinlik', deger: 100 })); await bekle(200);
  const KUTU = () => app.evaluate(() => { const q = __voids.durum(); return q.sekmeler.find((x) => x.id === q.aktifId).view.getBounds(); });
  const YER = async (k) => { await app.evaluate((_, y) => __voids.KOMUT.sekmeYeri(y), k); await bekle(400); const b = await KUTU(); const m = await ui.locator('#yan').boundingBox(); const cak = !(m.x + m.width <= b.x || b.x + b.width <= m.x || m.y + m.height <= b.y || b.y + b.height <= m.y); ok('sekmeler ' + k, !cak && b.width > 1000 && b.y + b.height >= 793, [b, m]); cek('yer-' + k); };
  ok('başta solda', (await KUTU()).x === 210, await KUTU()); await YER('sag'); await YER('ust'); await UTUS('F', ['control']); await bekle(300); ok('üstte bul çubuğu', (await KUTU()).y === 128 && (await ui.locator('#bul').boundingBox()).y === 84, [await KUTU(), await ui.locator('#bul').boundingBox()]); await UTUS('Escape'); await YER('sol');
  await app.evaluate(({ session }) => session.fromPartition('persist:voids').protocol.handle('https', () => new Response(`<html><title>YouTube</title><style>html[dark]{--zz:#0f0f0f;--kart:#212121;--yazi:#f1f1f1}body{background:var(--zz)}div{background:var(--kart);color:var(--yazi);padding:40px}</style><ytd-app><ytd-masthead><p id=background class=ytd-masthead style="background:#0f0f0f">ust</p></ytd-masthead><div id=k>Video</div><button id=c class=ytChipShapeActive style="background:#fff;color:#000">Tümü</button></ytd-app>`, { headers: { 'content-type': 'text/html' } })));
  await ui.fill('#adres', 'https://www.youtube.com/'); await ui.press('#adres', 'Enter'); await bekle(1500);
  ok('YouTube lacivert', (await JS('getComputedStyle(document.body).backgroundColor')) === 'rgb(10, 11, 30)' && (await JS('getComputedStyle(k).backgroundColor')) === 'rgb(23, 25, 55)' && (await JS('getComputedStyle(k).color')) === 'rgb(241, 241, 241)', [await JS('getComputedStyle(document.body).backgroundColor'), await JS('getComputedStyle(k).backgroundColor')]); ok('YouTube üst çubuk ve Tümü', (await JS('getComputedStyle(background).backgroundColor')) === 'rgb(10, 11, 30)' && (await JS('getComputedStyle(c).backgroundColor')) === 'rgb(38, 44, 104)'); ok('YouTube zemini ekranda', String(await RENK('hepsi')) === '10,11,30', await RENK('hepsi')); cek('11-yt');
  await ui.click('#koyu'); await bekle(500); ok('YouTube açık temaya döndü', !(await JS('document.documentElement.hasAttribute("dark")'))); await ui.click('#koyu'); await bekle(500); ok('YouTube yine lacivert', String(await RENK('hepsi')) === '10,11,30');
  await app.evaluate(({ session }) => session.fromPartition('persist:voids').protocol.unhandle('https'));
  await ui.fill('#adres', `http://haber.test:${P}/video`); await ui.press('#adres', 'Enter'); await bekle(2500);
  const vid = (await D()).aktifId; const VJS = (k) => app.evaluate((_, [i, c]) => __voids.durum().sekmeler.find((x) => x.id === i).view.webContents.executeJavaScript(c), [vid, k]);
  ok('köşe düğmesi göründü', await ui.isVisible('#kose'));
  await ui.click('#yeni'); await bekle(1500); const t1 = await VJS('v.currentTime'); await bekle(700);
  ok('video köşeye geçti', await VJS('document.pictureInPictureElement===v')); ok('köşede oynuyor', (await VJS('v.currentTime')) !== t1); cek('10-kose');
  await bekle(5500); ok('köşedeki sekme uyumadı', (await D()).s.find((x) => x.id === vid).canli);
  await app.evaluate((_, i) => __voids.KOMUT.sec(i), vid); await bekle(900); ok('dönünce yerine geçti', await VJS('document.pictureInPictureElement===null'));
  // Ayarlar
  const AYAR = (ad, deger) => app.evaluate((_, x) => __voids.KOMUT.ayar(x), { ad, deger });
  await UTUS('T', ['control']); await bekle(300); cek('14-baslangic'); await ui.click('#ayarDugme'); await bekle(400); ok('ayarlar açıldı', await ui.isVisible('#ayarlar')); cek('13-ayar');
  await ui.click('.r-mor'); await ui.click('text=DuckDuckGo'); await bekle(300); const v1 = await app.evaluate(() => __voids.durum().depo.v); ok('ayar kaydoldu', v1.renk === 'mor' && v1.arama === 'duckduckgo', [v1.renk, v1.arama]);
  await AYAR('uyku', 'bozuk'); ok('geçersiz ayar reddedildi', (await app.evaluate(() => __voids.durum().depo.v.uyku)) === 15); await AYAR('renk', 'camgobegi'); await AYAR('arama', 'google');
  await UTUS('W', ['control']); await bekle(400); await app.evaluate((_, i) => __voids.KOMUT.sec(i), vid); await bekle(400);
  // Sabitlenmişler
  const SAB = () => app.evaluate(() => __voids.durum().depo.v.sabitler.map((x) => x.baslik));
  const panel = () => app.windows().find((x) => x.url().includes('sabit.html'));
  await ui.click('#raptiye'); await bekle(500); await panel().click('#ekle'); await bekle(500); ok('sayfa sabitlendi', (await SAB()).join() === 'Video' && await ui.locator('.sabit').count() === 1, await SAB()); cek('12-sabit');
  await app.evaluate((_, i) => __voids.KOMUT.sekmeAc ? 0 : __voids.sekmeAc(), 0); await bekle(300); await app.evaluate((_, i) => __voids.KOMUT.sec(i), vid); await VJS('window.iz=42;0'); await app.evaluate((_, i) => __voids.KOMUT.kapat(i), vid); await bekle(600);
  ok('sekme kapanmış görünüyor, sabit kaldı', !(await ui.locator('.sekme .ad').allTextContents()).includes('Video') && (await VJS('v.paused')) && await ui.locator('.sabit.acik').count() === 1 && await ui.locator('.sabit').count() === 1);
  await bekle(5000); await ui.click('.sabit'); await bekle(700); d = await D(); const yeniId = d.aktifId; ok('kaldığı yerden geldi, yeniden yüklenmedi', yeniId === vid && (await VJS('window.iz')) === 42 && (await ui.locator('.sekme .ad').allTextContents()).includes('Video')); ok('sabitten açıldı', d.s.find((x) => x.id === yeniId).url.endsWith('/video'), d);
  await UTUS('T', ['control']); await bekle(300); const say = (await D()).s.length; await ui.click('.sabit'); await bekle(500); d = await D(); ok('açık sekmeye geçti, ikincisini açmadı', d.aktifId === yeniId && d.s.length === say, d);
  const cevap = (n) => app.evaluate(({ dialog }, n) => { globalThis.__soru = null; dialog.showMessageBox = async (w, o) => { globalThis.__soru = o.message; return { response: n }; }; }, n);
  await cevap(1); await ui.click('#raptiye'); await bekle(400); await panel().click('#liste .sil'); await bekle(300); ok('emin misiniz, vazgeç', (await app.evaluate(() => globalThis.__soru)) === 'Emin misiniz?' && (await SAB()).length === 1);
  await app.evaluate((_, i) => __voids.KOMUT.kapat(i), yeniId); await bekle(300);
  await cevap(0); await ui.click('#raptiye'); await bekle(400); if (!(await panel().isVisible('#liste .sil'))) await bekle(300); await panel().click('#liste .sil'); await bekle(400); ok('emin misiniz, sil', (await SAB()).length === 0 && await ui.locator('.sabit').count() === 0); ok('silince arkadaki de kapandı', !(await D()).s.some((x) => x.id === yeniId));
  await ui.fill('#adres', `http://haber.test:${P}/video`); await ui.press('#adres', 'Enter'); await bekle(1500); await app.evaluate(() => __voids.KOMUT.sabitle()); await bekle(300);
  await UTUS('T', ['control']); await bekle(300); await bekle(500);
  await ui.fill('#adres', `http://haber.test:${P}/son`); await ui.press('#adres', 'Enter'); await bekle(1200); const kalan = (await D()).s.filter((x) => x.url).length;
  fs.chmodSync(veri + '/guncelleme/VoidsBrowser-Kur-99.0.0.exe', 0o755); await app.close(); await bekle(500); ok('kapanınca kuruldu', fs.existsSync(veri + '/kuruldu') && fs.readFileSync(veri + '/kuruldu', 'utf8').trim() === '/S'); app = await ac(); await uiBul(); await bekle(2000); d = await D(); ok('oturum geri geldi', d.s.length === kalan && d.s.filter((x) => x.canli).length === 1 && d.yer === 1, d); ok('sabit yeniden açılışta duruyor', await ui.locator('.sabit').count() === 1);
  await ui.click('#yeni'); await bekle(500); cek('6-yeni-sekme');
  await app.close(); sunucu.close(); console.log('hata:', hataSayisi); process.exit(hataSayisi ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
