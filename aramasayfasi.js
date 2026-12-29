// Google arama sonuçlarını Void's Browser renklerine çevirir.
// Açık renkli sayfa ters çevrilir (renk tonu korunur), resimler eski haline döndürülür.
const ton = require('./ton');
const LOGO = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='4 14 56 36'%3E%3Cg fill='none' stroke='%23ff0055' stroke-width='4'%3E%3Cg transform='rotate(-20 32 32)'%3E%3Cpath d='M6 32A26 8 0 0 1 58 32'/%3E%3C/g%3E%3Ccircle cx='32' cy='32' r='14' fill='%23020208' stroke='%2300f3ff'/%3E%3Cg transform='rotate(-20 32 32)'%3E%3Cpath d='M6 32A26 8 0 0 0 58 32'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`;
const stil = () => ton.css(`
#gbwa { display: none !important; }
a[href*="/webhp"] svg, a[href*="/webhp"] img, #logo svg, #logo img { visibility: hidden !important; }
a[href*="/webhp"], #logo { background: ${LOGO} center/contain no-repeat !important; display: inline-block; min-height: 28px; }
@media (prefers-color-scheme: light) {
  html { background: #eeeeff !important; filter: invert(1) hue-rotate(180deg) !important; }
  body { background: #eeeeff !important; }
  img, video, canvas, iframe, [style*="background-image"], a[href*="/webhp"], #logo { filter: invert(1) hue-rotate(180deg) !important; }
  [style*="background-image"] img { filter: none !important; }
  #search h3, #rso h3, #botstuff h3 { color: #006673 !important; }
}
@media (prefers-color-scheme: dark) {
  html, body { background: #0a0b1e !important; }
  #search h3, #rso h3, #botstuff h3 { color: #6fe3f0 !important; }
}`).replaceAll('#eeeeff', ton.onaltilik(ton.tersHali(ton.renk(10, 11, 30))));

// Google arama sayfasıysa aranan yazıyı, değilse '' döndürür.
function arananYazi(url) {
  try {
    const u = new URL(url);
    if (u.protocol === 'https:' && /^www\.google\.com(\.tr)?$/.test(u.hostname) && u.pathname === '/search') return u.searchParams.get('q') || '';
  } catch (e) { /* adres değil */ }
  return '';
}

function giydir(wc, url) { if (arananYazi(url)) wc.insertCSS(stil(), { cssOrigin: 'user' }).catch(() => {}); }

module.exports = { arananYazi, giydir };
