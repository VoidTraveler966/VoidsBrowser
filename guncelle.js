// Otomatik güncelleme: GitHub Releases'e bakar, yeni kurulum dosyasını sessizce indirir,
// tarayıcı kapanınca (ya da "Güncelle"ye basılınca) kurar.
const { app, net } = require('electron');
const { spawn } = require('child_process');
const { createHash } = require('crypto');
const fs = require('fs');
const path = require('path');

const DEPO = 'VoidTraveler966/VoidsBrowser';
const DENEME = process.env.VOIDS_SURUM_ADRESI;   // sadece testlerde
const ADRES = DENEME || `https://api.github.com/repos/${DEPO}/releases/latest`;
const DOSYA = /^VoidsBrowser-Kur-\d+\.\d+\.\d+\.exe$/;

const sayilar = (s) => String(s).replace(/^v/, '').split('.').map(Number);
function yeniMi(a, b) {
  const x = sayilar(a), y = sayilar(b);
  if (x.length !== 3 || x.some(Number.isNaN)) return false;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}
async function ozet(dosya) {
  const h = createHash('sha256');
  for await (const p of fs.createReadStream(dosya)) h.update(p);
  return h.digest('hex');
}

class Guncelle {
  constructor(degisti) {
    this.degisti = degisti;
    this.acik = !!DENEME || (process.platform === 'win32' && app.isPackaged);
    this.klasor = path.join(app.getPath('userData'), 'guncelleme');
    this.d = { durum: 'bos', surum: '', yuzde: 0 };
  }
  yaz(d) { Object.assign(this.d, d); this.degisti(); }
  basla() {
    if (!this.acik) return;
    setTimeout(() => this.bak(), DENEME ? 1500 : 15000);
    setInterval(() => this.bak(), 4 * 3600 * 1000);
  }
  async bak() {
    if (!this.acik || ['bakiliyor', 'iniyor', 'hazir'].includes(this.d.durum)) return;
    this.yaz({ durum: 'bakiliyor' });
    try {
      const r = await net.fetch(ADRES, { headers: { accept: 'application/vnd.github+json' }, cache: 'no-store' });
      if (!r.ok) throw new Error('cevap ' + r.status);
      const s = await r.json();
      const surum = String(s.tag_name).replace(/^v/, '');
      const v = (s.assets || []).find((x) => DOSYA.test(x.name));
      if (!yeniMi(surum, app.getVersion()) || !v) { this.temizle(); return this.yaz({ durum: 'guncel' }); }
      const imza = (/^sha256:([0-9a-f]{64})$/.exec(v.digest || '') || [])[1];
      if (!imza || (!DENEME && !v.browser_download_url.startsWith(`https://github.com/${DEPO}/releases/download/`))) throw new Error('dosya doğrulanamıyor');
      await this.indir(v, imza, surum);
    } catch (e) { console.warn('Güncelleme:', e.message); this.yaz({ durum: 'hata' }); }
  }
  async indir(v, imza, surum) {
    const hedef = path.join(this.klasor, v.name);
    this.temizle(v.name);
    if (!fs.existsSync(hedef) || (await ozet(hedef)) !== imza) {
      this.yaz({ durum: 'iniyor', surum, yuzde: 0 });
      fs.mkdirSync(this.klasor, { recursive: true });
      const r = await net.fetch(v.browser_download_url);
      if (!r.ok) throw new Error('indirme ' + r.status);
      const inen = hedef + '.inen', yaz = fs.createWriteStream(inen), h = createHash('sha256');
      let n = 0;
      try {
        for await (const p of r.body) {
          h.update(p); n += p.length;
          if (!yaz.write(p)) await new Promise((t, k) => { yaz.once('drain', t); yaz.once('error', k); });
          const y = v.size ? Math.floor((n / v.size) * 100) : 0;
          if (y !== this.d.yuzde) this.yaz({ yuzde: y });
        }
      } finally { await new Promise((t) => { yaz.once('error', t); yaz.end(t); }); }
      if (h.digest('hex') !== imza) { fs.rmSync(inen, { force: true }); throw new Error('inen dosya bozuk'); }
      fs.renameSync(inen, hedef);
    }
    this.dosya = hedef; this.imza = imza;
    this.yaz({ durum: 'hazir', surum });
  }
  temizle(kalsin) {
    try { for (const d of fs.readdirSync(this.klasor)) if (d !== kalsin) fs.rmSync(path.join(this.klasor, d), { force: true }); } catch (e) { /* klasör yok ya da dosya kullanımda */ }
  }
  // will-quit içinde çağrılır: kurulum dosyası tarayıcıdan bağımsız sürer.
  kur(yenidenAc) {
    if (this.d.durum !== 'hazir') return;
    try {
      if (createHash('sha256').update(fs.readFileSync(this.dosya)).digest('hex') !== this.imza) return;
      spawn(this.dosya, ['/S', ...(yenidenAc ? ['/AC'] : [])], { detached: true, stdio: 'ignore' }).unref();
    } catch (e) { console.warn('Güncelleme kurulamadı:', e.message); }
  }
}
module.exports = { Guncelle, yeniMi };
