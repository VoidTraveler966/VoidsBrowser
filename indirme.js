// İndirmeler: liste, yüzde, durdur/sürdür/iptal, dosyayı aç.
const { app, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

const PROGRAM = /\.(exe|msi|msix|appx|bat|cmd|com|scr|pif|ps1|vbs|vbe|js|jse|wsf|hta|reg|lnk|jar|cpl|msc|url)$/i;

class Indirme {
  // arac: { depo, yenile, win() }
  constructor(arac) {
    this.a = arac;
    this.canli = new Map();   // id -> DownloadItem
    this.gorulmeyen = null;   // üst çubukta gösterilen son indirme
    for (const k of this.liste) if (k.durum === 'iniyor') k.durum = 'olmadi';   // tarayıcı kapanınca yarım kalmış
  }
  get liste() { return this.a.depo.v.indirilenler; }
  get suruyor() { return this.canli.size > 0; }
  bul(id) { return this.liste.find((x) => x.id === id); }
  ekle(k) {
    const id = Math.max(Date.now(), ...this.liste.map((x) => x.id + 1));
    const y = { id, t: Date.now(), boyut: 0, inen: 0, ...k };
    this.liste.unshift(y);
    const fazla = this.liste.filter((x) => x.durum !== 'iniyor').slice(50);
    if (fazla.length) this.a.depo.v.indirilenler = this.liste.filter((x) => !fazla.includes(x));
    this.gorulmeyen = y;
    this.a.depo.kaydet(); this.a.yenile();
    return y;
  }
  bagla(ses) {
    ses.on('will-download', (e, item) => {
      const klasor = app.getPath('downloads');
      const { name, ext } = path.parse(path.basename(item.getFilename()) || 'dosya');
      let yol = path.join(klasor, name + ext);
      for (let n = 1; fs.existsSync(yol) || this.liste.some((x) => x.yol === yol && x.durum === 'iniyor'); n++) yol = path.join(klasor, `${name} (${n})${ext}`);
      item.setSavePath(yol);
      const k = this.ekle({ ad: path.basename(yol), yol, durum: 'iniyor', yuzde: 0, boyut: item.getTotalBytes() });
      this.canli.set(k.id, item);
      item.on('updated', (ev, d) => {
        k.boyut = item.getTotalBytes(); k.inen = item.getReceivedBytes();
        k.yuzde = k.boyut ? Math.floor((k.inen / k.boyut) * 100) : 0;
        k.durdu = item.isPaused() || d === 'interrupted';
        this.a.yenile();
      });
      item.once('done', (ev, d) => {
        this.canli.delete(k.id);
        k.durum = d === 'completed' ? 'bitti' : d === 'cancelled' ? 'iptal' : 'olmadi';
        k.durdu = false; k.inen = item.getReceivedBytes(); if (d === 'completed') { k.boyut = k.inen; k.yuzde = 100; }
        this.a.depo.kaydet(); this.a.yenile();
      });
    });
  }
  duraklat(id) { const i = this.canli.get(id), k = this.bul(id); if (!i || !k) return; if (i.isPaused() || k.durdu) { i.resume(); k.durdu = false; } else { i.pause(); k.durdu = true; } this.a.yenile(); }
  iptal(id) { const i = this.canli.get(id); if (i) i.cancel(); }
  // Listeden çıkarır, dosyaya dokunmaz.
  cikar(id) { if (this.canli.has(id)) return; this.a.depo.v.indirilenler = this.liste.filter((x) => x.id !== id); if (this.gorulmeyen && this.gorulmeyen.id === id) this.gorulmeyen = null; this.a.depo.kaydet(); this.a.yenile(); }
  temizle() { this.a.depo.v.indirilenler = this.liste.filter((x) => this.canli.has(x.id)); this.gorulmeyen = null; this.a.depo.kaydet(); this.a.yenile(); }
  yokMu(k) { if (fs.existsSync(k.yol)) return false; k.durum = 'silinmis'; this.a.depo.kaydet(); this.a.yenile(); return true; }
  async ac(id) {
    const k = this.bul(id);
    if (!k || k.durum !== 'bitti' || this.yokMu(k)) return;
    if (PROGRAM.test(k.ad)) {
      const { response } = await dialog.showMessageBox(this.a.win(), { type: 'warning', message: 'Bu dosya bir program', detail: `"${k.ad}" bilgisayarında çalışacak. Nereden indirdiğine güveniyorsan aç.`, buttons: ['Aç', 'Vazgeç'], defaultId: 1, cancelId: 1, noLink: true });
      if (response !== 0) return;
    }
    shell.openPath(k.yol);
  }
  goster(id) { const k = this.bul(id); if (k && k.durum === 'bitti' && !this.yokMu(k)) shell.showItemInFolder(k.yol); }
}
module.exports = { Indirme };
