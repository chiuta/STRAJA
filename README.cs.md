# STRAJA

[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Romani čhib](README.rmy.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · **Čeština** · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый язык](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<p align="center"><img src="docs/logo.svg" width="160" alt="STRAJA"></p>

> **Štít proti agentům umělé inteligence, kteří čtou váš telefon**

_Verze: 1.0.1 · 2026-11-26_

STRAJA ukazuje, které aplikace mohou číst vaše oznámení, obrazovku, fotografie a SMS, varuje vás, když nová aplikace získá přístup, a zavede vás na přesnou obrazovku nastavení, kde ho můžete odvolat. Funguje offline, bez účtů, bez oprávnění k internetu.

**[Stáhnout APK (Android)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-android.apk) · [Stáhnout IPA (iPhone, nepodepsaný)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-ios-unsigned.ipa) · [Zdrojový kód na GitHubu](https://github.com/chiuta/STRAJA)**

<p align="center"><img src="docs/media/en-home.webp" width="190"> <img src="docs/media/en-apps.webp" width="190"> <img src="docs/media/en-monitor.webp" width="190"> <img src="docs/media/en-guide.webp" width="190"></p>

## Proč STRAJA existuje

V listopadu 2026 upozornil jeden zpravodajský článek, že agenti umělé inteligence s odpovídajícími oprávněními mohou číst, co se zobrazuje na vašem telefonu: zprávy ze šifrovaných aplikací, fotografie, oznámení. Šifrování není prolomeno; obsah se čte ve chvíli, kdy se zobrazí. STRAJA mění toto varování v něco, co můžete zkontrolovat a podle čeho můžete jednat.

## Čtyři přístupové cesty

1. **Oznámení** — Posluchač oznámení vidí každou zprávu v okamžiku jejího zobrazení, bez ohledu na to, která aplikace ji poslala.
2. **Přístupnost** — Služba přístupnosti může číst celou obrazovku a klepat za vás.
3. **Digitální asistent** — Výchozí asistent může dostat text obrazovky nebo snímek obrazovky.
4. **Fotografie a SMS** — Oprávnění k médiím, úložišti a SMS odhalují vaši galerii a vaše textové zprávy.

## Funkce

- **Audit přístupů (Android)** — Vypíše aplikace s přístupem k oznámením, službami přístupnosti, rolí asistenta a oprávněními k médiím/SMS, s rizikovým skóre pro každou aplikaci i pro celý telefon.
- **Monitor na pozadí** — Pravidelná kontrola porovná telefon se základním stavem a upozorní vás na každý nový přístup. Nic neopouští telefon.
- **Jedno klepnutí na správnou obrazovku** — Otevře přesnou stránku systémových nastavení pro odvolání přístupu; nikdy nic potichu nemění.
- **Dočasný přístup** — Udělte přístup pro jeden úkol a dostanete připomenutí, abyste ho vzali zpět po 15 minutách, 1 hodině, 4 hodinách nebo jednom dni.
- **Průvodce ochranou** — 12bodový kontrolní seznam z článku, týdenní připomenutí kontroly, zabezpečení obrazovky v Signalu a zpráva, kterou můžete poslat svým kontaktům.
- **Soukromí již v návrhu** — Bez oprávnění INTERNET, bez zálohování, snímky obrazovky samotné aplikace jsou zablokovány, 8 jazyků, světlý a tmavý motiv.

## Rychlý start

1. Stáhněte si APK (Android) nebo nepodepsaný IPA (iPhone, instalace přes AltStore nebo Sideloadly) z nejnovějšího vydání.
2. Otevřete STRAJA a klepněte na Skenovat nyní (Android) nebo otevřete Průvodce (iPhone).
3. Otevřete seznam aplikací, klepněte na aplikaci a podle tlačítka odvolejte, co nepotřebuje.
4. Zapněte monitor a týdenní připomenutí.

_Soubor pro iPhone není podepsán vývojářským certifikátem Apple; nástroje pro sideloading ho podepíší vaším vlastním Apple ID._

## Upřímná omezení

- STRAJA nedokáže agenta zastavit. Android a iOS nedovolují jedné aplikaci odvolat přístup jiné; STRAJA ukazuje, varuje a zavede vás na správnou obrazovku.
- Nedokáže zablokovat snímky obrazovky pořizované jinými aplikacemi. Chráněna je pouze její vlastní obrazovka.
- iPhone: iOS skrývá oprávnění jiných aplikací, takže zde není audit, pouze průvodce, ruční registr a připomenutí.
- Seznam známých agentů umělé inteligence je orientační. Cokoli chybí, označte ručně.

## Sestavení

Je potřeba Node 24 nebo novější a JDK 21. Spusťte npm install, npm test a poté npx cap sync. Pracovní postup GitHub Actions sestaví podepsaný APK a nepodepsaný IPA a připojí je ke každému tagu v*.

## Soukromí

Žádná analytika, žádné servery, žádné účty a žádné oprávnění INTERNET: aplikace nemůže nic odeslat ven. Vše, co zobrazuje, zůstává v telefonu a zálohování Androidu je vypnuto.

## Dokumentace

- [Seznam změn](CHANGELOG.md)
- [Zdrojový kód](https://github.com/chiuta/STRAJA)
- [Vydání](https://github.com/chiuta/STRAJA/releases)
- [Web](https://straja.chiuta.ro/)

## Podpořte projekt

STRAJA je zdarma a trade-free. Pokud vám pomáhá, můžete autorovi koupit kávu: <https://buymeacoffee.com/echo.of.the.strings>

## Licence

MIT © Alexandru‑Ionuț Chiuță (Alexio).
