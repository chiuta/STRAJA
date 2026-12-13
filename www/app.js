/* STRAJA - interfața. Fără rețea, fără biblioteci externe. */
(function () {
  'use strict';

  var Core = window.StrajaCore, Data = window.StrajaData, I18n = window.StrajaI18n, QR = window.StrajaQR;
  var VERSION = '2.0.1';
  var cap = window.Capacitor || null;
  var platform = cap && cap.getPlatform ? cap.getPlatform() : 'web';
  var isNative = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  var isAndroid = isNative && platform === 'android';
  var isIos = isNative && platform === 'ios';
  // registerPlugin vine din runtime-ul @capacitor/core (capacitor.js); dacă lipsește, folosim proxy-urile punții native.
  function plugin(name) {
    try {
      if (cap && typeof cap.registerPlugin === 'function') return cap.registerPlugin(name);
      if (cap && cap.Plugins && cap.Plugins[name]) return cap.Plugins[name];
    } catch (e) { /* plugin indisponibil */ }
    return null;
  }
  var Straja = isAndroid ? plugin('Straja') : null;
  var LN = isNative ? plugin('LocalNotifications') : null;
  var guidePlatform = isIos ? 'ios' : 'android'; // în browser arătăm varianta Android

  // ---------------------------------------------------------------- stare
  var KEY = 'straja.v1';
  var DEFAULTS = { lang: null, theme: 'auto', done: {}, userAi: [], trusted: [], scan: null, weekly: false, temps: [], registry: [], watchMin: 30, reviewed: {}, firstSeen: {}, termDays: 90, quarantine: null, journalAll: false, lastSig: null, scanDiff: null };
  var S = load();
  var ui = { tab: 'home', filter: 'all', q: '', tempFor: null, events: [], watching: false, secure: true, busy: false, lastAuto: 0, capture: { shot: false, rec: false, recording: false, shots: 0, last: 0 },
    decoy: { active: false, started: 0, events: [], present: false }, decoyResult: null, mirror: null, sdk: 0, quarantineMsg: null,
    listener: null, shizuku: { installed: false, running: false, granted: false }, ocr: null, probePkg: '', probeCode: Core.probeWord(), probeShown: false };

  function load() {
    var s = {};
    try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; }
    return Core.sanitizeState(s, DEFAULTS);
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* stocare indisponibilă */ } }

  function lang() {
    if (S.lang && I18n.langs.indexOf(S.lang) >= 0) return S.lang;
    var n = String(navigator.language || 'en').slice(0, 2).toLowerCase();
    return I18n.langs.indexOf(n) >= 0 ? n : 'en';
  }
  function t(k, v) { return I18n.make(lang())(k, v); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function fmtMin(n) {
    if (n >= 1440) return t('temp.days', { n: n / 1440 });
    if (n >= 60) return t('temp.hours', { n: n / 60 });
    return t('temp.min', { n: n });
  }
  function fmtTime(ts) {
    try { return new Date(ts).toLocaleString(lang()); } catch (e) { return String(ts); }
  }
  function $(id) { return document.getElementById(id); }

  // ---------------------------------------------------------------- date derivate
  function apps() {
    if (!S.scan) return [];
    var now = Date.now();
    return S.scan.apps.map(function (a) {
      var ai = Core.detectAi(a, Data.KNOWN_AI, S.userAi);
      var trusted = S.trusted.indexOf(a.pkg) >= 0;
      var st = Core.sensitive(a) ? Core.staleInfo(a.pkg, S.reviewed, S.firstSeen, now, S.termDays) : { days: 0, stale: false, reviewed: false };
      return Object.assign({}, a, { ai: ai, trusted: trusted, stale: st.stale && !trusted, age: st, risk: Core.appRisk(a, ai, trusted, st.stale) });
    });
  }
  // Aplicațiile obișnuite cu doar câteva permisiuni nu apar: lista ar deveni zgomot.
  function relevant(list) {
    return list.filter(function (a) { return a.ai || a.notif || a.a11y || a.assistant || (a.ime && !a.system) || a.risk.score >= 1.5; });
  }
  function mediaOf(a) { return (a.perms || []).some(function (p) { return ['images', 'video', 'storage', 'selected', 'sms'].indexOf(p) >= 0; }); }
  function primary(a) {
    if (a.assistant) return { target: 'assistant', key: 'act.revoke.assistant' };
    if (a.a11y) return { target: 'accessibility', key: 'act.revoke.a11y' };
    if (a.notif) return { target: 'notifications', key: 'act.revoke.notif' };
    if (a.ime) return { target: 'keyboard', key: 'act.revoke.ime' };
    return { target: 'app', key: 'act.app' };
  }

  // ---------------------------------------------------------------- randare
  var ICONS = {
    home: '<path d="M12 2 4 5.2v6c0 5 3.4 9.5 8 10.8 4.6-1.3 8-5.8 8-10.8v-6z"/>',
    apps: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    monitor: '<circle cx="12" cy="12" r="3"/><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/>',
    proof: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/>',
    guide: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 9h6M9 13h6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>'
  };
  var TABS = ['home', 'apps', 'monitor', 'proof', 'guide', 'settings'];

  function renderNav() {
    $('tabs').innerHTML = TABS.map(function (k) {
      var on = ui.tab === k;
      return '<button type="button" class="tab' + (on ? ' on' : '') + '" data-act="tab" data-v="' + k + '"' + (on ? ' aria-current="page"' : '') + '>' +
        '<svg viewBox="0 0 24 24" aria-hidden="true" class="ic">' + ICONS[k] + '</svg><span>' + esc(t('nav.' + k)) + '</span></button>';
    }).join('');
  }

  function modeChip() {
    var m = isAndroid ? 'android' : isIos ? 'ios' : 'web';
    return '<span class="chip mode ' + m + '">' + esc(t('mode.' + m)) + '</span>';
  }

  function header() {
    return '<header class="hdr"><div><h1 id="title">' + esc(t('app.name')) + '</h1><p class="tag">' + esc(t('app.tag')) + '</p></div>' + modeChip() + '</header>';
  }

  function gauge(risk, level) {
    var c = 2 * Math.PI * 54;
    return '<svg class="gauge ' + level + '" viewBox="0 0 128 128" role="img" aria-label="' + esc(t('home.risk')) + ' ' + risk + '/100">' +
      '<circle class="g-bg" cx="64" cy="64" r="54"/>' +
      '<circle class="g-fg" cx="64" cy="64" r="54" stroke-dasharray="' + (c * risk / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 64 64)"/>' +
      '<text x="64" y="72" text-anchor="middle" class="g-num">' + risk + '</text></svg>';
  }

  function hygieneBlock() {
    var p = Core.progress(Data.CHECKLIST, S.done, guidePlatform);
    return '<section class="card"><h2>' + esc(t('home.hygiene')) + '</h2>' +
      '<progress max="100" value="' + p.pct + '" aria-label="' + esc(t('home.hygiene')) + '"></progress>' +
      '<p class="muted">' + esc(t('guide.progress', { done: p.done, total: p.total })) + '</p>' +
      '<button type="button" class="btn ghost" data-act="tab" data-v="guide">' + esc(t('nav.guide')) + '</button></section>';
  }

  function viewHome() {
    var h = header();
    if (!isAndroid && !demo()) {
      return h + '<section class="card"><h2>' + esc(t('ios.title')) + '</h2><p>' + esc(t('ios.body')) + '</p></section>' + hygieneBlock() + whyCard();
    }
    var banner = demo() ? '<p class="banner" role="note">' + esc(t('web.demo')) + '</p>' : '';
    var list = apps();
    var scanBtn = '<button type="button" class="btn primary" data-act="scan"' + (ui.busy ? ' disabled' : '') + '>' + esc(ui.busy ? t('home.scanning') : t('home.scan')) + '</button>';
    if (!S.scan) {
      return h + banner + '<section class="card"><h2>' + esc(t('home.first.title')) + '</h2><p>' + esc(t('home.first.body')) + '</p>' + scanBtn + '</section>' + whyCard();
    }
    var d = Core.deviceRisk(list);
    var rel = Core.sortApps(relevant(list));
    var summary = (d.counts.ai || d.counts.notif || d.counts.a11y)
      ? t('home.summary', { ai: d.counts.ai, notif: d.counts.notif, a11y: d.counts.a11y }) : t('home.summary.none');
    var assistantName = S.scan.assistantPkg ? (nameOf(S.scan.assistantPkg, list) || S.scan.assistantPkg) : t('ch.none');
    var chans =
      chan('ch.notif', d.counts.notif) + chan('ch.a11y', d.counts.a11y + (d.counts.reads ? ' (' + d.counts.reads + ')' : '')) +
      chan('ch.assistant', esc(assistantName), true) + chan('ch.media', d.counts.media) + chan('ch.ime', d.counts.ime);
    var top = rel.filter(function (a) { return a.risk.score >= 2; }).slice(0, 3).map(function (a) {
      var p = primary(a);
      return '<li class="row"><div><strong>' + esc(a.label) + '</strong><span class="muted small">' + esc(reasonText(a)) + '</span></div>' +
        '<button type="button" class="btn small" data-act="open" data-target="' + p.target + '" data-pkg="' + esc(a.pkg) + '">' + esc(t(p.key)) + '</button></li>';
    }).join('');
    return h + banner +
      '<section class="card hero"><div class="gwrap">' + gauge(d.risk, d.level) + '</div><div><h2 class="lvl ' + d.level + '">' + esc(t('level.' + d.level)) + '</h2>' +
      '<p>' + esc(summary) + '</p><p class="muted small">' + esc(t('home.lastscan', { when: fmtTime(S.scan.ts) })) + '</p>' + scanBtn + '</div></section>' +
      '<section class="card"><h2>' + esc(t('home.channels')) + '</h2><div class="chans">' + chans + '</div></section>' +
      (S.scanDiff && (S.scanDiff.n || S.scanDiff.m) ? '<p class="banner" role="note">' + esc(t('scan.diff', { n: S.scanDiff.n, m: S.scanDiff.m })) + '</p>' : '') +
      (d.counts.stale ? '<p class="banner" role="note">' + esc(t('home.stale', { n: d.counts.stale })) + ' <button type="button" class="btn small" data-act="show-stale">' + esc(t('filter.stale')) + '</button></p>' : '') +
      (top ? '<section class="card"><h2>' + esc(t('home.top')) + '</h2><ul class="list">' + top + '</ul></section>' : '') +
      hygieneBlock() + whyCard();
  }
  function chan(key, val, raw) {
    return '<div class="chan"><span class="cv">' + (raw ? val : esc(String(val))) + '</span><span class="cn">' + esc(t(key)) + '</span><span class="muted small">' + esc(t(key + '.d')) + '</span></div>';
  }
  function whyCard() { return '<section class="card soft"><p>' + esc(t('home.why')) + '</p></section>'; }
  function nameOf(pkg, list) {
    for (var i = 0; i < list.length; i++) if (list[i].pkg === pkg) return list[i].label;
    return Data.KNOWN_AI[pkg] || null;
  }
  function reasonText(a) {
    return a.risk.reasons.map(function (r) { return t(Core.reasonKey(r)); }).join(' · ');
  }
  function demo() { return !isNative; }

  // ---- aplicații
  function appCard(a) {
    var b = [];
    if (a.ai) b.push('<span class="chip ai">' + esc(t('badge.ai.' + a.ai)) + '</span>');
    if (a.system) b.push('<span class="chip">' + esc(t('badge.system')) + '</span>');
    if (a.trusted) b.push('<span class="chip ok">' + esc(t('badge.trusted')) + '</span>');
    if (a.readsScreen) b.push('<span class="chip warn">' + esc(t('badge.reads')) + '</span>');
    if (a.imeActive) b.push('<span class="chip warn">' + esc(t('badge.ime.active')) + '</span>');
    if (a.stale) b.push('<span class="chip warn">' + esc(t('badge.stale', { n: a.age.days })) + '</span>');
    else if (a.age && a.age.reviewed) b.push('<span class="chip ok">' + esc(t('badge.reviewed', { n: a.age.days })) + '</span>');
    var tags = a.risk.reasons.filter(function (r) { return r !== 'reads'; }).map(function (r) {
      return '<span class="chip soft">' + esc(t(Core.reasonKey(r))) + '</span>';
    }).join('');
    var acts = '';
    if (a.notif) acts += btn('open', t('act.revoke.notif'), { target: 'notifications', pkg: a.pkg });
    if (a.a11y) acts += btn('open', t('act.revoke.a11y'), { target: 'accessibility', pkg: a.pkg });
    if (a.assistant) acts += btn('open', t('act.revoke.assistant'), { target: 'assistant', pkg: a.pkg });
    if (a.ime) acts += btn('open', t('act.revoke.ime'), { target: 'keyboard', pkg: a.pkg });
    acts += btn('open', t('act.app'), { target: 'app', pkg: a.pkg });
    if (Core.sensitive(a)) acts += btn('review', t('act.review'), { pkg: a.pkg });
    if (ui.shizuku.granted && !a.system && (a.notif || a.a11y || mediaOf(a))) acts += btn('kill', t('act.kill'), { pkg: a.pkg, label: a.label }, 'btn small danger');
    acts += btn('temp-open', t('act.temp'), { pkg: a.pkg });
    acts += btn('mark-ai', a.ai === 'user' ? t('act.unmarkai') : t('act.markai'), { pkg: a.pkg });
    acts += btn('trust', a.trusted ? t('act.untrust') : t('act.trust'), { pkg: a.pkg });
    var picker = '';
    if (ui.tempFor === a.pkg) {
      picker = '<div class="picker" role="group" aria-label="' + esc(t('temp.title')) + '"><span class="small">' + esc(t('temp.title')) + '</span>' +
        Data.TEMP_MINUTES.map(function (m) { return btn('temp-set', fmtMin(m), { pkg: a.pkg, label: a.label, min: m }, 'btn small primary'); }).join('') + '</div>';
    }
    return '<li class="app"><div class="app-h"><div><strong>' + esc(a.label) + '</strong><span class="pkg">' + esc(a.pkg) + '</span></div>' +
      '<span class="score" aria-label="' + a.risk.score + '/10">' + a.risk.score + '</span></div>' +
      '<meter min="0" max="10" low="3" high="6" optimum="0" value="' + a.risk.score + '"></meter>' +
      '<div class="chips">' + b.join('') + tags + '</div><div class="acts">' + acts + '</div>' + picker + '</li>';
  }
  function btn(act, label, data, cls) {
    var attrs = '';
    Object.keys(data || {}).forEach(function (k) { attrs += ' data-' + k + '="' + esc(data[k]) + '"'; });
    return '<button type="button" class="' + (cls || 'btn small') + '" data-act="' + act + '"' + attrs + '>' + esc(label) + '</button>';
  }
  function filtered() {
    var q = ui.q.trim().toLowerCase();
    return Core.sortApps(relevant(apps())).filter(function (a) {
      if (q && (a.label + ' ' + a.pkg).toLowerCase().indexOf(q) < 0) return false;
      if (ui.filter === 'ai') return !!a.ai;
      if (ui.filter === 'notif') return a.notif;
      if (ui.filter === 'a11y') return a.a11y;
      if (ui.filter === 'media') return mediaOf(a);
      if (ui.filter === 'ime') return !!a.ime;
      if (ui.filter === 'stale') return !!a.stale;
      return true;
    });
  }
  function countText() { return S.scan ? t('apps.count', { n: filtered().length }) : ''; }
  function appListHtml() {
    if (!S.scan) return '<p class="muted">' + esc(t('apps.noscan')) + '</p>';
    var l = filtered();
    return l.length ? '<ul class="apps">' + l.map(appCard).join('') + '</ul>' : '<p class="muted">' + esc(t('apps.empty')) + '</p>';
  }
  function viewApps() {
    if (isIos) return viewRegistry();
    var chips = ['all', 'ai', 'notif', 'a11y', 'media', 'ime', 'stale'].map(function (f) {
      return '<button type="button" class="pill' + (ui.filter === f ? ' on' : '') + '" data-act="filter" data-v="' + f + '" aria-pressed="' + (ui.filter === f) + '">' + esc(t('filter.' + f)) + '</button>';
    }).join('');
    return header() + '<section class="card"><h2>' + esc(t('apps.title')) + '</h2>' +
      '<label class="lbl" for="q">' + esc(t('apps.search')) + '</label><input id="q" type="search" class="inp" value="' + esc(ui.q) + '" autocomplete="off">' +
      '<div class="pills">' + chips + '</div><p id="applist-n" class="muted small" role="status" aria-live="polite">' + countText() + '</p></section><div id="applist">' + appListHtml() + '</div>' +
      (S.scan ? '' : '<button type="button" class="btn primary" data-act="scan">' + esc(t('home.scan')) + '</button>');
  }
  function viewRegistry() {
    var items = S.registry.map(function (r, i) {
      var picker = ui.tempFor === 'ios:' + r.id
        ? '<div class="picker"><span class="small">' + esc(t('temp.title')) + '</span>' + Data.TEMP_MINUTES.map(function (m) { return btn('temp-set', fmtMin(m), { pkg: 'ios:' + r.id, label: r.name, min: m }, 'btn small primary'); }).join('') + '</div>' : '';
      return '<li class="app"><div class="app-h"><strong>' + esc(r.name) + '</strong></div><div class="acts">' +
        btn('temp-open', t('act.temp'), { pkg: 'ios:' + r.id }) + btn('reg-del', t('act.remove'), { i: i }) + '</div>' + picker + '</li>';
    }).join('');
    var ocrBody = '';
    if (ui.ocr) {
      ocrBody = ui.ocr.items.length
        ? '<p>' + esc(t('ocr.found')) + '</p><ul class="checks" id="ocr-list">' + ui.ocr.items.map(function (it, i) {
            return '<li class="chk"><label><input type="checkbox" data-chg="ocr-item" data-i="' + i + '"' + (it.on ? ' checked' : '') + '><span>' + esc(it.name) +
              (it.ai ? ' <span class="chip ai">' + esc(t('badge.ai.probable')) + '</span>' : '') + '</span></label></li>'; }).join('') + '</ul>' +
          '<div class="acts">' + btn('ocr-add', t('ocr.add'), {}, 'btn primary') + '</div>'
        : '<p class="banner" id="ocr-none">' + esc(t('ocr.none')) + '</p>';
    }
    var ocrCard = '<section class="card" id="ocr"><h2>' + esc(t('ocr.title')) + '</h2><p>' + esc(t('ocr.desc')) + '</p>' +
      '<div class="acts">' + btn('ocr-pick', t('ocr.pick'), {}, 'btn primary') + '</div>' + ocrBody + '<p class="muted small">' + esc(t('ocr.note')) + '</p></section>';
    return header() + ocrCard + '<section class="card"><h2>' + esc(t('ios.reg.title')) + '</h2><p>' + esc(t('ios.reg.desc')) + '</p>' +
      '<form id="regform" class="row"><label class="sr" for="regname">' + esc(t('ios.reg.ph')) + '</label><input id="regname" class="inp" placeholder="' + esc(t('ios.reg.ph')) + '" autocomplete="off">' +
      '<button class="btn primary" type="submit">' + esc(t('act.add')) + '</button></form></section>' +
      (items ? '<ul class="apps">' + items + '</ul>' : '<p class="muted">' + esc(t('ios.reg.empty')) + '</p>') + tempsBlock();
  }
  function tempsBlock() {
    var now = Date.now();
    var l = S.temps.filter(function (x) { return x.at > now; });
    if (!l.length) return '';
    return '<section class="card"><h2>' + esc(t('temp.list')) + '</h2><ul class="list">' + l.map(function (x) {
      return '<li class="row"><div><strong>' + esc(x.label) + '</strong><span class="muted small">' + esc(t('temp.at', { when: fmtTime(x.at) })) + '</span></div>' +
        btn('temp-cancel', t('act.cancel'), { id: x.id }) + '</li>';
    }).join('') + '</ul></section>';
  }

  // ---- monitor
  function viewMonitor() {
    var h = header() + '<section class="card"><h2>' + esc(t('monitor.title')) + '</h2><p>' + esc(t('monitor.desc')) + '</p>';
    if (!isAndroid && !demo()) return h + '<p class="banner">' + esc(t('monitor.na')) + '</p></section>';
    var iv = Data.WATCH_MINUTES.map(function (m) { return '<option value="' + m + '"' + (S.watchMin === m ? ' selected' : '') + '>' + esc(fmtMin(m)) + '</option>'; }).join('');
    var ev = ui.events.length ? '<ul class="list">' + ui.events.map(function (e) {
      return '<li class="row"><div><strong>' + esc(e.label) + '</strong><span class="muted small">' + esc(t('kind.' + Core.eventKindKey(e.kind))) + ' · ' + esc(fmtTime(e.t)) + '</span></div>' +
        btn('open', t('act.app'), { target: 'app', pkg: e.pkg }) + '</li>';
    }).join('') + '</ul>' : '<p class="muted">' + esc(t('monitor.noevents')) + '</p>';
    return h +
      '<label class="switch"><input type="checkbox" data-chg="watch"' + (ui.watching ? ' checked' : '') + '><span>' + esc(t('monitor.on')) + '</span></label>' +
      '<label class="lbl" for="iv">' + esc(t('monitor.interval')) + '</label><select id="iv" class="inp" data-chg="interval">' + iv + '</select>' +
      '<p class="muted small">' + esc(t('monitor.note')) + '</p>' +
      '<div class="acts">' + btn('check-now', t('monitor.check'), {}) + btn('baseline', t('monitor.baseline'), {}) + '</div></section>' +
      '<section class="card"><h2>' + esc(t('monitor.events')) + '</h2>' + ev +
      (ui.events.length ? btn('clear-events', t('monitor.clear'), {}) : '') + '</section>';
  }

  // ---- dovezi
  function captureCard() {
    var c = ui.capture, body;
    if (!isAndroid) body = '<p class="muted">' + esc(t('capture.na')) + '</p>';
    else if (!c.shot && !c.rec) body = '<p class="banner">' + esc(t('capture.na')) + '</p>';
    else {
      body = (c.recording ? '<p class="banner alert" role="alert">' + esc(t('capture.rec')) + '</p>' : '') +
        '<p>' + esc(c.shots ? t('capture.shots', { n: c.shots, when: fmtTime(c.last) }) : t('capture.idle')) + '</p>';
    }
    return '<section class="card" id="capture"><h2>' + esc(t('capture.title')) + '</h2><p>' + esc(t('capture.desc')) + '</p>' + body +
      '<p class="muted small">' + esc(t('capture.note')) + '</p></section>';
  }
  function shareCard() {
    var body;
    if (!S.scan) body = '<p class="muted">' + esc(t('share.needscan')) + '</p>';
    else {
      var d = Core.deviceRisk(apps()), txt = Core.shareSummary(d, S.scan.ts), c = d.counts, qr = '';
      try { qr = QR ? QR.svg(txt, t('share.title')) : ''; } catch (e) { qr = ''; }
      body = '<div class="qrwrap">' + qr + '</div>' +
        '<p class="center"><strong>' + esc(t('share.line', { risk: d.risk, notif: c.notif, reads: c.reads, ai: c.ai, ime: c.ime })) + '</strong></p>' +
        '<p class="muted small center">' + esc(t('home.lastscan', { when: fmtTime(S.scan.ts) })) + '</p>' +
        '<div class="acts">' + btn('share-copy', t('share.copy'), {}) + '</div>';
    }
    return '<section class="card" id="share"><h2>' + esc(t('share.title')) + '</h2><p>' + esc(t('share.desc')) + '</p>' + body +
      '<p class="muted small">' + esc(t('share.note')) + '</p></section>';
  }
  function namesOf(list) { return list.map(function (a) { return a.label; }).join(', ') || t('ch.none'); }
  function decoyCard() {
    var d = ui.decoy, body = '';
    if (d.active) {
      body = '<p class="banner" role="status">' + esc(t('decoy.active', { when: fmtTime(d.started) })) + '</p>' +
        '<div class="acts">' + btn('decoy-stop', t('decoy.stop'), {}, 'btn primary') + '</div>';
    } else {
      body = '<div class="acts">' + btn('decoy-start', t('decoy.start'), {}, 'btn primary') + '</div>';
    }
    var r = ui.decoyResult, res = '';
    if (r && !d.active) {
      var what = r.events.map(function (e) { return t('decoy.e.' + e.type, { text: e.text || '' }) + ' (' + fmtTime(e.t) + ')'; }).join('; ');
      res = '<p class="banner' + (r.level === 'program' ? ' alert' : '') + '" role="status" id="decoy-result">' +
        esc(r.level === 'none' ? t('decoy.v.none') : t('decoy.v.' + r.level, { what: what })) + '</p>';
      if (r.level !== 'none') res += '<p class="muted small">' + esc(t('decoy.who', { apps: namesOf(apps().filter(function (a) { return a.notif; })) })) + '</p>';
    }
    return '<section class="card" id="decoy"><h2>' + esc(t('decoy.title')) + '</h2><p>' + esc(t('decoy.desc')) + '</p>' + body + res + '</section>';
  }
  var MIRROR_SECONDS = 20;
  function mirrorCard() {
    var m = ui.mirror, res = '';
    if (m) {
      var s = Math.max(1, Math.round(m.ms / 1000));
      res = '<p class="banner' + (m.reads ? ' alert' : '') + '" role="status" id="mirror-result">' +
        esc(m.reads ? t('mirror.r.read', { n: m.reads, s: s }) : t('mirror.r.none', { s: s })) +
        (m.actions ? ' ' + esc(t('mirror.r.acted', { n: m.actions })) : '') +
        (m.reads && m.touches ? ' ' + esc(t('mirror.r.touch', { n: m.touches })) : '') + '</p>';
      if (m.reads) res += '<p class="muted small">' + esc(t('mirror.who', { apps: namesOf(apps().filter(function (a) { return a.readsScreen; })) })) + '</p>';
    }
    return '<section class="card" id="mirror"><h2>' + esc(t('mirror.title')) + '</h2><p>' + esc(t('mirror.desc')) + '</p>' +
      '<div class="acts">' + btn('mirror-start', t('mirror.start', { n: MIRROR_SECONDS }), {}, 'btn primary') + '</div>' + res +
      '<p class="muted small">' + esc(t('mirror.note')) + '</p></section>';
  }
  function quarantineCard() {
    var ai = apps().filter(function (a) { return a.ai && !a.system; }), q = S.quarantine, body;
    var head = '<section class="card" id="quarantine"><h2>' + esc(t('quarantine.title')) + '</h2><p>' + esc(t('quarantine.desc')) + '</p>';
    if (!q && !ai.length) return head + '<p class="muted">' + esc(t(S.scan ? 'quarantine.none' : 'share.needscan')) + '</p></section>';
    var opts = ai.map(function (a) { return '<option value="' + esc(a.pkg) + '"' + (q && q.pkg === a.pkg ? ' selected' : '') + '>' + esc(a.label) + '</option>'; }).join('');
    if (q && !ai.some(function (a) { return a.pkg === q.pkg; })) opts = '<option value="' + esc(q.pkg) + '" selected>' + esc(q.label) + '</option>' + opts;
    var cur = q || { pkg: ai[0].pkg, label: ai[0].label };
    body = '<label class="lbl" for="qsel">' + esc(t('quarantine.pick')) + '</label><select id="qsel" class="inp" data-chg="quarantine">' + opts + '</select>' +
      '<ol class="plain steps"><li>' + esc(t('quarantine.s1')) + '</li><li>' + esc(t('quarantine.s2', { app: cur.label })) + '</li><li>' +
      esc(t('quarantine.s3', { app: cur.label })) + '</li><li>' + esc(t('quarantine.s4')) + '</li></ol>' +
      '<div class="acts">' + (ui.sdk >= 35 || !isAndroid ? btn('open', t('quarantine.open.private'), { target: 'privatespace' }) : '') +
      btn('open', t('quarantine.open.users'), { target: 'users' }) +
      btn('open', t('quarantine.open.app', { app: cur.label }), { target: 'app', pkg: cur.pkg }) +
      btn('quarantine-check', t('quarantine.check'), { pkg: cur.pkg, label: cur.label }, 'btn small primary') + '</div>' +
      (ui.quarantineMsg ? '<p class="banner" role="status" id="quarantine-result">' + esc(ui.quarantineMsg) + '</p>' : '');
    return head + body + '<p class="muted small">' + esc(t('quarantine.note')) + '</p></section>';
  }
  function labelOf(pkg) {
    if (!pkg) return t('probe.any');
    return nameOf(pkg, apps()) || Data.MESSAGING[pkg] || pkg;
  }
  function listenerGate() {
    var L = ui.listener;
    if (!isAndroid) return '<p class="muted">' + esc(t('err.native')) + '</p>';
    if (!L || !L.enabled) {
      return '<p class="banner">' + esc(t('listener.need')) + '</p><div class="acts">' + btn('open', t('listener.grant'), { target: 'ownlistener' }, 'btn primary') + '</div>';
    }
    return '';
  }
  function listenerFoot() {
    var L = ui.listener;
    if (!L || !L.enabled) return '';
    return '<p class="muted small">' + esc(t('listener.on')) + '</p><div class="acts">' + btn('open', t('listener.revoke'), { target: 'ownlistener' }) + '</div>';
  }
  function probeCard() {
    var head = '<section class="card" id="probe"><h2>' + esc(t('probe.title')) + '</h2><p>' + esc(t('probe.desc')) + '</p>';
    var gate = listenerGate();
    if (gate) return head + gate + '</section>';
    var pr = ui.listener.probe || {}, body;
    var installed = apps().filter(function (a) { return Data.MESSAGING[a.pkg]; });
    var opts = '<option value="">' + esc(t('probe.any')) + '</option>' + installed.map(function (a) {
      return '<option value="' + esc(a.pkg) + '"' + (ui.probePkg === a.pkg ? ' selected' : '') + '>' + esc(a.label) + '</option>'; }).join('');
    if (pr.active) {
      body = '<p class="code" id="probe-code">' + esc(t('probe.code', { code: pr.code })) + '</p><p>' + esc(t('probe.how')) + '</p>' +
        '<p class="banner" role="status">' + esc(t('probe.running', { when: fmtTime(pr.until) })) + '</p>' +
        '<div class="acts">' + btn('probe-result', t('probe.result'), {}, 'btn primary') + '</div>';
    } else {
      body = '<label class="lbl" for="psel">' + esc(t('probe.pick')) + '</label><select id="psel" class="inp" data-chg="probe-pkg">' + opts + '</select>' +
        '<p class="code" id="probe-code">' + esc(t('probe.code', { code: ui.probeCode })) + '</p><p>' + esc(t('probe.how')) + '</p>' +
        '<div class="acts">' + btn('probe-start', t('probe.start', { n: Data.PROBE_MINUTES }), {}, 'btn primary') + '</div>';
    }
    var res = '';
    if (ui.probeShown) {
      var v = Core.probeVerdict(pr), app = labelOf(pr.exposed && pr.hitPkg ? pr.hitPkg : pr.pkg);
      res = '<p class="banner' + (v === 'exposed' ? ' alert' : '') + '" role="status" id="probe-result">' + esc(t('probe.v.' + v, { app: app, n: pr.seen || 0 })) + '</p>';
    }
    return head + body + res + listenerFoot() + '</section>';
  }
  function journalCard() {
    var head = '<section class="card" id="journal"><h2>' + esc(t('journal.title')) + '</h2><p>' + esc(t('journal.desc')) + '</p>';
    var gate = listenerGate();
    if (gate) return head + gate + '</section>';
    var L = ui.listener, day = Core.journalDay(L.journal, L.today);
    var others = apps().filter(function (a) { return a.notif; }).length;
    var scope = '<label class="lbl" for="jscope">' + esc(t('journal.scope')) + '</label><select id="jscope" class="inp" data-chg="journal-scope">' +
      '<option value="msg"' + (S.journalAll ? '' : ' selected') + '>' + esc(t('journal.scope.msg')) + '</option>' +
      '<option value="all"' + (S.journalAll ? ' selected' : '') + '>' + esc(t('journal.scope.all')) + '</option></select>';
    var today = day.n
      ? '<p id="journal-today"><strong>' + esc(t('journal.today', { n: day.n, k: day.rows.length, m: others })) + '</strong></p>' +
        (others ? '' : '<p class="muted small">' + esc(t('journal.nolisteners')) + '</p>')
      : '<p class="muted" id="journal-today">' + esc(t('journal.today.none')) + '</p>';
    var days = Object.keys(L.journal || {}).sort().reverse().slice(0, 7).map(function (d) {
      var x = Core.journalDay(L.journal, d);
      return '<h3>' + esc(d) + '</h3><ul class="list">' + x.rows.map(function (r) {
        return '<li class="row"><div><strong>' + esc(labelOf(r.pkg)) + '</strong><span class="muted small">' + esc(t('journal.row', { n: r.n, x: r.withText })) + '</span></div></li>'; }).join('') + '</ul>';
    }).join('');
    return head + '<label class="switch"><input type="checkbox" data-chg="journal"' + (L.journalOn ? ' checked' : '') + '><span>' + esc(t('journal.on')) + '</span></label>' +
      scope + today + days + (days ? '<div class="acts">' + btn('journal-clear', t('journal.clear'), {}) + '</div>' : '') + listenerFoot() + '</section>';
  }
  function viewProof() {
    return header() + '<section class="card soft"><h2>' + esc(t('proof.title')) + '</h2><p>' + esc(t('proof.intro')) + '</p></section>' +
      decoyCard() + mirrorCard() + probeCard() + journalCard() + captureCard() + quarantineCard() + shareCard();
  }

  // ---- ghid
  function viewGuide() {
    var items = Data.CHECKLIST.filter(function (i) { return Core.applicable(i, guidePlatform); }).map(function (i) {
      return '<li class="chk"><label><input type="checkbox" data-chg="check" data-id="' + i.id + '"' + (S.done[i.id] ? ' checked' : '') + '><span><strong>' + esc(t('check.' + i.id)) + '</strong><span class="muted small block">' + esc(t('check.' + i.id + '.d')) + '</span></span></label></li>';
    }).join('');
    var p = Core.progress(Data.CHECKLIST, S.done, guidePlatform);
    var paths = ['android', 'ios'].map(function (os) {
      var n = os === 'android' ? 4 : 3, lis = '';
      for (var k = 1; k <= n; k++) lis += '<li>' + esc(t('paths.' + os + '.' + k)) + '</li>';
      return '<h3>' + esc(t('paths.' + os + '.title')) + '</h3><ul class="plain">' + lis + '</ul>';
    }).join('');
    return header() + '<section class="card"><h2>' + esc(t('guide.title')) + '</h2><p>' + esc(t('guide.intro')) + '</p>' +
      '<progress max="100" value="' + p.pct + '"></progress><p class="muted small">' + esc(t('guide.progress', { done: p.done, total: p.total })) + '</p>' +
      '<ul class="checks">' + items + '</ul></section>' +
      '<section class="card"><h2>' + esc(t('guide.signal')) + '</h2><p>' + esc(t('signal.body')) + '</p><ul class="plain"><li>' + esc(t('signal.android')) + '</li><li>' + esc(t('signal.ios')) + '</li></ul><p class="muted small">' + esc(t('signal.note')) + '</p></section>' +
      '<section class="card"><details><summary>' + esc(t('guide.paths')) + '</summary>' + paths + '</details></section>' +
      '<section class="card"><h2>' + esc(t('guide.others')) + '</h2><p>' + esc(t('others.body')) + '</p><blockquote>' + esc(t('others.msg')) + '</blockquote>' + btn('copy-msg', t('act.copy'), {}) + '</section>' +
      '<section class="card"><h2>' + esc(t('guide.weekly')) + '</h2><p class="muted">' + esc(t('weekly.desc')) + '</p>' +
      '<label class="switch"><input type="checkbox" data-chg="weekly"' + (S.weekly ? ' checked' : '') + '><span>' + esc(t('guide.weekly')) + '</span></label></section>';
  }

  // ---- setări
  function viewSettings() {
    var langs = I18n.langs.map(function (l) { return '<option value="' + l + '" lang="' + l + '"' + (lang() === l ? ' selected' : '') + '>' + esc(I18n.names[l]) + '</option>'; }).join('');
    var themes = ['auto', 'dark', 'light'].map(function (k) { return '<option value="' + k + '"' + (S.theme === k ? ' selected' : '') + '>' + esc(t('theme.' + k)) + '</option>'; }).join('');
    var limits = [1, 2, 3, 4, 5].map(function (n) { return '<li>' + esc(t('about.l' + n)) + '</li>'; }).join('');
    return header() + '<section class="card"><h2>' + esc(t('settings.title')) + '</h2>' +
      '<label class="lbl" for="lg">' + esc(t('settings.lang')) + '</label><select id="lg" class="inp" data-chg="lang">' + langs + '</select>' +
      '<label class="lbl" for="th">' + esc(t('settings.theme')) + '</label><select id="th" class="inp" data-chg="theme">' + themes + '</select>' +
      '<label class="lbl" for="tm">' + esc(t('settings.term')) + '</label><select id="tm" class="inp" data-chg="term">' +
      Data.TERM_DAYS.map(function (n) { return '<option value="' + n + '"' + (S.termDays === n ? ' selected' : '') + '>' + esc(t('term.days', { n: n })) + '</option>'; }).join('') +
      '</select><p class="muted small">' + esc(t('settings.term.d')) + '</p>' +
      (isAndroid ? '<label class="switch"><input type="checkbox" data-chg="secure"' + (ui.secure ? ' checked' : '') + '><span>' + esc(t('settings.secure')) + '</span></label><p class="muted small">' + esc(t('settings.secure.d')) + '</p>' : '') +
      '<div class="acts">' + (S.scan ? btn('export', t('settings.export'), {}) : '') + btn('reset', t('settings.reset'), {}, 'btn small danger') + '</div></section>' +
      (isAndroid ? shizukuCard() : '') +
      '<section class="card"><h2>' + esc(t('about.title')) + '</h2><p>' + esc(t('about.privacy')) + '</p><h3>' + esc(t('about.limits.title')) + '</h3><ul class="plain">' + limits + '</ul>' +
      '<p class="muted small">' + esc(t('about.src')) + '</p><p class="muted small">' + esc(t('about.version', { v: VERSION })) + '</p></section>';
  }

  function shizukuCard() {
    var z = ui.shizuku, k = !z.installed ? 'missing' : !z.running ? 'stopped' : z.granted ? 'ready' : 'ask';
    return '<section class="card" id="shizuku"><h2>' + esc(t('shizuku.title')) + '</h2><p>' + esc(t('shizuku.desc')) + '</p>' +
      '<p class="banner" role="status" id="shizuku-state">' + esc(t('shizuku.s.' + k)) + '</p>' +
      (k === 'ask' ? '<div class="acts">' + btn('shizuku-request', t('shizuku.request'), {}, 'btn primary') + '</div>' : '') +
      '<p class="muted small">' + esc(t('shizuku.note')) + '</p></section>';
  }

  function render() {
    document.documentElement.lang = lang();
    document.documentElement.setAttribute('data-theme', S.theme === 'auto' ? '' : S.theme);
    var v = { home: viewHome, apps: viewApps, monitor: viewMonitor, proof: viewProof, guide: viewGuide, settings: viewSettings }[ui.tab]();
    $('view').innerHTML = v;
    renderNav();
  }

  // ---------------------------------------------------------------- acțiuni
  var toastTimer;
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 3200);
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      ta.remove(); return ok;
    }
  }

  async function ensureNotif() {
    if (!LN) return true;
    try {
      var p = await LN.checkPermissions();
      if (p.display !== 'granted') p = await LN.requestPermissions();
      return p.display === 'granted';
    } catch (e) { return false; }
  }

  // Textele notificărilor create de partea nativă (în limba aleasă).
  function syncTexts() {
    if (!Straja) return;
    var o = { title: t('monitor.notif.title'), channel: t('monitor.notif.channel') };
    Core.KIND_KEYS.forEach(function (k) { o['kind.' + k] = t('kind.' + k); });
    try { Straja.setTexts({ texts: o }); } catch (e) { /* notificările folosesc engleza */ }
  }

  async function doScan(silent) {
    if (!silent) { ui.busy = true; render(); }
    try {
      var res = Straja ? await Straja.scan() : Data.demoScan();
      S.scan = { apps: res.apps || [], assistantPkg: res.assistantPkg || '', ts: res.ts || Date.now() };
      var sigNow = Core.signatureMap(S.scan.apps), dif = Core.diffScans(S.lastSig, sigNow);
      S.scanDiff = dif ? { n: dif.grown.length, m: dif.gone.length } : null;
      S.lastSig = sigNow;
      // termenul de valabilitate: reținem când am văzut prima dată un acces sensibil și uităm ce a dispărut
      var seen = {}, rev = {};
      S.scan.apps.forEach(function (a) {
        if (!Core.sensitive(a)) return;
        seen[a.pkg] = S.firstSeen[a.pkg] || S.scan.ts;
        if (S.reviewed[a.pkg]) rev[a.pkg] = S.reviewed[a.pkg];
      });
      S.firstSeen = seen; S.reviewed = rev;
      save();
      if (Straja) {
        var c = await Straja.checkNow({ lang: lang() });
        var n = (c.events || []).length;
        var e = await Straja.events();
        ui.events = e.events || [];
        if (n) toast(t('monitor.new', { n: n }));
      }
    } catch (e) {
      if (!silent) toast(t('err.scan'));
    }
    ui.busy = false; render();
  }

  async function openSettings(target, pkg) {
    if (!Straja) { toast('(demo) ' + target + (pkg ? ' · ' + pkg : '')); return; }
    try { await Straja.openSettings({ target: target, pkg: pkg || '' }); } catch (e) { toast(t('err.settings')); }
  }

  async function scheduleTemp(pkg, label, min) {
    ui.tempFor = null;
    if (!LN) { toast(t('temp.set', { app: label, when: fmtMin(min) }) + ' (demo)'); render(); return; }
    if (!(await ensureNotif())) { toast(t('temp.denied')); render(); return; }
    var id = 2000 + Math.floor(Math.random() * 1000000);
    var at = new Date(Date.now() + min * 60000);
    // cu Shizuku aprobat, accesul chiar este retras la termen; altfel rămâne doar memento-ul
    if (Straja && ui.shizuku.granted && pkg.indexOf('ios:') !== 0) {
      try {
        await Straja.autoRevoke({ id: id, at: at.getTime(), pkg: pkg, label: label, title: t('temp.notif.title'),
          ok: t('temp.auto.ok'), fail: t('temp.auto.fail'), channel: t('monitor.notif.channel') });
        S.temps.push({ id: id, pkg: pkg, label: label, at: at.getTime(), auto: true });
        save();
        toast(t('temp.set', { app: label, when: fmtMin(min) }) + ' ' + t('temp.auto'));
        render(); return;
      } catch (e) { /* programarea nativă a eșuat: continuăm cu memento-ul */ }
    }
    try {
      await LN.schedule({ notifications: [{ id: id, title: t('temp.notif.title'), body: t('temp.notif.body', { app: label }), schedule: { at: at, allowWhileIdle: true }, extra: { pkg: pkg } }] });
      S.temps.push({ id: id, pkg: pkg, label: label, at: at.getTime() });
      save();
      toast(t('temp.set', { app: label, when: fmtMin(min) }));
    } catch (e) { toast(t('err.settings')); }
    render();
  }

  async function setWeekly(on) {
    if (on && !(await ensureNotif())) { toast(t('temp.denied')); render(); return; }
    if (LN) {
      try {
        if (on) await LN.schedule({ notifications: [{ id: 1001, title: t('weekly.notif.title'), body: t('weekly.notif.body'), schedule: { on: { weekday: 2, hour: 10, minute: 0 }, allowWhileIdle: true } }] });
        else await LN.cancel({ notifications: [{ id: 1001 }] });
      } catch (e) { /* reminderul nu s-a putut programa */ }
    }
    S.weekly = on; save(); render();
  }

  async function setWatch(on) {
    if (!Straja) { ui.watching = on; render(); return; }
    try {
      if (on) await ensureNotif();
      var r = await Straja.watch({ enabled: on, minutes: S.watchMin, lang: lang() });
      ui.watching = !!r.watching;
    } catch (e) { ui.watching = false; toast(t('err.scan')); }
    render();
  }

  var actions = {
    tab: function (el) { ui.tab = el.dataset.v; ui.tempFor = null; render(); window.scrollTo(0, 0); },
    scan: function () { return doScan(false); },
    open: function (el) { return openSettings(el.dataset.target, el.dataset.pkg); },
    filter: function (el) { ui.filter = el.dataset.v; render(); },
    'temp-open': function (el) { ui.tempFor = ui.tempFor === el.dataset.pkg ? null : el.dataset.pkg; render(); },
    'temp-set': function (el) { return scheduleTemp(el.dataset.pkg, el.dataset.label, parseInt(el.dataset.min, 10)); },
    'temp-cancel': async function (el) {
      var id = parseInt(el.dataset.id, 10);
      try { if (LN) await LN.cancel({ notifications: [{ id: id }] }); } catch (e) { /* deja executat */ }
      var tmp = S.temps.filter(function (x) { return x.id === id; })[0];
      try { if (Straja && tmp && tmp.auto) await Straja.autoRevoke({ id: id, pkg: tmp.pkg, cancel: true }); } catch (e) { /* idem */ }
      S.temps = S.temps.filter(function (x) { return x.id !== id; }); save(); render();
    },
    'mark-ai': function (el) {
      var i = S.userAi.indexOf(el.dataset.pkg);
      if (i >= 0) S.userAi.splice(i, 1); else S.userAi.push(el.dataset.pkg);
      save(); render();
    },
    review: function (el) { S.reviewed[el.dataset.pkg] = Date.now(); save(); toast(t('review.done')); render(); },
    'show-stale': function () { ui.tab = 'apps'; ui.filter = 'stale'; render(); window.scrollTo(0, 0); },
    'share-copy': async function () {
      var d = Core.deviceRisk(apps());
      toast((await copy(Core.shareSummary(d, S.scan && S.scan.ts))) ? t('others.copied') : t('err.settings'));
    },
    'shizuku-request': async function () {
      if (!Straja) return;
      try { ui.shizuku = await Straja.shizukuRequest(); } catch (e) { toast(t('err.settings')); }
      render();
    },
    kill: async function (el) {
      var pkg = el.dataset.pkg, label = el.dataset.label;
      if (!Straja || !window.confirm(t('kill.confirm', { app: label }))) return;
      var r;
      try { r = await Straja.revoke({ pkg: pkg, kinds: ['notif', 'a11y', 'perms'] }); }
      catch (e) { r = { ok: false, failed: [String(e && e.message || e)] }; }
      await doScan(true);
      toast(r.ok ? t('kill.ok', { app: label }) : t('kill.fail', { err: (r.failed || []).join('; ').slice(0, 160) }));
    },
    'ocr-pick': async function () {
      var P = isIos ? plugin('StrajaOcr') : null;
      if (!P) { toast(t('err.settings')); return; }
      var res = await P.pick();
      ui.ocr = { items: Core.ocrCandidates(res.pages || [], Data.KNOWN_AI).map(function (c) { return { name: c.name, ai: c.ai, on: c.ai }; }) };
      render();
    },
    'ocr-add': function () {
      var have = S.registry.map(function (r) { return r.name.toLowerCase(); });
      ui.ocr.items.forEach(function (it, i) {
        if (!it.on || have.indexOf(it.name.toLowerCase()) >= 0) return;
        S.registry.push({ id: Date.now().toString(36) + i, name: it.name.slice(0, 60) });
      });
      ui.ocr = null; save(); render();
    },
    'probe-start': async function () {
      if (!Straja) { toast(t('err.native')); return; }
      ui.probeShown = false;
      ui.listener = await Straja.probeStart({ pkg: ui.probePkg, code: ui.probeCode, minutes: Data.PROBE_MINUTES });
      render();
    },
    'probe-result': async function () {
      if (!Straja) return;
      var st = await Straja.listenerStatus();
      // oprim proba doar când avem un răspuns; altfel utilizatorul mai poate aștepta mesajul
      if (st.probe && (st.probe.exposed || st.probe.seen > 0)) { await Straja.probeStop(); st.probe.active = false; ui.probeCode = Core.probeWord(); }
      ui.listener = st; ui.probeShown = true; render();
    },
    'journal-clear': async function () {
      if (!Straja) return;
      ui.listener = await Straja.journalSet({ enabled: !!(ui.listener && ui.listener.journalOn), scope: journalScope(), clear: true }); render();
    },
    'decoy-start': async function () {
      if (!Straja) { toast(t('err.native')); return; }
      if (!(await ensureNotif())) { toast(t('temp.denied')); return; }
      ui.decoyResult = null;
      ui.decoy = await Straja.decoyStart({ title: t('decoy.n.title'), text: t('decoy.n.text', { code: Core.code6() }),
        reply: t('decoy.n.reply'), read: t('decoy.n.read'), channel: t('decoy.channel') });
      render();
    },
    'decoy-stop': async function () {
      if (!Straja) return;
      var st = await Straja.decoyStatus();
      ui.decoyResult = Core.decoyVerdict(st.events || []);
      ui.decoy = await Straja.decoyStop();
      render();
    },
    'mirror-start': async function () {
      if (!Straja) { toast(t('err.native')); return; }
      ui.mirror = await Straja.mirror({ seconds: MIRROR_SECONDS, title: t('mirror.screen.title'),
        text: t('mirror.screen.text', { code: Core.code6() }), count: t('mirror.screen.count'), done: t('mirror.screen.done') });
      render();
      var el = $('mirror'); if (el && el.scrollIntoView) el.scrollIntoView();
    },
    'quarantine-check': async function (el) {
      var pkg = el.dataset.pkg, label = el.dataset.label;
      S.quarantine = { pkg: pkg, label: label }; save();
      await doScan(true);
      var still = S.scan.apps.some(function (a) { return a.pkg === pkg; });
      ui.quarantineMsg = t(still ? 'quarantine.still' : 'quarantine.ok', { app: label });
      render();
    },
    trust: function (el) {
      var i = S.trusted.indexOf(el.dataset.pkg);
      if (i >= 0) S.trusted.splice(i, 1); else S.trusted.push(el.dataset.pkg);
      save(); render();
    },
    'check-now': async function () {
      if (!Straja) { toast(t('monitor.none')); return; }
      var c = await Straja.checkNow({ lang: lang() }); var n = (c.events || []).length;
      var e = await Straja.events(); ui.events = e.events || [];
      toast(n ? t('monitor.new', { n: n }) : t('monitor.none')); render();
    },
    baseline: async function () { if (Straja) await Straja.acceptBaseline(); toast(t('monitor.baselineok')); },
    'clear-events': async function () { if (Straja) await Straja.clearEvents(); ui.events = []; render(); },
    'copy-msg': async function () { toast((await copy(t('others.msg'))) ? t('others.copied') : t('err.settings')); },
    export: async function () {
      var list = apps(), d = Core.deviceRisk(list);
      var txt = Core.buildReport(t, { device: d, apps: Core.sortApps(list), ts: S.scan && S.scan.ts });
      toast((await copy(txt)) ? t('settings.export.done') : t('err.settings'));
    },
    reset: async function () {
      if (!window.confirm(t('settings.reset.confirm'))) return;
      try { if (LN) { await LN.cancel({ notifications: S.temps.map(function (x) { return { id: x.id }; }).concat([{ id: 1001 }]) }); } } catch (e) { /* nimic de anulat */ }
      try { if (Straja) { await Straja.watch({ enabled: false }); await Straja.clearEvents(); } } catch (e) { /* idem */ }
      try { localStorage.removeItem(KEY); } catch (e) { /* idem */ }
      S = load(); ui.events = []; ui.watching = false; ui.tab = 'home'; render();
    },
    'reg-del': function (el) { S.registry.splice(parseInt(el.dataset.i, 10), 1); save(); render(); }
  };

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-act]');
    if (!el || el.disabled) return;
    var f = actions[el.dataset.act];
    if (f) { var r = f(el); if (r && r.catch) r.catch(function () { toast(t('err.settings')); }); }
  });

  document.addEventListener('change', function (ev) {
    var el = ev.target, k = el.dataset && el.dataset.chg;
    if (!k) return;
    if (k === 'check') { if (el.checked) S.done[el.dataset.id] = true; else delete S.done[el.dataset.id]; save(); render(); }
    else if (k === 'weekly') setWeekly(el.checked);
    else if (k === 'watch') setWatch(el.checked);
    else if (k === 'interval') { S.watchMin = parseInt(el.value, 10); save(); if (ui.watching) setWatch(true); }
    else if (k === 'lang') { S.lang = el.value; save(); syncTexts(); if (S.weekly) setWeekly(true); render(); }
    else if (k === 'theme') { S.theme = el.value; save(); render(); }
    else if (k === 'probe-pkg') { ui.probePkg = el.value; }
    else if (k === 'ocr-item') { if (ui.ocr && ui.ocr.items[el.dataset.i]) ui.ocr.items[el.dataset.i].on = el.checked; }
    else if (k === 'journal' || k === 'journal-scope') {
      if (!Straja) return;
      var on = k === 'journal' ? el.checked : !!(ui.listener && ui.listener.journalOn);
      if (k === 'journal-scope') { S.journalAll = el.value === 'all'; save(); }
      Straja.journalSet({ enabled: on, scope: journalScope() }).then(function (st) { ui.listener = st; render(); });
    }
    else if (k === 'quarantine') {
      var lab = el.options[el.selectedIndex] ? el.options[el.selectedIndex].textContent : el.value;
      S.quarantine = { pkg: el.value, label: lab }; ui.quarantineMsg = null; save(); render();
    }
    else if (k === 'term') { S.termDays = parseInt(el.value, 10); save(); render(); }
    else if (k === 'secure') {
      ui.secure = el.checked;
      if (Straja) Straja.setSecure({ enabled: el.checked });
    }
  });

  document.addEventListener('input', function (ev) {
    if (ev.target.id === 'q') { ui.q = ev.target.value; var l = $('applist'); if (l) l.innerHTML = appListHtml(); var cn = $('applist-n'); if (cn) cn.textContent = countText(); }
  });

  document.addEventListener('submit', function (ev) {
    if (ev.target.id !== 'regform') return;
    ev.preventDefault();
    var inp = $('regname'), name = inp.value.trim();
    if (!name) return;
    S.registry.push({ id: Date.now().toString(36), name: name.slice(0, 60) });
    save(); render();
  });

  // La revenirea din Setări (după ce utilizatorul a retras un acces), rescanăm discret.
  function onResume() {
    if (document.hidden || !Straja) return;
    refreshListener().then(function () { if (ui.tab === 'proof' || ui.tab === 'settings') render(); });
    if (!S.scan) return;
    var now = Date.now();
    if (now - ui.lastAuto < 3000) return;
    ui.lastAuto = now;
    doScan(true);
  }
  function journalScope() { return S.journalAll ? '*' : Object.keys(Data.MESSAGING).join(','); }
  async function refreshListener() {
    if (!Straja) return;
    try {
      ui.listener = await Straja.listenerStatus();
    } catch (e) { /* plugin vechi */ }
    try { var z = await Straja.shizukuStatus(); if (z) ui.shizuku = z; } catch (e) { /* idem */ }
  }
  document.addEventListener('visibilitychange', onResume);

  async function init() {
    render();
    if (Straja) {
      try {
        var w = await Straja.watchStatus(); ui.watching = !!w.watching;
        var e = await Straja.events(); ui.events = e.events || [];
        var s = await Straja.getSecure(); ui.secure = !!s.secure;
        syncTexts();
      } catch (err) { /* plugin indisponibil: rămânem pe valorile implicite */ }
      await refreshListener();
      try {
        ui.decoy = await Straja.decoyStatus();
        var inf = await Straja.info(); ui.sdk = inf.sdk || 0;
      } catch (err) { /* plugin vechi */ }
      try {
        var cs = await Straja.captureStatus();
        ui.capture = { shot: !!cs.shot, rec: !!cs.rec, recording: !!cs.recording, shots: cs.shots || 0, last: cs.last || 0 };
        Straja.addListener('capture', function (ev) {
          if (!ev) return;
          if (ev.kind === 'rec') ui.capture.recording = !!ev.on;
          else { ui.capture.shots = ev.shots || ui.capture.shots + 1; ui.capture.last = ev.t || Date.now(); }
          if (ui.tab === 'proof') render();
        });
      } catch (err) { /* versiune veche de Android sau plugin vechi: martorul rămâne inactiv */ }
      render();
    }
    if (LN) {
      try {
        LN.addListener('localNotificationActionPerformed', function (ev) {
          var pkg = ev && ev.notification && ev.notification.extra && ev.notification.extra.pkg;
          if (pkg && Straja && pkg.indexOf('ios:') !== 0) openSettings('app', pkg);
        });
      } catch (err) { /* fără ascultător */ }
    }
  }

  window.__STRAJA__ = { state: function () { return S; }, ui: ui, render: render, doScan: doScan, actions: actions };
  init();
})();
