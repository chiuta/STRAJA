# STRAJA

[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Romani čhib](README.rmy.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · **Polski** · [Հայերեն](README.hy.md) · [Русиньскый язык](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<p align="center"><img src="docs/logo.svg" width="160" alt="STRAJA"></p>

> **Tarcza przed agentami AI, którzy czytają Twój telefon**

_Wersja: 1.0.1 · 2026-11-26_

STRAJA pokazuje, które aplikacje mogą czytać Twoje powiadomienia, ekran, zdjęcia i SMS-y, ostrzega, gdy nowa aplikacja uzyskuje dostęp, i prowadzi Cię do dokładnego ekranu ustawień, aby go cofnąć. Działa offline, bez kont, bez uprawnienia do internetu.

**[Pobierz APK (Android)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-android.apk) · [Pobierz IPA (iPhone, niepodpisany)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-ios-unsigned.ipa) · [Kod źródłowy na GitHubie](https://github.com/chiuta/STRAJA)**

<p align="center"><img src="docs/media/en-home.webp" width="190"> <img src="docs/media/en-apps.webp" width="190"> <img src="docs/media/en-monitor.webp" width="190"> <img src="docs/media/en-guide.webp" width="190"></p>

## Dlaczego powstała STRAJA

W listopadzie 2026 roku pewien artykuł prasowy ostrzegł, że agenci AI z odpowiednimi uprawnieniami mogą czytać to, co pojawia się na Twoim telefonie: wiadomości z szyfrowanych aplikacji, zdjęcia, powiadomienia. Szyfrowanie nie zostało złamane; treść jest odczytywana w chwili wyświetlenia. STRAJA zamienia to ostrzeżenie w coś, co możesz sprawdzić i na podstawie czego możesz działać.

## Cztery drogi dostępu

1. **Powiadomienia** — Nasłuchiwacz powiadomień widzi każdą wiadomość w chwili jej wyświetlenia, niezależnie od tego, która aplikacja ją wysłała.
2. **Ułatwienia dostępu** — Usługa ułatwień dostępu może czytać cały ekran i stukać za Ciebie.
3. **Asystent cyfrowy** — Domyślny asystent może otrzymać tekst ekranu lub zrzut ekranu.
4. **Zdjęcia i SMS-y** — Uprawnienia do multimediów, pamięci i SMS-ów odsłaniają Twoją galerię i Twoje wiadomości tekstowe.

## Funkcje

- **Audyt dostępu (Android)** — Wyświetla aplikacje z dostępem do powiadomień, usługami ułatwień dostępu, rolą asystenta i uprawnieniami do multimediów/SMS-ów, z oceną ryzyka dla każdej aplikacji i dla całego telefonu.
- **Monitor w tle** — Okresowa kontrola porównuje telefon ze stanem bazowym i powiadamia Cię o każdym nowym dostępie. Nic nie opuszcza telefonu.
- **Jedno stuknięcie do właściwego ekranu** — Otwiera dokładną stronę ustawień systemowych, aby cofnąć dostęp; nigdy niczego nie zmienia po cichu.
- **Dostęp tymczasowy** — Nadaj dostęp na czas jednego zadania i otrzymaj przypomnienie, aby go cofnąć po 15 minutach, 1 godzinie, 4 godzinach lub jednym dniu.
- **Przewodnik ochrony** — 12-punktowa lista kontrolna z artykułu, cotygodniowe przypomnienie o przeglądzie, zabezpieczenie ekranu w Signalu i wiadomość do wysłania Twoim kontaktom.
- **Prywatność w projekcie** — Bez uprawnienia INTERNET, bez kopii zapasowej, zrzuty ekranu samej aplikacji zablokowane, 8 języków, jasny i ciemny motyw.

## Szybki start

1. Pobierz APK (Android) lub niepodpisany IPA (iPhone, instalacja przez AltStore lub Sideloadly) z najnowszego wydania.
2. Otwórz STRAJA i stuknij Skanuj teraz (Android) lub otwórz Przewodnik (iPhone).
3. Otwórz listę aplikacji, stuknij aplikację i skorzystaj z przycisku, aby cofnąć to, czego nie potrzebuje.
4. Włącz monitor i cotygodniowe przypomnienie.

_Plik na iPhone'a nie jest podpisany certyfikatem deweloperskim Apple; narzędzia do sideloadingu podpisują go Twoim własnym Apple ID._

## Szczere ograniczenia

- STRAJA nie może zatrzymać agenta. Android i iOS nie pozwalają jednej aplikacji cofnąć dostępu innej; STRAJA pokazuje, ostrzega i prowadzi Cię do właściwego ekranu.
- Nie może blokować zrzutów ekranu wykonywanych przez inne aplikacje. Chroniony jest tylko jej własny ekran.
- iPhone: iOS ukrywa uprawnienia innych aplikacji, więc nie ma audytu, tylko przewodnik, ręczny rejestr i przypomnienia.
- Lista znanych agentów AI jest orientacyjna. Wszystko, czego brakuje, oznacz ręcznie.

## Budowanie

Potrzebny jest Node 24 lub nowszy oraz JDK 21. Uruchom npm install, npm test, a następnie npx cap sync. Przepływ pracy GitHub Actions buduje podpisany APK i niepodpisany IPA oraz dołącza je do każdego tagu v*.

## Prywatność

Bez analityki, bez serwerów, bez kont i bez uprawnienia INTERNET: aplikacja nie może niczego wysłać na zewnątrz. Wszystko, co pokazuje, pozostaje na telefonie, a kopia zapasowa Androida jest wyłączona.

## Dokumentacja

- [Lista zmian](CHANGELOG.md)
- [Kod źródłowy](https://github.com/chiuta/STRAJA)
- [Wydania](https://github.com/chiuta/STRAJA/releases)
- [Strona](https://straja.chiuta.ro/)

## Wesprzyj projekt

STRAJA jest darmowa i trade-free. Jeśli Ci pomaga, możesz postawić autorowi kawę: <https://buymeacoffee.com/echo.of.the.strings>

## Licencja

MIT © Alexandru‑Ionuț Chiuță (Alexio).
