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

<p align="center"><a href="https://github.com/bugragungoz/adbDebloat/releases/latest"><b>İndir</b></a> · <a href="CHANGELOG.md">Değişiklikler</a> · <a href="CONTRIBUTING.md">Katkı</a></p>

![Uygulamalar sayfası: üç uygulama seçili, biri panelde açık (simüle telefon)](docs/images/apps-tr.png)

adbDebloat, Android telefona adb üzerinden bağlanan bir Windows uygulaması. Telefondaki her paketi, ne işe
yaradığını ve kaldırmanın ne kadar güvenli olduğunu gösterir; seçtiklerinizi kaldırır, devre dışı bırakır ya da
geri yükler.

## Özellikler

- **Kolay bağlantı:** USB ile ya da Android 11 ve sonrasında eşleştirme koduyla Wi-Fi üzerinden. Bilgisayarda adb
  yoksa tek düğme Google'ın platform-tools paketini indirir.
- **Her paketin açıklaması:** ad, açıklama ve düzey: Önerilen, İleri, Uzman ya da Güvensiz. Düzeyler
  adbDebloat'ın kendi listesinden ve binlerce paketlik
  [topluluk listesinden](https://github.com/Universal-Debloater-Alliance/universal-android-debloater-next-generation)
  gelir. Paket açıklamaları İngilizcedir.
- **Önce inceleme:** telefona bir şey gönderilmeden önce neyin değişeceğini, neyin neden olduğu gibi kalacağını
  görürsünüz.
- **Korunan paketler:** Android'in çekirdeği, Güvensiz olarak işaretli paketler, kullanılan ana ekran ve klavye
  hiçbir zaman kaldırılmaz ya da devre dışı bırakılmaz. Uzman paketler için uzman modu gerekir.
- **Geçmiş ve geri alma:** her işlem, her uygulamanın sonucuyla birlikte saklanır.
- **Türkçe ve İngilizce**, koyu ve açık tema.

| İşlemden önce inceleme | Geçmiş ve geri alma |
|---|---|
| ![İnceleme: Önerilen olarak işaretli olmayanlar uyarıyla başta](docs/images/review-tr.png) | ![Geçmiş: her uygulamanın sonucu ve Geri al düğmesi](docs/images/history-tr.png) |

## Kurulum

1. [Releases](https://github.com/bugragungoz/adbDebloat/releases/latest) sayfasından **birini** indirin:
   `adbDebloat_<sürüm>_x64-setup.exe` (yönetici izni istemez, önerilen) ya da
   `adbDebloat_<sürüm>_x64_en-US.msi`.
2. Windows 10 ya da 11'de çalıştırın. Kurulum dosyaları imzalı değil. SmartScreen sorarsa **Ek bilgi** >
   **Yine de çalıştır**.

## Kullanım

1. **Telefon:** USB hata ayıklamayı açın (adımlar sayfada yazar), telefonu bağlayın ve telefonda bu bilgisayara
   izin verin.
2. **Uygulamalar:** arayın, süzün ya da **Önerilen uygulamaları seç** düğmesini kullanın. Ne yaptığını okumak için
   uygulamaya tıklayın. Sonra **Kaldır** ya da **Devre dışı bırak**'ı seçin, incelemeyi okuyup başlatın.
3. **Geçmiş:** bir şey çalışmaz olursa o işlemde **Geri al**'ı seçin ya da uygulamayı Uygulamalar sayfasında
   **Kaldırılan ve devre dışı** altında bulup tek başına geri yükleyin.

![Telefon sayfası, bağlı bir Redmi 5 Plus ile (simüle telefon)](docs/images/phone-tr.png)

## Kaldırmak ne yapar

Root olmadan telefonun sistem bölümünden hiçbir şey silinemez. adbDebloat uygulamaları yalnızca ana kullanıcı
(kullanıcı 0) için değiştirir:

| İşlem | Komut | Ne olur |
|---|---|---|
| Kaldır | `pm uninstall -k --user 0 <paket>` | Uygulama sizin için kaldırılır, verisi korunur. |
| Devre dışı bırak | `pm disable-user --user 0 <paket>` | Uygulama kurulu kalır ama hiç çalışmaz, simgesi kaybolur. |
| Geri yükle | `pm install-existing --user 0 <paket>` ya da `pm enable --user 0 <paket>` | Uygulama yeniden kurulur ya da açılır. |

- **Telefonla gelen uygulamalar** her zaman geri yüklenebilir, çünkü APK'ları sistemde kalır. Fabrika ayarlarına
  sıfırlamak da onları geri getirir. Kaldırmak bu APK'nın kapladığı yeri açmaz.
- **Kendi kurduğunuz uygulamalar** geri yüklenemez: Android APK'larını siler. İnceleme ekranı bunlar için uyarır.
  Onları devre dışı bırakın ya da mağazasından yeniden kurun.
- Aralarında Xiaomi'nin de olduğu bazı üreticiler, adb'nin kendi uygulamalarını devre dışı bırakmasına izin vermez.
  Onları kaldırın.
- Android 7 ya da sonrası gerekir. Daha eski sürümler hangi ana ekranın kullanıldığını söyleyemez; adbDebloat bu
  telefonlarda paketleri listeler ama hiçbir şey kaldırmaz.

## Gizlilik

Hesap yok, telemetri yok. Uygulama internete yalnızca Google'dan platform-tools'u (siz isteyince) ve GitHub'dan
topluluk listesini (en fazla haftada bir; Ayarlar'dan kapatılabilir) indirmek için çıkar.

- `%LOCALAPPDATA%\com.bugragungoz.adbdebloat`: geçmiş, topluluk listesi ve platform-tools.
- `%APPDATA%\com.bugragungoz.adbdebloat\settings.json`: ayarlar.

## Geliştirme

```bash
npm ci                 # bağımlılıklar
npm run dev            # uygulama
npm run dev:web        # tarayıcıda arayüz, simüle telefonla
npm run verify         # sürümler, diller, lint, renkler, tipler, birim testleri
cargo test --workspace # Rust çekirdeği ve kabuk
npm run test:ui        # derlenmiş arayüz, Chromium'da
```

Rust çekirdeği (`crates/adb-core`), [Tauri](https://tauri.app) kabuğu (`src-tauri`) ve
[Preact](https://preactjs.com) arayüzü (`src`). Gereksinimler ve kurallar:
[CONTRIBUTING.md](CONTRIBUTING.md) (İngilizce).

## Nasıl yapıldı

İlk sürüm, bir yapay zekâ modelinin (Claude Sonnet) yardımıyla geliştirilen bir PowerShell betiğiydi (commit
`2a74ce1`). Sonra Claude Opus 5.5 ile bu uygulama olarak yeniden yapıldı.

## Teşekkürler

- Topluluk listesini
  [Universal Android Debloater Next Generation](https://github.com/Universal-Debloater-Alliance/universal-android-debloater-next-generation)
  (GPL-3.0) hazırlıyor. Liste çalışma anında indirilir, uygulamanın içinde gelmez. Daha çok seçeneği olan, her
  platformda çalışan bir araç için o projeyi kullanın.
- adb, Google'ın [platform-tools](https://developer.android.com/tools/releases/platform-tools) paketinden gelir;
  Google'ın koşullarıyla indirilir, uygulamanın içinde gelmez.
- Yazı tipleri: [Geist](https://vercel.com/font) ve [JetBrains Mono](https://www.jetbrains.com/lp/mono/) (SIL Open
  Font License). GitHub simgesi: [Primer Octicons](https://github.com/primer/octicons) (MIT).

## Lisans

[MIT](LICENSE)
