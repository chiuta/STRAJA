# STRAJA

[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Romani čhib](README.rmy.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · **Slovenčina** · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый язык](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<p align="center"><img src="docs/logo.svg" width="160" alt="STRAJA"></p>

> **Štít proti agentom umelej inteligencie, ktorí čítajú váš telefón**

_Verzia: 1.0.1 · 2026-11-26_

STRAJA ukazuje, ktoré aplikácie môžu čítať vaše upozornenia, obrazovku, fotografie a SMS správy, varuje vás, keď nová aplikácia získa prístup, a privedie vás na presnú obrazovku nastavení, kde ho môžete odvolať. Funguje offline, bez účtov, bez oprávnenia na internet.

**[Stiahnuť APK (Android)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-android.apk) · [Stiahnuť IPA (iPhone, nepodpísaný)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-ios-unsigned.ipa) · [Zdrojový kód na GitHube](https://github.com/chiuta/STRAJA)**

<p align="center"><img src="docs/media/en-home.webp" width="190"> <img src="docs/media/en-apps.webp" width="190"> <img src="docs/media/en-monitor.webp" width="190"> <img src="docs/media/en-guide.webp" width="190"></p>

## Prečo STRAJA existuje

V novembri 2026 upozornil jeden spravodajský článok, že agenti umelej inteligencie s príslušnými oprávneniami môžu čítať, čo sa zobrazuje na vašom telefóne: správy zo šifrovaných aplikácií, fotografie, upozornenia. Šifrovanie nie je prelomené; obsah sa číta v momente, keď sa zobrazí. STRAJA mení toto varovanie na niečo, čo môžete skontrolovať a podľa čoho môžete konať.

## Štyri prístupové cesty

1. **Upozornenia** — Poslucháč upozornení vidí každú správu v okamihu jej zobrazenia, bez ohľadu na to, ktorá aplikácia ju poslala.
2. **Dostupnosť** — Služba dostupnosti môže čítať celú obrazovku a klikať za vás.
3. **Digitálny asistent** — Predvolený asistent môže dostať text obrazovky alebo snímku obrazovky.
4. **Fotografie a SMS** — Oprávnenia na médiá, úložisko a SMS odhaľujú vašu galériu a vaše textové správy.

## Funkcie

- **Audit prístupov (Android)** — Vypíše aplikácie s prístupom k upozorneniam, službami dostupnosti, rolou asistenta a oprávneniami na médiá/SMS, s rizikovým skóre pre každú aplikáciu aj pre celý telefón.
- **Monitor na pozadí** — Pravidelná kontrola porovná telefón so základným stavom a upozorní vás na každý nový prístup. Nič neopúšťa telefón.
- **Jedno ťuknutie na správnu obrazovku** — Otvorí presnú stránku systémových nastavení na odvolanie prístupu; nikdy nič potichu nemení.
- **Dočasný prístup** — Udeľte prístup na jednu úlohu a dostanete pripomienku, aby ste ho vzali späť po 15 minútach, 1 hodine, 4 hodinách alebo jednom dni.
- **Sprievodca ochranou** — 12-bodový kontrolný zoznam z článku, týždenná pripomienka kontroly, zabezpečenie obrazovky v Signale a správa, ktorú môžete poslať svojim kontaktom.
- **Súkromie už v návrhu** — Bez oprávnenia INTERNET, bez zálohovania, snímky obrazovky samotnej aplikácie sú zablokované, 8 jazykov, svetlá a tmavá téma.

## Rýchly štart

1. Stiahnite si APK (Android) alebo nepodpísaný IPA (iPhone, inštalácia cez AltStore alebo Sideloadly) z najnovšieho vydania.
2. Otvorte STRAJA a ťuknite na Skenovať teraz (Android) alebo otvorte Sprievodcu (iPhone).
3. Otvorte zoznam aplikácií, ťuknite na aplikáciu a podľa tlačidla odvolajte, čo nepotrebuje.
4. Zapnite monitor a týždennú pripomienku.

_Súbor pre iPhone nie je podpísaný vývojárskym certifikátom Apple; nástroje na sideloading ho podpíšu vaším vlastným Apple ID._

## Úprimné obmedzenia

- STRAJA nedokáže agenta zastaviť. Android a iOS nedovoľujú jednej aplikácii odvolať prístup inej; STRAJA ukazuje, varuje a privedie vás na správnu obrazovku.
- Nedokáže zablokovať snímky obrazovky, ktoré robia iné aplikácie. Chránená je iba jej vlastná obrazovka.
- iPhone: iOS skrýva oprávnenia iných aplikácií, takže tu nie je audit, iba sprievodca, ručný register a pripomienky.
- Zoznam známych agentov umelej inteligencie je orientačný. Čokoľvek, čo chýba, označte ručne.

## Zostavenie

Potrebný je Node 24 alebo novší a JDK 21. Spustite npm install, npm test a potom npx cap sync. Pracovný postup GitHub Actions zostaví podpísaný APK a nepodpísaný IPA a pripojí ich ku každému tagu v*.

## Súkromie

Žiadna analytika, žiadne servery, žiadne účty a žiadne oprávnenie INTERNET: aplikácia nemôže nič odoslať von. Všetko, čo zobrazuje, zostáva v telefóne a zálohovanie Androidu je vypnuté.

## Dokumentácia

- [Zoznam zmien](CHANGELOG.md)
- [Zdrojový kód](https://github.com/chiuta/STRAJA)
- [Vydania](https://github.com/chiuta/STRAJA/releases)
- [Web](https://straja.chiuta.ro/)

## Podporte projekt

STRAJA je zadarmo a trade-free. Ak vám pomáha, môžete autorovi kúpiť kávu: <https://buymeacoffee.com/echo.of.the.strings>

## Licencia

MIT © Alexandru‑Ionuț Chiuță (Alexio).
