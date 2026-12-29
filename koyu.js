// Koyu mod: Chromium'un kendi "otomatik karartma" özelliğini sekme sekme açar.
// Zaten koyu teması olan siteler kendi temasını kullanır.
const { arananYazi } = require('./aramasayfasi');
const { youtubeMu } = require('./youtuberenk');

async function uygula(wc, acik, url) {
  if (wc.isDestroyed()) return;
  // Arama sayfasını aramasayfasi.js boyar, iki kez karartılmaz.
  // YouTube'un kendi koyu teması var; onu youtuberenk.js boyar, Chromium karıştırmaz.
  const koyu = acik && !arananYazi(url);
  if (!koyu && !wc.debugger.isAttached()) return;
  try {
    if (!wc.debugger.isAttached()) wc.debugger.attach('1.3');
    await Promise.all([
      wc.debugger.sendCommand('Emulation.setAutoDarkModeOverride', koyu ? { enabled: !youtubeMu(url) } : {}),
      wc.debugger.sendCommand('Emulation.setEmulatedMedia', { features: koyu ? [{ name: 'prefers-color-scheme', value: 'dark' }] : [] }),
    ]);
  } catch (e) { /* sekme kapanmış olabilir */ }
}
module.exports = { uygula };
