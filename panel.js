// Açılır paneller: indirilenler, sekme arama, telefona gönder (QR), sitelerim. Hepsi tek görünümü paylaşır.
const { WebContentsView } = require('electron');
const path = require('path');
const ton = require('./ton');

const BOY = { indir: [360, 430], ara: [460, 430], qr: [300, 372], site: [320, 0] };

class Panel {
  // arac: { win, yenile, kisayol }
  constructor(arac) { this.a = arac; this.tur = ''; this.kapandi = { tur: '', t: 0 }; }
  kur() {
    const v = this.view = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'ui', 'preload.js'), partition: 'voids-arayuz', sandbox: true, contextIsolation: true, spellcheck: false } });
    v.setBorderRadius(12);
    v.setVisible(false);
    this.renk();
    const wc = v.webContents;
    wc.on('will-navigate', (e) => e.preventDefault());
    wc.setWindowOpenHandler(() => ({ action: 'deny' }));
    wc.on('blur', () => this.kapat());
    wc.on('before-input-event', (e, g) => {
      if (g.type === 'keyDown' && g.key === 'Escape') { e.preventDefault(); this.kapat(true); } else if (this.a.kisayol(g)) e.preventDefault();
    });
    wc.loadFile(path.join(__dirname, 'ui', 'panel.html'));
    this.a.win.contentView.addChildView(v);
  }
  renk() { this.view.setBackgroundColor(ton.hex('#14152a')); }
  yerlestir() {
    if (!this.tur) return;
    const [w, h] = this.a.win.getContentSize(), g = BOY[this.tur][0];
    const y = BOY[this.tur][1] || 56 + 92 * Math.ceil(this.veri.length / 3);   // siteler: satır sayısı kadar
    const gen = Math.min(g, w - 16);
    this.view.setBounds({ x: this.tur === 'ara' ? Math.round((w - gen) / 2) : w - gen - 8, y: 48, width: gen, height: Math.min(y, h - 60) });
  }
  // veri: panele özel bilgi (QR için adres)
  ac(tur, veri) {
    if (this.tur === tur) return this.kapat(true);
    if (this.kapandi.tur === tur && Date.now() - this.kapandi.t < 250) return;   // düğmeye basınca zaten kapandı
    this.tur = tur; this.veri = veri;
    this.a.win.contentView.addChildView(this.view);   // en üste al
    this.yerlestir();
    this.view.setVisible(true);
    this.view.webContents.focus();
    this.view.webContents.send('panel', { tur, veri });
    this.a.yenile();
  }
  degis(veri) { this.veri = veri; this.yerlestir(); this.view.webContents.send('panel', { tur: this.tur, veri }); }
  kapat(sayfayaDon) {
    if (!this.tur) return;
    this.kapandi = { tur: this.tur, t: Date.now() };
    this.tur = '';
    this.view.setVisible(false);
    if (sayfayaDon) this.a.don();
  }
}

// Adresin karekodunu siyah-beyaz kareler olarak verir; çok uzunsa null.
function karekod(yazi) {
  const uret = require('qrcode-generator');
  try {
    const q = uret(0, 'M'); q.addData(yazi); q.make();
    const n = q.getModuleCount();
    return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => (q.isDark(y, x) ? 1 : 0)).join(''));
  } catch (e) { return null; }
}
module.exports = { Panel, karekod };
