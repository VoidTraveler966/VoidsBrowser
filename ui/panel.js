let tur = '', son = null, secili = 0, inenImza = '';
const boy = (b) => (b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB').replace('.', ',');
const KLASOR = '<svg viewBox="0 0 16 16"><path d="M2 12.500v-9h4l1.500 2H14v7z"/></svg>';
const DUR = '<svg viewBox="0 0 16 16"><path d="M5.500 3.500v9M10.500 3.500v9"/></svg>', SUR = '<svg viewBox="0 0 16 16"><path d="M5 3v10l7-5z"/></svg>';
const div = (sinif, ...ic) => { const e = document.createElement('div'); e.className = sinif; e.append(...ic); return e; };
const bos = (t) => { const p = document.createElement('p'); p.textContent = t; return p; };

function inenleriCiz(l) {
  const im = JSON.stringify(l);
  if (im === inenImza) return;
  inenImza = im;
  $('listeSil').disabled = !l.some((x) => x.durum !== 'iniyor');
  if (!l.length) return $('inenler').replaceChildren(bos('Henüz bir şey indirmedin.'));
  $('inenler').replaceChildren(...l.map((x) => {
    const iniyor = x.durum === 'iniyor', bitti = x.durum === 'bitti';
    const ne = document.createElement('small');
    ne.textContent = iniyor ? (x.durdu ? 'Durdu' : x.boyut ? '%' + x.yuzde : 'İniyor') + ' · ' + boy(x.inen) + (x.boyut ? ' / ' + boy(x.boyut) : '')
      : bitti ? (x.boyut ? boy(x.boyut) : 'Kaydedildi') : { iptal: 'İptal edildi', silinmis: 'Dosya artık yok' }[x.durum] || 'İnmedi';
    const orta = div('orta', yaziEl(x.ad), ne);
    if (iniyor) { const c = document.createElement('progress'); c.max = 100; if (x.boyut) c.value = x.yuzde; orta.append(c); }
    const e = div('inen' + (bitti ? ' acilir' : ''), orta);
    if (bitti) {
      e.tabIndex = 0; e.title = 'Aç: ' + x.ad; e.setAttribute('role', 'button');
      e.addEventListener('click', () => k('inenAc', x.id));
      e.addEventListener('keydown', (o) => { if (o.key === 'Enter' && o.target === e) k('inenAc', x.id); });
      e.append(dugme('', KLASOR, 'Klasörde göster', () => k('inenGoster', x.id)));
    }
    if (iniyor) e.append(dugme('', x.durdu ? SUR : DUR, x.durdu ? 'Sürdür' : 'Duraklat', () => k('inenDuraklat', x.id)), dugme('', CARPI, 'İptal et', () => k('inenIptal', x.id)));
    else e.append(dugme('', CARPI, 'Listeden çıkar', () => k('inenCikar', x.id)));
    return e;
  }));
}

const sade = (y) => String(y || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
let bulunan = [];
function sekmeleriCiz() {
  const kel = sade($('sekmeYazi').value).split(/\s+/).filter(Boolean);
  bulunan = son.acikSekmeler.filter((s) => { const m = sade(s.baslik + ' ' + s.url); return kel.every((x) => m.includes(x)); });
  secili = Math.max(0, Math.min(secili, bulunan.length - 1));
  $('sonuclar').replaceChildren(...(bulunan.length ? bulunan.map((s, i) => {
    const alan = document.createElement('small'); alan.textContent = s.alan + (s.gizli ? ' · sabitlenmiş' : '');
    const e = div('sekme' + (i === secili ? ' aktif' : ''), favYap(s.fav, s.baslik), yaziEl(s.baslik), alan);
    e.setAttribute('role', 'option'); e.setAttribute('aria-selected', i === secili);
    e.addEventListener('click', () => k('sekmeyeGec', s.id));
    return e;
  }) : [bos('Böyle bir sekme yok.')]));
  const a = $('sonuclar').children[secili]; if (a) a.scrollIntoView({ block: 'nearest' });
}
$('sekmeYazi').addEventListener('input', () => { secili = 0; sekmeleriCiz(); });
$('sekmeYazi').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (bulunan.length) secili = (secili + (e.key === 'ArrowDown' ? 1 : -1) + bulunan.length) % bulunan.length; sekmeleriCiz(); }
  if (e.key === 'Enter' && bulunan[secili]) k('sekmeyeGec', bulunan[secili].id);
});

function koduCiz({ kod, alan }) {
  const c = $('kod'), x = c.getContext('2d');
  c.hidden = !kod;
  $('kodNe').textContent = kod ? `Telefonunun kamerasını buraya tut, ${alan} telefonda açılsın.` : 'Bu adres karekoda sığmayacak kadar uzun.';
  if (!kod) return;
  const n = kod.length + 8, b = Math.max(4, Math.floor(1040 / n));   // çevrede 4 karelik beyaz boşluk şart
  c.width = c.height = n * b;
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
  kod.forEach((s, y) => [...s].forEach((v, i) => { if (v === '1') x.fillRect((i + 4) * b, (y + 4) * b, b, b); }));
}

const SIMGE = {
  voidTraveler: 'M11.600 8a3.600 3.600 0 1 1-7.200 0 3.600 3.600 0 0 1 7.200 0zM4.700 9.500C2.500 10.900 1.200 12.200 1.600 12.800c.6.9 4-.6 7.600-3.200s6-5.500 5.300-6.400c-.4-.6-2 0-4.100 1.200',
  mcbot: 'M3 5.500h10v7H3zM8 5.500V3M6 8.500v1M10 8.500v1',
  coloredBlocks: 'M8 2l5.500 3v6L8 14l-5.500-3V5zM2.500 5 8 8l5.500-3M8 8v6',
  horseStats: 'M3 13V9M6.300 13V5M9.700 13V7.500M13 13V3',
};
function siteleriCiz(l) {
  $('siteListe').replaceChildren(...l.map((s) => { const b = dugme('', SIMGE[s.id] ? `<svg viewBox="0 0 16 16"><path d="${SIMGE[s.id]}"/></svg>` : '', s.ad, () => k('site', s.id)); if (!SIMGE[s.id]) b.append(favYap(s.simge, s.ad)); b.append(yaziEl(s.ad)); return b; }));
}

window.voids.dinle('durum', (d) => {
  document.body.className = 'renk-' + d.renk; temaUygula(d.tema);
  if (d.indirilenler) inenleriCiz(d.indirilenler);
  if (d.acikSekmeler) { son = d; if (tur === 'ara') sekmeleriCiz(); }
});
window.voids.dinle('panel', (p) => {
  tur = p.tur;
  for (const t of ['indir', 'ara', 'qr', 'site']) $('p-' + t).hidden = t !== tur;
  if (tur === 'ara') { secili = 0; $('sekmeYazi').value = ''; $('sonuclar').replaceChildren(); $('sekmeYazi').focus(); }
  if (tur === 'site') siteleriCiz(p.veri);
  if (tur === 'qr') koduCiz(p.veri);
});
$('klasorAc').addEventListener('click', () => k('indirmeKlasoru'));
$('listeSil').addEventListener('click', () => k('inenTemizle'));
k('hazir');
