const { contextBridge, ipcRenderer } = require('electron');
const KANAL = ['durum', 'adres-odak', 'bul-odak', 'bulunan', 'ekran'];
contextBridge.exposeInMainWorld('voids', {
  komut: (ad, veri) => ipcRenderer.send('komut', ad, veri),
  tamamla: (yazi) => ipcRenderer.invoke('tamamla', yazi),
  dinle: (kanal, f) => { if (KANAL.includes(kanal)) ipcRenderer.on(kanal, (e, v) => f(v)); },
});
