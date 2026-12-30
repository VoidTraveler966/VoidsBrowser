// GitHub ile giriş (kodla onay) ve eşitleme. Ayarlar, tarz ve sabitlenmişler kullanıcının
// kendi hesabındaki gizli bir gist'te durur. Geçmiş, şifre ve çerez hiçbir yere gitmez.
const { app, net, safeStorage } = require('electron');
const fs = require('fs');
const path = require('path');
const ayarlar = require('./ayarlar');

const KIMLIK = process.env.VOIDS_GITHUB_KIMLIK ?? 'Ov23lidQs9akDxKWEmtV';   // OAuth uygulamasının Client ID'si (gizli değildir). Boşken giriş görünmez.
const DENEME = process.env.VOIDS_GITHUB_ADRESI;   // sadece testlerde
const GIRIS = DENEME || 'https://github.com', API = DENEME || 'https://api.github.com';
const ONAY = 'https://github.com/login/device';
const DOSYA = 'voids-browser.json';
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

class CikisGerek extends Error {}

// Buluttan gelen bilgiye güvenilmez: yalnız bilinen ayarlar ve düzgün adresler alınır.
function suz(v) {
  const ayar = {}, sabitler = [];
  if (v && typeof v.ayar === 'object' && v.ayar) for (const ad of Object.keys(ayarlar.SECENEK)) if (ayarlar.gecerli(ad, v.ayar[ad])) ayar[ad] = v.ayar[ad];
  for (const s of Array.isArray(v && v.sabitler) ? v.sabitler.slice(0, 100) : []) {
    if (!s || !/^https?:\/\//i.test(s.url) || sabitler.some((x) => x.url === s.url)) continue;
    sabitler.push({ url: String(s.url).slice(0, 4000), baslik: String(s.baslik || s.url).slice(0, 200), fav: /^https?:\/\//i.test(s.fav) ? String(s.fav).slice(0, 4000) : '' });
  }
  return { ayar, sabitler };
}

class Giris {
  // arac: { depo, yenile, uygula({ayar, sabitler}) }
  constructor(arac) {
    this.a = arac;
    this.acik = !!KIMLIK;
    this.dosya = path.join(app.getPath('userData'), 'giris.bin');
    this.d = { durum: 'yok', ad: '', kod: '', son: 0, hata: '' };   // yok | kod | girildi
    this.deneme = 0;
    this.anahtar = '';
  }
  yaz(d) { Object.assign(this.d, d); this.a.yenile(); }
  get kayit() { return this.a.depo.v.esit; }   // { gist, ozet }

  basla() {
    if (!this.acik) return;
    try {
      const s = JSON.parse(safeStorage.decryptString(fs.readFileSync(this.dosya)));
      this.anahtar = s.anahtar; this.yaz({ durum: 'girildi', ad: s.ad });
      this.esitle();
    } catch (e) { /* giriş yapılmamış */ }
    setInterval(() => { if (this.degisti() || Date.now() - this.d.son > 600000) this.esitle(); }, 30000);
  }
  async form(yol, veri) {
    const r = await net.fetch(GIRIS + yol, { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(veri).toString() });
    return r.json();
  }
  async api(yol, secenek = {}) {
    const r = await net.fetch(API + yol, { cache: 'no-store', ...secenek, headers: { accept: 'application/vnd.github+json', authorization: 'Bearer ' + this.anahtar, 'x-github-api-version': '2022-11-28', ...(secenek.body && { 'content-type': 'application/json' }) } });
    if (r.status === 401) throw new CikisGerek('giriş geçersiz');
    if (r.status === 404 && secenek.yoksa !== undefined) return secenek.yoksa;
    if (!r.ok) throw new Error('GitHub ' + r.status);
    return r.json();
  }

  async gir() {
    if (!this.acik || this.d.durum !== 'yok') return;
    const n = ++this.deneme;
    const gecerli = () => n === this.deneme;
    try {
      const c = await this.form('/login/device/code', { client_id: KIMLIK, scope: 'gist' });
      if (!gecerli()) return;
      if (!c.device_code) throw new Error(c.error || 'kod alınamadı');
      this.yaz({ durum: 'kod', kod: String(c.user_code), hata: '' });
      let ara = (c.interval || 5) * 1000;
      const bitis = Date.now() + (c.expires_in || 900) * 1000;
      while (Date.now() < bitis) {
        await bekle(ara);
        if (!gecerli()) return;
        const t = await this.form('/login/oauth/access_token', { client_id: KIMLIK, device_code: c.device_code, grant_type: 'urn:ietf:params:oauth:grant-type:device_code' }).catch(() => ({ error: 'authorization_pending' }));   // internet gidip gelmiş olabilir
        if (!gecerli()) return;
        if (t.access_token) return await this.girildi(t.access_token, gecerli);
        if (t.error === 'slow_down') ara += 5000;
        else if (t.error === 'access_denied') return this.yaz({ durum: 'yok', kod: '', hata: 'GitHub\'da onaylanmadı.' });
        else if (t.error !== 'authorization_pending') throw new Error(t.error);
      }
      this.yaz({ durum: 'yok', kod: '', hata: 'Kodun süresi doldu, yeniden dene.' });
    } catch (e) {
      console.warn('Giriş:', e.message);
      if (gecerli()) { this.anahtar = ''; this.yaz({ durum: 'yok', kod: '', hata: 'Giriş yapılamadı, biraz sonra yeniden dene.' }); }
    }
  }
  async girildi(anahtar, gecerli) {
    this.anahtar = anahtar;
    const { login } = await this.api('/user');
    if (!gecerli()) return;
    // Anahtar Windows'un kendi şifrelemesiyle saklanır; şifrelenemiyorsa diske yazılmaz.
    if (safeStorage.isEncryptionAvailable()) fs.writeFileSync(this.dosya, safeStorage.encryptString(JSON.stringify({ anahtar, ad: login })));
    this.a.depo.v.esit = null;
    this.yaz({ durum: 'girildi', ad: String(login), kod: '', hata: '' });
    await this.esitle();
  }
  vazgec() { if (this.d.durum !== 'kod') return; this.deneme++; this.yaz({ durum: 'yok', kod: '', hata: '' }); }
  cik(hata = '') {
    this.deneme++;
    this.anahtar = '';
    fs.rmSync(this.dosya, { force: true });
    this.a.depo.v.esit = null; this.a.depo.kaydet();
    this.yaz({ durum: 'yok', ad: '', kod: '', son: 0, hata });
  }

  // ---- eşitleme ----
  simdiki() { const v = this.a.depo.v; return suz({ ayar: v, sabitler: v.sabitler }); }
  degisti() { return !!this.kayit && JSON.stringify(this.simdiki()) !== this.kayit.ozet; }
  async esitle() {
    if (this.d.durum !== 'girildi' || this.suruyor) return;
    this.suruyor = true;
    const n = this.deneme, gecerli = () => n === this.deneme;
    try {
      let g = this.kayit && await this.api('/gists/' + encodeURIComponent(this.kayit.gist), { yoksa: null });
      if (!g) {
        const l = await this.api('/gists?per_page=100');
        const b = l.find((x) => x.files && x.files[DOSYA]);
        if (b) g = await this.api('/gists/' + b.id);
      }
      if (!gecerli()) return;
      const ilk = !this.kayit, burada = this.simdiki(), dosya = g && g.files && g.files[DOSYA];
      let bulut = null;
      try { if (dosya) bulut = suz(JSON.parse(dosya.content)); } catch (e) { /* bozuk dosya: buradakiyle yenilenir */ }
      const buradaDegisti = !ilk && this.degisti(), bulutDegisti = !!bulut && (ilk || JSON.stringify(bulut) !== this.kayit.ozet);
      let son = burada;
      if (bulut && (ilk || (bulutDegisti && buradaDegisti))) {
        // İki taraf da dolu: hiçbir sabitlenmiş kaybolmasın. İlk girişte ayarlar buluttan, sonra buradan gelir.
        const url = new Set(bulut.sabitler.map((x) => x.url));
        son = { ayar: ilk ? { ...burada.ayar, ...bulut.ayar } : burada.ayar, sabitler: [...bulut.sabitler, ...burada.sabitler.filter((x) => !url.has(x.url))].slice(0, 100) };
      } else if (bulutDegisti) son = { ayar: { ...burada.ayar, ...bulut.ayar }, sabitler: bulut.sabitler };
      son = suz(son);
      const ozet = JSON.stringify(son);
      if (ozet !== JSON.stringify(burada)) this.a.uygula(son);
      if (!bulut || JSON.stringify(bulut) !== ozet) {
        const body = JSON.stringify({ description: "Void's Browser ayarları", files: { [DOSYA]: { content: JSON.stringify(son, null, 1) } }, ...(!g && { public: false }) });
        g = await this.api(g ? '/gists/' + g.id : '/gists', { method: g ? 'PATCH' : 'POST', body });
      }
      if (!gecerli()) return;
      this.a.depo.v.esit = { gist: g.id, ozet }; this.a.depo.kaydet();
      this.yaz({ son: Date.now(), hata: '' });
    } catch (e) {
      console.warn('Eşitleme:', e.message);
      if (!gecerli()) return;
      if (e instanceof CikisGerek) this.cik('GitHub girişin sona ermiş, yeniden giriş yap.');
      else this.yaz({ hata: 'Eşitlenemedi, birazdan yeniden denenecek.' });
    } finally { this.suruyor = false; }
  }
}
module.exports = { Giris, suz, ONAY };
