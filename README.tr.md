> [!WARNING]
> **Henüz gerçek bir telefonda test edilmedi.** 2. sürüm, simüle edilmiş bir telefonla çalışan otomatik testlerden geçti; CI, Google'ın gerçek adb'sini Windows'ta indirip çalıştırıyor. Önce Önerilen olarak işaretli birkaç uygulamayla başlayın, telefonu deneyin, sonra devam edin. Bir şey çalışmazsa issue açın.

<p align="center">
  <img src="docs/design/icon.svg" width="96" alt="adbDebloat logosu: koyu karede eksi işaretli yeşil bir telefon çizgisi">
</p>

<h1 align="center">adbDebloat</h1>
<p align="center"><b>Android telefonunuzla gelen uygulamaları kaldırın</b> - root gerekmez, her değişiklikten önce inceleme vardır, geri dönüş yolu açıktır.</p>

<p align="center">
  <a href="README.md">English</a> |
  <b>Türkçe</b>
</p>

<p align="center"><a href="https://github.com/bugragungoz/adbDebloat/releases/latest"><b>İndir</b></a> · <a href="docs/MANUAL.tr.md">Kullanım kılavuzu</a> · <a href="CHANGELOG.md">Değişiklikler</a></p>

![Uygulamalar sayfası: üç uygulama seçili, biri panelde açık (simüle telefon)](docs/screenshot-apps-tr.png)

adbDebloat, Android telefona adb üzerinden bağlanan bir Windows uygulaması. Telefondaki her paketi, ne işe
yaradığını ve kaldırmanın ne kadar güvenli olduğunu gösterir; seçtiklerinizi kaldırır, devre dışı bırakır ya da
geri yükler.

## Özellikler

- **Bağlantı:** USB ile ya da Android 11 ve sonrasında eşleştirme koduyla Wi-Fi üzerinden. Bilgisayarda adb yoksa
  tek düğme Google'ın platform-tools paketini indirir.
- **Her paketin açıklaması:** ad, açıklama ve düzey: Önerilen, İleri, Uzman ya da Güvensiz. Açıklamalar
  İngilizcedir.
- **Önce inceleme:** neyin değişeceğini, neyin neden kalacağını görmeden hiçbir şey kaldırılmaz ya da devre dışı
  bırakılmaz.
- **Korunan paketler:** Android'in çekirdeği, Güvensiz olarak işaretli paketler, kullanılan ana ekran ve klavye
  hiçbir zaman kaldırılmaz ya da devre dışı bırakılmaz. Uzman paketler için uzman modu gerekir.
- **Geri alma:** Ctrl+Z son işlemi geri alır; Geçmiş her işlemi, her uygulamanın sonucuyla saklar. Kendi
  kurduğunuz uygulamalar geri yüklenemez; inceleme bunlar için uyarır.
- **Güncelleme:** yeni sürüm durum çubuğunda görünür, siz isteyince indirilir ve kurulur.
- **Görünüm:** 33 tema, yüzde 90 ile 150 arasında arayüz boyutu, Türkçe ve İngilizce.

![Üç uygulama seçilip incelemeden sonra kaldırılıyor, ardından Geri al ile geri geliyor (simüle telefon)](docs/demo-remove-undo-tr.gif)

| İşlemden önce inceleme | Temalar ve arayüz boyutu |
|---|---|
| ![İnceleme: Önerilen olarak işaretli olmayan uygulama uyarıyla başta](docs/screenshot-review-tr.png) | ![Ayarlar, Görünüm: küçük pencereler halinde temalar ve arayüz boyutu](docs/screenshot-settings-tr.png) |

## Kurulum

1. [Releases](https://github.com/bugragungoz/adbDebloat/releases/latest) sayfasından **birini** indirin:
   `adbDebloat-<sürüm>-x64.msi` (programı kurar, yönetici izni ister) ya da
   `adbDebloat-<sürüm>.exe` (taşınabilir, her klasörden çalışır).
2. Windows 10 ya da 11'de çalıştırın. Dosyalar imzalı değil. SmartScreen sorarsa **Ek bilgi** >
   **Yine de çalıştır**.

## Nasıl yapıldı

İlk sürüm, bir yapay zekâ modelinin (Claude Sonnet) yardımıyla geliştirilen bir PowerShell betiğiydi (commit
`2a74ce1`). Sonra Claude Opus 5.5 ile bu uygulama olarak yeniden yapıldı. Kod, [Tauri](https://tauri.app) ile Rust
ve [Preact](https://preactjs.com) ile TypeScript.

- Binlerce paketlik topluluk listesi
  [Universal Android Debloater Next Generation](https://github.com/Universal-Debloater-Alliance/universal-android-debloater-next-generation)
  projesinin işidir (GPL-3.0). Çalışma anında indirilir, uygulamanın içinde gelmez. Daha çok seçeneği olan, her
  platformda çalışan bir araç için o projeyi kullanın.
- adb, Google'ın [platform-tools](https://developer.android.com/tools/releases/platform-tools) paketinden gelir;
  Google'ın koşullarıyla indirilir, uygulamanın içinde gelmez.
- Yazı tipleri: [Geist](https://vercel.com/font) ve [JetBrains Mono](https://www.jetbrains.com/lp/mono/) (SIL Open
  Font License). Temaların yazarları Ayarlar > Hakkında bölümünde yazar.

## Lisans

[MIT](LICENSE)
