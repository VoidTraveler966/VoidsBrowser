// Reklam engelleyici: ağ isteklerini ve sayfa içi reklam kutularını engeller.
// Site bazında ya da tamamen kapatılabilir.
const fs = require('fs');
const path = require('path');
const { Worker } = require('worker_threads');
const { ElectronBlocker, Request } = require('@ghostery/adblocker-electron');

const UC_GUN = 3 * 24 * 3600 * 1000;

class Engelleyici {
  // sekmeBul(webContentsId) -> { url } ; acikMi(url) -> bool ; sayac(webContentsId)
  constructor({ veriKlasoru, sekmeBul, acikMi, sayac }) {
    this.dosya = path.join(veriKlasoru, 'motor.bin');
    this.sekmeBul = sekmeBul;
    this.acikMi = acikMi;
    this.sayac = sayac;
    this.motor = this.yukle();
  }

  yukle() {
    for (const d of [this.dosya, path.join(__dirname, 'varlik', 'motor.bin')]) {
      try { return ElectronBlocker.deserialize(fs.readFileSync(d)); } catch (e) { /* sıradaki */ }
    }
    return null;
  }

  // Listeler 3 günden eskiyse arka planda yeniler (arayüzü dondurmaz).
  guncelle() {
    let yas = Infinity;
    try { yas = Date.now() - fs.statSync(this.dosya).mtimeMs; } catch (e) { /* yok */ }
    if (yas < UC_GUN) return;
    const w = new Worker(path.join(__dirname, 'motor-uret.js'), { workerData: { hedef: this.dosya } });
    w.on('message', (m) => {
      if (m === 'tamam') this.motor = this.yukle() || this.motor;
      else console.warn('Liste güncellenemedi', m);
    });
    w.on('error', (e) => console.warn('Liste güncellenemedi', e.message));
  }

  bagla(ses, ipcMain) {
    const aktif = (wcId) => {
      if (!this.motor) return false;
      const url = this.sekmeBul(wcId);
      return !!url && this.acikMi(url);
    };

    ses.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (d, cb) => {
      if (d.resourceType === 'mainFrame' || !d.webContentsId || !aktif(d.webContentsId)) return cb({});
      const istek = Request.fromRawDetails({
        requestId: String(d.id),
        tabId: d.webContentsId,
        type: d.resourceType || 'other',
        url: d.url,
        sourceUrl: d.referrer || this.sekmeBul(d.webContentsId),
      });
      const { redirect, match } = this.motor.match(istek);
      if (redirect) { this.sayac(d.webContentsId); return cb({ redirectURL: redirect.dataUrl }); }
      if (match) { this.sayac(d.webContentsId); return cb({ cancel: true }); }
      cb({});
    });

    ses.webRequest.onHeadersReceived({ urls: ['http://*/*', 'https://*/*'] }, (d, cb) => {
      // Yeni sayfa açılırken eski adres görünür, bu yüzden isteğin kendi adresine bakılır.
      const acik = d.resourceType === 'mainFrame' ? (this.motor && this.acikMi(d.url)) : aktif(d.webContentsId);
      if (!acik) return cb({});
      this.motor.onHeadersReceived(d, cb);
    });

    ses.registerPreloadScript({ type: 'frame', filePath: require.resolve('@ghostery/adblocker-electron-preload') });
    ipcMain.handle('@ghostery/adblocker/inject-cosmetic-filters', (e, url, msg) => {
      if (aktif(e.sender.id)) return this.motor.onInjectCosmeticFilters(e, url, msg);
    });
    ipcMain.handle('@ghostery/adblocker/is-mutation-observer-enabled', (e) => aktif(e.sender.id));
  }

  reklamAdresiMi(url, kaynak) {
    if (!this.motor) return false;
    return this.motor.match(Request.fromRawDetails({ type: 'document', url, sourceUrl: kaynak })).match
      || this.motor.match(Request.fromRawDetails({ type: 'script', url, sourceUrl: kaynak })).match;
  }
}

module.exports = { Engelleyici };
