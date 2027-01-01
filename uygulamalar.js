// 9 noktalı menüdeki Void's uygulamaları. Liste sitemizdeki liste.json'dan gelir: yeni uygulama için tarayıcı sürümü gerekmez.
// Siteden yalnız klasör adı ve görünen ad alınır; adresi hep burası kurar, yani menü başka bir siteye götüremez.
const { net } = require('electron');
const KOK = 'https://voidtraveler966.github.io/Void_traveler/uygulamalar/';
const SURE = 3600e3;

function ayikla(veri) {
  const l = Array.isArray(veri?.uygulamalar) ? veri.uygulamalar.slice(0, 20) : [];
  const gorulen = new Set();
  return l.filter((x) => x && typeof x.ad === 'string' && x.ad.trim() && /^[a-z0-9-]{1,30}$/.test(x.klasor) && !gorulen.has(x.klasor) && gorulen.add(x.klasor))
    .map((x) => ({ klasor: x.klasor, ad: x.ad.trim().slice(0, 30) }));
}

class Uygulamalar {
  constructor() { this.liste = [{ klasor: 'notlar', ad: "Void's Notes" }]; this.son = 0; }   // internet yoksa bu
  // Liste değiştiyse true döner.
  async getir() {
    if (Date.now() - this.son < SURE) return false;
    this.son = Date.now();
    try {
      const r = await net.fetch(KOK + 'liste.json', { cache: 'no-cache', credentials: 'omit' });
      const yazi = r.ok ? await r.text() : '';
      const l = yazi.length < 20000 ? ayikla(JSON.parse(yazi)) : [];
      if (!l.length || JSON.stringify(l) === JSON.stringify(this.liste)) return false;
      this.liste = l;
      return true;
    } catch (e) { this.son = Date.now() - SURE + 60e3; return false; }   // bir dakika sonra yeniden denenebilir
  }
  siteler() { return Object.fromEntries(this.liste.map((x) => ['u-' + x.klasor, { ad: x.ad, url: KOK + x.klasor + '/', simge: KOK + x.klasor + '/simge.svg' }])); }
}
module.exports = { Uygulamalar, KOK };
