// Tarzlar: bütün renkler lacivert yazılır, seçilen tarza göre burada başka tona çevrilir.
const TARZ = {
  gece: { f: (r, g, b) => [r, g, b], soluk: '#9598b8', renk: 'camgobegi' },
  siyah: { f: (r, g, b) => { const v = (r + g + b) / 3 * 1.04 - 12; return [v, v, v]; }, soluk: '#a0a0a6', renk: 'turuncu' },
  mor: { f: (r, g, b) => [r * 0.35 + b * 0.65, g, b], soluk: '#a898b8', renk: 'mor' },
  orman: { f: (r, g, b) => [r * 0.8, b * 0.8, g * 0.5 + b * 0.4], soluk: '#8fae9e', renk: 'yesil' },
  bordo: { f: (r, g, b) => [b * 1.05, g * 0.95, g * 0.5 + b * 0.4], soluk: '#b8969f', renk: 'pembe' },
  okyanus: { f: (r, g, b) => [r * 0.5, b * 0.75, b], soluk: '#8aa9b8', renk: 'camgobegi' },
};
let ad = 'gece';
const sec = (a) => { ad = Object.hasOwn(TARZ, a) ? a : 'gece'; };
const sinir = (c) => c.map((x) => Math.max(0, Math.min(255, Math.round(x))));
const renk = (r, g, b, t = ad) => sinir(TARZ[t].f(r, g, b));
const onaltilik = (c) => '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('');
const parcala = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (h, t = ad) => onaltilik(renk(...parcala(h), t));
// Yazının içindeki koyu lacivertleri çevirir; parlak ve renkli olanlara (vurgu, logo) dokunmaz.
const css = (yazi) => (ad === 'gece' ? yazi : yazi.replace(/#([0-9a-f]{6})(?=[0-9a-f]{2}\b|\b)/gi, (h) => {
  const [r, g, b] = parcala(h);
  return b > r && b > g && b <= 110 ? hex(h) : h;
}));

// Chromium'un otomatik karartması açıklığı (Lab L) 110-L yapar: sonunda istenen koyu tonu verecek açık renk.
function acikHali([r, g, b]) {
  if (ad === 'gece') return [235, 235, 255];
  const d = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const [R, G, B] = [d(r), d(g), d(b)];
  const f = (x) => (x > 216 / 24389 ? Math.cbrt(x) : (24389 / 27 * x + 16) / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089);
  const L = Math.min(100, 110 - (116 * y - 16)), Y = (L + 16) / 116;
  const g3 = (t) => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) * 27 / 24389);
  const X2 = 0.9505 * g3(Y + x - y), Y2 = g3(Y), Z2 = 1.089 * g3(Y - (y - z));
  const e = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  return sinir([3.2406 * X2 - 1.5372 * Y2 - 0.4986 * Z2, -0.9689 * X2 + 1.8758 * Y2 + 0.0415 * Z2, 0.0557 * X2 - 0.204 * Y2 + 1.057 * Z2].map(e));
}
// filter: invert(1) hue-rotate(180deg) sonunda istenen koyu tonu verecek açık renk.
function tersHali(c) {
  if (ad === 'gece') return [238, 238, 255];
  const [r, g, b] = c;
  return sinir([-0.574 * r + 1.43 * g + 0.144 * b, 0.426 * r + 0.43 * g + 0.144 * b, 0.426 * r + 1.43 * g - 0.856 * b].map((x) => 255 - x));
}
// Tarayıcının kendi arayüzü için renkler
const arayuz = (t = ad) => ({ zemin: hex('#050510', t), yuzey: hex('#14152a', t), yuzey2: hex('#1f2140', t), yuzey3: hex('#2b2f63', t), ustunde: hex('#0e0f20', t), kapali: hex('#3a3d66', t), soluk: TARZ[t].soluk });
const kod = () => '(' + TARZ[ad].f.toString() + ')';   // sayfa içinde çalışan taramalar için
module.exports = { TARZ, sec, renk, hex, css, acikHali, tersHali, arayuz, onaltilik, kod };
