# adbDebloat kullanım kılavuzu

[English](MANUAL.md)

## Kullanım

1. **Telefon:** USB hata ayıklamayı açın (adımlar sayfada yazar), telefonu bağlayın ve telefonda bu bilgisayara
   izin verin.
2. **Uygulamalar:** arayın, süzün ya da **Önerilen uygulamaları seç** düğmesini kullanın. Ne yaptığını okumak için
   uygulamaya tıklayın. Sonra **Kaldır** ya da **Devre dışı bırak**'ı seçin, incelemeyi okuyup başlatın.
3. **Geçmiş:** bir şey çalışmaz olursa o işlemde **Geri al**'ı seçin ya da uygulamayı Uygulamalar sayfasında
   **Kaldırılan ve devre dışı** altında bulup tek başına geri yükleyin. Geri al ve Geri yükle
   hemen başlar.

![Telefon sayfası, bağlı bir Redmi 5 Plus ile (simüle telefon)](screenshot-phone-tr.png)

![Geçmiş sayfası: her uygulamanın sonucuyla bir işlem ve Geri al düğmesi](screenshot-history-tr.png)

Bir uygulamanın komutları için ona sağ tıklayın. **Ctrl+K** her komutu ve ayarı bulur, **F1** bütün tuşları gösterir.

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

## Güncelleme

Yeni sürüm durum çubuğunun sağında görünür. Tıklayınca **Ayarlar > Hakkında** yeniliklerle açılır. **Güncellemeyi
indir** dosyayı indirir ve GitHub'ın yayımladığı SHA-256 özetiyle karşılaştırır. **Kapat ve güncelle** programı
kapatır:

- **MSI ile kurulduysa:** Windows izin ister ve yeni sürüm açılır. İzin vermezseniz ya da kurulum başarısız olursa
  eski sürüm yeniden açılır ve bunu söyler.
- **Taşınabilirse:** yeni sürüm eskisinin yerini alır; eskisi yanında `adbDebloat-<sürüm>.exe` adıyla kalır.

Telefon değiştirilirken güncelleme bekler. Güncelleme Windows'ta henüz denenmedi; çalışmazsa dosyayı
[Releases](https://github.com/bugragungoz/adbDebloat/releases) sayfasından elle kurun.

2.0.0 kendini güncelleyemez. `setup.exe` ile kurduysanız önce kaldırın. Ayarlarınız ve geçmişiniz kalır.

## Gizlilik

Hesap yok, telemetri yok. Uygulama internete yalnızca bunlar için çıkar:

- siz isteyince Google'dan platform-tools;
- en fazla haftada bir GitHub'dan topluluk listesi (Ayarlar > Paket listesi'nden kapatılır);
- her açılışta GitHub'dan en yeni sürümün numarası (Ayarlar > Hakkında'dan kapatılır) ve siz isteyince
  güncellemenin kendisi.

Bilgisayarda sakladıkları:

- `%LOCALAPPDATA%\com.bugragungoz.adbdebloat`: geçmiş, topluluk listesi, platform-tools ve pencerenin
  son yeri.
- `%APPDATA%\com.bugragungoz.adbdebloat\settings.json`: ayarlar.

## Yazı tipleri

[Geist](https://vercel.com/font) ve [JetBrains Mono](https://www.jetbrains.com/lp/mono/); ikisi de SIL Open Font License ile. Temaların yazarları
Ayarlar > Hakkında bölümünde yazar.
