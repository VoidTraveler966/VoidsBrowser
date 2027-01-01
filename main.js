// Void's Browser ana dosya: pencere, sekmeler, kısayollar, indirme, izinler.
const { app, BrowserWindow, WebContentsView, Menu, ipcMain, session, dialog, shell, clipboard } = require('electron');
const path = require('path');
const { Depo } = require('./depo');
const { Engelleyici } = require('./engelleyici');
const { adreseCevir, alanAdi, ara, motorSec } = require('./adres');
const ayarlar = require('./ayarlar');
const { arananYazi, giydir } = require('./aramasayfasi');
const koyu = require('./koyu');
const kose = require('./kosevideo');
const yt = require('./youtuberenk');
const arama = require('./aramaboya');
const lacivert = require('./lacivert');
const { Sabitler } = require('./sabitler');
const ton = require('./ton');
const { Guncelle } = require('./guncelle');
const { Ekran } = require('./ekran');
const { Panel, karekod } = require('./panel');
const { Indirme } = require('./indirme');
const { gecmisAra } = require('./gecmis');
const { Giris, ONAY } = require('./giris');

const UST = 44;            // araç çubuğu yüksekliği
const SERIT = 40;          // sekmeler üstteyken şeridin yüksekliği
const YAN = 210;           // yandaki sekme listesi
const YAN_DAR = 52;
const BUL = 44;            // sayfada bul çubuğu
const PAY = 6;             // sayfanın çevresindeki boşluk
const SITE = require('./siteler');
const { Uygulamalar, KOK } = require('./uygulamalar');
const uyg = new Uygulamalar();
const uykuMs = () => Number(process.env.VOIDS_UYKU_MS) || (depo.v.uyku ? depo.v.uyku * 60000 : Infinity);

if (process.env.VOIDS_VERI) app.setPath('userData', process.env.VOIDS_VERI);
if (!app.requestSingleInstanceLock()) app.quit();

let win, depo, engel, ses, sabit, gunc, ekran, panel, indir, giris;
let yenidenAc = false;
let sekmeler = [];
let aktifId = 0;
let siradakiId = 1;
let kapananlar = [];
let bulAcik = false;
let tamEkran = false;

// ---------- yardımcılar ----------
const bul = (id) => sekmeler.find((s) => s.id === id);
const aktif = () => bul(aktifId);
const gorunen = () => sekmeler.filter((s) => !s.gizli);   // gizli: sabitlenmiş, kapatılmış ama arkada açık
const wcSekme = (wcId) => sekmeler.find((s) => s.view && s.view.webContents.id === wcId);
const acikMi = (url) => depo.v.engelleyiciAcik && !depo.v.istisnalar.includes(alanAdi(url));
const koyuMu = (url) => depo.v.koyuMod && !depo.v.koyuIstisna.includes(alanAdi(url));
const webMi = (u) => /^https?:\/\//i.test(u || '');

let bekliyor = false;
function yenile() {
  if (bekliyor) return;
  bekliyor = true;
  setTimeout(() => {
    bekliyor = false;
    if (!win || win.isDestroyed()) return;
    const a = aktif();
    const nav = a && a.view && a.view.webContents.navigationHistory;
    const durum = {
      sekmeler: gorunen().map((s) => ({ id: s.id, baslik: s.baslik, fav: s.fav, yukleniyor: s.yukleniyor, uyuyor: !s.view && !!s.url, ses: s.ses, sessiz: s.sessiz })),
      aktifId,
      url: a ? a.url : '',
      arama: a ? arananYazi(a.url) : '',
      hata: a ? a.hata : null,
      geri: !!nav && nav.canGoBack(),
      ileri: !!nav && nav.canGoForward(),
      yukleniyor: !!a && a.yukleniyor,
      engellenen: a ? a.engellenen : 0,
      engelAcik: depo.v.engelleyiciAcik,
      hesap: giris.acik ? { ad: giris.d.durum === 'girildi' ? giris.d.ad : '' } : null,
      siteAcik: !!a && acikMi(a.url),
      alan: a ? alanAdi(a.url) : '',
      toplam: depo.v.toplamEngellenen,
      yerImli: !!a && depo.v.yerImleri.some((y) => y.url === a.url),
      yerImleri: depo.v.yerImleri,
      bulAcik,
      koyuMod: depo.v.koyuMod,
      koyuSite: !!a && koyuMu(a.url),
      yanDar: depo.v.yanDar,
      yer: depo.v.sekmeYeri,
      sesVar: !!a && !!a.ses,
      indirme: indir.gorulmeyen,
      gecmiste: !!a && !!a.gecmis,
      gecmisSayi: depo.v.gecmis.length ? depo.v.gecmis[0].t + depo.v.gecmis.length : 0,
      sabitler: depo.v.sabitler.map((x) => ({ ...x, acik: sekmeler.some((s) => s.sabitId === x.id && s.view) })),
      sabitMi: sabit.sabitMi(a),
      renk: depo.v.renk,
      tema: ton.arayuz(),
      guncelleme: gunc.d,
      saat: depo.v.saat,
      sabitUstte: depo.v.sabitUstte,
      ayar: a && a.ayar ? {
        deger: Object.fromEntries(Object.keys(ayarlar.SECENEK).map((x) => [x, depo.v[x]])),
        istisnalar: depo.v.istisnalar, koyuIstisna: depo.v.koyuIstisna, izinSayisi: Object.keys(depo.v.izinler).length, surum: app.getVersion(), guncelleme: gunc.d, giris: giris.acik ? giris.d : null,
        tarzlar: Object.fromEntries(Object.entries(ton.TARZ).map(([a, t]) => [a, { ...ton.arayuz(a), renk: t.renk }])),
      } : null,
    };
    win.webContents.send('durum', durum);
    sabit.view.webContents.send('durum', durum);
    panel.view.webContents.send('durum', {
      renk: durum.renk, tema: durum.tema,
      ...(panel.tur === 'indir' && { indirilenler: depo.v.indirilenler }),
      ...(panel.tur === 'ara' && { acikSekmeler: sekmeler.filter((s) => s.id !== aktifId).sort((x, y) => y.son - x.son).map((s) => ({ id: s.id, baslik: s.baslik, url: s.url, alan: alanAdi(s.url), fav: s.fav, gizli: !!s.gizli })) }),
    });
    if (ekran.acik) ekran.view.webContents.send('durum', durum);
  }, 30);
}

function oturumuYaz() {
  depo.v.oturum = {
    sekmeler: gorunen().filter((s) => s.url).map((s) => ({ url: s.url, baslik: s.baslik, fav: s.fav, sabitId: s.sabitId })),
    aktif: Math.max(0, gorunen().filter((s) => s.url).findIndex((s) => s.id === aktifId)),
  };
  depo.kaydet();
}

function yerlestir() {
  if (!win || win.isDestroyed()) return;
  sabit.yerlestir();
  panel.yerlestir();
  const [w, h] = win.getContentSize();
  const yer = depo.v.sekmeYeri;
  const y = tamEkran ? 0 : UST + (yer === 'ust' ? SERIT : 0) + (bulAcik ? BUL : 0);
  const pay = tamEkran ? 0 : PAY;
  const yan = tamEkran || yer === 'ust' ? 0 : depo.v.yanDar ? YAN_DAR : YAN;
  for (const s of sekmeler) {
    if (!s.view) continue;
    const gorunur = s.id === aktifId && !s.hata;
    if (gorunur) s.view.setBounds({ x: yer === 'sol' ? yan || pay : pay, y, width: Math.max(0, w - (yan ? yan + pay : 2 * pay)), height: Math.max(0, h - y - pay) });
    s.view.setBorderRadius(tamEkran ? 0 : 10);
    s.view.setVisible(gorunur);
  }
}

// ---------- sekmeler ----------
function sekmeAc(url, { arkada = false, yaninda = false } = {}) {
  const s = { id: siradakiId++, url: '', baslik: 'Yeni sekme', fav: '', yukleniyor: false, engellenen: 0, hata: null, son: Date.now() };
  const i = yaninda ? sekmeler.findIndex((x) => x.id === aktifId) + 1 : sekmeler.length;
  sekmeler.splice(i, 0, s);
  if (url) git(s, url);
  if (!arkada || !aktifId) sec(s.id);
  yenile();
  return s;
}

function sec(id) {
  const s = bul(id);
  if (!s) return;
  ekran.kapat(); panel.kapat();
  const eski = aktif();
  if (eski) eski.son = Date.now();
  if (eski && eski !== s) videoyuKoseyeAl(eski);
  if (bulAcik) bulKapat();
  aktifId = id;
  s.son = Date.now();
  if (s.url && !s.view) uyandir(s);
  if (s.kosede) { s.kosede = false; kose.geriAl(s.view.webContents); }
  yerlestir();
  if (s.view && !s.hata) s.view.webContents.focus();
  else if (!s.ayar && !s.gecmis) adreseOdaklan();
  oturumuYaz();
  yenile();
}

// Ses çıkaran videolu sekmeden ayrılınca video köşede oynamaya devam eder.
async function videoyuKoseyeAl(s) {
  if (!depo.v.koseVideo || !s.view || !s.ses || s.sessiz || s.hata) return;
  const wc = s.view.webContents;
  s.kosede = true;
  const oldu = await kose.koseyeAl(wc).catch(() => false);
  if (!oldu) s.kosede = false;
  else if (s.id === aktifId) { s.kosede = false; if (!wc.isDestroyed()) kose.geriAl(wc); }
}

function kapat(id) {
  const i = sekmeler.findIndex((s) => s.id === id);
  if (i < 0) return;
  const s = sekmeler[i];
  if (s.view && !s.hata && sabit.sahiplen(s)) return gizle(s);
  if (s.view) {
    // Sayfa "çıkmak istiyor musun" diyebilir; onaylanırsa destroyed olayı temizler.
    s.kapaniyor = true;
    s.view.webContents.close({ waitForBeforeUnload: true });
    return;
  }
  sekmeyiSil(s);
}

// Sabitlenmiş sekme: listeden kaybolur, sayfa arkada olduğu gibi durur.
function gizle(s) {
  const l = gorunen();
  const i = l.indexOf(s);
  s.gizli = true;
  s.view.webContents.executeJavaScript("document.querySelectorAll('video,audio').forEach((m) => m.pause())").catch(() => {});
  if (s.kosede) { s.kosede = false; kose.geriAl(s.view.webContents); }
  l.splice(i, 1);
  if (aktifId === s.id) {
    aktifId = 0;
    if (l.length) sec(l[Math.min(i, l.length - 1)].id); else sekmeAc();
  }
  yerlestir(); oturumuYaz(); yenile();
}
function goster(s) {
  if (s.gizli) { s.gizli = false; sekmeler.splice(sekmeler.indexOf(s), 1); sekmeler.push(s); }
  sec(s.id);
}

function sekmeyiSil(s) {
  const i = sekmeler.indexOf(s);
  if (i < 0) return;
  if (s.url) { kapananlar.push(s.url); kapananlar = kapananlar.slice(-25); }
  const yer = gorunen().indexOf(s);
  sekmeler.splice(i, 1);
  const l = gorunen();
  if (aktifId === s.id) aktifId = 0;
  if (!l.length) { sekmeAc(); oturumuYaz(); return; }
  if (!aktifId) sec(l[Math.min(yer, l.length - 1)].id);
  oturumuYaz();
  yenile();
}

// httpDene: adres https yazılmadan girildiyse ve site https bilmiyorsa bir kez http denenir.
function git(s, url, httpDene = false) {
  s.httpDene = httpDene;
  s.hata = null;
  s.ayar = s.gecmis = false;
  s.url = url;
  s.baslik = alanAdi(url) || url;
  s.fav = '';
  if (!s.view) gorunumKur(s);
  s.view.webContents.loadURL(url).catch(() => { /* did-fail-load gösterir */ });
  if (s.id === aktifId) { yerlestir(); s.view.webContents.focus(); }
  yenile();
}

function uyandir(s) {
  gorunumKur(s);
  const wc = s.view.webContents;
  if (s.kayit) {
    wc.navigationHistory.restore(s.kayit).catch(() => {});
    s.kayit = null;
  } else wc.loadURL(s.url).catch(() => {});
}

// Kullanılmayan sekmenin belleğini boşaltır, tıklayınca kaldığı yerden açılır.
function uyut(s) {
  if (!s.view || s.id === aktifId) return false;
  const wc = s.view.webContents;
  if (s.gizli || s.sabitId || s.kosede || s.yazildi || s.ses || s.yukleniyor || s.kapaniyor || wc.isDevToolsOpened()) return false;
  const nh = wc.navigationHistory;
  s.kayit = { entries: nh.getAllEntries(), index: nh.getActiveIndex() };
  const v = s.view;
  s.view = null;
  win.contentView.removeChildView(v);
  v.webContents.close();
  return true;
}

function gorunumKur(s) {
  const view = new WebContentsView({
    webPreferences: { session: ses, sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false },
  });
  view.setBackgroundColor(koyuMu(s.url) ? ton.hex('#0a0b1e') : '#ffffff');
  view.setVisible(false);
  s.view = view;
  win.contentView.addChildView(view);
  const wc = view.webContents;
  const benim = () => s.view === view;   // uyutulan eski görünümün geç olayları yok sayılır

  wc.on('did-start-loading', () => { if (benim()) { s.yukleniyor = true; yenile(); } });
  wc.on('did-stop-loading', () => { if (benim()) { s.yukleniyor = false; yenile(); } });
  wc.on('did-start-navigation', (d) => {
    if (!benim() || !d.isMainFrame || d.isSameDocument) return;
    s.engellenen = 0;
    s.kosede = false;
    koyu.uygula(wc, koyuMu(d.url), d.url);
    if (s.hata) { s.hata = null; yerlestir(); }
    yenile();
  });
  const gidildi = (url) => {
    if (!benim() || !webMi(url)) return;
    s.url = url;
    gecmiseEkle(s);
    oturumuYaz();
    yenile();
  };
  wc.on('did-redirect-navigation', (d) => { if (benim() && d.isMainFrame) koyu.uygula(wc, koyuMu(d.url), d.url); });
  wc.on('did-navigate', (e, url) => { s.httpDene = false; s.yazildi = false; s.fav = ''; if (benim()) { boyutla(wc); arama.boya(wc); giydir(wc, url); if (koyuMu(url)) { yt.boya(wc, url); lacivert.zemin(wc, url); } } gidildi(url); });
  wc.on('dom-ready', () => { arama.boya(wc); if (!koyuMu(wc.getURL())) return; lacivert.isaretle(wc); yt.tara(wc); setTimeout(() => yt.tara(wc), 4000); });
  wc.on('did-navigate-in-page', (e, url, ana) => { if (ana) gidildi(url); });
  wc.on('page-title-updated', (e, baslik) => { if (!benim()) return; s.baslik = arananYazi(wc.getURL()) || baslik; gecmiseEkle(s); oturumuYaz(); yenile(); });
  wc.on('page-favicon-updated', (e, l) => { if (!benim()) return; s.fav = arananYazi(wc.getURL()) ? '../varlik/ikon.svg' : l.find(webMi) || ''; oturumuYaz(); yenile(); });
  wc.on('audio-state-changed', (e) => { if (benim()) { s.ses = e.audible; yenile(); } });
  wc.on('did-fail-load', (e, kod, aciklama, url, ana) => {
    if (!benim() || !ana || kod === -3) return;
    if (s.httpDene && [-100, -101, -102, -107, -113, -118, -324].includes(kod)) return setImmediate(() => { if (benim()) git(s, s.url.replace(/^https:/, 'http:')); });
    s.hata = { kod, aciklama };
    if (webMi(url)) s.url = url;
    s.yukleniyor = false;
    yerlestir();
    yenile();
  });
  wc.on('render-process-gone', (e, d) => {
    if (!benim() || s.kapaniyor || d.reason === 'clean-exit') return;
    s.hata = { kod: 0, aciklama: 'Sayfa çöktü' };
    s.yukleniyor = false;
    yerlestir();
    yenile();
  });
  wc.on('will-prevent-unload', (e) => {
    const c = dialog.showMessageBoxSync(win, {
      type: 'question', message: 'Bu sayfadan çıkılsın mı?', detail: 'Yazdığın şeyler kaydedilmemiş olabilir.',
      buttons: ['Çık', 'Kal'], defaultId: 1, cancelId: 1, noLink: true,
    });
    if (c === 0) e.preventDefault(); else s.kapaniyor = false;
  });
  wc.on('destroyed', () => { if (benim()) { if (!win.isDestroyed()) win.contentView.removeChildView(view); s.view = null; sekmeyiSil(s); } });
  wc.on('enter-html-full-screen', () => { tamEkran = true; sabit.kapat(); panel.kapat(); win.setFullScreen(true); yerlestir(); });
  wc.on('leave-html-full-screen', () => { tamEkran = false; win.setFullScreen(false); yerlestir(); });
  wc.on('found-in-page', (e, r) => { if (benim()) win.webContents.send('bulunan', { sira: r.activeMatchOrdinal, toplam: r.matches }); });
  wc.on('input-event', (e, g) => { if (['mouseDown', 'keyDown', 'rawKeyDown', 'gestureTap'].includes(g.type)) s.sonDokunus = Date.now(); });
  wc.on('before-input-event', (e, g) => {
    if (kisayol(g)) e.preventDefault();
    else if (g.type === 'keyDown' && !g.control && !g.meta && g.key.length === 1) s.yazildi = true;
  });
  wc.on('context-menu', (e, p) => sagTik(s, p));
  pencereKurali(wc, s);
}

// Yeni pencere açma isteği: normal bağlantılar sekme olur, giriş pencereleri açılır,
// tıklamadan açılan ya da reklam adresli pencereler engellenir.
function pencereKurali(wc, s) {
  wc.setWindowOpenHandler(({ url, disposition }) => {
    const korumali = acikMi(s.url);
    if (korumali && (Date.now() - (s.sonDokunus || 0) > 5000 || (webMi(url) && engel.reklamAdresiMi(url, s.url)))) {
      s.engellenen++; depo.v.toplamEngellenen++; depo.kaydet(); yenile();
      return { action: 'deny' };
    }
    if (disposition === 'new-window') {
      if (!webMi(url) && url !== 'about:blank' && url !== '') return { action: 'deny' };
      return { action: 'allow', overrideBrowserWindowOptions: { parent: win, autoHideMenuBar: true, icon: path.join(__dirname, 'varlik', 'ikon.png') } };
    }
    if (webMi(url)) sekmeAc(url, { arkada: disposition === 'background-tab', yaninda: true });
    return { action: 'deny' };
  });
  wc.on('did-create-window', (p) => {
    // Adres çubuğu olmadığı için hangi sitede olduğun başlıkta yazar.
    const baslik = () => { if (!p.isDestroyed()) p.setTitle((alanAdi(p.webContents.getURL()) || 'boş sayfa') + ' · ' + p.webContents.getTitle()); };
    p.webContents.on('page-title-updated', (e) => { e.preventDefault(); baslik(); });
    p.webContents.on('did-navigate', baslik);
    p.webContents.setWindowOpenHandler(({ url }) => { if (webMi(url)) sekmeAc(url); return { action: 'deny' }; });
  });
}

function gecmiseEkle(s) {
  if (!webMi(s.url)) return;
  const g = depo.v.gecmis;
  const i = g.findIndex((x) => x.url === s.url);
  const eski = i >= 0 ? g.splice(i, 1)[0] : null;
  g.unshift({ url: s.url, baslik: s.baslik || s.url, t: Date.now(), n: (eski ? eski.n : 0) + (eski && Date.now() - eski.t < 5000 ? 0 : 1) });
  if (g.length > 2000) g.length = 2000;
  depo.kaydet();
}

// Yazdıkça tamamlama: "you" -> "youtube.com"
function tamamla(yazi) {
  const y = yazi.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '');
  if (y.length < 1 || /\s/.test(y)) return null;
  const puan = new Map();
  const ekle = (url, p) => { const a = alanAdi(url); if (a.startsWith(y)) puan.set(a, (puan.get(a) || 0) + p); };
  depo.v.yerImleri.forEach((b) => ekle(b.url, 20));
  depo.v.gecmis.forEach((g) => ekle(g.url, g.n));
  let en = null;
  for (const [a, p] of puan) if (!en || p > en[1]) en = [a, p];
  if (en && y !== en[0]) return en[0];
  return null;
}

// ---------- komutlar ----------
function adreseOdaklan() { win.webContents.focus(); win.webContents.send('adres-odak'); }
function sayfada(f) { const a = aktif(); if (a && a.view) f(a.view.webContents, a); }
function yenidenYukle(zorla) {
  const a = aktif();
  if (!a || !a.url) return;
  if (a.hata) return git(a, a.url);
  sayfada((wc) => (zorla ? wc.reloadIgnoringCache() : wc.reload()));
}
function bulAc() { const a = aktif(); if (!a || !a.view || a.hata) return; bulAcik = true; yerlestir(); yenile(); win.webContents.focus(); win.webContents.send('bul-odak'); }
function bulKapat() { bulAcik = false; sayfada((wc) => { wc.stopFindInPage('clearSelection'); wc.focus(); }); yerlestir(); yenile(); }
function yerImiDegistir() {
  const a = aktif();
  if (!a || !webMi(a.url)) return;
  const y = depo.v.yerImleri;
  const i = y.findIndex((b) => b.url === a.url);
  if (i >= 0) y.splice(i, 1); else y.push({ url: a.url, baslik: a.baslik, fav: a.fav });
  depo.kaydet(); yenile();
}
function kalkan() {
  const a = aktif();
  if (!depo.v.engelleyiciAcik) { depo.v.engelleyiciAcik = true; depo.kaydet(); yenile(); yenidenYukle(); return; }
  const alan = a && alanAdi(a.url);
  if (!alan) return;
  const l = depo.v.istisnalar;
  const i = l.indexOf(alan);
  if (i >= 0) l.splice(i, 1); else l.push(alan);
  a.engellenen = 0;
  depo.kaydet(); yenile(); yenidenYukle();
}
function koyuyuYenile() {
  for (const s of sekmeler) if (s.view) {
    s.view.setBackgroundColor(koyuMu(s.url) ? ton.hex('#0a0b1e') : '#ffffff');
    koyu.uygula(s.view.webContents, koyuMu(s.url), s.url);
    lacivert.degistir(s.view.webContents, koyuMu(s.url));
    yt.degistir(s.view.webContents, koyuMu(s.url));
  }
  depo.kaydet(); yenile();
}
function tarzDegisti() {
  ton.sec(depo.v.tarz);
  depo.v.renk = ton.TARZ[depo.v.tarz].renk;
  win.setBackgroundColor(ton.hex('#050510'));
  win.setTitleBarOverlay({ color: ton.hex('#050510'), symbolColor: '#c9cbe0', height: 43 });
  sabit.view.setBackgroundColor(ton.hex('#14152a')); panel.renk();
  for (const s of sekmeler) if (s.view) {
    const wc = s.view.webContents;
    if (arananYazi(wc.getURL())) wc.reload();   // arama sayfası baştan boyanır
    else if (koyuMu(s.url)) { lacivert.yenile(wc); yt.boya(wc, wc.getURL()); yt.tara(wc); }
  }
  koyuyuYenile();
}
function koyuDegistir() { depo.v.koyuMod = !depo.v.koyuMod; koyuyuYenile(); }
function koyuSite() {
  const a = aktif(); const alan = a && alanAdi(a.url);
  if (!alan) return;
  const l = depo.v.koyuIstisna; const i = l.indexOf(alan);
  if (i >= 0) l.splice(i, 1); else l.push(alan);
  koyuyuYenile();
}
async function koseDugmesi() {
  const a = aktif();
  if (!a || !a.view) return;
  const wc = a.view.webContents;
  if (await kose.kosedeMi(wc)) kose.geriAl(wc); else kose.koseyeAl(wc, false);
}
function kay(yon) { const l = gorunen(); const i = l.findIndex((s) => s.id === aktifId); sec(l[(i + yon + l.length) % l.length].id); }
function yakinlastir(d) { sayfada((wc) => wc.setZoomLevel(d === 0 ? 0 : Math.max(-4, Math.min(6, wc.getZoomLevel() + d)))); }
function kapananiAc() { const u = kapananlar.pop(); if (u) sekmeAc(u); }

function kisayol(g) {
  if (g.type !== 'keyDown') return false;
  const k = g.key.toLowerCase();
  const ctrl = (g.control || g.meta) && !g.alt;   // AltGr (Ctrl+Alt) Türkçe klavyede harf yazar
  if (ctrl) {
    if (k === 'a' && g.shift) { panel.ac('ara'); return true; }
    if (k === 'j') { indirilenler(); return true; }
    if (k === 'h') { gecmisAc(); return true; }
    if (k === 's' && g.shift) { ekranAc(); return true; }
    if (k === 't') { g.shift ? kapananiAc() : sekmeAc(); return true; }
    if (k === 'w') { kapat(aktifId); return true; }
    if (k === 'l') { adreseOdaklan(); return true; }
    if (k === 'r') { yenidenYukle(g.shift); return true; }
    if (k === 'f') { bulAc(); return true; }
    if (k === 'd') { yerImiDegistir(); return true; }
    if (k === 'p') { sayfada((wc) => wc.print()); return true; }
    if (k === 'tab') { kay(g.shift ? -1 : 1); return true; }
    if (k === '+' || k === '=') { yakinlastir(0.5); return true; }
    if (k === '-') { yakinlastir(-0.5); return true; }
    if (k === '0') { yakinlastir(0); return true; }
    if (/^[1-9]$/.test(k)) { const l = gorunen(); const s = k === '9' ? l[l.length - 1] : l[k - 1]; if (s) sec(s.id); return true; }
  }
  if (g.alt && !g.control && k === 'arrowleft') { sayfada((wc) => wc.navigationHistory.goBack()); return true; }
  if (g.alt && !g.control && k === 'arrowright') { sayfada((wc) => wc.navigationHistory.goForward()); return true; }
  if (k === 'f5') { yenidenYukle(g.control); return true; }
  if (k === 'f6') { adreseOdaklan(); return true; }
  if (k === 'f11') { win.setFullScreen(!win.isFullScreen()); return true; }
  if (k === 'f12') { sayfada((wc) => wc.toggleDevTools()); return true; }
  if (k === 'escape' && bulAcik) { bulKapat(); return true; }
  return false;
}

const MOTOR_ADI = { google: "Google'da", duckduckgo: "DuckDuckGo'da", bing: "Bing'de" };
const ceviri = (t) => 'https://translate.google.com/?sl=auto&tl=tr&op=translate&text=' + encodeURIComponent(t.slice(0, 4000));
function telefona(url) { if (webMi(url)) panel.ac('qr', { kod: karekod(url), alan: alanAdi(url) }); }
function indirilenler() { indir.gorulmeyen = indir.suruyor ? indir.gorulmeyen : null; panel.ac('indir'); yenile(); }

function sagTik(s, p) {
  const wc = s.view.webContents;
  const m = [];
  if (webMi(p.linkURL)) {
    m.push({ label: 'Bağlantıyı yeni sekmede aç', click: () => sekmeAc(p.linkURL, { arkada: true, yaninda: true }) });
    m.push({ label: 'Bağlantıyı kopyala', click: () => clipboard.writeText(p.linkURL) });
    m.push({ label: 'Bağlantıyı telefona gönder', click: () => telefona(p.linkURL) }, { type: 'separator' });
  }
  if (p.mediaType === 'image' && p.srcURL) {
    m.push({ label: 'Resmi kaydet', click: () => wc.downloadURL(p.srcURL) });
    m.push({ label: 'Resmi kopyala', click: () => wc.copyImageAt(p.x, p.y) }, { type: 'separator' });
  }
  if (p.isEditable) m.push({ label: 'Kes', role: 'cut', enabled: p.editFlags.canCut }, { label: 'Kopyala', role: 'copy', enabled: p.editFlags.canCopy }, { label: 'Yapıştır', role: 'paste', enabled: p.editFlags.canPaste }, { type: 'separator' });
  else if (p.selectionText.trim()) m.push({ label: 'Kopyala', role: 'copy' });
  // Şifre kutusundaki yazı hiçbir yere gönderilmez.
  const t = p.formControlType === 'input-password' ? '' : p.selectionText.trim();
  if (t) {
    const kisa = t.slice(0, 25).replace(/\s+/g, ' ').replace(/&/g, '&&') + (t.length > 25 ? '…' : '');
    m.push({ label: `Türkçeye çevir: ${kisa}`, click: () => sekmeAc(ceviri(t), { yaninda: true }) });
    m.push({ label: `${MOTOR_ADI[depo.v.arama]} ara: ${kisa}`, click: () => sekmeAc(ara(t), { yaninda: true }) }, { type: 'separator' });
  }
  m.push(
    { label: 'Geri', enabled: wc.navigationHistory.canGoBack(), click: () => wc.navigationHistory.goBack() },
    { label: 'Yenile', click: () => wc.reload() },
    ...(webMi(s.url) ? [{ label: 'Sayfayı telefona gönder', click: () => telefona(s.url) }] : []),
    { label: 'İncele', click: () => wc.inspectElement(p.x, p.y) },
  );
  Menu.buildFromTemplate(m).popup({ window: win });
}

// Site Ctrl +/- ile ayrıca büyütülmediyse ayarlardaki sayfa boyutunu uygular.
function boyutla(wc) {
  const z = Math.round(wc.getZoomFactor() * 1000) / 10;
  if (z !== depo.v.yakinlik && ayarlar.SECENEK.yakinlik.includes(z)) wc.setZoomFactor(depo.v.yakinlik / 100);
}
// Ayarlar ve Geçmiş: tarayıcının kendi sayfaları, boş sekmede açılır.
function icSayfa(ad, baslik) {
  const s = sekmeler.find((x) => x[ad]);
  if (s) { sec(s.id); win.webContents.focus(); return; }
  const a = aktif();
  const y = a && !a.url && !a.ayar && !a.gecmis ? a : sekmeAc();
  y[ad] = true; y.baslik = baslik;
  win.webContents.focus(); yenile();
}
const ayarAc = () => icSayfa('ayar', 'Ayarlar');
const gecmisAc = () => icSayfa('gecmis', 'Geçmiş');
function ayarDegistir({ ad, deger } = {}) {
  if (!ayarlar.gecerli(ad, deger)) return;
  depo.v[ad] = deger;
  if (ad === 'arama') motorSec(deger);
  if (ad === 'koyuMod') koyuyuYenile();
  if (ad === 'tarz') tarzDegisti();
  if (ad === 'yakinlik') for (const s of sekmeler) if (s.view) s.view.webContents.setZoomFactor(deger / 100);
  depo.kaydet(); yerlestir(); yenile();
}

// Hesaptan gelen ayarlar ve sabitlenmişler
function esitUygula({ ayar, sabitler }) {
  for (const [ad, deger] of Object.entries(ayar)) if (depo.v[ad] !== deger) ayarDegistir({ ad, deger });   // önce tarz, sonra vurgu rengi gelir
  if (ayar.renk) depo.v.renk = ayar.renk;
  const eski = depo.v.sabitler; let id = Date.now();
  depo.v.sabitler = sabitler.map((s) => ({ ...s, id: (eski.find((x) => x.url === s.url) || { id: id++ }).id }));
  sabit.ayikla();
  depo.kaydet(); yerlestir(); yenile();
}
function ekranAc() { const a = aktif(); if (a && a.view && !a.hata) ekran.ac(a.view); }
function guncelleSimdi() { if (gunc.d.durum !== 'hazir') return; yenidenAc = true; depo.v.tekDevam = true; app.quit(); }

// Zaten açıksa o sekmeye geçer.
const tumSiteler = () => ({ ...SITE, ...uyg.siteler() });
function siteAc(ad) {
  const l = tumSiteler(); if (!Object.hasOwn(l, ad)) return;
  panel.kapat();
  const { url } = l[ad], s = sekmeler.find((x) => x.url.startsWith(url) && (url.startsWith(KOK) || !x.url.startsWith(KOK)));   // uygulamalar Void Traveler sitesinin altında durur, karışmasın
  if (s) goster(s); else sekmeAc(url);
}
const siteListesi = () => Object.entries(tumSiteler()).filter(([id]) => id !== 'mail').map(([id, s]) => ({ id, ad: s.ad, simge: s.simge }));
function siteler() { panel.ac('site', siteListesi()); uyg.getir().then((yeni) => { if (yeni && panel.tur === 'site') panel.degis(siteListesi()); }); }

function menuAc() {
  const a = aktif();
  const alan = a ? alanAdi(a.url) : '';
  const kisalt = (t) => (t.length > 50 ? t.slice(0, 50) + '…' : t).replace(/&/g, '&&');
  const g = depo.v.gecmis.slice(0, 10).map((x) => ({ label: kisalt(x.baslik || x.url), click: () => sekmeAc(x.url) }));
  Menu.buildFromTemplate([
    { label: 'Yeni sekme', accelerator: 'Ctrl+T', registerAccelerator: false, click: () => sekmeAc() },
    { label: 'Kapanan sekmeyi aç', accelerator: 'Ctrl+Shift+T', registerAccelerator: false, enabled: kapananlar.length > 0, click: kapananiAc },
    { type: 'separator' },
    { label: 'Geçmiş', submenu: [{ label: 'Hepsini gör ve ara', accelerator: 'Ctrl+H', registerAccelerator: false, click: gecmisAc }, { type: 'separator' }, ...(g.length ? g : [{ label: 'Boş', enabled: false }])] },
    { label: 'İndirilenler', accelerator: 'Ctrl+J', registerAccelerator: false, click: indirilenler },
    { label: 'Sekme ara', accelerator: 'Ctrl+Shift+A', registerAccelerator: false, click: () => panel.ac('ara') },
    { label: 'Sayfayı telefona gönder', enabled: !!a && webMi(a.url), click: () => telefona(a.url) },
    { label: 'Sayfada bul', accelerator: 'Ctrl+F', registerAccelerator: false, click: bulAc },
    { label: 'Ekran görüntüsü', accelerator: 'Ctrl+Shift+S', registerAccelerator: false, enabled: !!a && !!a.view && !a.hata, click: ekranAc },
    { label: 'Yazdır', accelerator: 'Ctrl+P', registerAccelerator: false, click: () => sayfada((wc) => wc.print()) },
    { type: 'separator' },
    ...(alan && depo.v.koyuMod ? [{ label: `Koyu mod (${alan})`, type: 'checkbox', checked: koyuMu(a.url), click: koyuSite }] : []),
    { type: 'separator' },
    { label: 'Sitelerim', submenu: Object.entries(tumSiteler()).map(([id, s]) => ({ label: s.ad, click: () => siteAc(id) })) },
    { label: 'Ayarlar', click: ayarAc },
  ]).popup({ window: win });
}

async function temizle(cerez) {
  const { response } = await dialog.showMessageBox(win, {
    type: 'warning', buttons: ['Sil', 'Vazgeç'], defaultId: 1, cancelId: 1, noLink: true,
    message: cerez ? 'Çerezler ve girişler silinsin mi?' : 'Geçmiş silinsin mi?',
    detail: cerez ? 'Bütün sitelerden çıkış yapılır.' : 'İndirilenler listesi de silinir. Yer imlerin ve inen dosyaların kalır.',
  });
  if (response !== 0) return;
  if (cerez) { await ses.clearStorageData(); await ses.clearCache(); } else { depo.v.gecmis = []; kapananlar = []; indir.temizle(); depo.hemenKaydet(); }
  yenile();
}

// ---------- izinler ve indirme ----------
const SORULAN = {
  geolocation: 'konumunu görmek', notifications: 'bildirim göndermek', 'clipboard-read': 'kopyaladıklarını okumak',
};
function izinleriKur() {
  const SERBEST = new Set(['fullscreen', 'clipboard-sanitized-write', 'pointerLock', 'keyboardLock']);
  const kaynak = (u) => { try { return new URL(u).origin; } catch (e) { return ''; } };
  ses.setPermissionCheckHandler((wc, izin, origin) => SERBEST.has(izin) || Object.entries(depo.v.izinler).some(([k, v]) => v && k.startsWith(kaynak(origin) + '|' + izin)));
  ses.setPermissionRequestHandler(async (wc, izin, cb, d) => {
    if (SERBEST.has(izin)) return cb(true);
    const site = kaynak(d.requestingUrl || wc.getURL());
    let ne = SORULAN[izin];
    let anahtar = site + '|' + izin;
    if (izin === 'media') {
      const t = (d.mediaTypes || []).slice().sort();
      if (!t.length) return cb(false);
      ne = t.map((x) => (x === 'video' ? 'kameranı' : 'mikrofonunu')).join(' ve ') + ' kullanmak';
      anahtar += ':' + t.join('+');
    }
    if (izin === 'openExternal') ne = 'bilgisayarındaki bir uygulamayı açmak (' + String(d.externalURL || '').slice(0, 60) + ')';
    if (!ne || !site) return cb(false);
    if (izin !== 'openExternal' && anahtar in depo.v.izinler) return cb(depo.v.izinler[anahtar]);
    const { response } = await dialog.showMessageBox(win, { type: 'question', message: `${alanAdi(site)} ${ne} istiyor`, buttons: ['İzin ver', 'Engelle'], defaultId: 1, cancelId: 1, noLink: true });
    const tamam = response === 0;
    if (izin !== 'openExternal') { depo.v.izinler[anahtar] = tamam; depo.kaydet(); }
    cb(tamam);
  });
}

// ---------- arayüzden gelen istekler ----------
const KOMUT = {
  yeniSekme: () => sekmeAc(),
  sec: (id) => sec(id),
  kapat: (id) => kapat(id),
  tasi: ({ id, yer }) => { const s = bul(id); if (!s) return; const l = gorunen(); l.splice(l.indexOf(s), 1); l.splice(yer, 0, s); sekmeler = [...l, ...sekmeler.filter((x) => x.gizli)]; oturumuYaz(); yenile(); },
  git: (yazi) => { const u = adreseCevir(yazi); const a = aktif(); if (u && a) git(a, u, webMi(yazi) ? false : u.startsWith('https:')); },
  geri: () => sayfada((wc) => wc.navigationHistory.goBack()),
  ileri: () => sayfada((wc) => wc.navigationHistory.goForward()),
  yenile: () => yenidenYukle(),
  dur: () => sayfada((wc) => wc.stop()),
  yerImi: yerImiDegistir,
  yerImiSil: (url) => { depo.v.yerImleri = depo.v.yerImleri.filter((b) => b.url !== url); depo.kaydet(); yenile(); },
  kalkan,
  ayarlar: ayarAc,
  site: siteAc,
  mail: () => siteAc('mail'),
  siteler,
  ayar: ayarDegistir,
  istisnaSil: ({ liste, alan }) => { if (!['istisnalar', 'koyuIstisna'].includes(liste)) return; depo.v[liste] = depo.v[liste].filter((x) => x !== alan); koyuyuYenile(); },
  izinSil: () => { depo.v.izinler = {}; depo.kaydet(); yenile(); },
  temizle: (ne) => temizle(ne === 'cerez'),
  koyu: koyuDegistir,
  kose: koseDugmesi,
  sekmeYeri: (k) => { if (!['sol', 'sag', 'ust'].includes(k)) return; depo.v.sekmeYeri = k; depo.kaydet(); yerlestir(); yenile(); },
  yanDar: () => { depo.v.yanDar = !depo.v.yanDar; depo.kaydet(); yerlestir(); yenile(); },
  menu: menuAc,
  sustur: (id) => { const s = bul(id); if (s && s.view) { s.sessiz = !s.sessiz; s.view.webContents.setAudioMuted(s.sessiz); yenile(); } },
  bulYaz: ({ yazi, ileri, devam }) => sayfada((wc) => { if (yazi) wc.findInPage(yazi, { forward: ileri !== false, findNext: !devam }); else wc.stopFindInPage('clearSelection'); }),
  bulKapat,
  indirilenler,
  inenAc: (id) => indir.ac(id),
  inenGoster: (id) => indir.goster(id),
  inenDuraklat: (id) => indir.duraklat(id),
  inenIptal: (id) => indir.iptal(id),
  inenCikar: (id) => indir.cikar(id),
  inenTemizle: () => indir.temizle(),
  indirmeKlasoru: () => shell.openPath(app.getPath('downloads')),
  sekmeAra: () => panel.ac('ara'),
  sekmeyeGec: (id) => { const s = bul(id); if (s) goster(s); },
  gecmis: gecmisAc,
  gecmisSil: (url) => { depo.v.gecmis = depo.v.gecmis.filter((x) => x.url !== url); depo.kaydet(); },
  arkadaAc: (url) => { if (webMi(url)) sekmeAc(url, { arkada: true, yaninda: true }); },
  sayfayaDon: () => sayfada((wc, a) => { if (!a.hata) wc.focus(); }),
  sabitListe: () => sabit.degistir(),
  sabitle: () => sabit.sabitle(aktif()),
  sabitAc: (id) => sabit.ac(id),
  sabitSil: (id) => sabit.sil(id),
  sabitMenu: (id) => sabit.sagTik(id),
  sekmeMenu: (id) => {
    const s = bul(id);
    if (!s) return;
    Menu.buildFromTemplate([
      sabit.sabitMi(s) ? { label: 'Sabitlemeyi kaldır', click: () => sabit.kaldir(s) } : { label: 'Sabitle', enabled: webMi(s.url), click: () => sabit.sabitle(s) },
      { type: 'separator' },
      { label: 'Sekmeyi kapat', click: () => kapat(id) },
    ]).popup({ window: win });
  },
  ekran: ekranAc,
  ekranHazir: () => { ekran.hazir(); yenile(); },
  ekranKapat: () => { ekran.kapat(); KOMUT.sayfayaDon(); },
  ekranBitir: (x) => { ekran.bitir(x); KOMUT.sayfayaDon(); },
  guncelleSimdi,
  gir: () => giris.gir(),
  girisVazgec: () => giris.vazgec(),
  girisCik: () => giris.cik(),
  esitle: () => giris.esitle(),
  girisOnay: () => { if (giris.d.durum !== 'kod') return; clipboard.writeText(giris.d.kod); sekmeAc(ONAY); },
  guncelleBak: () => gunc.bak(),
  hazir: () => yenile(),
};

function pencereKur() {
  const b = depo.v.pencere || { width: 1280, height: 800 };
  win = new BrowserWindow({
    ...b, minWidth: 520, minHeight: 360, show: false, title: "Void's Browser",
    backgroundColor: ton.hex('#050510'), icon: path.join(__dirname, 'varlik', 'ikon.png'),
    titleBarStyle: 'hidden', titleBarOverlay: { color: ton.hex('#050510'), symbolColor: '#c9cbe0', height: 43 },
    webPreferences: { preload: path.join(__dirname, 'ui', 'preload.js'), partition: 'voids-arayuz', sandbox: true, contextIsolation: true, spellcheck: false },
  });
  if (depo.v.buyuk) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('before-input-event', (e, g) => { if (kisayol(g)) e.preventDefault(); });
  for (const o of ['resize', 'maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen']) win.on(o, () => { ekran.kapat(); yerlestir(); });
  win.on('app-command', (e, k) => { if (k === 'browser-backward') KOMUT.geri(); if (k === 'browser-forward') KOMUT.ileri(); });
  win.on('close', (e) => {
    if (indir.suruyor) {
      const c = dialog.showMessageBoxSync(win, { type: 'question', message: 'İnen dosya var', detail: 'Kapatırsan indirme yarıda kalır.', buttons: ['Yine de kapat', 'Vazgeç'], defaultId: 1, cancelId: 1, noLink: true });
      if (c !== 0) { yenidenAc = false; delete depo.v.tekDevam; return e.preventDefault(); }
    }
    depo.v.buyuk = win.isMaximized();
    if (!win.isMaximized() && !win.isFullScreen() && !win.isMinimized()) depo.v.pencere = win.getBounds();
    oturumuYaz();
    depo.hemenKaydet();
    ekran.kapat();
    panel.view.webContents.close();
    sabit.view.webContents.close();
    for (const s of sekmeler) { const v = s.view; s.view = null; if (v) v.webContents.close(); }
  });
  ekran = new Ekran({ win, indi: (k) => indir.ekle(k) });
  panel = new Panel({ win, yenile, kisayol, don: () => KOMUT.sayfayaDon() });
  sabit = new Sabitler({ win, depo, sekmeler: () => sekmeler, goster, sekmeAc, sekmeyiSil, yenile, kisayol });
  sabit.kur();
  panel.kur();
  win.loadFile(path.join(__dirname, 'ui', 'index.html'));
}

function argAdresi(argv) { return argv.slice(1).find(webMi); }

app.userAgentFallback = app.userAgentFallback.replace(/\s(Electron|\S*void\S*)\/\S+/gi, '');

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  depo = new Depo(app.getPath('userData'));
  motorSec(depo.v.arama);
  ton.sec(depo.v.tarz);
  gunc = new Guncelle(yenile);
  ses = session.fromPartition('persist:voids');
  engel = new Engelleyici({
    veriKlasoru: app.getPath('userData'),
    sekmeBul: (id) => { const s = wcSekme(id); return s && s.view.webContents.getURL(); },
    acikMi,
    sayac: (id) => { const s = wcSekme(id); if (s) { s.engellenen++; depo.v.toplamEngellenen++; depo.kaydet(); yenile(); } },
  });
  engel.bagla(ses, ipcMain);
  izinleriKur();
  giris = new Giris({ depo, yenile, uygula: esitUygula });
  indir = new Indirme({ depo, yenile, win: () => win });
  indir.bagla(ses);
  ipcMain.on('komut', (e, ad, veri) => {
    if ((e.sender !== win.webContents && e.sender !== sabit.view.webContents && e.sender !== panel.view.webContents && !(ekran.acik && e.sender === ekran.view.webContents)) || !Object.hasOwn(KOMUT, ad)) return;
    KOMUT[ad](veri);
  });
  ipcMain.handle('tamamla', (e, yazi) => (e.sender === win.webContents ? tamamla(String(yazi)) : null));
  ipcMain.handle('gecmis', (e, yazi) => (e.sender === win.webContents ? gecmisAra(depo.v.gecmis, yazi) : []));
  pencereKur();

  // Son oturum: sekmeler uyur halde gelir, sadece açık olan yüklenir.
  const o = depo.v.oturum;
  if (depo.v.acilis === 'devam' || depo.v.tekDevam) for (const k of o.sekmeler) sekmeler.push({ id: siradakiId++, ...k, yukleniyor: false, engellenen: 0, hata: null, son: Date.now() });
  delete depo.v.tekDevam;   // güncellemeden sonra bir kez kaldığı yerden
  const gelen = argAdresi(process.argv);
  if (gelen) sekmeAc(gelen);
  else if (sekmeler.length) sec((sekmeler[o.aktif] || sekmeler[0]).id);
  else sekmeAc();

  setInterval(() => { let d = false; for (const s of sekmeler) if (Date.now() - s.son > uykuMs() && uyut(s)) d = true; if (d) yenile(); }, Math.min(60000, uykuMs()));
  setTimeout(() => engel.guncelle(), 20000);
  gunc.basla();
  uyg.getir();
  giris.basla();
});

app.on('second-instance', (e, argv) => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
  const u = argAdresi(argv);
  if (u) sekmeAc(u);
});
app.on('will-quit', () => { if (gunc) gunc.kur(yenidenAc); });
app.on('window-all-closed', () => app.quit());
if (process.env.VOIDS_TEST) module.exports = globalThis.__voids = { KOMUT, durum: () => ({ sekmeler, aktifId, depo, gunc, ekran, panel, indir, giris, uyg }), sekmeAc, uyut, sagTik };
