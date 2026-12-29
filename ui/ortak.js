// İki arayüz sayfasının ortak yardımcıları.
const $ = (id) => document.getElementById(id);
const k = (ad, veri) => window.voids.komut(ad, veri);
const temaUygula = (tema) => { for (const [a, r] of Object.entries(tema)) document.documentElement.style.setProperty('--' + a, r); };
const CARPI = '<svg viewBox="0 0 16 16"><path d="m4 4 8 8M12 4l-8 8"/></svg>';

function dugme(sinif, icerik, etiket, f) {
  const b = document.createElement('button');
  b.className = sinif; b.innerHTML = icerik; b.title = etiket; b.setAttribute('aria-label', etiket); b.type = 'button';
  b.addEventListener('click', (e) => { e.stopPropagation(); f(); });
  return b;
}
function harfli(ad) { const s = document.createElement('span'); s.className = 'fav'; s.textContent = (ad || '?').trim().charAt(0).toLocaleUpperCase('tr'); s.classList.add('h' + ([...(ad || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % 5)); return s; }
function favYap(fav, ad) {
  if (!fav) return harfli(ad);
  const i = document.createElement('img');
  i.className = 'fav'; i.alt = ''; i.draggable = false; i.src = fav;
  i.addEventListener('error', () => i.replaceWith(harfli(ad)), { once: true });
  return i;
}
function yaziEl(t) { const s = document.createElement('span'); s.className = 'ad'; s.textContent = t; return s; }
