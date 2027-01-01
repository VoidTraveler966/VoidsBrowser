// 0.6 özellikleri: indirme paneli, sekme arama, QR, geçmişte arama, sağ tık. xvfb-run -a node araclar/test2.js [resim klasörü]
const { _electron } = require('playwright'); const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { execSync } = require('child_process');
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
let hata = 0; const ok = (ad, x, ek = '') => { console.log(x ? 'GECTI ' : 'KALDI ', ad, x ? '' : JSON.stringify(ek)); if (!x) hata++; };
const veri = fs.mkdtempSync(path.join(os.tmpdir(), 'voids-')), resim = process.argv[2];
const cek = (ad) => { if (resim) try { execSync(`import -window root ${resim}/${ad}.png`); } catch (e) { console.log('resim yok'); } };
const sunucu = http.createServer((q, r) => {
  if (q.url.startsWith('/yavas')) { r.writeHead(200, { 'content-disposition': 'attachment; filename="film.mp4"', 'content-length': 40e6, 'accept-ranges': 'bytes', etag: '"a"' }); const z = setInterval(() => r.write(Buffer.alloc(1e6)), 100); let n = 0; const say = setInterval(() => { if (++n >= 39) { clearInterval(z); clearInterval(say); r.end(); } }, 100); q.on('close', () => { clearInterval(z); clearInterval(say); }); return; }
  if (q.url === '/kisa' || q.url === '/prog') { r.setHeader('content-disposition', `attachment; filename="${q.url === '/kisa' ? 'ödev.txt' : 'oyun.exe'}"`.replace('ö', 'o')); return r.end('selam'); }
  r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(`<title>${decodeURIComponent(q.url.slice(1))}</title><body><p id=p>Hello world</p>`);
});
(async () => {
  await new Promise((r) => sunucu.listen(0, r)); const P = sunucu.address().port;
  const ac = () => _electron.launch({ executablePath: require('electron'), args: ['--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP *.test 127.0.0.1', path.join(__dirname, '..')], env: { ...process.env, NODE_OPTIONS: '', VOIDS_TEST: '1', VOIDS_VERI: veri } });
  let app = await ac(), ui; const uiBul = async () => { for (let i = 0; i < 80 && !(ui = app.windows().find((w) => w.url().includes('ui/index.html'))); i++) await bekle(100); await bekle(700); };
  await uiBul(); const panel = () => app.windows().find((w) => w.url().includes('panel.html'));
  for (const w of [ui, panel()]) w.on('pageerror', (e) => ok('arayüz hatası', false, e.message));
  await app.evaluate(({ app: a, shell }, k) => { a.setPath('downloads', k); globalThis.__acilan = []; shell.openPath = async (y) => { __acilan.push(y); return ''; }; shell.showItemInFolder = (y) => __acilan.push('goster:' + y); }, veri);
  const K = (ad, v) => app.evaluate((_, [a, x]) => { __voids.KOMUT[a](x); }, [ad, v]);
  const D = () => app.evaluate(() => { const d = __voids.durum(); return { aktifId: d.aktifId, tur: d.panel.tur, s: d.sekmeler.map((x) => ({ id: x.id, url: x.url, baslik: x.baslik, gizli: !!x.gizli })), in: d.depo.v.indirilenler, g: d.depo.v.gecmis.length }; });
  const TUS = (keyCode, modifiers = []) => app.evaluate(({ BrowserWindow }, t) => BrowserWindow.getAllWindows()[0].webContents.sendInputEvent({ type: 'keyDown', ...t }), { keyCode, modifiers });
  const u = (ad) => `http://site.test:${P}/${encodeURIComponent(ad)}`;
  await K('git', u('Işık deneyi')); await bekle(900);
  for (const ad of ['Fizik ödevi', 'Minecraft haritası', 'Coğrafya', 'YouTube videosu', 'Son sayfa']) { await K('yeniSekme'); await K('git', u(ad)); await bekle(500); }
  let d = await D(); ok('altı sekme', d.s.length === 6 && d.g === 6, d);
  // Sekme arama
  ok('sekme ara düğmesi', await ui.isVisible('#sekmeAra')); await TUS('A', ['control', 'shift']); await bekle(400); ok('panel açıldı', (await D()).tur === 'ara');
  ok('açık olan sekme listede yok', await panel().locator('#sonuclar .sekme').count() === 5); cek('20-ara');
  await panel().fill('#sekmeYazi', 'isik'); await bekle(150); ok('Türkçe harfe takılmadı', (await panel().locator('#sonuclar .ad').allTextContents()).join() === 'Işık deneyi', await panel().locator('#sonuclar .ad').allTextContents());
  await panel().fill('#sekmeYazi', 'yokyok'); ok('yoksa söylüyor', (await panel().textContent('#sonuclar')).includes('Böyle bir sekme yok'));
  await panel().fill('#sekmeYazi', 'minecraft'); await Promise.race([panel().press('#sekmeYazi', 'Enter'), bekle(800)]); await bekle(400); d = await D(); ok('sekmeye geçti', d.s.find((x) => x.id === d.aktifId).baslik === 'Minecraft haritası' && d.tur === '', d);
  await app.evaluate(({ session }) => session.fromPartition('persist:voids').protocol.handle('https', () => new Response('<title>Void\'s Mail</title>', { headers: { 'content-type': 'text/html' } }))); const onceki = (await D()).aktifId; await ui.click('#mailDugme'); await bekle(800); d = await D(); ok("Void's Mail düğmesi", d.s.find((x) => x.id === d.aktifId).url === 'https://gitmail-td5d.onrender.com/', d); cek('26-mail'); await K('kapat', d.aktifId); await bekle(400); await K('gecmisSil', 'https://gitmail-td5d.onrender.com/'); await K('sec', onceki); await app.evaluate(({ session }) => session.fromPartition('persist:voids').protocol.unhandle('https'));
  await ui.click('#siteler'); await bekle(400); ok('9 nokta', await panel().locator('#siteListe button').count() === 5 && (await D()).tur === 'site'); await bekle(300); await ui.click('#siteler'); await bekle(300); ok('9 nokta kapandı', (await D()).tur === '');
  await app.evaluate(({ session }) => { const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><rect width="9" height="9" fill="#a6f"/></svg>', liste = JSON.stringify({ uygulamalar: [{ klasor: 'notlar', ad: "Void's Notes" }, { klasor: 'takvim', ad: "Void's Calendar" }, { klasor: '../kotu', ad: 'Kötü' }, { klasor: 'belgeler', ad: '<b>Void' }, { klasor: 'takvim', ad: 'Tekrar' }] }); const c = (q) => (q.url.endsWith('liste.json') ? new Response(liste) : q.url.endsWith('.svg') ? new Response(svg, { headers: { 'content-type': 'image/svg+xml' } }) : new Response('<title>Uygulama</title>', { headers: { 'content-type': 'text/html' } })); for (const s of [session.defaultSession, session.fromPartition('persist:voids'), session.fromPartition('voids-arayuz')]) s.protocol.handle('https', c); __voids.durum().uyg.son = 0; });
  await ui.click('#siteler'); await bekle(700); const sl = await panel().locator('#siteListe .ad').allTextContents(); ok('uygulamalar siteden geldi', sl.join() === "Void Traveler,MCBot,ColoredBlocks,Horse Stats,Void's Notes,Void's Calendar,<b>Void", sl); cek('27-siteler');
  const ilk = (await D()).aktifId; await Promise.race([panel().click('#siteListe button:nth-child(6)'), bekle(900)]); await bekle(500); d = await D(); const tk = d.aktifId; ok('uygulama açıldı', d.s.find((x) => x.id === tk).url === 'https://voidtraveler966.github.io/Void_traveler/uygulamalar/takvim/', d);
  await K('site', 'voidTraveler'); await bekle(500); d = await D(); const vt = d.aktifId; ok('Void Traveler uygulamayla karışmadı', vt !== tk && d.s.find((x) => x.id === vt).url.endsWith('/Void_traveler/'), d); await K('site', 'u-takvim'); ok('açıksa ona geçti', (await D()).aktifId === tk); await K('site', 'u-yok'); ok('bilinmeyen açılmadı', (await D()).aktifId === tk);
  for (const i of [tk, vt]) await K('kapat', i); await bekle(400); for (const y of ['', 'uygulamalar/takvim/']) await K('gecmisSil', 'https://voidtraveler966.github.io/Void_traveler/' + y); await K('sec', ilk);
  await app.evaluate(({ session }) => { for (const s of [session.defaultSession, session.fromPartition('persist:voids'), session.fromPartition('voids-arayuz')]) s.protocol.unhandle('https'); });
  // Geçmiş
  await TUS('H', ['control']); await bekle(700); ok('geçmiş sayfası', await ui.isVisible('#gecmis') && await ui.locator('.gec').count() === 6 && (await ui.textContent('#gecmisListe h2')) === 'Bugün', await ui.locator('.gec').count()); cek('21-gecmis');
  await ui.fill('#gecmisYazi', 'ODEVI fizik'); await bekle(300); ok('geçmişte arama', (await ui.locator('.gec .ad').allTextContents()).join() === 'Fizik ödevi');
  await ui.locator('.gec').hover(); await ui.click('.gec .sil'); await bekle(200); ok('tek kayıt silindi', (await D()).g === 5);
  await ui.fill('#gecmisYazi', 'cografya'); await bekle(300); await ui.click('.gec'); await bekle(900); d = await D(); ok('geçmişten açıldı', d.s.find((x) => x.id === d.aktifId).baslik === 'Coğrafya' && await ui.isHidden('#gecmis') && await ui.isHidden('#baslangic'), d);
  // QR
  await K('git', u('QR sayfası')); await bekle(900);
  const menu = (p) => app.evaluate(({ Menu }, p) => { const eski = Menu.buildFromTemplate; let m; Menu.buildFromTemplate = (t) => { m = t; return { popup() {} }; }; const q = __voids.durum(); __voids.sagTik(q.sekmeler.find((x) => x.id === q.aktifId), { linkURL: '', srcURL: '', mediaType: 'none', selectionText: '', editFlags: {}, isEditable: false, formControlType: 'none', x: 1, y: 1, ...p }); Menu.buildFromTemplate = eski; globalThis.__menu = m; return m.map((x) => x.label || '-'); }, p);
  const sec = (b) => app.evaluate((_, b) => { __menu.find((x) => (x.label || '').startsWith(b)).click(); }, b);
  await menu({}); await sec('Sayfayı telefona'); await bekle(600); ok('QR paneli', (await D()).tur === 'qr'); cek('22-qr');
  await panel().locator('#kod').evaluate((c) => c.toDataURL()).then((v) => fs.writeFileSync(veri + '/qr.png', Buffer.from(v.split(',')[1], 'base64')));
  let okunan = ''; try { okunan = execSync(`zbarimg -q --raw "${veri}/qr.png"`).toString().trim(); } catch (e) { okunan = 'okunamadı'; } ok('QR doğru okunuyor', okunan === u('QR sayfası'), okunan);
  await K('sec', (await D()).aktifId); await bekle(300); await menu({ linkURL: 'https://a.test/' + 'x'.repeat(4000) }); await sec('Bağlantıyı telefona'); await bekle(400); ok('uzun adres', (await panel().textContent('#kodNe')).includes('uzun') && await panel().isHidden('#kod')); await K('sec', (await D()).aktifId);
  // Sağ tık
  await app.evaluate(({ session }) => session.fromPartition('persist:voids').protocol.handle('https', (q) => new Response('<title>x</title>' + q.url, { headers: { 'content-type': 'text/html' } })));
  let m = await menu({ selectionText: 'Hello & world' }); ok('sağ tık seçenekleri', m.includes('Türkçeye çevir: Hello && world') && m.includes("Google'da ara: Hello && world"), m);
  await sec('Türkçeye'); await bekle(700); d = await D(); const cev = new URL(d.s.find((x) => x.id === d.aktifId).url); ok('çeviri açıldı', cev.hostname === 'translate.google.com' && cev.searchParams.get('text') === 'Hello & world' && cev.searchParams.get('tl') === 'tr', cev.href);
  m = await menu({ selectionText: 'gizli', isEditable: true, formControlType: 'input-password' }); ok('şifre kutusunda çevir/ara yok', !m.some((x) => /çevir|ara:/.test(x)), m);
  await K('kapat', d.aktifId); await bekle(500); await app.evaluate(({ session }) => session.fromPartition('persist:voids').protocol.unhandle('https'));
  // İndirme paneli
  const js = (kod) => app.evaluate((_, k) => { const q = __voids.durum(); return q.sekmeler.find((x) => x.id === q.aktifId).view.webContents.executeJavaScript(k, true); }, kod);
  await js(`location.href='/yavas'`); await bekle(1300); const y1 = await ui.textContent('#indirme'); ok('üstte yüzde', /^↓ %\d+ film\.mp4$/.test(y1), y1);
  await ui.click('#indirme'); await bekle(400); const P2 = panel(); ok('panel yüzdesi', /%\d+ · .*MB \/ 40,0 MB/.test(await P2.textContent('.inen small')), await P2.textContent('.inen small')); cek('23-indir');
  await P2.click('[title="Duraklat"]'); await bekle(500); const a1 = (await D()).in[0].inen; await bekle(500); ok('duraklatıldı', (await D()).in[0].inen === a1 && (await P2.textContent('.inen small')).startsWith('Durdu')); await P2.click('[title="Sürdür"]'); await bekle(500); ok('sürdü', (await D()).in[0].inen > a1);
  await app.evaluate(({ dialog }) => { globalThis.__soru = ''; dialog.showMessageBoxSync = (w, o) => { __soru = o.message; return 1; }; }); await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close()); await bekle(300); ok('kapatırken sordu, vazgeçince açık kaldı', (await app.evaluate(() => __soru)) === 'İnen dosya var' && (await D()).s.length > 0);
  await K('sec', (await D()).aktifId); await K('indirilenler'); await bekle(400); await P2.click('[title="İptal et"]'); await bekle(400); ok('iptal', (await D()).in[0].durum === 'iptal' && !fs.existsSync(veri + '/film.mp4'), (await D()).in[0]);
  await js(`location.href='/kisa'`); await bekle(700); await js(`location.href='/prog'`); await bekle(700); if ((await D()).tur !== 'indir') { await K('indirilenler'); await bekle(400); } cek('24-indir');
  await P2.click('text=odev.txt'); await bekle(200); ok('tek tıkla açıldı', (await app.evaluate(() => __acilan.join())).endsWith('odev.txt'));
  await app.evaluate(({ dialog }) => { dialog.showMessageBox = async (w, o) => { __soru = o.message; return { response: 1 }; }; }); if ((await D()).tur !== 'indir') { await K('indirilenler'); await bekle(300); } await P2.click('text=oyun.exe'); await bekle(300); ok('program sormadan açılmadı', (await app.evaluate(() => __soru)) === 'Bu dosya bir program' && !(await app.evaluate(() => __acilan.join())).includes('oyun.exe'));
  fs.rmSync(veri + '/odev.txt'); if ((await D()).tur !== 'indir') { await K('indirilenler'); await bekle(300); } await P2.click('text=odev.txt'); await bekle(300); ok('silinen dosya', (await P2.textContent('#inenler')).includes('Dosya artık yok'));
  await K('sec', (await D()).aktifId); await K('ayar', { ad: 'tarz', deger: 'bordo' }); await bekle(300); await K('indirilenler'); await bekle(500); cek('25-bordo');
  await app.close(); app = await ac(); await uiBul(); d = await D(); ok('indirilenler hatırlandı', d.in.length === 3 && d.g >= 5, d);
  await app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 0 }); }); await K('gecmis'); await bekle(500); await ui.click('#gecmisHepsi'); await bekle(500); d = await D(); ok('hepsini sil', d.g === 0 && !d.in.length && (await ui.textContent('#gecmisListe')).includes('Geçmiş boş'), [d.g, d.in.length]);
  await app.close(); sunucu.close(); console.log('hata:', hata); process.exit(hata ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
