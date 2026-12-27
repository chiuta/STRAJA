# STRAJA

[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · **Português** · [Deutsch](README.de.md) · [Magyar](README.hu.md)

<p align="center"><img src="docs/logo.svg" width="160" alt="STRAJA"></p>

> **Um escudo contra os agentes de IA que leem o seu telemóvel**

_Version: 2.0.1 · 2026-12-11_

A STRAJA mostra que apps podem ler as suas notificações, o ecrã, as fotografias e os SMS, avisa-o quando uma nova obtém acesso e leva-o ao ecrã exato das definições para o revogar. Offline, sem contas, sem permissão de Internet.

**[Transferir APK (Android)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-android.apk) · [Transferir IPA (iPhone, não assinado)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-ios-unsigned.ipa) · [Código no GitHub](https://github.com/chiuta/STRAJA)**

> **Limitação: auditoria apenas no Android.** A auditoria de apps (acesso a notificações, acessibilidade, permissões) só funciona no Android. No iPhone, o iOS oculta as permissões de outras apps: o STRAJA oferece apenas o guia, um registo manual e lembretes, sem auditoria automática. O IPA não está assinado nem verificado em iPhones reais.

<p align="center"><img src="docs/media/pt-home.webp" width="190"> <img src="docs/media/pt-apps.webp" width="190"> <img src="docs/media/pt-monitor.webp" width="190"> <img src="docs/media/pt-guide.webp" width="190"></p>

## Porque existe a STRAJA

Em novembro de 2026, um artigo de imprensa alertava que os agentes de IA com as permissões certas podem ler o que aparece no telemóvel: mensagens de apps encriptadas, fotografias, notificações. A encriptação não foi quebrada; o conteúdo é lido quando é mostrado. A STRAJA transforma o alerta em algo que pode verificar e corrigir.

## As quatro vias de acesso

1. **Notificações** — Um ouvinte de notificações vê cada mensagem no instante em que é mostrada, seja qual for a app.
2. **Acessibilidade** — Um serviço de acessibilidade pode ler todo o ecrã e tocar por si.
3. **Assistente digital** — O assistente predefinido pode receber o texto do ecrã ou uma captura.
4. **Fotos e SMS** — As permissões de multimédia, armazenamento e SMS expõem a galeria e as mensagens.

## Funcionalidades

- **Auditoria de acessos (Android)** — Lista as apps com acesso a notificações, serviços de acessibilidade, função de assistente e permissões de multimédia/SMS, com uma pontuação de risco por app e para todo o telemóvel.
- **Monitor em segundo plano** — Uma verificação periódica compara o telemóvel com uma referência e avisa-o de cada novo acesso. Nada sai do telemóvel.
- **Um toque até ao ecrã certo** — Abre a página exata das definições do sistema para revogar um acesso; nunca altera nada em silêncio.
- **Acesso temporário** — Dê acesso para uma tarefa e receba um lembrete para o retirar passados 15 minutos, 1 hora, 4 horas ou um dia.
- **Guia de proteção** — Uma lista de 12 itens do artigo, lembrete semanal, proteção de ecrã do Signal e uma mensagem para os seus contactos.
- **Privada por conceção** — Sem permissão INTERNET, sem cópia de segurança, capturas da própria app bloqueadas, 8 idiomas, temas claro e escuro.
- **Nova versão, só quando pede** — Um botão nas Definições abre no navegador a página de versões no github.com; o GitHub vê então o seu endereço IP. A STRAJA não faz nenhum pedido de rede e continua sem a permissão INTERNET.

### Novidades da 2.0: provas, não apenas inventário

- **Uma auditoria mais ampla** — Os teclados de terceiros são uma quinta via de acesso. As apps que se comportam como agentes são assinaladas mesmo com nome desconhecido, e o acesso não revisto há 90 dias é marcado como expirado.
- **O isco** — Uma notificação falsa de mensagem. Se for dispensada, aberta ou respondida com o ecrã apagado, um programa agiu. Os agentes que apenas leem não deixam rasto, e a app diz isso mesmo.
- **O espelho e a testemunha de captura** — Um ecrã de teste conta quantas vezes um programa pede o seu conteúdo; um indicador repara quando o ecrã da app é capturado ou gravado (Android 14/15+).
- **Prova da blindagem e registo de exposição** — Depois de ocultar o conteúdo das mensagens nas notificações, uma palavra de teste mostra se resultou mesmo. Um registo opcional conta quantas notificações outros programas podiam ler. Apenas números, nunca texto.
- **Quarentena do agente e guarda mútua** — Mudança guiada de uma app de IA para o Espaço privado, verificada por nova análise. Um código QR gerado offline resume a exposição do telemóvel para a pessoa com quem vai falar.
- **Retirada direta e auditoria a partir de capturas** — Com o Shizuku (opcional, experimental) a STRAJA retira ela própria o acesso e o acesso temporário termina automaticamente. No iPhone, o registo é preenchido a partir de capturas das definições de privacidade, lidas no dispositivo.

## Início rápido

1. Transfira o APK (Android) ou o IPA não assinado (iPhone, a instalar com AltStore ou Sideloadly) da última versão.
2. Abra a STRAJA e toque em Analisar agora (Android) ou abra o Guia (iPhone).
3. Abra a lista de apps, toque numa app e siga o botão para revogar o que não precisa.
4. Ative o monitor e o lembrete semanal.

_O ficheiro para iPhone não está assinado com um certificado de programador da Apple; as ferramentas de instalação assinam-no com o seu próprio Apple ID._

## Limites honestos

- A STRAJA não consegue parar um agente. O Android e o iOS não permitem que uma app revogue o acesso de outra; mostra, avisa e leva-o ao ecrã certo.
- Não consegue bloquear as capturas feitas por outras apps. Só o seu próprio ecrã está protegido.
- iPhone: o iOS esconde as permissões das outras apps, por isso não há auditoria, apenas o guia, um registo manual e lembretes.
- A lista de agentes de IA conhecidos é indicativa. Marque à mão o que faltar.

## Compilação

Requer Node 24 ou superior e JDK 21. Execute npm install, npm test e depois npx cap sync. O fluxo do GitHub Actions compila o APK assinado e o IPA não assinado e anexa-os a cada etiqueta v*. As versões só são publicadas quando os segredos de assinatura Android estão definidos; sem eles, apenas compila e testa.

## Privacidade

Sem análise, sem servidores, sem contas e sem permissão INTERNET: a app não consegue enviar nada para fora. Tudo o que mostra fica no telemóvel e a cópia de segurança do Android está desativada.

## Documentação

- [Registo de alterações](CHANGELOG.md)
- [Código-fonte](https://github.com/chiuta/STRAJA)
- [Versões](https://github.com/chiuta/STRAJA/releases)
- [Site](https://straja.chiuta.ro/)

## Apoie o projeto

A STRAJA é gratuita e trade-free. Se lhe for útil, pode oferecer um café ao autor: <https://buymeacoffee.com/echo.of.the.strings>

## Licença

Apache-2.0 © Alexandru‑Ionuț Chiuță (Alexio).
