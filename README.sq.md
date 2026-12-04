# STRAJA

[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Romani čhib](README.rmy.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый язык](README.rue.md) · **Shqip** · [Македонски](README.mk.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<p align="center"><img src="docs/logo.svg" width="160" alt="STRAJA"></p>

> **Një mburojë kundër agjentëve të IA-së që lexojnë telefonin tuaj**

_Versioni: 1.0.1 · 2026-11-26_

STRAJA tregon cilat aplikacione mund të lexojnë njoftimet, ekranin, fotografitë dhe SMS-të tuaja, ju paralajmëron kur një aplikacion i ri merr qasje dhe ju çon te ekrani i saktë i cilësimeve për ta revokuar. Pa internet, pa llogari, pa leje për internet.

**[Shkarko APK (Android)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-android.apk) · [Shkarko IPA (iPhone, e pa nënshkruar)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-ios-unsigned.ipa) · [Kodi burimor në GitHub](https://github.com/chiuta/STRAJA)**

<p align="center"><img src="docs/media/en-home.webp" width="190"> <img src="docs/media/en-apps.webp" width="190"> <img src="docs/media/en-monitor.webp" width="190"> <img src="docs/media/en-guide.webp" width="190"></p>

## Pse ekziston STRAJA

Në nëntor 2026 një artikull lajmesh paralajmëroi se agjentët e IA-së me lejet e duhura mund të lexojnë atë që shfaqet në telefonin tuaj: mesazhe nga aplikacione të enkriptuara, fotografi, njoftime. Enkriptimi nuk është thyer; përmbajtja lexohet kur shfaqet. STRAJA e shndërron këtë paralajmërim në diçka që mund ta kontrolloni dhe mbi të cilën mund të veproni.

## Katër rrugët e qasjes

1. **Njoftimet** — Një dëgjues njoftimesh sheh çdo mesazh në çastin kur shfaqet, cilido aplikacion që e ka dërguar.
2. **Qasshmëria** — Një shërbim qasshmërie mund të lexojë gjithë ekranin dhe të prekë në vendin tuaj.
3. **Asistenti dixhital** — Asistenti i parazgjedhur mund të marrë tekstin e ekranit ose një pamje ekrani.
4. **Fotografitë dhe SMS-të** — Lejet për media, ruajtje dhe SMS ekspozojnë galerinë dhe mesazhet tuaja tekstuale.

## Veçoritë

- **Auditim i qasjes (Android)** — Liston aplikacionet me qasje te njoftimet, shërbime qasshmërie, rol asistenti dhe leje media/SMS, me një pikëzim rreziku për çdo aplikacion dhe për gjithë telefonin.
- **Monitor në sfond** — Një kontroll periodik e krahason telefonin me një gjendje bazë dhe ju njofton për çdo qasje të re. Asgjë nuk del nga telefoni.
- **Një prekje te ekrani i duhur** — Hap faqen e saktë të cilësimeve të sistemit për të revokuar një qasje; nuk ndryshon kurrë asgjë në heshtje.
- **Qasje e përkohshme** — Jepni qasje për një detyrë dhe merrni një kujtesë për ta tërhequr pas 15 minutash, 1 ore, 4 orësh ose një dite.
- **Udhëzues mbrojtjeje** — Një listë kontrolli me 12 pika nga artikulli, një kujtesë javore rishikimi, siguria e ekranit në Signal dhe një mesazh për t'ua dërguar kontakteve tuaja.
- **Privatësi nga dizajni** — Pa leje INTERNET, pa kopje rezervë, pamjet e ekranit të vetë aplikacionit të bllokuara, 8 gjuhë, tema e çelët dhe e errët.

## Nisje e shpejtë

1. Shkarkoni APK-në (Android) ose IPA-në e pa nënshkruar (iPhone, instaloni me AltStore ose Sideloadly) nga botimi i fundit.
2. Hapni STRAJA dhe prekni Skano tani (Android) ose hapni Udhëzuesin (iPhone).
3. Hapni listën e aplikacioneve, prekni një aplikacion dhe ndiqni butonin për të revokuar atë që nuk i nevojitet.
4. Aktivizoni monitorin dhe kujtesën javore.

_Skedari për iPhone nuk është nënshkruar me certifikatë zhvilluesi të Apple; mjetet e sideloading-ut e nënshkruajnë me Apple ID-në tuaj._

## Kufizime të sinqerta

- STRAJA nuk mund ta ndalë një agjent. Android dhe iOS nuk e lejojnë një aplikacion të revokojë qasjen e një tjetri; ajo tregon, paralajmëron dhe ju çon te ekrani i duhur.
- Nuk mund të bllokojë pamjet e ekranit të marra nga aplikacione të tjera. Mbrohet vetëm ekrani i saj.
- iPhone: iOS fsheh lejet e aplikacioneve të tjera, prandaj nuk ka auditim, vetëm udhëzuesi, një regjistër manual dhe kujtesa.
- Lista e agjentëve të njohur të IA-së është orientuese. Shënoni me dorë çdo gjë që mungon.

## Ndërtimi

Nevojitet Node 24 ose më i ri dhe JDK 21. Ekzekutoni npm install, npm test, pastaj npx cap sync. Rrjedha e punës e GitHub Actions ndërton APK-në e nënshkruar dhe IPA-në e pa nënshkruar dhe i bashkëngjit te çdo etiketë v*.

## Privatësia

Pa analitikë, pa serverë, pa llogari dhe pa leje INTERNET: aplikacioni nuk mund të dërgojë asgjë jashtë. Çdo gjë që shfaq mbetet në telefon dhe kopja rezervë e Android është e çaktivizuar.

## Dokumentacioni

- [Ditari i ndryshimeve](CHANGELOG.md)
- [Kodi burimor](https://github.com/chiuta/STRAJA)
- [Botimet](https://github.com/chiuta/STRAJA/releases)
- [Faqja](https://straja.chiuta.ro/)

## Mbështetni projektin

STRAJA është falas dhe trade-free. Nëse ju ndihmon, mund t'i blini autorit një kafe: <https://buymeacoffee.com/echo.of.the.strings>

## Licenca

MIT © Alexandru‑Ionuț Chiuță (Alexio).
