// Reklam engelleme listelerini indirip tek dosyalık motora çevirir.
// Hem paketlemeden önce (node motor-uret.js varlik/motor.bin) hem de
// uygulama içinde arka planda (worker olarak) çalışır.
const fs = require('fs');
const { FiltersEngine, adsAndTrackingLists } = require('@ghostery/adblocker');
const { workerData, parentPort } = require('worker_threads');

const TURKCE = 'https://raw.githubusercontent.com/AdguardTeam/FiltersRegistry/master/filters/filter_13_Turkish/filter.txt';

async function uret(hedef) {
  const metinler = await Promise.all([...adsAndTrackingLists, TURKCE].map(async (u) => {
    const r = await fetch(u);
    if (!r.ok) throw new Error(u + ' ' + r.status);
    return r.text();
  }));
  const motor = FiltersEngine.parse(metinler.join('\n'), { enableCompression: false });
  fs.writeFileSync(hedef + '.yeni', motor.serialize());
  fs.renameSync(hedef + '.yeni', hedef);
}

const hedef = (workerData && workerData.hedef) || process.argv[2];
uret(hedef).then(
  () => { if (parentPort) parentPort.postMessage('tamam'); else console.log('motor hazır', fs.statSync(hedef).size); },
  (e) => { if (parentPort) parentPort.postMessage('hata: ' + e.message); else { console.error(e); process.exit(1); } },
);
