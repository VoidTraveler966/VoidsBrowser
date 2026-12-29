// Ayarların listesi: izin verilen değerler ve değişince yapılacak iş.
const EVET = [true, false];
const SECENEK = {
  tarz: Object.keys(require('./ton').TARZ),
  renk: ['camgobegi', 'mor', 'pembe', 'yesil', 'turuncu'],
  arama: ['google', 'duckduckgo', 'bing'],
  sekmeYeri: ['sol', 'sag', 'ust'],
  acilis: ['devam', 'yeni'],
  uyku: [5, 15, 30, 60, 0],
  yakinlik: [90, 100, 110, 125],
  saat: EVET, sabitUstte: EVET, koyuMod: EVET, engelleyiciAcik: EVET, koseVideo: EVET, yanDar: EVET,
};
const MOTOR = {
  google: 'https://www.google.com/search?q=',
  duckduckgo: 'https://duckduckgo.com/?q=',
  bing: 'https://www.bing.com/search?q=',
};
const gecerli = (ad, deger) => Object.hasOwn(SECENEK, ad) && SECENEK[ad].includes(deger);
module.exports = { SECENEK, MOTOR, gecerli };
