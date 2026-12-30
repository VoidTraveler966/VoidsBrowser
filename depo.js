// Ayar, yer imi, geçmiş ve oturum kayıtları (tek JSON dosyası, güvenli yazma).
const fs = require('fs');
const path = require('path');

const BOS = {
  engelleyiciAcik: true,
  istisnalar: [],
  toplamEngellenen: 0,
  koyuMod: true,
  koyuIstisna: [],
  koseVideo: true,
  yanDar: false,
  sekmeYeri: 'sol',
  tarz: 'gece',
  renk: 'camgobegi',
  arama: 'google',
  acilis: 'devam',
  uyku: 15,
  yakinlik: 100,
  saat: true,
  sabitUstte: true,
  yerImleri: [],
  sabitler: [],
  gecmis: [],
  indirilenler: [],
  esit: null,
  oturum: { sekmeler: [], aktif: 0 },
  izinler: {},
  pencere: null,
};

class Depo {
  constructor(klasor) {
    this.dosya = path.join(klasor, 'voids.json');
    this.v = structuredClone(BOS);
    for (const d of [this.dosya, this.dosya + '.yedek']) {
      try { Object.assign(this.v, JSON.parse(fs.readFileSync(d, 'utf8'))); break; } catch (e) { /* sıradaki */ }
    }
  }
  kaydet() {
    if (this.zaman) return;
    this.zaman = setTimeout(() => this.hemenKaydet(), 1500);
  }
  hemenKaydet() {
    clearTimeout(this.zaman);
    this.zaman = null;
    try {
      fs.writeFileSync(this.dosya + '.yeni', JSON.stringify(this.v));
      if (fs.existsSync(this.dosya)) fs.copyFileSync(this.dosya, this.dosya + '.yedek');
      fs.renameSync(this.dosya + '.yeni', this.dosya);
    } catch (e) { console.warn('Kaydedilemedi', e.message); }
  }
}

module.exports = { Depo };
