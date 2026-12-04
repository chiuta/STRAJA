# STRAJA

[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Romani čhib](README.rmy.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · **Hrvatski** · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый язык](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<p align="center"><img src="docs/logo.svg" width="160" alt="STRAJA"></p>

> **Štit protiv AI agenata koji čitaju vaš telefon**

_Verzija: 1.0.1 · 2026-11-26_

STRAJA pokazuje koje aplikacije mogu čitati vaše obavijesti, zaslon, fotografije i SMS poruke, upozorava vas kada nova aplikacija dobije pristup i vodi vas do točnog zaslona postavki kako biste ga opozvali. Radi izvan mreže, bez računa, bez dozvole za internet.

**[Preuzmi APK (Android)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-android.apk) · [Preuzmi IPA (iPhone, nepotpisan)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-ios-unsigned.ipa) · [Izvorni kod na GitHubu](https://github.com/chiuta/STRAJA)**

<p align="center"><img src="docs/media/en-home.webp" width="190"> <img src="docs/media/en-apps.webp" width="190"> <img src="docs/media/en-monitor.webp" width="190"> <img src="docs/media/en-guide.webp" width="190"></p>

## Zašto STRAJA postoji

U studenom 2026. jedan je novinski članak upozorio da AI agenti s odgovarajućim dozvolama mogu čitati ono što se pojavljuje na vašem telefonu: poruke iz šifriranih aplikacija, fotografije, obavijesti. Šifriranje nije probijeno; sadržaj se čita u trenutku prikaza. STRAJA pretvara to upozorenje u nešto što možete provjeriti i na temelju čega možete djelovati.

## Četiri puta pristupa

1. **Obavijesti** — Slušatelj obavijesti vidi svaku poruku u trenutku prikaza, bez obzira na to koja ju je aplikacija poslala.
2. **Pristupačnost** — Usluga pristupačnosti može čitati cijeli zaslon i dodirivati umjesto vas.
3. **Digitalni asistent** — Zadani asistent može primiti tekst zaslona ili snimku zaslona.
4. **Fotografije i SMS** — Dozvole za medije, pohranu i SMS otkrivaju vašu galeriju i vaše tekstualne poruke.

## Značajke

- **Revizija pristupa (Android)** — Popisuje aplikacije s pristupom obavijestima, uslugama pristupačnosti, ulogom asistenta i dozvolama za medije/SMS, s ocjenom rizika po aplikaciji i za cijeli telefon.
- **Praćenje u pozadini** — Periodična provjera uspoređuje telefon s početnim stanjem i obavještava vas o svakom novom pristupu. Ništa ne napušta telefon.
- **Jedan dodir do pravog zaslona** — Otvara točnu stranicu sistemskih postavki za opoziv pristupa; nikada ništa ne mijenja tiho.
- **Privremeni pristup** — Dajte pristup za jedan zadatak i primite podsjetnik da ga povučete nakon 15 minuta, 1 sata, 4 sata ili jednog dana.
- **Vodič za zaštitu** — Popis od 12 stavki iz članka, tjedni podsjetnik za pregled, sigurnost zaslona u Signalu i poruka koju možete poslati svojim kontaktima.
- **Privatnost po dizajnu** — Bez dozvole INTERNET, bez sigurnosne kopije, snimke zaslona same aplikacije blokirane, 8 jezika, svijetla i tamna tema.

## Brzi početak

1. Preuzmite APK (Android) ili nepotpisani IPA (iPhone, instalacija pomoću AltStorea ili Sideloadlyja) iz najnovijeg izdanja.
2. Otvorite STRAJA i dodirnite Skeniraj sada (Android) ili otvorite Vodič (iPhone).
3. Otvorite popis aplikacija, dodirnite aplikaciju i slijedite gumb kako biste opozvali ono što joj ne treba.
4. Uključite praćenje i tjedni podsjetnik.

_Datoteka za iPhone nije potpisana Appleovim razvojnim certifikatom; alati za sideloading potpisuju je vašim vlastitim Apple ID-om._

## Iskrena ograničenja

- STRAJA ne može zaustaviti agenta. Android i iOS ne dopuštaju jednoj aplikaciji da opozove pristup druge; ona pokazuje, upozorava i vodi vas do pravog zaslona.
- Ne može blokirati snimke zaslona koje prave druge aplikacije. Zaštićen je samo njezin vlastiti zaslon.
- iPhone: iOS skriva dozvole drugih aplikacija, pa nema revizije, samo vodič, ručni registar i podsjetnici.
- Popis poznatih AI agenata je okviran. Sve što nedostaje označite ručno.

## Izgradnja

Potrebni su Node 24 ili noviji i JDK 21. Pokrenite npm install, npm test, zatim npx cap sync. Radni tijek GitHub Actions gradi potpisani APK i nepotpisani IPA te ih prilaže svakoj oznaci v*.

## Privatnost

Bez analitike, bez poslužitelja, bez računa i bez dozvole INTERNET: aplikacija ne može ništa poslati prema van. Sve što prikazuje ostaje na telefonu, a Android sigurnosna kopija je isključena.

## Dokumentacija

- [Popis promjena](CHANGELOG.md)
- [Izvorni kod](https://github.com/chiuta/STRAJA)
- [Izdanja](https://github.com/chiuta/STRAJA/releases)
- [Web-mjesto](https://straja.chiuta.ro/)

## Podržite projekt

STRAJA je besplatna i trade-free. Ako vam pomaže, možete autoru platiti kavu: <https://buymeacoffee.com/echo.of.the.strings>

## Licencija

MIT © Alexandru‑Ionuț Chiuță (Alexio).
