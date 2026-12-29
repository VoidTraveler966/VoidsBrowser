# Void's Browser

Lacivert, sade ve reklam engelleyicili Windows tarayıcısı. [English below](#english)

![Ekran görüntüsü](docs/ekran.png)

## İndir

**[Son sürümü indir](https://github.com/VoidTraveler966/voidsbrowser/releases/latest)** (Windows 10 ve 11, 64 bit)

1. `VoidsBrowser-Kur-….exe` dosyasını indir, çift tıkla.
2. Windows "bilgisayarınızı korudu" derse **Ek bilgi → Yine de çalıştır** de. Uygulama imzalı olmadığı için çıkar.

Yeni sürümü eskisinin üstüne kurabilirsin, ayarların silinmez.

## Neler var?

- **Reklam engelleyici:** Türkçe siteler için ek listesi var. Kalkan simgesine basınca o sitede kapanır.
- **Koyu mod:** Siteler lacivert olur. Ay simgesiyle site site kapatılır.
- **Sekmeler solda, sağda ya da üstte:** Yerini sen seçersin.
- **Sabitlenmişler:** Sabitlediğin sekme kapansa da sağ üstte durur, kaldığı yerden açılır.
- **Köşede video:** Başka sekmeye geçince video küçük pencerede sürer.
- **Uyuyan sekmeler:** Kullanmadığın sekmeler belleği boşaltır.

## Bilinmesi gerekenler

- Arama sonuçları Google'dan gelir, yalnızca renkleri değiştirilir. Bu proje Google'a bağlı değildir.
- Hesap girişi, Chrome eklentileri ve Netflix gibi korumalı videolar henüz yok.
- Kendiliğinden güncellenmez, yeni sürümü buradan indirmen gerekir.

## Derleme

```
npm ci
node motor-uret.js varlik/motor.bin
npm start
```

Windows kurulum dosyası (Linux'ta, `nsis` paketi gerekir):

```
npx electron-builder --win dir --config electron-builder.json
makensis kur.nsi
```

Yeni sürüm için `package.json` içindeki `version` değerini artırıp `main` dalına göndermek yeter. Kurulum dosyasını GitHub Actions yapar ve Releases'e koyar.

## Kullanılanlar

- [Electron](https://www.electronjs.org/) (MIT)
- [Ghostery Adblocker](https://github.com/ghostery/adblocker) (MPL-2.0)
- Reklam listeleri: [EasyList](https://easylist.to/), [uBlock Origin](https://github.com/uBlockOrigin/uAssets), [AdGuard Türkçe](https://github.com/AdguardTeam/FiltersRegistry). Listeler kendi lisanslarına tabidir.

Kodun lisansı: [MIT](LICENSE)

## English

A simple navy-themed Windows browser with a built-in ad blocker, dark mode for every site, vertical tabs, pinned sites and corner video. The interface is in Turkish. Get the installer from [Releases](https://github.com/VoidTraveler966/voidsbrowser/releases/latest). It is unsigned, so Windows SmartScreen may warn you: choose **More info → Run anyway**. Search results come from Google; this project is not affiliated with Google.
