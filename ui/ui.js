const HOPARLOR = '<svg viewBox="0 0 16 16"><path d="M3 6v4h2.500L9 13V3L5.500 6zM11.500 6a3 3 0 0 1 0 4"/></svg>';
const SESSIZ = '<svg viewBox="0 0 16 16"><path d="M3 6v4h2.500L9 13V3L5.500 6zM11.500 6.500l3 3M14.500 6.500l-3 3"/></svg>';
let d = { sekmeler: [], url: '' };
let duzenleniyor = false;   // adres çubuğuna yazılırken üstüne yazma
let oncekiAktif = 0;
let suruklenen = 0;

// Sekmeler sadece değişince yeniden çizilir (tıklama kaybolmasın, titremesin).
const cizilmis = new Map();
function sekmeleriCiz() {
  const kutu = $('sekmeler');
  const kalan = new Set(d.sekmeler.map((s) => s.id));
  for (const [id, c] of cizilmis) if (!kalan.has(id)) { c.el.remove(); cizilmis.delete(id); }
  d.sekmeler.forEach((s, i) => {
    const imza = JSON.stringify([s, s.id === d.aktifId]);
    let c = cizilmis.get(s.id);
    if (!c) {
      const el = document.createElement('div');
      el.setAttribute('role', 'tab'); el.draggable = true;
      el.addEventListener('mousedown', (e) => { if (e.button === 0 && !e.target.closest('button')) k('sec', s.id); if (e.button === 1) e.preventDefault(); });
      el.addEventListener('auxclick', (e) => { if (e.button === 1) k('kapat', s.id); });
      el.addEventListener('contextmenu', () => k('sekmeMenu', s.id));
      el.addEventListener('dragstart', () => { suruklenen = s.id; });
      el.addEventListener('dragover', (e) => e.preventDefault());
      el.addEventListener('drop', () => { if (suruklenen && suruklenen !== s.id) k('tasi', { id: suruklenen, yer: d.sekmeler.findIndex((x) => x.id === s.id) }); suruklenen = 0; });
      c = { el }; cizilmis.set(s.id, c);
    }
    if (c.imza !== imza) {
      c.imza = imza;
      c.el.className = 'sekme' + (s.id === d.aktifId ? ' aktif' : '') + (s.uyuyor ? ' uyuyor' : '');
      c.el.setAttribute('aria-selected', s.id === d.aktifId);
      c.el.title = s.baslik + (s.uyuyor ? ' (uyuyor)' : '');
      const don = document.createElement('span'); don.className = 'fav don';
      const p = [s.yukleniyor ? don : favYap(s.fav, s.baslik), yaziEl(s.baslik)];
      if (s.ses || s.sessiz) p.push(dugme('ses', s.sessiz ? SESSIZ : HOPARLOR, s.sessiz ? 'Sesi aç' : 'Sustur', () => k('sustur', s.id)));
      p.push(dugme('kapat', CARPI, 'Sekmeyi kapat', () => k('kapat', s.id)));
      c.el.replaceChildren(...p);
    }
    if (kutu.children[i] !== c.el) kutu.insertBefore(c.el, kutu.children[i] || null);
  });
}

// Sağ üstte hep duran sabitlenmiş site simgeleri
let sabitImza = '';
function sabitleriCiz() {
  const im = JSON.stringify(d.sabitler);
  if (im === sabitImza) return;
  sabitImza = im;
  $('sabitler').replaceChildren(...d.sabitler.slice(0, 6).map((s) => {
    const b = dugme('sabit' + (s.acik ? ' acik' : ''), '', s.baslik, () => k('sabitAc', s.id));
    b.append(favYap(s.fav, s.baslik));
    b.addEventListener('contextmenu', () => k('sabitMenu', s.id));
    return b;
  }));
}

// Sağ üstte GitHub profil resmi; girilmediyse kişi simgesi. İkisi de Ayarlar'ı açar.
let profilImza = '';
function profiliCiz() {
  const im = JSON.stringify(d.hesap), b = $('profil');
  if (im === profilImza) return;
  profilImza = im;
  b.hidden = !d.hesap;
  if (!d.hesap) return;
  const { ad } = d.hesap;
  b.title = ad ? 'Hesabın: ' + ad : 'GitHub ile giriş'; b.setAttribute('aria-label', b.title);
  if (ad) b.replaceChildren(favYap(`https://github.com/${encodeURIComponent(ad)}.png?size=64`, ad));
  else b.innerHTML = '<svg viewBox="0 0 16 16"><circle cx="8" cy="5.500" r="2.700"/><path d="M2.800 13.500c.6-2.800 2.600-4 5.200-4s4.600 1.200 5.200 4"/></svg>';
}

let kareImza = '';
function kareleriCiz() {
  const im = JSON.stringify(d.yerImleri);
  if (im === kareImza) return;
  kareImza = im;
  if (!d.yerImleri.length) { const p = document.createElement('p'); p.textContent = 'Bir sitede ☆ simgesine bas, burada görünsün.'; $('kareler').replaceChildren(p); return; }
  $('kareler').replaceChildren(...d.yerImleri.map((y) => {
    const e = document.createElement('div');
    e.className = 'kare'; e.tabIndex = 0; e.title = y.url; e.setAttribute('role', 'link');
    e.append(favYap(y.fav, y.baslik), yaziEl(y.baslik), dugme('sil', CARPI, 'Yer iminden çıkar', () => k('yerImiSil', y.url)));
    e.addEventListener('click', () => k('git', y.url));
    e.addEventListener('keydown', (o) => { if (o.key === 'Enter' && o.target === e) k('git', y.url); });
    return e;
  }));
}

const HATALAR = {
  '-105': ['Site bulunamadı', 'Adresi yanlış yazmış olabilirsin ya da site kapanmış.'],
  '-106': ['İnternet yok', 'Wi-Fi ya da kablo bağlantını kontrol et.'],
  '-102': ['Site cevap vermiyor', 'Site bağlantıyı kabul etmedi, biraz sonra tekrar dene.'],
  '-118': ['Site cevap vermiyor', 'Çok uzun sürdü, biraz sonra tekrar dene.'],
  0: ['Sayfa çöktü', 'Tekrar açmayı dene.'],
};
function hatayiCiz(h) {
  const [baslik, ne] = HATALAR[h.kod] || (h.kod <= -200 && h.kod > -300
    ? ['Bu site güvenli değil', 'Sitenin güvenlik belgesi geçersiz, bu yüzden açılmadı. Bilgilerin çalınabilirdi.']
    : ['Sayfa açılamadı', 'Biraz sonra tekrar dene.']);
  document.querySelector('#hata h1').textContent = baslik;
  $('hataNe').textContent = ne;
  $('hataKod').textContent = h.aciklama || '';
}

window.voids.dinle('durum', (yeni) => {
  d = yeni;
  temaUygula(d.tema);
  if (d.aktifId !== oncekiAktif) { duzenleniyor = false; oncekiAktif = d.aktifId; $('araYazi').value = ''; }
  sekmeleriCiz();
  sabitleriCiz();
  profiliCiz();
  if (!duzenleniyor) $('adres').value = d.arama || d.url;
  $('aramaEtiketi').hidden = !d.arama;
  $('geri').disabled = !d.geri; $('ileri').disabled = !d.ileri; $('yenile').disabled = !d.url;
  $('yenile').classList.toggle('yukleniyor', d.yukleniyor);
  $('yenile').title = d.yukleniyor ? 'Durdur' : 'Yenile (F5)';
  $('guvensiz').hidden = !d.url.startsWith('http://');
  $('yildiz').hidden = !d.url;
  $('yildiz').classList.toggle('dolu', d.yerImli);
  $('yildiz').title = d.yerImli ? 'Yer iminden çıkar (Ctrl+D)' : 'Yer imine ekle (Ctrl+D)';
  const kapali = !d.engelAcik || (!!d.url && !d.siteAcik);
  $('kalkan').classList.toggle('kapali', kapali);
  $('kalkan').disabled = d.engelAcik && !d.url;
  const ipucu = !d.engelAcik ? 'Reklam engelleyici kapalı. Açmak için bas' : !d.url ? 'Reklam engelleyici açık' : kapali ? `${d.alan} için kapalı. Açmak için bas` : `${d.engellenen} reklam engellendi. ${d.alan} için kapatmak istersen bas`;
  $('kalkan').title = ipucu; $('kalkan').setAttribute('aria-label', ipucu);
  $('sayi').textContent = kapali || !d.engellenen ? '' : d.engellenen > 999 ? '999+' : d.engellenen;
  $('koyu').classList.toggle('acik', d.koyuMod);
  $('koyu').title = d.koyuMod ? 'Koyu mod açık. Kapatmak için bas' : 'Koyu mod kapalı. Açmak için bas'; $('koyu').setAttribute('aria-label', $('koyu').title);
  $('kose').hidden = !d.sesVar;
  $('ekranDugme').disabled = !d.url || !!d.hata;
  $('guncelle').hidden = d.guncelleme.durum !== 'hazir';
  $('guncelle').title = `Yeni sürüm ${d.guncelleme.surum} hazır. Basınca tarayıcı kapanıp yeniden açılır. Basmazsan tarayıcıyı kapatınca kurulur`;
  document.body.className = 'yer-' + d.yer + (d.yanDar && d.yer !== 'ust' ? ' dar' : '');
  $('daralt').title = d.yanDar ? 'Sekmeleri genişlet' : 'Sekmeleri daralt'; $('daralt').setAttribute('aria-label', $('daralt').title);
  const i = d.indirme;
  $('indirme').hidden = !i;
  if (i) { $('indirme').textContent = i.durum === 'iniyor' ? `↓ %${i.yuzde} ${i.ad}` : i.durum === 'bitti' ? `✓ ${i.ad}` : `İnmedi: ${i.ad}`; $('indirme').title = 'İndirilenler (Ctrl+J)'; }
  $('bul').hidden = !d.bulAcik;
  $('hata').hidden = !d.hata;
  if (d.hata) hatayiCiz(d.hata);
  const ayarda = !d.url && !!d.ayar;
  $('ayarlar').hidden = !ayarda;
  if (ayarda) ayarlariCiz(d.ayar);
  document.body.classList.add('renk-' + d.renk);
  $('sabitler').hidden = !d.sabitUstte;
  $('saat').hidden = !d.saat; $('gezegen').hidden = d.saat;
  gecmisGoster(!d.url && d.gecmiste, d.gecmisSayi);
  $('sekmeAra').hidden = d.sekmeler.length < 6;
  $('baslangic').hidden = !!d.url || ayarda || d.gecmiste;
  if (!d.url) { kareleriCiz(); $('toplam').textContent = d.toplam ? `Bugüne kadar ${d.toplam.toLocaleString('tr')} reklam ve takipçi engellendi` : ''; }
});

// Adres çubuğu ve arama kutusu
async function tamamlat(el, e) {
  if (e.inputType !== 'insertText' || el.selectionStart !== el.value.length) return;
  const y = el.value;
  const t = await window.voids.tamamla(y);
  if (!t || el.value !== y) return;
  const on = (y.match(/^(https?:\/\/)?(www\.)?/i) || [''])[0].length;
  el.value = y + t.slice(y.length - on);
  el.setSelectionRange(y.length, el.value.length);
}
const adres = $('adres');
adres.addEventListener('focus', () => adres.select());
adres.addEventListener('mouseup', (e) => { if (!adres.dataset.secildi) { adres.dataset.secildi = 1; if (adres.selectionStart === adres.selectionEnd) { adres.select(); e.preventDefault(); } } });
adres.addEventListener('blur', () => { delete adres.dataset.secildi; duzenleniyor = false; adres.value = d.arama || d.url; });
adres.addEventListener('input', (e) => { duzenleniyor = true; tamamlat(adres, e); });
adres.addEventListener('keydown', (e) => { if (e.key === 'Escape') { duzenleniyor = false; adres.value = d.arama || d.url; adres.select(); k('sayfayaDon'); } });
$('cubuk').addEventListener('submit', (e) => { e.preventDefault(); const y = adres.value; duzenleniyor = false; if (y.trim()) { k('git', y); adres.blur(); } });
$('araYazi').addEventListener('input', (e) => tamamlat($('araYazi'), e));
$('araForm').addEventListener('submit', (e) => { e.preventDefault(); k('git', $('araYazi').value); });
window.voids.dinle('adres-odak', () => setTimeout(() => (d.url || d.ayar || d.gecmiste ? adres : $('araYazi')).focus(), 40));

// Düğmeler
for (const [id, ad] of [['yeni', 'yeniSekme'], ['geri', 'geri'], ['ileri', 'ileri'], ['yildiz', 'yerImi'], ['kalkan', 'kalkan'], ['koyu', 'koyu'], ['kose', 'kose'], ['daralt', 'yanDar'], ['raptiye', 'sabitListe'], ['ekranDugme', 'ekran'], ['guncelle', 'guncelleSimdi'], ['mailDugme', 'mail'], ['siteler', 'siteler'], ['profil', 'ayarlar'], ['ayarDugme', 'ayarlar'], ['indirme', 'indirilenler'], ['sekmeAra', 'sekmeAra'], ['menu', 'menu'], ['tekrar', 'yenile'], ['bulKapat', 'bulKapat']]) $(id).addEventListener('click', () => k(ad));
$('yenile').addEventListener('click', () => k(d.yukleniyor ? 'dur' : 'yenile'));

// Sayfada bul
const bulYazi = $('bulYazi');
window.voids.dinle('bul-odak', () => setTimeout(() => { bulYazi.focus(); bulYazi.select(); if (bulYazi.value) k('bulYaz', { yazi: bulYazi.value }); }, 40));
window.voids.dinle('bulunan', (r) => { $('bulSayi').textContent = r.toplam ? `${r.sira}/${r.toplam}` : 'Yok'; });
bulYazi.addEventListener('input', () => { $('bulSayi').textContent = ''; k('bulYaz', { yazi: bulYazi.value }); });
$('bul').addEventListener('submit', (e) => { e.preventDefault(); k('bulYaz', { yazi: bulYazi.value, devam: true }); });
$('bulOnceki').addEventListener('click', () => k('bulYaz', { yazi: bulYazi.value, ileri: false, devam: true }));

const saatYaz = () => { $('saat').textContent = new Date().toLocaleTimeString('tr', { hour: '2-digit', minute: '2-digit' }); };
saatYaz(); setInterval(saatYaz, 5000);

k('hazir');
