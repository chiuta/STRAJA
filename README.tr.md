# STRAJA

[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Romani čhib](README.rmy.md) · **Türkçe** · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый язык](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<p align="center"><img src="docs/logo.svg" width="160" alt="STRAJA"></p>

> **Telefonunuzu okuyan yapay zekâ ajanlarına karşı bir kalkan**

_Sürüm: 1.0.1 · 2026-11-26_

STRAJA, hangi uygulamaların bildirimlerinizi, ekranınızı, fotoğraflarınızı ve SMS'lerinizi okuyabildiğini gösterir, yeni bir uygulama erişim kazandığında sizi uyarır ve erişimi geri almanız için sizi doğrudan ilgili ayarlar ekranına götürür. Çevrimdışı çalışır, hesap gerektirmez, internet izni yoktur.

**[APK indir (Android)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-android.apk) · [IPA indir (iPhone, imzasız)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-ios-unsigned.ipa) · [GitHub'da kaynak kod](https://github.com/chiuta/STRAJA)**

<p align="center"><img src="docs/media/en-home.webp" width="190"> <img src="docs/media/en-apps.webp" width="190"> <img src="docs/media/en-monitor.webp" width="190"> <img src="docs/media/en-guide.webp" width="190"></p>

## STRAJA neden var

Kasım 2026'da bir haber, doğru izinlere sahip yapay zekâ ajanlarının telefonunuzda görünen her şeyi okuyabileceği konusunda uyardı: şifreli uygulamalardan gelen mesajlar, fotoğraflar, bildirimler. Şifreleme kırılmış değildir; içerik gösterildiği anda okunur. STRAJA bu uyarıyı kontrol edebileceğiniz ve harekete geçebileceğiniz bir şeye dönüştürür.

## Dört erişim yolu

1. **Bildirimler** — Bir bildirim dinleyicisi, hangi uygulama gönderirse göndersin, her mesajı görüntülendiği anda görür.
2. **Erişilebilirlik** — Bir erişilebilirlik hizmeti tüm ekranı okuyabilir ve sizin yerinize dokunabilir.
3. **Dijital asistan** — Varsayılan asistan ekran metnini veya bir ekran görüntüsünü alabilir.
4. **Fotoğraflar ve SMS** — Medya, depolama ve SMS izinleri galerinizi ve kısa mesajlarınızı açığa çıkarır.

## Özellikler

- **Erişim denetimi (Android)** — Bildirim erişimi, erişilebilirlik hizmetleri, asistan rolü ve medya/SMS izinleri olan uygulamaları, her uygulama ve tüm telefon için bir risk puanıyla listeler.
- **Arka plan izleyicisi** — Periyodik bir kontrol telefonu bir başlangıç durumuyla karşılaştırır ve her yeni erişimi size bildirir. Hiçbir şey telefondan çıkmaz.
- **Doğru ekrana tek dokunuş** — Bir erişimi geri almak için tam ilgili sistem ayarları sayfasını açar; hiçbir şeyi sessizce değiştirmez.
- **Geçici erişim** — Bir görev için erişim verin ve 15 dakika, 1 saat, 4 saat veya bir gün sonra geri almanız için hatırlatma alın.
- **Koruma rehberi** — Makaleden 12 maddelik bir kontrol listesi, haftalık inceleme hatırlatıcısı, Signal ekran güvenliği ve kişilerinize gönderebileceğiniz bir mesaj.
- **Tasarım gereği gizli** — INTERNET izni yok, yedekleme yok, uygulamanın kendi ekran görüntüleri engelli, 8 dil, açık ve koyu temalar.

## Hızlı başlangıç

1. En son sürümden APK'yı (Android) veya imzasız IPA'yı (iPhone, AltStore veya Sideloadly ile kurun) indirin.
2. STRAJA'yı açın ve Şimdi tara'ya (Android) dokunun veya Rehber'i açın (iPhone).
3. Uygulama listesini açın, bir uygulamaya dokunun ve ihtiyacı olmayan erişimi geri almak için düğmeyi izleyin.
4. İzleyiciyi ve haftalık hatırlatıcıyı açın.

_iPhone dosyası bir Apple geliştirici sertifikasıyla imzalanmamıştır; yan yükleme araçları onu kendi Apple Kimliğinizle imzalar._

## Dürüst sınırlar

- STRAJA bir ajanı durduramaz. Android ve iOS bir uygulamanın başka bir uygulamanın erişimini geri almasına izin vermez; STRAJA gösterir, uyarır ve sizi doğru ekrana götürür.
- Diğer uygulamaların aldığı ekran görüntülerini engelleyemez. Yalnızca kendi ekranı korunur.
- iPhone: iOS diğer uygulamaların izinlerini gizler, bu nedenle denetim yoktur; yalnızca rehber, elle tutulan bir kayıt ve hatırlatıcılar vardır.
- Bilinen yapay zekâ ajanları listesi yaklaşıktır. Eksik olanları elle işaretleyin.

## Derleme

Node 24 veya daha yenisi ile JDK 21 gerekir. npm install, npm test, ardından npx cap sync çalıştırın. GitHub Actions iş akışı imzalı APK'yı ve imzasız IPA'yı derler ve her v* etiketine ekler.

## Gizlilik

Analitik yok, sunucu yok, hesap yok ve INTERNET izni yok: uygulama dışarıya hiçbir şey gönderemez. Gösterdiği her şey telefonda kalır ve Android yedeklemesi devre dışıdır.

## Belgeler

- [Değişiklik günlüğü](CHANGELOG.md)
- [Kaynak kod](https://github.com/chiuta/STRAJA)
- [Sürümler](https://github.com/chiuta/STRAJA/releases)
- [Site](https://straja.chiuta.ro/)

## Projeyi destekleyin

STRAJA ücretsizdir ve trade-free'dir. Size yardımcı olduysa yazara bir kahve ısmarlayabilirsiniz: <https://buymeacoffee.com/echo.of.the.strings>

## Lisans

MIT © Alexandru‑Ionuț Chiuță (Alexio).
