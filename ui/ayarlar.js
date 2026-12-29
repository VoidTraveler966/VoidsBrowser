// Ayarlar sayfası
const AYARLAR = [
  ['Görünüş', [
    ['renk', 'Renk', '', [['camgobegi', 'Camgöbeği'], ['mor', 'Mor'], ['pembe', 'Pembe'], ['yesil', 'Yeşil'], ['turuncu', 'Turuncu']]],
    ['koyuMod', 'Koyu mod', 'Siteleri lacivert yapar'],
    ['sekmeYeri', 'Sekmelerin yeri', '', [['sol', 'Solda'], ['sag', 'Sağda'], ['ust', 'Üstte']]],
    ['yakinlik', 'Sayfa boyutu', 'Yeni açılan siteler bu boyutta gelir', [[90, '%90'], [100, '%100'], [110, '%110'], [125, '%125']]],
    ['saat', 'Açılış sayfasında saat', ''],
    ['sabitUstte', 'Sabitlenmişlerin simgeleri üstte dursun', 'Kapatırsan sadece raptiyenin içinde görünür'],
  ]],
  ['Gezinme', [
    ['arama', 'Arama motoru', '', [['google', 'Google'], ['duckduckgo', 'DuckDuckGo'], ['bing', 'Bing']]],
    ['acilis', 'Tarayıcı açılınca', '', [['devam', 'Kaldığım yerden'], ['yeni', 'Yeni sekme']]],
    ['uyku', 'Kullanılmayan sekmeler uyusun', 'Bilgisayarı rahatlatır. Sabitlenenler uyumaz', [[5, '5 dk'], [15, '15 dk'], [30, '30 dk'], [60, '1 saat'], [0, 'Hiç']]],
    ['koseVideo', 'Videoyu köşeye al', 'Ses çıkaran videodan başka sekmeye geçince'],
  ]],
  ['Gizlilik', [
    ['engelleyiciAcik', 'Reklam engelleyici', 'Bütün sitelerde'],
  ]],
];
const KISAYOL = [['Ctrl+T', 'Yeni sekme'], ['Ctrl+W', 'Sekmeyi kapat'], ['Ctrl+Shift+T', 'Kapanan sekmeyi aç'], ['Ctrl+Tab', 'Sonraki sekme'], ['Ctrl+1…9', 'O sıradaki sekme'], ['Ctrl+L', 'Adres çubuğu'], ['Ctrl+F', 'Sayfada bul'], ['Ctrl+D', 'Yer imi'], ['Ctrl + / −', 'Büyüt, küçült'], ['F11', 'Tam ekran']];

const el = (ad, sinif, yazi) => { const e = document.createElement(ad); if (sinif) e.className = sinif; if (yazi) e.textContent = yazi; return e; };
function satir(baslik, ne, sag) {
  const s = el('div', 'satir'); const y = el('div'); y.append(el('b', '', baslik)); if (ne) y.append(el('small', '', ne));
  s.append(y, sag); return s;
}
function kontrol([ad, baslik, ne, secenek], deger) {
  const yolla = (v) => k('ayar', { ad, deger: v });
  if (!secenek) {
    const b = el('button', 'anahtar' + (deger ? ' acik' : '')); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', !!deger); b.setAttribute('aria-label', baslik);
    b.addEventListener('click', () => yolla(!deger));
    return satir(baslik, ne, b);
  }
  const g = el('div', 'grup' + (ad === 'renk' ? ' renkler' : '')); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', baslik);
  for (const [v, t] of secenek) {
    const b = el('button', (v === deger ? 'secili' : '') + (ad === 'renk' ? ' r-' + v : ''), ad === 'renk' ? '' : t);
    b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', v === deger); b.title = t; b.setAttribute('aria-label', t);
    b.addEventListener('click', () => yolla(v)); g.append(b);
  }
  return satir(baslik, ne, g);
}
function dugmeli(baslik, ne, yazi, f) { const b = el('button', 'duz', yazi); b.addEventListener('click', f); return satir(baslik, ne, b); }

let ayarImza = '';
function ayarlariCiz(a) {
  const im = JSON.stringify(a);
  if (im === ayarImza) return;
  ayarImza = im;
  const kaydir = $('ayarlar').scrollTop;
  const kutu = (baslik, satirlar) => { const s = el('section'); s.append(el('h2', '', baslik), ...satirlar); return s; };
  const bolumler = AYARLAR.map(([b, l]) => {
    const s = l.map((x) => kontrol(x, a.deger[x[0]]));
    if (b === 'Gizlilik') {
      for (const x of a.istisnalar) s.push(dugmeli(x, 'Reklam engelleyici bu sitede kapalı', 'Geri aç', () => k('istisnaSil', { liste: 'istisnalar', alan: x })));
      for (const x of a.koyuIstisna) s.push(dugmeli(x, 'Koyu mod bu sitede kapalı', 'Geri aç', () => k('istisnaSil', { liste: 'koyuIstisna', alan: x })));
      if (a.izinSayisi) s.push(dugmeli('Site izinleri', `${a.izinSayisi} cevap hatırlanıyor (kamera, bildirim…)`, 'Sıfırla', () => k('izinSil')));
      s.push(dugmeli('Geçmiş', 'Yer imlerin kalır', 'Sil', () => k('temizle', 'gecmis')), dugmeli('Çerezler ve girişler', 'Bütün sitelerden çıkış yapılır', 'Sil', () => k('temizle', 'cerez')));
    }
    return kutu(b, s);
  });
  const kis = el('div', 'kisayollar');
  for (const [t, n] of KISAYOL) { const d = el('div'); d.append(el('kbd', '', t), el('span', '', n)); kis.append(d); }
  $('ayarlar').replaceChildren(el('h1', '', 'Ayarlar'), ...bolumler, kutu('Kısayollar', [kis]), el('p', 'surum', "Void's Browser " + a.surum));
  $('ayarlar').scrollTop = kaydir;
}
