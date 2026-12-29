// Ekran görüntüsü alanı: bütün ölçüler resim pikselidir, oran = resim / ekran.
const t = $('tuval'), c = t.getContext('2d'), resim = new Image();
let oran = 1, alan = null, arac = 'sec', renk = '#ff0055', cizimler = [], yeni = null, bas = null;

const nokta = (e) => [Math.max(0, Math.min(t.width, e.clientX * oran)), Math.max(0, Math.min(t.height, e.clientY * oran))];
const dortgen = ([a, b], [x, y]) => ({ x: Math.round(Math.min(a, x)), y: Math.round(Math.min(b, y)), w: Math.round(Math.abs(x - a)), h: Math.round(Math.abs(y - b)) });

function ciz(k, s) {
  k.strokeStyle = s.renk; k.lineWidth = 4 * oran; k.lineCap = k.lineJoin = 'round';
  const [a, b] = [s.n[0], s.n[s.n.length - 1]];
  k.beginPath();
  if (s.arac === 'kutu') { const d = dortgen(a, b); k.rect(d.x, d.y, d.w, d.h); }
  else if (s.arac === 'ok') {
    const u = Math.atan2(b[1] - a[1], b[0] - a[0]), boy = Math.min(18 * oran, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
    k.moveTo(...a); k.lineTo(...b);
    for (const f of [2.6, -2.6]) { k.moveTo(...b); k.lineTo(b[0] + boy * Math.cos(u + f), b[1] + boy * Math.sin(u + f)); }
  } else { k.moveTo(...a); for (const p of s.n) k.lineTo(...p); }
  k.stroke();
}
function goster() {
  c.drawImage(resim, 0, 0);
  if (alan) {
    c.save(); c.beginPath(); c.rect(alan.x, alan.y, alan.w, alan.h); c.clip();
    for (const s of yeni ? [...cizimler, yeni] : cizimler) ciz(c, s);
    c.restore();
  }
  c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.rect(0, 0, t.width, t.height);
  if (alan) c.rect(alan.x, alan.y, alan.w, alan.h);
  c.fill('evenodd');
  if (alan) { c.strokeStyle = '#fff'; c.lineWidth = oran; c.strokeRect(alan.x, alan.y, alan.w, alan.h); }
  const secildi = !!alan && !(bas && arac === 'sec');
  $('ekranCubuk').hidden = !secildi; $('ipucu').hidden = !!alan;
  if (!secildi) return;
  for (const b of document.querySelectorAll('[data-arac]')) b.classList.toggle('secili', b.dataset.arac === arac);
  for (const b of document.querySelectorAll('[data-renk]')) b.classList.toggle('secili', b.dataset.renk === renk);
  $('geriAl').disabled = !cizimler.length;
  // Çubuk alanın altına, sığmazsa üstüne, o da olmazsa içine konur.
  const k = $('ekranCubuk'), g = k.offsetWidth, y = k.offsetHeight, ust = alan.y / oran, alt = (alan.y + alan.h) / oran;
  k.style.left = Math.max(8, Math.min(innerWidth - g - 8, (alan.x + alan.w / 2) / oran - g / 2)) + 'px';
  k.style.top = (alt + 10 + y <= innerHeight ? alt + 10 : ust - 10 - y >= 0 ? ust - 10 - y : alt - y - 10) + 'px';
}
function aracSec(a) { arac = a; t.style.cursor = 'crosshair'; goster(); }

t.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !resim.width) return;
  t.setPointerCapture(e.pointerId); bas = nokta(e);
  if (arac !== 'sec') yeni = { arac, renk, n: [bas, bas] };
});
t.addEventListener('pointermove', (e) => {
  if (!bas) return;
  const n = nokta(e);
  if (arac === 'sec') alan = dortgen(bas, n); else if (arac === 'kalem') yeni.n.push(n); else yeni.n[1] = n;
  goster();
});
t.addEventListener('pointerup', () => {
  if (!bas) return;
  bas = null;
  if (yeni) { cizimler.push(yeni); yeni = null; } else if (alan && (alan.w < 8 * oran || alan.h < 8 * oran)) alan = null; else if (alan) arac = 'kalem';
  goster();
});
function hepsi() { alan = { x: 0, y: 0, w: t.width, h: t.height }; aracSec('kalem'); }
function bitir(ne) {
  if (!alan) return;
  const s = document.createElement('canvas'); s.width = alan.w; s.height = alan.h;
  const k = s.getContext('2d'); k.translate(-alan.x, -alan.y); k.drawImage(resim, 0, 0);
  for (const x of cizimler) ciz(k, x);
  window.voids.komut('ekranBitir', { ne, veri: s.toDataURL('image/png') });
}
const geriAl = () => { cizimler.pop(); goster(); };
for (const b of document.querySelectorAll('[data-arac]')) b.addEventListener('click', () => aracSec(b.dataset.arac));
for (const b of document.querySelectorAll('[data-renk]')) b.addEventListener('click', () => { renk = b.dataset.renk; if (arac === 'sec') arac = 'kalem'; goster(); });
$('geriAl').addEventListener('click', geriAl);
$('kopyala').addEventListener('click', () => bitir('kopyala'));
$('kaydet').addEventListener('click', () => bitir('kaydet'));
$('vazgec').addEventListener('click', () => k('ekranKapat'));
addEventListener('keydown', (e) => {
  const h = e.key.toLowerCase();
  if (h === 'escape') k('ekranKapat');
  else if (e.ctrlKey && h === 'z') geriAl();
  else if (e.ctrlKey && h === 'c') bitir('kopyala');
  else if (e.ctrlKey && h === 's') { e.preventDefault(); bitir('kaydet'); }
  else if (h === 'enter' && !alan) { e.preventDefault(); hepsi(); }
});
window.voids.dinle('ekran', (veri) => {
  resim.onload = () => { t.width = resim.width; t.height = resim.height; oran = resim.width / innerWidth; aracSec('sec'); };
  resim.src = veri;
});
window.voids.dinle('durum', (d) => temaUygula(d.tema));
k('ekranHazir');
