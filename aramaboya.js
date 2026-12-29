// Google arama sayfasındaki bütün gri zeminleri, geçişleri ve çizgileri lacivert yapar.
// Google'ın sınıf adları sürekli değiştiği için ada değil renge bakılır.
const { arananYazi } = require('./aramasayfasi');

const ton = require('./ton');

const KOD = () => ton.css(`(() => {
  if (globalThis.__voidsArama || !document.documentElement) return;   // sayfa henüz boşsa dom-ready yeniden dener
  globalThis.__voidsArama = true;
  const acikMi = matchMedia('(prefers-color-scheme: light)');
  let ters = acikMi.matches;   // açık gelen sayfa ters çevriliyor
  const sayfa = new CSSStyleSheet();
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sayfa];
  const adlar = new Map();
  const RENK = /rgba?\\((\\d+), (\\d+), (\\d+)(?:, ([\\d.]+))?\\)/g;
  const cevir = (r, g, b, a, gecis) => {
    const en = Math.max(r, g, b), fark = en - Math.min(r, g, b);
    if (a === 0 && !gecis) return null;
    let k;
    if (ters) { if (en < 225 || fark > 8) return null; k = [${ton.tersHali(ton.renk(10, 11, 30))}]; }
    else {
      if (fark > 14 || en > 110 || (en < 12 && a < 1)) return null;   // saydam siyah gölgeler kalsın
      k = en <= 52 ? [${ton.renk(10, 11, 30)}] : [${ton.renk(23, 26, 58)}];
    }
    return a === 1 ? 'rgb(' + k + ')' : 'rgba(' + k + ',' + a + ')';
  };
  const hepsi = (yazi, gecis) => { let d = false; const y = yazi.replace(RENK, (t, r, g, b, a) => { const k = cevir(+r, +g, +b, a === undefined ? 1 : +a, gecis); if (k) d = true; return k || t; }); return d ? y : null; };
  const kural = (sahte, govde) => {
    const an = sahte + govde;
    if (!adlar.has(an)) { const ad = 'v' + adlar.size; adlar.set(an, ad); sayfa.insertRule('[data-voids-g~="' + ad + '"]' + sahte + '{' + govde + '}', sayfa.cssRules.length); }
    return adlar.get(an);
  };
  const ATLA = new Set(['SCRIPT', 'STYLE', 'IMG', 'VIDEO', 'CANVAS', 'IFRAME', 'PATH', 'BR', 'LINK', 'META']);
  const bak = (e) => {
    if (ATLA.has(e.tagName.toUpperCase())) return;
    if (e.hasAttribute('data-voids-g')) e.removeAttribute('data-voids-g');   // gerçek rengini oku
    const ad = [];
    for (const p of ['', '::before', '::after']) {
      const s = getComputedStyle(e, p || null);
      if (p && (s.content === 'none' || s.content === 'normal')) continue;
      let g = '';
      const z = hepsi(s.backgroundColor); if (z) g += 'background-color:' + z + ' !important;';
      if (s.backgroundImage.includes('gradient') && !s.backgroundImage.includes('url(')) { const r = hepsi(s.backgroundImage, true); if (r) g += 'background-image:' + r + ' !important;'; }
      if (!ters) for (const y of ['top', 'right', 'bottom', 'left']) {
        if (s.getPropertyValue('border-' + y + '-width') === '0px') continue;
        const m = s.getPropertyValue('border-' + y + '-color').match(/^rgb\\((\\d+), (\\d+), (\\d+)\\)$/);
        if (m && Math.max(+m[1], +m[2], +m[3]) < 140 && Math.max(+m[1], +m[2], +m[3]) - Math.min(+m[1], +m[2], +m[3]) < 15) g += 'border-' + y + '-color:#262a55 !important;';
      }
      if (g) ad.push(kural(p, g));
    }
    if (ad.length) e.setAttribute('data-voids-g', ad.join(' '));
  };
  let sira = [], tek = new Set(), zaman = 0;
  const isle = () => {
    zaman = 0;
    const bitis = performance.now() + 12;
    for (const e of tek) { tek.delete(e); if (e.isConnected) bak(e); if (performance.now() > bitis) break; }
    while (sira.length && performance.now() < bitis) { const e = sira.pop(); if (!e.isConnected) continue; bak(e); for (const c of e.children) sira.push(c); }
    if (sira.length || tek.size) zaman = setTimeout(isle, 8);
  };
  const kur = () => { if (!zaman) zaman = setTimeout(isle, 0); };
  new MutationObserver((l) => {
    for (const m of l) if (m.type === 'attributes') tek.add(m.target); else for (const n of m.addedNodes) if (n.nodeType === 1) sira.push(n);
    kur();
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  const bastan = () => { if (document.body) { sira.push(document.body); kur(); } };
  acikMi.addEventListener('change', () => { ters = acikMi.matches; bastan(); });
  bastan();
  addEventListener('load', () => setTimeout(bastan, 300));   // stiller geç gelmiş olabilir
})()`);

function boya(wc) { if (!wc.isDestroyed() && arananYazi(wc.getURL())) wc.executeJavaScriptInIsolatedWorld(967, [{ code: KOD() }]).catch(() => {}); }
module.exports = { boya };
