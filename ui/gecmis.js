// Geçmiş sayfası: gün gün liste ve arama
const gunAdi = (t) => {
  const g = new Date(t), b = new Date(), gun = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), f = Math.round((gun(b) - gun(g)) / 864e5);
  return f === 0 ? 'Bugün' : f === 1 ? 'Dün' : g.toLocaleDateString('tr', { day: 'numeric', month: 'long', weekday: 'long', ...(g.getFullYear() !== b.getFullYear() && { year: 'numeric' }) });
};
let gecmisSira = 0, gecmisAcik = false;
async function gecmisiCiz() {
  const n = ++gecmisSira, yazi = $('gecmisYazi').value;
  const l = await window.voids.gecmis(yazi);
  if (n !== gecmisSira) return;   // bu arada yeni bir şey yazıldı
  $('gecmisHepsi').hidden = !l.length && !yazi.trim();
  if (!l.length) { $('gecmisListe').replaceChildren(el('p', 'bos', yazi.trim() ? 'Bulunamadı. Daha kısa bir kelime dene.' : 'Geçmiş boş.')); return; }
  const gunler = new Map();
  for (const g of l) { const a = gunAdi(g.t); if (!gunler.has(a)) gunler.set(a, []); gunler.get(a).push(g); }
  $('gecmisListe').replaceChildren(...[...gunler].map(([ad, gs]) => {
    const s = el('section'); s.append(el('h2', '', ad), ...gs.map((g) => {
      const r = el('div', 'gec'); r.tabIndex = 0; r.title = g.url; r.setAttribute('role', 'link');
      let alan = ''; try { alan = new URL(g.url).hostname.replace(/^www\./, ''); } catch (e) { /* bozuk kayıt */ }
      r.append(el('time', '', new Date(g.t).toLocaleTimeString('tr', { hour: '2-digit', minute: '2-digit' })), harfli(alan), yaziEl(g.baslik || g.url), el('small', '', alan), dugme('sil', CARPI, 'Geçmişten sil', () => { k('gecmisSil', g.url); r.remove(); }));
      r.addEventListener('click', () => k('git', g.url));
      r.addEventListener('auxclick', (e) => { if (e.button === 1) k('arkadaAc', g.url); });
      r.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === r) k('git', g.url); });
      return r;
    }));
    return s;
  }));
}
function gecmisGoster(acik, sayi) {
  const yeni = acik && !gecmisAcik;
  $('gecmis').hidden = !acik;
  if (yeni) $('gecmisYazi').value = '';
  if (yeni || (acik && gecmisGoster.sayi !== sayi)) gecmisiCiz();
  if (yeni) setTimeout(() => $('gecmisYazi').focus(), 50);
  gecmisAcik = acik; gecmisGoster.sayi = sayi;
}
$('gecmisYazi').addEventListener('input', gecmisiCiz);
$('gecmisHepsi').addEventListener('click', () => k('temizle', 'gecmis'));
