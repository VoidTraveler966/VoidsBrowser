// Yayından önce gerçek Windows'ta: kurulum, kapanınca güncelleme, "Güncelle" düğmesinin yolu, kaldırma.
// node araclar/windows-dene.js dist/VoidsBrowser-Kur-x.y.z.exe
const { spawn, spawnSync } = require('child_process');
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const kur = path.resolve(process.argv[2]);
const yer = path.join(process.env.LOCALAPPDATA, 'Programs', 'VoidsBrowser'), exe = path.join(yer, "Void's Browser.exe");
const veri = fs.mkdtempSync(path.join(os.tmpdir(), 'voids-'));
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const kosul = async (ad, f, sn = 90) => { for (let i = 0; i < sn * 2; i++) { if (f()) { console.log('GECTI', ad, (i / 2) + ' sn'); return; } await bekle(500); } console.log(fs.existsSync(yer) ? fs.readdirSync(yer).join() : 'klasör yok'); throw new Error('KALDI ' + ad); };
const surecler = () => spawnSync('tasklist', ['/FO', 'CSV', '/NH']).stdout.toString().split(/\r?\n/).filter((x) => x.startsWith('"Void\'s Browser'));
const calisiyor = () => surecler().length > 0;
const kuruyor = () => spawnSync('tasklist', ['/FO', 'CSV', '/NH']).stdout.toString().includes('VoidsBrowser-Kur');
const gunluk = path.join(os.tmpdir(), 'voids-gunluk.txt');
const calistir = (d, a) => { const r = spawnSync(d, a, { timeout: 180000 }); if (r.status !== 0) throw new Error(`${path.basename(d)} ${a} -> ${r.status} ${r.error || ''}`); };
const kapat = () => console.log('taskkill:', spawnSync('taskkill', ['/IM', "Void's Browser.exe"]).stdout.toString().trim().slice(0, 300));
const iz = path.join(yer, 'resources', 'iz.txt');
(async () => {
  const bayt = fs.readFileSync(kur);
  let js = 0;
  const s = http.createServer((q, r) => (q.url === '/sayfa' ? (r.setHeader('content-type', 'text/html'), r.end('<title>Deneme</title><h1>Merhaba</h1><script>fetch("/js")</script>')) : q.url === '/js' ? (js++, r.end()) : q.url === '/kur' ? r.end(bayt) : r.end(JSON.stringify({ tag_name: 'v99.0.0', assets: [{ name: 'VoidsBrowser-Kur-99.0.0.exe', size: bayt.length, digest: 'sha256:' + require('crypto').createHash('sha256').update(bayt).digest('hex'), browser_download_url: `http://127.0.0.1:${s.address().port}/kur` }] }))));
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  // Arayüz çizildi mi, düğmeler çalışıyor mu, site açılıyor mu?
  const arayuz = async (ad) => {
    const liste = await (await fetch('http://127.0.0.1:9333/json/list', { signal: AbortSignal.timeout(8000) })).json();
    const h = liste.find((x) => x.url.includes('ui/index.html'));
    if (!h) throw new Error('KALDI arayüz yok: ' + liste.map((x) => x.url));
    const w = new WebSocket(h.webSocketDebuggerUrl); await new Promise((t, k) => { w.onopen = t; w.onerror = k; });
    let n = 0; const js2 = (expression) => new Promise((t) => { const id = ++n; w.addEventListener('message', (m) => { const c = JSON.parse(m.data); if (c.id === id) t(c.result.result.value); }); w.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression } })); });
    const say = 'document.querySelectorAll(".sekme").length';
    const once = await js2(say), baslik = await js2('document.querySelector(".sekme.aktif .ad").textContent');
    await js2('document.getElementById("yeni").click()'); await bekle(1000); const sonra = await js2(say), kutu = await js2('!document.getElementById("baslangic").hidden');
    w.close(); console.log(ad, { once, baslik, sonra, kutu });
    if (!js || baslik !== 'Deneme' || sonra !== once + 1 || !kutu) throw new Error('KALDI ' + ad);
    console.log('GECTI', ad); js = 0;
  };
  const ac = () => spawn(exe, ['--remote-debugging-port=9333', `http://127.0.0.1:${s.address().port}/sayfa`], { detached: true, stdio: ['ignore', fs.openSync(gunluk, 'a'), fs.openSync(gunluk, 'a')], env: { ...process.env, ELECTRON_ENABLE_LOGGING: '1', VOIDS_VERI: veri, VOIDS_SURUM_ADRESI: `http://127.0.0.1:${s.address().port}/surum` } }).unref();
  if (process.argv[3]) { calistir(path.resolve(process.argv[3]), ['/S']); console.log('GECTI eski sürüm kuruldu'); ac(); await kosul('eski açıldı', calisiyor, 20); await bekle(8000); await arayuz('eski sürüm sayfa ve düğmeler').catch((e) => console.log('ESKİ SÜRÜM SORUNLU:', e.message)); 
    // Eski sürüm yenisini kendisi indirip kapanınca kurmalı: arkadaşların bilgisayarında olacak olan bu.
    await kosul('eski sürüm yenisini indirdi', () => fs.existsSync(path.join(veri, 'guncelleme', 'VoidsBrowser-Kur-99.0.0.exe')), 60); await bekle(3000);
    fs.writeFileSync(iz, 'x'); kapat(); await kosul('eski sürüm kendini güncelledi', () => !fs.existsSync(iz) && fs.existsSync(exe)); await kosul('kurulum bitti', () => !kuruyor(), 60); }
  calistir(kur, ['/S']); await kosul('kuruldu', () => fs.existsSync(exe) && fs.existsSync(path.join(yer, 'Kaldir.exe')), 5);
  ac(); await kosul('açıldı', calisiyor, 20);
  await kosul('güncelleme indi', () => fs.existsSync(path.join(veri, 'guncelleme', 'VoidsBrowser-Kur-99.0.0.exe')), 60);
  await bekle(6000); await arayuz('yeni sürüm sayfa ve düğmeler'); fs.writeFileSync(iz, 'x');
  kapat(); await kosul('kapanınca güncellendi', () => !fs.existsSync(iz) && fs.existsSync(exe)); await bekle(3000);
  if (calisiyor()) throw new Error('KALDI: kendiliğinden açılmamalıydı');
  await kosul('kurulum bitti', () => !kuruyor(), 60); ac(); await kosul('güncel hâli açıldı', calisiyor, 20); await bekle(6000); await arayuz('güncellemeden sonra sayfa ve düğmeler'); fs.writeFileSync(iz, 'x');
  calistir(kur, ['/S', '/AC']); await kosul('açıkken güncellendi', () => !fs.existsSync(iz)); await kosul('yeniden açıldı', calisiyor, 20);
  await bekle(5000); if (!calisiyor()) throw new Error('KALDI: açık kalmadı');
  if (fs.existsSync(yer + '-yeni') || fs.existsSync(yer + '-eski')) throw new Error('KALDI: artık klasör var');
  spawnSync(path.join(yer, 'Kaldir.exe'), ['/S']); await kosul('kaldırıldı', () => !fs.existsSync(exe), 40);
  process.exit(0);
})().catch((e) => { console.error(e.message); console.log('süreçler:', surecler()); try { console.log('günlük:', fs.readFileSync(gunluk, 'utf8').slice(-4000)); } catch (x) { console.log('günlük yok'); } process.exit(1); });
