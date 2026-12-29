// Koyu moddaki siteleri siyah yerine lacivert yapar.
// Beyaz siteler: yazıyı Chromium açar, zemini burası laciverte çevirir.
// Sarı, turuncu gibi parlak zeminler koyulaştırılır (üstündeki yazı beyazlaştığı için okunmaz kalmasın).
// Kendi koyu teması olanlar: koyu gri zeminler doğrudan laciverte çevrilir.
const { arananYazi } = require('./aramasayfasi');
const { youtubeMu } = require('./youtuberenk');
const ton = require('./ton');

// Zemin rengi vermeyen sayfalar için, sayfa açılır açılmaz (önceliği düşük, siteninkini ezmez).
const stil = () => {
  const kademe = [];
  for (let g = 8; g <= 90; g++) kademe.push(`[data-voids="${g}"]{background-color:rgb(${ton.renk(g * 0.7, g * 0.75, g * 1.35 + 10)}) !important}`);
  for (let g = 200; g <= 255; g++) kademe.push(`[data-voids="${g}"]{background-color:rgb(${ton.renk(10 + (255 - g) * 0.6, 11 + (255 - g) * 0.7, 30 + (255 - g) * 1.2)}) !important}`);
  const zemin = ton.renk(10, 11, 30);
  return `html{background-color:light-dark(rgb(${ton.acikHali(zemin)}),rgb(${zemin}))}` + kademe.join('')
    + '[data-voids="r"]{background-image:linear-gradient(#050510a6,#050510a6) !important}';
};

// Büyük, düz ve renksiz (gri/beyaz) zeminleri işaretler. Küçük düğmelere ve renkli alanlara dokunmaz.
const BASLAT = `(() => {
  if (globalThis.__voids) { globalThis.__voids.ac(); return; }
  const ATLA = new Set(['IMG', 'VIDEO', 'CANVAS', 'SVG', 'IFRAME', 'SCRIPT', 'STYLE']);
  let sira = [], zaman = 0, acik = true;
  // Site kendi koyu temasını kullanıyorsa açık renkli kutuları bilerek açıktır, dokunma.
  const kendiKoyu = () => /dark/.test(getComputedStyle(document.documentElement).colorScheme);
  const bak = (e) => {
    if (e.hasAttribute('data-voids') || ATLA.has(e.tagName.toUpperCase())) return;
    const st = getComputedStyle(e), m = st.backgroundColor.match(/^rgb\\((\\d+), (\\d+), (\\d+)\\)$/);
    if (!m) return;
    const c = [+m[1], +m[2], +m[3]], en = Math.max(...c);
    if (en - Math.min(...c) > (en <= 90 ? 8 : 24) || (en > 90 && en < 200)) {
      const isik = (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000;
      if (isik > 135 && isik < 206 && st.backgroundImage === 'none' && !kendiKoyu()) e.setAttribute('data-voids', 'r');
      return;
    }
    if (en < 8 || e.tagName === 'BUTTON' || e.tagName === 'INPUT' || (en >= 200 && kendiKoyu())) return;
    if (e !== document.body && e !== document.documentElement) { const r = e.getBoundingClientRect(); if (r.width < 160 || r.height < 28) return; }
    e.setAttribute('data-voids', en);
  };
  // Az az çalışır ki sayfa takılmasın.
  const isle = () => {
    zaman = 0;
    const bitis = performance.now() + 6;
    while (acik && sira.length && performance.now() < bitis) {
      const e = sira.pop();
      if (!e.isConnected) continue;
      bak(e);
      for (const c of e.children) sira.push(c);
    }
    if (acik && sira.length) zaman = setTimeout(isle, 30);
  };
  const ekle = (e) => { sira.push(e); if (!zaman) zaman = setTimeout(isle, 60); };
  const goz = new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.nodeType === 1) ekle(n); });
  const ac = () => { acik = true; bak(document.documentElement); if (document.body) { bak(document.body); ekle(document.body); } goz.observe(document.documentElement, { childList: true, subtree: true }); };
  const kapat = () => { acik = false; sira = []; goz.disconnect(); for (const e of document.querySelectorAll('[data-voids]')) e.removeAttribute('data-voids'); };
  globalThis.__voids = { ac, kapat, tekrar: () => acik && document.body && ekle(document.body) };
  ac();
  addEventListener('load', () => setTimeout(globalThis.__voids.tekrar, 500));
})()`;
const DUNYA = 966;
const anahtar = new WeakMap();
const uygunMu = (url) => /^https?:/.test(url || '') && !arananYazi(url) && !youtubeMu(url);
const js = (wc, code) => wc.executeJavaScriptInIsolatedWorld(DUNYA, [{ code }]).catch(() => {});

// did-navigate: yeni sayfa, eski stil onunla birlikte gitti.
function zemin(wc, url) {
  anahtar.delete(wc);
  if (uygunMu(url)) anahtar.set(wc, wc.insertCSS(stil(), { cssOrigin: 'user' }).catch(() => null));
}
function isaretle(wc) { if (!wc.isDestroyed() && uygunMu(wc.getURL())) js(wc, BASLAT); }
async function degistir(wc, acik) {
  const url = wc.getURL();
  if (!uygunMu(url)) return;
  if (acik) { if (!anahtar.has(wc)) zemin(wc, url); return isaretle(wc); }
  js(wc, 'globalThis.__voids && globalThis.__voids.kapat()');
  await sok(wc);
}
async function sok(wc) {
  const k = await anahtar.get(wc);
  anahtar.delete(wc);
  if (k && !wc.isDestroyed()) wc.removeInsertedCSS(k).catch(() => {});
}
// Tarz değişince: işaretler aynı kalır, sadece renkler yenilenir.
async function yenile(wc) {
  const eski = anahtar.get(wc);
  if (!eski) return;
  zemin(wc, wc.getURL());
  const k = await eski;
  if (k && !wc.isDestroyed()) wc.removeInsertedCSS(k).catch(() => {});
}
module.exports = { zemin, isaretle, degistir, yenile };
