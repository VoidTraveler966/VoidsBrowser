// Sabitlenmişler: sekme kapansa da sağ üstte kalan siteler ve açılır liste.
const { WebContentsView, Menu, dialog } = require('electron');
const path = require('path');
const ton = require('./ton');

const GEN = 300;

class Sabitler {
  // arac: { win, depo, sekmeler(), goster, sekmeAc, sekmeyiSil, yenile, kisayol }
  constructor(arac) { this.a = arac; this.acik = false; this.kapandi = 0; this.soruyor = false; }

  get liste() { return this.a.depo.v.sabitler; }
  sabitMi(s) { return !!s && this.liste.some((x) => x.url === s.url); }

  // Bu sekme bir sabite mi ait? (kapatılınca gizlenir)
  sahiplen(s) {
    if (this.liste.some((x) => x.id === s.sabitId)) return true;
    const k = this.liste.find((x) => x.url === s.url);
    if (!k || this.a.sekmeler().some((x) => x.sabitId === k.id)) return false;
    s.sabitId = k.id;
    return true;
  }

  sabitle(s) {
    if (!s || !/^https?:/.test(s.url) || this.sabitMi(s)) return;
    const id = Date.now();
    this.liste.push({ id, url: s.url, baslik: s.baslik, fav: s.fav });
    s.sabitId = id;
    this.degisti();
  }

  // Zaten açıksa o sekmeye geçer, değilse yeni sekmede açar.
  ac(id) {
    const k = this.liste.find((x) => x.id === id);
    if (!k) return;
    this.kapat();
    const s = this.a.sekmeler().find((x) => x.sabitId === id) || this.a.sekmeler().find((x) => x.url === k.url);
    if (s) { s.sabitId = id; this.a.goster(s); } else this.a.sekmeAc(k.url).sabitId = id;
  }

  async sil(id) {
    const k = this.liste.find((x) => x.id === id);
    if (!k || this.soruyor) return;
    this.soruyor = true;
    const { response } = await dialog.showMessageBox(this.a.win, {
      type: 'question', title: 'Sabitlenmişler', message: 'Emin misiniz?',
      detail: `"${k.baslik}" sabitlenmişlerden silinecek.`, buttons: ['Sil', 'Vazgeç'], defaultId: 1, cancelId: 1, noLink: true,
    });
    this.soruyor = false;
    if (response === 0) {
      this.a.depo.v.sabitler = this.liste.filter((x) => x.id !== id);
      this.ayikla();
      this.degisti();
    }
    if (this.acik) this.view.webContents.focus();
  }

  // Artık listede olmayan sabitlerin sekmeleri: gizliyse kapanır ki arkada açık kalmasın.
  ayikla() {
    for (const s of [...this.a.sekmeler()]) if (s.sabitId && !this.liste.some((x) => x.id === s.sabitId)) {
      s.sabitId = 0;
      if (s.gizli) { if (s.view) s.view.webContents.close(); else this.a.sekmeyiSil(s); }
    }
  }

  // Sekmeden "sabitlemeyi kaldır" da aynı soruyu sorar.
  kaldir(s) { const k = this.liste.find((x) => x.url === s.url); if (k) return this.sil(k.id); }

  sagTik(id) {
    Menu.buildFromTemplate([{ label: 'Aç', click: () => this.ac(id) }, { label: 'Sabitlenmişlerden sil', click: () => this.sil(id) }]).popup({ window: this.a.win });
  }

  degisti() { this.a.depo.kaydet(); this.yerlestir(); this.a.yenile(); }

  // ---- açılır liste ----
  kur() {
    this.view = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'ui', 'preload.js'), partition: 'voids-arayuz', sandbox: true, contextIsolation: true, spellcheck: false } });
    this.view.setBackgroundColor(ton.hex('#14152a'));
    this.view.setBorderRadius(12);
    this.view.setVisible(false);
    const wc = this.view.webContents;
    wc.on('will-navigate', (e) => e.preventDefault());
    wc.setWindowOpenHandler(() => ({ action: 'deny' }));
    wc.on('blur', () => { if (!this.soruyor) this.kapat(); });
    wc.on('before-input-event', (e, g) => {
      if (g.type === 'keyDown' && g.key === 'Escape') { e.preventDefault(); this.kapat(); } else if (this.a.kisayol(g)) e.preventDefault();
    });
    wc.loadFile(path.join(__dirname, 'ui', 'sabit.html'));
    this.a.win.contentView.addChildView(this.view);
  }
  yerlestir() {
    if (!this.acik) return;
    const [w, h] = this.a.win.getContentSize();
    this.view.setBounds({ x: Math.max(4, w - GEN - 8), y: 48, width: GEN, height: Math.min(h - 60, 102 + Math.max(1, this.liste.length) * 42) });
  }
  degistir() {
    if (this.acik) return this.kapat();
    if (Date.now() - this.kapandi < 250) return;   // düğmeye basınca zaten kapandı
    this.acik = true;
    this.a.win.contentView.addChildView(this.view);   // en üste al
    this.yerlestir();
    this.view.setVisible(true);
    this.view.webContents.focus();
    this.a.yenile();
  }
  kapat() {
    if (!this.acik) return;
    this.acik = false;
    this.kapandi = Date.now();
    this.view.setVisible(false);
  }
}
module.exports = { Sabitler };
