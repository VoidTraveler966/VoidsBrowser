// Ekran görüntüsü: sayfanın resmini üstüne açar, alan seçilip çizilir, kaydedilir ya da kopyalanır.
const { app, WebContentsView, clipboard, ClipboardItem } = require('electron');
const path = require('path');
const fs = require('fs');

class Ekran {
  // arac: { win, indi }
  constructor(arac) { this.a = arac; this.view = null; }
  get acik() { return !!this.view; }
  async ac(sayfa) {
    if (this.view || this.cekiyor || !sayfa) return;
    this.cekiyor = true;
    const resim = await sayfa.webContents.capturePage().catch(() => null);
    this.cekiyor = false;
    if (!resim || resim.isEmpty() || !sayfa.getVisible() || this.a.win.isDestroyed()) return;
    const v = this.view = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'ui', 'preload.js'), partition: 'voids-arayuz', sandbox: true, contextIsolation: true, spellcheck: false } });
    this.resim = resim.toDataURL();
    v.setBackgroundColor('#00000000');
    v.setBorderRadius(10);
    v.setBounds(sayfa.getBounds());
    v.webContents.on('will-navigate', (e) => e.preventDefault());
    v.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    v.webContents.loadFile(path.join(__dirname, 'ui', 'ekran.html'));
    this.a.win.contentView.addChildView(v);
    v.webContents.focus();
  }
  hazir() { if (this.view) this.view.webContents.send('ekran', this.resim); }
  kapat() {
    const v = this.view;
    if (!v) return;
    this.view = null; this.resim = null;
    if (!this.a.win.isDestroyed()) this.a.win.contentView.removeChildView(v);
    v.webContents.close();
  }
  bitir({ ne, veri } = {}) {
    if (!this.view || typeof veri !== 'string' || !veri.startsWith('data:image/png;base64,')) return;
    if (ne === 'kopyala') { clipboard.write([new ClipboardItem({ 'image/png': new Blob([Buffer.from(veri.slice(22), 'base64')], { type: 'image/png' }) })]).catch((e) => console.warn('Kopyalanamadı', e.message)); return this.kapat(); }
    const t = new Date(), iki = (n) => String(n).padStart(2, '0');
    const klasor = path.join(app.getPath('pictures'), "Void's Browser");
    const ad = `Ekran ${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())} ${iki(t.getHours())}.${iki(t.getMinutes())}.${iki(t.getSeconds())}.png`;
    let durum = 'bitti';
    try { fs.mkdirSync(klasor, { recursive: true }); fs.writeFileSync(path.join(klasor, ad), Buffer.from(veri.slice(22), 'base64')); } catch (e) { durum = 'olmadi'; }
    this.kapat();
    this.a.indi({ ad, yol: path.join(klasor, ad), yuzde: 100, durum });
  }
}
module.exports = { Ekran };
