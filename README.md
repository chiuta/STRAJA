# STRAJA

**English** · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md)

<p align="center"><img src="docs/logo.svg" width="160" alt="STRAJA"></p>

> **A shield against AI agents that read your phone**

_Version: 2.0.1 · 2026-12-11_

STRAJA shows which apps can read your notifications, your screen, your photos and your SMS, warns you when a new one gets access, and walks you to the exact settings screen to revoke it. Offline, no accounts, no internet permission.

**[Download APK (Android)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-android.apk) · [Download IPA (iPhone, unsigned)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-ios-unsigned.ipa) · [Source on GitHub](https://github.com/chiuta/STRAJA)**

> **Limitation: Android only.** The audit of apps (notification access, accessibility, permissions) works only on Android. On iPhone, iOS hides other apps' permissions: STRAJA offers only the guide, a manual registry and reminders, with no automatic audit. The IPA is unsigned and not verified on real iPhones.

<p align="center"><img src="docs/media/en-home.webp" width="190"> <img src="docs/media/en-apps.webp" width="190"> <img src="docs/media/en-monitor.webp" width="190"> <img src="docs/media/en-guide.webp" width="190"></p>

## Why STRAJA exists

In November 2026 a news article warned that AI agents with the right permissions can read what appears on your phone: messages from encrypted apps, photos, notifications. The encryption is not broken; the content is read when it is shown. STRAJA turns that warning into something you can check and act on.

## The four access routes

1. **Notifications** — A notification listener sees every message the moment it is displayed, whatever app sent it.
2. **Accessibility** — An accessibility service can read the whole screen and tap for you.
3. **Digital assistant** — The default assistant may receive the screen text or a screenshot.
4. **Photos and SMS** — Media, storage and SMS permissions expose your gallery and your texts.

## Features

- **Access audit (Android)** — Lists the apps with notification access, accessibility services, assistant role and media/SMS permissions, with a risk score per app and for the whole phone.
- **Background monitor** — A periodic check compares the phone with a baseline and notifies you about every new access. Nothing leaves the phone.
- **One tap to the right screen** — Opens the exact system settings page to revoke an access; it never silently changes anything.
- **Temporary access** — Grant access for one task and get a reminder to take it back after 15 minutes, 1 hour, 4 hours or a day.
- **Protection guide** — A 12-item checklist from the article, a weekly review reminder, Signal screen security, and a message to send to your contacts.
- **Private by design** — No INTERNET permission, no backup, screenshots of the app itself blocked, 8 languages, light and dark themes.
- **New version check, only when you tap it** — A button in Settings opens the releases page on github.com in your browser; GitHub then sees your IP address. STRAJA itself makes no network request and still has no INTERNET permission.

### New in 2.0: proof, not just inventory

- **A wider audit** — Third-party keyboards are a fifth access path. Apps that behave like agents are flagged even when their name is unknown, and access you have not reviewed for 90 days is marked as expired.
- **The decoy** — A fake message notification. If it is dismissed, opened or answered while the screen is off, a program acted. Agents that only read leave no trace, and the app says so.
- **The mirror and the capture witness** — A test screen counts how many times a program asks for its content; an indicator notices when the app screen is captured or recorded (Android 14/15+).
- **Shielding check and exposure log** — After hiding message content in notifications, a test word shows whether it really worked. An optional log counts how many notifications other programs could read. Numbers only, never text.
- **Agent quarantine and mutual guard** — A guided move of an AI app into Private Space, verified by a rescan. An offline QR code summarises your phone's exposure for the person you are about to talk to.
- **Direct withdrawal and screenshot audit** — With Shizuku (optional, experimental) STRAJA withdraws access itself and temporary access ends automatically. On iPhone, the register is filled from screenshots of the privacy settings, read on the device.

## Quick start

1. Download the APK (Android) or the unsigned IPA (iPhone, install with AltStore or Sideloadly) from the latest release.
2. Open STRAJA and tap Scan now (Android) or open the Guide (iPhone).
3. Open the apps list, tap an app and follow the button to revoke what it does not need.
4. Turn on the monitor and the weekly reminder.

_The iPhone file is not signed with an Apple developer certificate; sideloading tools sign it with your own Apple ID._

## Honest limits

- STRAJA cannot stop an agent. Android and iOS do not let one app revoke another's access; it shows, warns and takes you to the right screen.
- It cannot block screenshots taken by other apps. Only its own screen is protected.
- iPhone: iOS hides other apps' permissions, so there is no audit, only the guide, a manual registry and reminders.
- The list of known AI agents is indicative. Mark anything missing by hand.

## Build

Needs Node 24 or newer and JDK 21. Run npm install, npm test, then npx cap sync. The GitHub Actions workflow builds the signed APK and the unsigned IPA and attaches them to every v* tag. Releases are published only when the Android signing secrets are set; without them it only builds and tests.

## Privacy

No analytics, no servers, no accounts and no INTERNET permission: the app cannot send anything out. Everything it shows stays on the phone, and Android backup is disabled.

## Documentation

- [Changelog](CHANGELOG.md)
- [Source code](https://github.com/chiuta/STRAJA)
- [Releases](https://github.com/chiuta/STRAJA/releases)
- [Site](https://straja.chiuta.ro/)

## Support the project

STRAJA is free and trade-free. If it helps you, you can buy the author a coffee: <https://buymeacoffee.com/echo.of.the.strings>

## Licence

Apache-2.0 © Alexandru‑Ionuț Chiuță (Alexio).

## Quality and security

Local check with Node 22 (`node --test "test/*.test.js"`): 17 passed, 3 failed (including `android-bridge` and `plus` suites) — failures not yet investigated; project targets newer Node in CI. Vulnerability reporting: [SECURITY.md](SECURITY.md). Dependency updates: Dependabot (npm, GitHub Actions).
