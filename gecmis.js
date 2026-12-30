// Geçmişte arama: Türkçe harflere ve büyük-küçük harfe takılmaz, kelimelerin sırası önemli değildir.
const sade = (y) => String(y || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
function gecmisAra(gecmis, yazi, en = 200) {
  const k = sade(yazi).split(/\s+/).filter(Boolean), s = [];
  for (const g of gecmis) {
    let adres = g.url;
    try { adres = decodeURI(g.url); } catch (e) { /* bozuk adres */ }
    const m = sade(g.baslik + ' ' + adres);
    if (k.every((x) => m.includes(x))) s.push({ url: g.url, baslik: g.baslik, t: g.t });
    if (s.length === en) break;
  }
  return s;
}
module.exports = { gecmisAra, sade };
