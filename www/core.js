/* STRAJA - logica pură (fără DOM, fără rețea). Testată cu `npm test`. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StrajaCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Cât contează fiecare cale prin care un agent poate vedea conținutul telefonului.
  var W = {
    notif: 3, a11y: 3, reads: 2, assistant: 4,
    images: 2, video: 1, storage: 2, selected: 0.5,
    sms: 3, calllog: 2, contacts: 1, mic: 1, allfiles: 2, overlay: 1,
    ime: 2, imeActive: 1
  };
  var STALE_FACTOR = 1.25;
  var PERM_KEYS = ['images', 'video', 'selected', 'storage', 'sms', 'contacts', 'calllog', 'mic'];
  var DECL_KEYS = ['allfiles', 'overlay'];
  var KIND_KEYS = ['notif', 'a11y', 'assistant', 'ime', 'perm_images', 'perm_video', 'perm_storage', 'perm_sms', 'perm_calllog'];
  var LEVELS = ['low', 'medium', 'high'];

  var PROBABLE_PKG = /(^|[._-])(ai|gpt|llm|agent|assistant|copilot|gemini|claude|grok|chatbot|bard|llama|mistral|deepseek|perplexity)([._-]|$)/i;
  var PROBABLE_LABEL = /\b(ai|gpt|llm|copilot|gemini|claude|grok|assistant|chatbot|perplexity|deepseek)\b/i;

  function round1(x) { return Math.round(x * 10) / 10; }

  /**
   * Portret-robot: o aplicație care nu e de sistem, are acces la rețea și cel puțin două moduri
   * de a vedea conținutul (notificări, citirea ecranului, rol de asistent, captură de ecran)
   * se comportă ca un agent, indiferent cum se numește.
   */
  function agentProfile(app) {
    if (!app || app.system || !app.net) return false;
    var sees = (app.notif ? 1 : 0) + (app.readsScreen ? 1 : 0) + (app.assistant ? 1 : 0) + (app.projection ? 1 : 0);
    return sees >= 2;
  }

  /** 'known' | 'probable' | 'user' | 'profile' | null */
  function detectAi(app, known, userAi) {
    if (userAi && userAi.indexOf(app.pkg) >= 0) return 'user';
    if (known && Object.prototype.hasOwnProperty.call(known, app.pkg)) return 'known';
    if (PROBABLE_PKG.test(app.pkg || '') || PROBABLE_LABEL.test(app.label || '')) return 'probable';
    if (agentProfile(app)) return 'profile';
    return null;
  }

  /**
   * Risc 0..10 pentru o aplicație.
   * - cele trei căi între aplicații (notificări, accesibilitate, asistent) contează întotdeauna;
   * - permisiunile obișnuite (foto, SMS...) contează deplin doar pentru agenții AI;
   * - aplicațiile de sistem și cele acceptate de utilizator cântăresc mai puțin.
   */
  function appRisk(app, aiKind, trusted, stale) {
    var s = 0, reasons = [], isAi = !!aiKind, i, k;
    if (app.notif) { s += W.notif; reasons.push('notif'); }
    if (app.a11y) {
      s += W.a11y; reasons.push('a11y');
      if (app.readsScreen) { s += W.reads; reasons.push('reads'); }
    }
    if (app.assistant) { s += W.assistant; reasons.push('assistant'); }
    // tastatura vede tot ce se tastează; cea activă cântărește mai mult
    if (app.ime) { s += W.ime + (app.imeActive ? W.imeActive : 0); reasons.push('ime'); }
    var permScale = isAi ? 1 : 0.2;
    var perms = app.perms || [], declared = app.declared || [];
    for (i = 0; i < PERM_KEYS.length; i++) {
      k = PERM_KEYS[i];
      if (perms.indexOf(k) >= 0) { s += W[k] * permScale; reasons.push(k); }
    }
    for (i = 0; i < DECL_KEYS.length; i++) {
      k = DECL_KEYS[i];
      if (declared.indexOf(k) >= 0) { s += W[k] * permScale; reasons.push(k); }
    }
    if (app.system && !app.assistant) s *= 0.4;
    if (isAi) s *= 1.5;
    if (trusted) s *= 0.3;
    if (stale && !trusted) s *= STALE_FACTOR;
    return { score: Math.min(10, round1(s)), reasons: reasons };
  }

  function levelOf(risk) { return risk < 25 ? 'low' : risk < 55 ? 'medium' : 'high'; }

  /** apps: obiecte decorate {…app, ai, risk:{score}} */
  function deviceRisk(apps) {
    var raw = 0, c = { notif: 0, a11y: 0, reads: 0, assistant: 0, media: 0, sms: 0, ai: 0, ime: 0, stale: 0 };
    apps.forEach(function (a) {
      raw += a.risk.score;
      if (a.notif) c.notif++;
      if (a.a11y) c.a11y++;
      if (a.readsScreen) c.reads++;
      if (a.assistant) c.assistant++;
      if (a.ime && !a.system) c.ime++;
      if (a.stale) c.stale++;
      var p = a.perms || [];
      // foto/SMS contează în tablou doar pentru agenți AI (aplicațiile de galerie sau SMS au acces firesc)
      var med = p.indexOf('images') >= 0 || p.indexOf('video') >= 0 || p.indexOf('storage') >= 0 || p.indexOf('selected') >= 0;
      var sm = p.indexOf('sms') >= 0;
      if (a.ai && (med || sm)) c.media++;
      if (a.ai && sm) c.sms++;
      if (a.ai) c.ai++;
    });
    var risk = Math.round(100 * (1 - Math.exp(-raw / 30)));
    return { raw: round1(raw), risk: risk, level: levelOf(risk), counts: c };
  }

  function applicable(item, platform) {
    return item.platform === 'both' || item.platform === platform;
  }

  function progress(items, done, platform) {
    var list = items.filter(function (i) { return applicable(i, platform); });
    var n = list.filter(function (i) { return done && done[i.id]; }).length;
    return { done: n, total: list.length, pct: list.length ? Math.round(100 * n / list.length) : 0 };
  }

  function sortApps(apps) {
    return apps.slice().sort(function (a, b) {
      return (b.risk.score - a.risk.score) || String(a.label).localeCompare(String(b.label));
    });
  }

  /** Are aplicația un acces care merită revizuit periodic? */
  function sensitive(app) {
    return !!(app.notif || app.a11y || app.assistant || (app.ime && !app.system));
  }

  /** Câte zile au trecut de la ultima revizuire (sau de când STRAJA a văzut prima dată accesul). */
  function staleInfo(pkg, reviewed, firstSeen, now, termDays) {
    var ref = (reviewed && reviewed[pkg]) || (firstSeen && firstSeen[pkg]) || 0;
    if (!ref) return { days: 0, stale: false, reviewed: false };
    var days = Math.max(0, Math.floor((now - ref) / 86400000));
    return { days: days, stale: days >= termDays, reviewed: !!(reviewed && reviewed[pkg]) };
  }

  /** Eticheta unui motiv de risc: cheia de traducere. */
  function reasonKey(r) {
    if (r === 'reads') return 'badge.reads';
    if (PERM_KEYS.indexOf(r) >= 0 || DECL_KEYS.indexOf(r) >= 0) return 'perm.' + r;
    return 'ch.' + r;
  }

  /** Rezumatul scurt, în ASCII, pus în codul QR (Straja reciprocă). Nu conține nume de aplicații. */
  function shareSummary(d, ts) {
    var c = d.counts;
    return 'STRAJA v1 ' + new Date(ts || Date.now()).toISOString().slice(0, 10) + ' risk=' + d.risk + '/100' +
      ' notif=' + c.notif + ' a11y=' + c.a11y + ' screen=' + c.reads + ' ai=' + c.ai + ' kbd=' + c.ime;
  }

  function parseShare(text) {
    var m = /^STRAJA v1 (\d{4}-\d{2}-\d{2}) risk=(\d+)\/100 notif=(\d+) a11y=(\d+) screen=(\d+) ai=(\d+) kbd=(\d+)$/.exec(String(text || '').trim());
    return m ? { date: m[1], risk: +m[2], notif: +m[3], a11y: +m[4], reads: +m[5], ai: +m[6], ime: +m[7] } : null;
  }

  /**
   * Momeala: ce spun evenimentele notificării-capcană.
   * 'program' = atinsă cu ecranul stins (nu putea fi omul); 'maybe' = atinsă cu ecranul aprins; 'none'.
   */
  function decoyVerdict(events) {
    var list = (events || []).filter(function (e) { return e && e.type; });
    if (!list.length) return { level: 'none', events: [] };
    var off = list.filter(function (e) { return e.interactive === false; });
    return off.length ? { level: 'program', events: off } : { level: 'maybe', events: list };
  }

  /** Proba blindării: 'exposed' (cuvântul a apărut), 'hidden' (au sosit notificări fără el), 'nothing'. */
  function probeVerdict(probe) {
    if (!probe) return 'nothing';
    if (probe.exposed) return 'exposed';
    return probe.seen > 0 ? 'hidden' : 'nothing';
  }

  /** Jurnalul de expunere pentru o zi: {n, withText, rows:[{pkg, n, withText}]} (numai numere). */
  function journalDay(journal, day) {
    var d = (journal && journal[day]) || {}, rows = [], n = 0, x = 0;
    Object.keys(d).forEach(function (pkg) {
      var c = d[pkg] || [0, 0];
      rows.push({ pkg: pkg, n: c[0] || 0, withText: c[1] || 0 });
      n += c[0] || 0; x += c[1] || 0;
    });
    rows.sort(function (a, b) { return b.n - a.n || a.pkg.localeCompare(b.pkg); });
    return { n: n, withText: x, rows: rows };
  }

  function probeWord() { return 'STRAJA-' + (1000 + Math.floor(Math.random() * 9000)); }

  // Texte din paginile de Setări iOS care nu sunt nume de aplicații (în cele 8 limbi ale aplicației).
  var OCR_NOISE = ['settings', 'privacy', 'privacy & security', 'photos', 'microphone', 'camera', 'siri', 'siri & search',
    'apple intelligence & siri', 'contacts', 'calendars', 'reminders', 'none', 'never', 'always', 'full access', 'limited access',
    'add photos only', 'selected photos', 'private access', 'while using', 'while using the app', 'ask next time or when i share',
    'on', 'off', 'edit', 'done', 'back', 'search', 'apps', 'allow access', 'allow',
    'configurări', 'intimitate și securitate', 'poze', 'microfon', 'cameră', 'contacte', 'niciunul', 'niciodată', 'întotdeauna',
    'acces complet', 'acces limitat', 'doar adăugare poze', 'înapoi', 'caută', 'aplicații', 'activat', 'dezactivat',
    'réglages', 'confidentialité et sécurité', 'micro', 'appareil photo', 'aucun', 'jamais', 'toujours', 'accès complet', 'accès limité', 'retour', 'rechercher',
    'impostazioni', 'privacy e sicurezza', 'foto', 'microfono', 'fotocamera', 'nessuno', 'mai', 'sempre', 'accesso completo', 'accesso limitato', 'indietro', 'cerca',
    'ajustes', 'privacidad y seguridad', 'fotos', 'micrófono', 'cámara', 'ninguno', 'nunca', 'siempre', 'acceso total', 'acceso limitado', 'atrás', 'buscar',
    'definições', 'privacidade e segurança', 'fotografias', 'microfone', 'câmara', 'nenhum', 'acesso total', 'acesso limitado', 'voltar', 'pesquisar',
    'einstellungen', 'datenschutz & sicherheit', 'mikrofon', 'kamera', 'keine', 'nie', 'immer', 'voller zugriff', 'eingeschränkter zugriff', 'zurück', 'suchen',
    'beállítások', 'adatvédelem és biztonság', 'fotók', 'nincs', 'soha', 'mindig', 'teljes hozzáférés', 'korlátozott hozzáférés', 'vissza', 'keresés'];

  /**
   * Audit prin capturi (iPhone): din liniile recunoscute în capturi rămân doar cele care pot fi nume de aplicații.
   * Întoarce [{name, ai}] fără dubluri, cu agenții AI cunoscuți primii. Utilizatorul confirmă lista.
   */
  function ocrCandidates(pages, known) {
    var seen = {}, out = [], names = [];
    Object.keys(known || {}).forEach(function (k) { names.push(String(known[k]).toLowerCase()); });
    (pages || []).forEach(function (lines) {
      (lines || []).forEach(function (raw) {
        var line = String(raw || '').replace(/\s+/g, ' ').trim();
        var low = line.toLowerCase();
        if (line.length < 2 || line.length > 32) return;
        if (/^\d{1,2}[:.]\d{2}/.test(line) || /^[\d\s%.,:+-]+$/.test(line) || /[.!?…:]$/.test(line)) return;
        if (line.split(' ').length > 4) return;
        if (OCR_NOISE.indexOf(low) >= 0 || seen[low]) return;
        seen[low] = true;
        var ai = names.indexOf(low) >= 0 || names.some(function (n) { return low.indexOf(n) >= 0; }) || PROBABLE_LABEL.test(line);
        out.push({ name: line, ai: ai });
      });
    });
    return out.sort(function (a, b) { return (b.ai ? 1 : 0) - (a.ai ? 1 : 0); });
  }

  function code6() {
    var n = String(100000 + Math.floor(Math.random() * 900000));
    return n.slice(0, 3) + ' ' + n.slice(3);
  }

  function eventKindKey(kind) { return String(kind).replace(':', '_'); }

  /** Raportul text (copiat în clipboard); `t` = funcția de traducere. */
  function buildReport(t, ctx) {
    var d = ctx.device, L = [];
    L.push(t('report.title') + ' - ' + new Date(ctx.ts || Date.now()).toISOString().slice(0, 10));
    L.push(t('home.risk') + ': ' + d.risk + '/100 (' + t('level.' + d.level) + ')');
    L.push(t('ch.notif') + ': ' + d.counts.notif + ' | ' + t('ch.a11y') + ': ' + d.counts.a11y +
      ' (' + d.counts.reads + ') | ' + t('ch.assistant') + ': ' + d.counts.assistant +
      ' | AI: ' + d.counts.ai);
    if (d.counts.ime) L.push(t('ch.ime') + ': ' + d.counts.ime);
    L.push('');
    ctx.apps.filter(function (a) { return a.risk.score > 0; }).slice(0, 30).forEach(function (a) {
      var tags = a.risk.reasons.map(function (r) {
        return t(r === 'reads' || PERM_KEYS.concat(DECL_KEYS).indexOf(r) >= 0 ? reasonKey(r) : 'kind.' + r);
      });
      L.push('- ' + a.label + ' (' + a.pkg + ') ' + a.risk.score + '/10: ' + tags.join(', '));
    });
    return L.join('\n');
  }

  /** Semnătura accesului unei aplicații (pentru compararea a două scanări). Doar accesuri, fără nume. */
  function scanSignature(app) {
    var flags = [];
    if (app.notif) flags.push('n');
    if (app.a11y) flags.push('a');
    if (app.readsScreen) flags.push('r');
    if (app.assistant) flags.push('s');
    if (app.ime && !app.system) flags.push('k');
    (app.perms || []).slice().sort().forEach(function (p) { flags.push('p:' + p); });
    return flags.join(',');
  }

  /** Hartă pkg → semnătură pentru aplicațiile cu cel puțin un acces (stocată între scanări). */
  function signatureMap(apps) {
    var m = {};
    (apps || []).forEach(function (a) {
      if (!a || typeof a.pkg !== 'string') return;
      var sig = scanSignature(a);
      if (sig) m[a.pkg] = sig;
    });
    return m;
  }

  /**
   * Compară scanarea anterioară cu cea curentă. `grown` = aplicații noi sau cu acces în plus,
   * `gone` = aplicații care nu mai au niciun acces. Fără scanare anterioară (null) → null.
   */
  function diffScans(prev, cur) {
    if (!prev || typeof prev !== 'object' || Array.isArray(prev)) return null;
    var grown = [], gone = [];
    Object.keys(cur || {}).forEach(function (pkg) {
      var now = String(cur[pkg]).split(','), before = Object.prototype.hasOwnProperty.call(prev, pkg) ? String(prev[pkg]).split(',') : [];
      if (now.some(function (f) { return before.indexOf(f) < 0; })) grown.push(pkg);
    });
    Object.keys(prev).forEach(function (pkg) { if (!Object.prototype.hasOwnProperty.call(cur || {}, pkg)) gone.push(pkg); });
    return { grown: grown.sort(), gone: gone.sort() };
  }

  /** Aduce starea citită din stocare la tipurile din valorile implicite (un câmp de alt tip se ignoră). */
  function sanitizeState(stored, defaults) {
    var out = {}, s = stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {};
    Object.keys(defaults).forEach(function (k) {
      var d = defaults[k], v = s[k], okType;
      if (v === undefined) okType = false;
      else if (d === null) okType = true;
      else if (Array.isArray(d)) okType = Array.isArray(v);
      else if (typeof d === 'object') okType = v !== null && typeof v === 'object' && !Array.isArray(v);
      else okType = typeof v === typeof d;
      out[k] = okType ? v : JSON.parse(JSON.stringify(d));
    });
    return out;
  }

  return {
    scanSignature: scanSignature, signatureMap: signatureMap, diffScans: diffScans, sanitizeState: sanitizeState,
    W: W, PERM_KEYS: PERM_KEYS, DECL_KEYS: DECL_KEYS, KIND_KEYS: KIND_KEYS, LEVELS: LEVELS,
    detectAi: detectAi, agentProfile: agentProfile, appRisk: appRisk, sensitive: sensitive, staleInfo: staleInfo,
    reasonKey: reasonKey, decoyVerdict: decoyVerdict, probeVerdict: probeVerdict, journalDay: journalDay, probeWord: probeWord, ocrCandidates: ocrCandidates, code6: code6, shareSummary: shareSummary, parseShare: parseShare, STALE_FACTOR: STALE_FACTOR, levelOf: levelOf, deviceRisk: deviceRisk,
    applicable: applicable, progress: progress, sortApps: sortApps,
    eventKindKey: eventKindKey, buildReport: buildReport
  };
});
