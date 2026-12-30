# Void's Browser

Lacivert, sade ve reklam engelleyicili Windows tarayıcısı. [English below](#english)

![Ekran görüntüsü](docs/ekran.png)

## İndir

**[Son sürümü indir](https://github.com/VoidTraveler966/voidsbrowser/releases/latest)** (Windows 10 ve 11, 64 bit)

1. `VoidsBrowser-Kur-….exe` dosyasını indir, çift tıkla.
2. Windows "bilgisayarınızı korudu" derse **Ek bilgi → Yine de çalıştır** de. Uygulama imzalı olmadığı için çıkar.

0.5'ten sonra tarayıcı kendini günceller: yeni sürümü arkada indirir, kapatınca kurar.

## Neler var?

- **Reklam engelleyici:** Türkçe siteler için ek listesi var. Kalkan simgesine basınca o sitede kapanır.
- **Tarzlar:** Gece, Siyah, Mor, Orman, Bordo, Okyanus. Tarayıcı da siteler de aynı renge geçer.
- **Ekran görüntüsü:** Alan seç, üstüne çiz, kaydet ya da kopyala (Ctrl+Shift+S).
- **İndirilenler:** Yüzdesini gör, duraklat, tek tıkla aç (Ctrl+J).
- **Aramalar:** Geçmişte (Ctrl+H) ve açık sekmelerde (Ctrl+Shift+A) ara. Seçtiğin yazıyı sağ tıkla Türkçeye çevir.
- **Telefona gönder:** Sayfanın karekodunu telefonunla okut.
- **Koyu mod:** Siteler seçtiğin tarzın rengine döner. Ay simgesiyle site site kapatılır.
- **Sekmeler solda, sağda ya da üstte:** Yerini sen seçersin.
- **Sabitlenmişler:** Sabitlediğin sekme kapansa da sağ üstte durur, kaldığı yerden açılır.
- **Köşede video:** Başka sekmeye geçince video küçük pencerede sürer.
- **GitHub ile giriş (isteğe bağlı):** Ayarların, tarzın ve sabitlediklerin bilgisayarların arasında eşitlenir. Bunlar kendi GitHub hesabındaki gizli bir gist'te durur; geçmişin, şifrelerin ve çerezlerin gönderilmez.
- **Uyuyan sekmeler:** Kullanmadığın sekmeler belleği boşaltır.

## Bilinmesi gerekenler

- Arama sonuçları Google'dan gelir, yalnızca renkleri değiştirilir. Bu proje Google'a bağlı değildir.
- Chrome eklentileri ve Netflix gibi korumalı videolar henüz yok.
- Açılınca ve 4 saatte bir yeni sürüm var mı diye GitHub'a bakar.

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

Yeni sürüm için `package.json` içindeki `version` değerini artırıp `main` dalına göndermek yeter. GitHub Actions kurulum dosyasını yapar, Windows'ta dener ve Releases'e koyar.

## Kullanılanlar

- [Electron](https://www.electronjs.org/) (MIT)
- [Ghostery Adblocker](https://github.com/ghostery/adblocker) (MPL-2.0)
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT)
- Reklam listeleri: [EasyList](https://easylist.to/), [uBlock Origin](https://github.com/uBlockOrigin/uAssets), [AdGuard Türkçe](https://github.com/AdguardTeam/FiltersRegistry). Listeler kendi lisanslarına tabidir.

Kodun lisansı: [MIT](LICENSE)

## English

A simple navy-themed Windows browser with a built-in ad blocker, dark mode for every site, six color themes, a screenshot tool, automatic updates, vertical tabs, pinned sites and corner video. The interface is in Turkish. Get the installer from [Releases](https://github.com/VoidTraveler966/voidsbrowser/releases/latest). It is unsigned, so Windows SmartScreen may warn you: choose **More info → Run anyway**. Search results come from Google; this project is not affiliated with Google.
