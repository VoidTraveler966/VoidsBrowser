// Adres çubuğuna yazılanı adrese ya da Google aramasına çevirir.
function adreseCevir(yazi) {
  const y = String(yazi || '').trim();
  if (!y) return null;
  if (/^https?:\/\//i.test(y)) { try { return new URL(y).href; } catch (e) { return ara(y); } }
  const yerel = /^(localhost|\d{1,3}(\.\d{1,3}){3}|\[[0-9a-f:]+\])(:\d+)?([/?#].*)?$/i;
  const alan = /^[^\s/?#@:]+\.[a-zçğıöşü]{2,}(:\d+)?([/?#]\S*)?$/i;
  if (yerel.test(y)) { try { return new URL('http://' + y).href; } catch (e) { return ara(y); } }
  if (alan.test(y)) { try { return new URL('https://' + y).href; } catch (e) { return ara(y); } }
  return ara(y);
}
const { MOTOR } = require('./ayarlar');
let motor = 'google';
function motorSec(m) { motor = m; }
function ara(y) { return MOTOR[motor] + encodeURIComponent(y); }
function alanAdi(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
}
module.exports = { adreseCevir, alanAdi, ara, motorSec };
