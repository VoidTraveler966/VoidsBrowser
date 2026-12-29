// YouTube'un siyah koyu temasını Void's Browser lacivertine çevirir.
const ton = require('./ton');
const youtubeMu = (url) => /^https:\/\/(www|m|music)\.youtube\.com\//.test(url || '');

// Sayfa açılır açılmaz ana renkler (siyah parlamasın diye).
const ILK = `html[dark], [dark] {
  --yt-spec-base-background: #0a0b1e !important; --yt-sys-color-baseline--base-background: #0a0b1e !important;
  --yt-spec-raised-background: #171937 !important; --yt-spec-menu-background: #1b1d3f !important;
  --yt-spec-general-background-a: #0d0e24 !important; --yt-spec-general-background-b: #0a0b1e !important;
}
html[dark] { color-scheme: dark !important; }
html[dark], html[dark] body, html[dark] ytd-app, html[dark] ytd-masthead, html[dark] #background.ytd-masthead, html[dark] #frosted-glass { background-color: #0a0b1e !important; }
html[dark] [class*="ytSearchboxComponentInputBox"] { background-color: #12142e !important; border-color: #2b2f63 !important; }
html[dark] [class*="ytSearchboxComponentSearchButton"] { background-color: #1f2247 !important; border-color: #2b2f63 !important; }
html[dark] [class*="ytChipShapeInactive"] { background-color: #171937 !important; }
html[dark] [class*="ytChipShapeActive"] { background-color: #262c68 !important; color: #fff !important; }`;

// YouTube renk adlarını sık değiştiriyor; bu yüzden koyu griler sayfadan bulunup lacivert karşılığı üretilir.
// Tam siyaha (video kenarları) ve saydam renklere dokunulmaz.
const TARA = () => `(() => {
  const ton = ${ton.kod()};
  if (!document.documentElement.hasAttribute('dark')) document.documentElement.setAttribute('dark', '');
  const y = new Map();
  const renk = (v) => {
    let h = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i), c;
    if (h) c = h[1].length === 3 ? [...h[1]].map((x) => parseInt(x + x, 16)) : [0, 2, 4].map((i) => parseInt(h[1].slice(i, i + 2), 16));
    else if ((h = v.match(/^rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*1)?\\)$/))) c = [+h[1], +h[2], +h[3]];
    else return null;
    const en = Math.max(...c);
    if (en < 8 || en > 90 || en - Math.min(...c) > 6) return null;
    return 'rgb(' + ton(en * 0.7, en * 0.75, en * 1.35 + 10).map((x) => Math.max(0, Math.round(x))) + ')';
  };
  const gez = (rs) => { for (const r of rs) {
    if (r.cssRules && r.cssRules.length && !r.selectorText) { gez(r.cssRules); continue; }
    if (!r.selectorText || !/dark/.test(r.selectorText)) continue;
    for (const p of r.style) if (p.startsWith('--')) { const k = renk(r.style.getPropertyValue(p).trim()); if (k) y.set(p, k); }
  } };
  for (const s of document.styleSheets) { try { gez(s.cssRules); } catch (e) {} }
  return y.size ? 'html[dark], [dark] {' + [...y].map(([a, b]) => a + ':' + b + ' !important').join(';') + '}' : '';
})()`;

const ekle = (wc, css) => css && wc.insertCSS(css, { cssOrigin: 'user' }).catch(() => {});
function boya(wc, url) { if (youtubeMu(url)) ekle(wc, ton.css(ILK)); }
function tara(wc) {
  if (wc.isDestroyed() || !youtubeMu(wc.getURL())) return;
  wc.executeJavaScript(TARA()).then((css) => ekle(wc, css)).catch(() => {});
}
// 🌙 düğmesine basılınca: YouTube'un kendi açık/koyu işareti değiştirilir.
function degistir(wc, acik) {
  const url = wc.getURL();
  if (!youtubeMu(url)) return;
  if (acik) { boya(wc, url); tara(wc); } else wc.executeJavaScript("document.documentElement.removeAttribute('dark')").catch(() => {});
}
module.exports = { boya, tara, degistir, youtubeMu };
