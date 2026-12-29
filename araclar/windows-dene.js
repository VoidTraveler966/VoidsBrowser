// Yayından önce gerçek Windows'ta: kurulum, kapanınca güncelleme, "Güncelle" düğmesinin yolu, kaldırma.
// node araclar/windows-dene.js dist/VoidsBrowser-Kur-x.y.z.exe
const { spawn, spawnSync } = require('child_process');
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const kur = path.resolve(process.argv[2]);
const yer = path.join(process.env.LOCALAPPDATA, 'Programs', 'VoidsBrowser'), exe = path.join(yer, "Void's Browser.exe");
const veri = fs.mkdtempSync(path.join(os.tmpdir(), 'voids-'));
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const kosul = async (ad, f, sn = 90) => { for (let i = 0; i < sn * 2; i++) { if (f()) { console.log('GECTI', ad, (i / 2) + ' sn'); return; } await bekle(500); } console.log(fs.existsSync(yer) ? fs.readdirSync(yer).join() : 'klasör yok'); throw new Error('KALDI ' + ad); };
const calisiyor = () => spawnSync('tasklist', ['/FI', "IMAGENAME eq Void's Browser.exe", '/NH']).stdout.toString().includes("Void's");
const calistir = (d, a) => { const r = spawnSync(d, a, { timeout: 180000 }); if (r.status !== 0) throw new Error(`${path.basename(d)} ${a} -> ${r.status} ${r.error || ''}`); };
const kapat = () => spawnSync('taskkill', ['/IM', "Void's Browser.exe"]);
const iz = path.join(yer, 'resources', 'iz.txt');
(async () => {
  const bayt = fs.readFileSync(kur);
  const s = http.createServer((q, r) => (q.url === '/kur' ? r.end(bayt) : r.end(JSON.stringify({ tag_name: 'v99.0.0', assets: [{ name: 'VoidsBrowser-Kur-99.0.0.exe', size: bayt.length, digest: 'sha256:' + require('crypto').createHash('sha256').update(bayt).digest('hex'), browser_download_url: `http://127.0.0.1:${s.address().port}/kur` }] }))));
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  const ac = () => spawn(exe, [], { detached: true, stdio: 'ignore', env: { ...process.env, VOIDS_VERI: veri, VOIDS_SURUM_ADRESI: `http://127.0.0.1:${s.address().port}/surum` } }).unref();
  if (process.argv[3]) { calistir(path.resolve(process.argv[3]), ['/S']); console.log('GECTI eski sürüm kuruldu'); }
  calistir(kur, ['/S']); await kosul('kuruldu', () => fs.existsSync(exe) && fs.existsSync(path.join(yer, 'Kaldir.exe')), 5);
  ac(); await kosul('açıldı', calisiyor, 20);
  await kosul('güncelleme indi', () => fs.existsSync(path.join(veri, 'guncelleme', 'VoidsBrowser-Kur-99.0.0.exe')), 60);
  await bekle(4000); fs.writeFileSync(iz, 'x');
  kapat(); await kosul('kapanınca güncellendi', () => !fs.existsSync(iz) && fs.existsSync(exe)); await bekle(3000);
  if (calisiyor()) throw new Error('KALDI: kendiliğinden açılmamalıydı');
  ac(); await kosul('güncel hâli açıldı', calisiyor, 20); await bekle(6000); fs.writeFileSync(iz, 'x');
  calistir(kur, ['/S', '/AC']); await kosul('açıkken güncellendi', () => !fs.existsSync(iz)); await kosul('yeniden açıldı', calisiyor, 20);
  await bekle(5000); if (!calisiyor()) throw new Error('KALDI: açık kalmadı');
  if (fs.existsSync(yer + '-yeni') || fs.existsSync(yer + '-eski')) throw new Error('KALDI: artık klasör var');
  spawnSync(path.join(yer, 'Kaldir.exe'), ['/S']); await kosul('kaldırıldı', () => !fs.existsSync(exe), 40);
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
