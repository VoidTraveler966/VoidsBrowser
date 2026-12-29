let imza = '';
window.voids.dinle('durum', (d) => {
  document.body.className = 'renk-' + d.renk;
  temaUygula(d.tema);
  const e = $('ekle');
  e.disabled = !d.url || d.sabitMi;
  e.textContent = d.sabitMi ? 'Bu sayfa sabitlenmiş' : 'Bu sayfayı sabitle';
  const im = JSON.stringify(d.sabitler);
  if (im === imza) return;
  imza = im;
  if (!d.sabitler.length) { const p = document.createElement('p'); p.textContent = 'Henüz sabitlenen yok.'; $('liste').replaceChildren(p); return; }
  $('liste').replaceChildren(...d.sabitler.map((s) => {
    const el = document.createElement('div');
    el.className = 'sekme'; el.tabIndex = 0; el.title = s.url; el.setAttribute('role', 'link');
    el.append(favYap(s.fav, s.baslik), yaziEl(s.baslik), dugme('sil', CARPI, 'Sil', () => k('sabitSil', s.id)));
    el.addEventListener('click', () => k('sabitAc', s.id));
    el.addEventListener('keydown', (o) => { if (o.key === 'Enter' && o.target === el) k('sabitAc', s.id); });
    return el;
  }));
});
$('ekle').addEventListener('click', () => k('sabitle'));
k('hazir');
