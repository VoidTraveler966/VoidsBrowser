// Köşede video: oynayan en büyük videoyu her şeyin üstünde duran küçük pencereye alır.
const AL = (sesliSart) => `(async () => {
  if (document.pictureInPictureElement) return true;
  const v = [...document.querySelectorAll('video')]
    .filter((x) => x.readyState > 1 && x.videoWidth && (!${sesliSart} || (!x.paused && !x.muted && x.volume > 0)))
    .sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0];
  if (!v) return false;
  try { v.disablePictureInPicture = false; await v.requestPictureInPicture(); return true; } catch (e) { return false; }
})()`;
const BIRAK = `document.pictureInPictureElement && document.exitPictureInPicture().catch(() => {}); 0`;

const cerceveler = (wc) => wc.mainFrame.framesInSubtree;
async function koseyeAl(wc, sesliSart = true) {
  for (const f of cerceveler(wc)) {
    try { if (await f.executeJavaScript(AL(sesliSart), true)) return true; } catch (e) { /* sıradaki çerçeve */ }
  }
  return false;
}
function geriAl(wc) { for (const f of cerceveler(wc)) f.executeJavaScript(BIRAK, true).catch(() => {}); }
async function kosedeMi(wc) {
  for (const f of cerceveler(wc)) { try { if (await f.executeJavaScript('!!document.pictureInPictureElement')) return true; } catch (e) { /* */ } }
  return false;
}
module.exports = { koseyeAl, geriAl, kosedeMi };
