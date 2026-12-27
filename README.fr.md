# STRAJA

[English](README.md) · [Română](README.ro.md) · **Français** · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md)

<p align="center"><img src="docs/logo.svg" width="160" alt="STRAJA"></p>

> **Un bouclier contre les agents IA qui lisent votre téléphone**

_Version: 2.0.1 · 2026-12-11_

STRAJA montre quelles applications peuvent lire vos notifications, votre écran, vos photos et vos SMS, vous prévient quand une nouvelle obtient un accès et vous amène à l'écran exact des réglages pour le retirer. Hors ligne, sans compte, sans permission Internet.

**[Télécharger l'APK (Android)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-android.apk) · [Télécharger l'IPA (iPhone, non signé)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-ios-unsigned.ipa) · [Code source sur GitHub](https://github.com/chiuta/STRAJA)**

> **Limite : audit uniquement sur Android.** L'audit des applications (accès aux notifications, accessibilité, autorisations) ne fonctionne que sur Android. Sur iPhone, iOS masque les autorisations des autres applications : STRAJA propose seulement le guide, un registre manuel et des rappels, sans audit automatique. L'IPA n'est pas signé et n'a pas été vérifié sur de vrais iPhone.

<p align="center"><img src="docs/media/fr-home.webp" width="190"> <img src="docs/media/fr-apps.webp" width="190"> <img src="docs/media/fr-monitor.webp" width="190"> <img src="docs/media/fr-guide.webp" width="190"></p>

## Pourquoi STRAJA existe

En novembre 2026, un article de presse alertait : des agents IA dotés des bonnes permissions peuvent lire ce qui s'affiche sur le téléphone, messages d'applications chiffrées, photos, notifications. Le chiffrement n'est pas cassé ; le contenu est lu au moment où il s'affiche. STRAJA transforme cette alerte en quelque chose que l'on peut vérifier et corriger.

## Les quatre voies d'accès

1. **Notifications** — Un écouteur de notifications voit chaque message à l'instant où il s'affiche, quelle que soit l'application.
2. **Accessibilité** — Un service d'accessibilité peut lire tout l'écran et toucher à votre place.
3. **Assistant numérique** — L'assistant par défaut peut recevoir le texte de l'écran ou une capture.
4. **Photos et SMS** — Les permissions médias, stockage et SMS exposent votre galerie et vos messages.

## Fonctions

- **Audit des accès (Android)** — Liste les applications ayant accès aux notifications, services d'accessibilité, rôle d'assistant et permissions médias/SMS, avec un score de risque par application et pour tout le téléphone.
- **Surveillance en arrière-plan** — Un contrôle périodique compare le téléphone à une référence et vous avertit de chaque nouvel accès. Rien ne quitte le téléphone.
- **Une touche jusqu'au bon écran** — Ouvre la page exacte des réglages système pour retirer un accès ; ne modifie jamais rien en silence.
- **Accès temporaire** — Accordez un accès pour une tâche et recevez un rappel pour le retirer après 15 minutes, 1 heure, 4 heures ou un jour.
- **Guide de protection** — Une liste de 12 points tirée de l'article, un rappel hebdomadaire, la sécurité d'écran de Signal et un message à envoyer à vos contacts.
- **Privée par conception** — Pas de permission INTERNET, pas de sauvegarde, captures d'écran de l'application bloquées, 8 langues, thèmes clair et sombre.
- **Nouvelle version, seulement à la demande** — Un bouton des Réglages ouvre dans votre navigateur la page des versions sur github.com ; GitHub voit alors votre adresse IP. STRAJA ne fait aucune requête réseau et n’a toujours pas la permission INTERNET.

### Nouveau dans la 2.0 : des preuves, pas seulement un inventaire

- **Un audit plus large** — Les claviers tiers sont une cinquième voie d'accès. Les applis qui se comportent comme des agents sont signalées même si leur nom est inconnu, et un accès non revu depuis 90 jours est marqué comme expiré.
- **Le leurre** — Une fausse notification de message. Si elle est fermée, ouverte ou reçoit une réponse écran éteint, un programme a agi. Les agents qui se contentent de lire ne laissent pas de trace, et l'appli le dit.
- **Le miroir et le témoin de capture** — Un écran de test compte combien de fois un programme demande son contenu ; un indicateur remarque quand l'écran de l'appli est capturé ou enregistré (Android 14/15+).
- **Test du blindage et journal d'exposition** — Après avoir masqué le contenu des messages dans les notifications, un mot test montre si cela marche vraiment. Un journal facultatif compte les notifications que d'autres programmes pouvaient lire. Des nombres seulement, jamais de texte.
- **Quarantaine de l'agent et garde mutuelle** — Déplacement guidé d'une appli IA dans l'Espace privé, vérifié par une nouvelle analyse. Un code QR généré hors ligne résume l'exposition du téléphone pour votre interlocuteur.
- **Retrait direct et audit par captures** — Avec Shizuku (facultatif, expérimental), STRAJA retire elle-même l'accès et l'accès temporaire prend fin automatiquement. Sur iPhone, le registre se remplit à partir de captures des réglages de confidentialité, lues sur l'appareil.

## Démarrage rapide

1. Téléchargez l'APK (Android) ou l'IPA non signé (iPhone, à installer avec AltStore ou Sideloadly) depuis la dernière version.
2. Ouvrez STRAJA et touchez Analyser maintenant (Android) ou ouvrez le Guide (iPhone).
3. Ouvrez la liste des applications, touchez-en une et suivez le bouton pour retirer ce dont elle n'a pas besoin.
4. Activez la surveillance et le rappel hebdomadaire.

_Le fichier iPhone n'est pas signé avec un certificat développeur Apple ; les outils d'installation le signent avec votre propre identifiant Apple._

## Limites honnêtes

- STRAJA ne peut pas arrêter un agent. Android et iOS ne permettent pas à une application de retirer l'accès d'une autre ; elle montre, prévient et vous mène au bon écran.
- Elle ne peut pas bloquer les captures faites par d'autres applications. Seul son propre écran est protégé.
- iPhone : iOS cache les permissions des autres applications, donc pas d'audit, seulement le guide, un registre manuel et des rappels.
- La liste des agents IA connus est indicative. Marquez à la main ce qui manque.

## Construction

Nécessite Node 24 ou plus récent et JDK 21. Lancez npm install, npm test, puis npx cap sync. Le workflow GitHub Actions construit l'APK signé et l'IPA non signé et les joint à chaque étiquette v*. Les versions ne sont publiées que si les secrets de signature Android sont définis ; sans eux, il ne fait que compiler et tester.

## Confidentialité

Ni analytique, ni serveurs, ni comptes, ni permission INTERNET : l'application ne peut rien envoyer à l'extérieur. Tout ce qu'elle affiche reste sur le téléphone, et la sauvegarde Android est désactivée.

## Documentation

- [Journal des modifications](CHANGELOG.md)
- [Code source](https://github.com/chiuta/STRAJA)
- [Versions](https://github.com/chiuta/STRAJA/releases)
- [Site](https://straja.chiuta.ro/)

## Soutenir le projet

STRAJA est gratuite et trade-free. Si elle vous aide, vous pouvez offrir un café à l'auteur : <https://buymeacoffee.com/echo.of.the.strings>

## Licence

Apache-2.0 © Alexandru‑Ionuț Chiuță (Alexio).
