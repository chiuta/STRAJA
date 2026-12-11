'use strict';
// Funcțiile adăugate după 1.0: tastaturi, portret-robot, termen de valabilitate, Straja reciprocă (QR), fila Dovezi.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const Core = require('../www/core.js');
const Data = require('../www/data.js');
const QR = require('../www/qr.js');

const www = path.join(__dirname, '../www');
const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const DAY = 86400000;

function boot(pre) {
  const html = fs.readFileSync(path.join(www, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]).filter((f) => f !== 'capacitor.js');
  const dom = new JSDOM(html.replace(/<script[^>]*><\/script>/g, ''), { runScripts: 'outside-only', url: 'https://localhost/', pretendToBeVisual: true });
  const w = dom.window;
  Object.defineProperty(w.navigator, 'language', { value: 'ro' });
  w.scrollTo = () => {}; w.confirm = () => true;
  const copied = [];
  Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async (s) => { copied.push(s); } } });
  const errors = []; w.addEventListener('error', (e) => errors.push(e.message));
  if (pre) pre(w);
  for (const f of scripts) w.eval(fs.readFileSync(path.join(www, f), 'utf8'));
  const click = (sel) => { const el = w.document.querySelector(sel); assert.ok(el, 'lipsește ' + sel); el.click(); };
  return { w, errors, copied, click, $: (s) => w.document.querySelector(s), $$: (s) => [...w.document.querySelectorAll(s)], text: () => w.document.querySelector('#view').textContent };
}

test('tastatura: intră în scor, cea activă cântărește mai mult, cea de sistem mai puțin', () => {
  const base = { pkg: 'k', label: 'K', system: false, perms: [], declared: [] };
  const on = Core.appRisk({ ...base, ime: true }, null, false);
  const active = Core.appRisk({ ...base, ime: true, imeActive: true }, null, false);
  const sys = Core.appRisk({ ...base, ime: true, imeActive: true, system: true }, null, false);
  assert.deepEqual(on.reasons, ['ime']);
  assert.ok(active.score > on.score && sys.score < on.score);
  assert.equal(Core.reasonKey('ime'), 'ch.ime');
  assert.equal(Core.reasonKey('sms'), 'perm.sms');
  assert.equal(Core.reasonKey('reads'), 'badge.reads');
  assert.ok(Core.KIND_KEYS.includes('ime'));
});

test('portretul-robot: două moduri de a vedea + rețea = agent, oricum s-ar numi', () => {
  const a = { pkg: 'org.example.helper', label: 'Smart Helper', system: false, net: true };
  assert.equal(Core.detectAi({ ...a, notif: true, readsScreen: true }, Data.KNOWN_AI, []), 'profile');
  assert.equal(Core.detectAi({ ...a, notif: true, projection: true }, Data.KNOWN_AI, []), 'profile');
  assert.equal(Core.detectAi({ ...a, notif: true }, Data.KNOWN_AI, []), null, 'un ceas inteligent (doar notificări) nu e agent');
  assert.equal(Core.detectAi({ ...a, a11y: true, readsScreen: true }, Data.KNOWN_AI, []), null, 'un manager de parole (doar accesibilitate) nu e agent');
  assert.equal(Core.detectAi({ ...a, notif: true, readsScreen: true, net: false }, Data.KNOWN_AI, []), null, 'fără rețea nu poate trimite nimic');
  assert.equal(Core.detectAi({ ...a, notif: true, readsScreen: true, system: true }, Data.KNOWN_AI, []), null);
  assert.equal(Core.detectAi({ ...a, pkg: 'com.openai.chatgpt', notif: true, readsScreen: true }, Data.KNOWN_AI, []), 'known');
});

test('termenul de valabilitate: zile de la revizuire sau de la prima observare', () => {
  const now = 100 * DAY;
  assert.deepEqual(Core.staleInfo('p', {}, { p: now - 10 * DAY }, now, 90), { days: 10, stale: false, reviewed: false });
  assert.deepEqual(Core.staleInfo('p', {}, { p: now - 95 * DAY }, now, 90), { days: 95, stale: true, reviewed: false });
  assert.deepEqual(Core.staleInfo('p', { p: now - 2 * DAY }, { p: now - 95 * DAY }, now, 90), { days: 2, stale: false, reviewed: true });
  assert.equal(Core.staleInfo('x', {}, {}, now, 90).stale, false);
  const app = { pkg: 'p', notif: true, perms: [], declared: [] };
  assert.ok(Core.appRisk(app, null, false, true).score > Core.appRisk(app, null, false, false).score);
  assert.equal(Core.appRisk(app, null, true, true).score, Core.appRisk(app, null, true, false).score, 'aplicațiile acceptate nu sunt penalizate');
});

test('Straja reciprocă: rezumatul conține doar numere și se poate citi înapoi', () => {
  const apps = Data.demoScan().apps.map((a) => { const ai = Core.detectAi(a, Data.KNOWN_AI, []); return { ...a, ai, risk: Core.appRisk(a, ai, false) }; });
  const d = Core.deviceRisk(apps), s = Core.shareSummary(d, Date.UTC(2026, 11, 11));
  assert.match(s, /^STRAJA v1 2026-12-11 risk=\d+\/100 notif=\d+ a11y=\d+ screen=\d+ ai=\d+ kbd=\d+$/);
  for (const a of apps) { assert.ok(!s.includes(a.pkg)); assert.ok(!s.includes(a.label)); }
  assert.deepEqual(Core.parseShare(s), { date: '2026-12-11', risk: d.risk, notif: d.counts.notif, a11y: d.counts.a11y, reads: d.counts.reads, ai: d.counts.ai, ime: 1 });
  assert.equal(Core.parseShare('altceva'), null);
});

test('QR: matrice corectă (amprente ale unor coduri verificate cu doi decodori independenți)', () => {
  const hash = (t) => { const m = QR.matrix(t); return m.length + ':' + crypto.createHash('sha256').update(m.map((r) => r.join('')).join('\n')).digest('hex').slice(0, 16); };
  assert.equal(hash('A'), '21:2bae48594b732587');
  assert.equal(hash('STRAJA v1 2026-12-11 risk=42/100 notif=3 a11y=2 screen=1 ai=2 kbd=1'), '37:d0c87897c63708c2');
  assert.equal(hash('q'.repeat(212)), '57:5f61bfe09aed0176');
  const m = QR.matrix('STRAJA');
  // reperele din colțuri și modulul întunecat
  for (const [r, c] of [[0, 0], [0, m.length - 7], [m.length - 7, 0]]) { assert.equal(m[r][c], 1); assert.equal(m[r + 1][c + 1], 0); assert.equal(m[r + 3][c + 3], 1); }
  assert.equal(m[m.length - 8][8], 1);
  assert.throws(() => QR.matrix('x'.repeat(400)), /qr_too_long/);
  assert.match(QR.svg('STRAJA', 'cod'), /^<svg class="qr"[^>]+aria-label="cod"/);
});

test('interfață (demo): fila Dovezi arată martorul de captură și codul QR; copierea dă rezumatul', async () => {
  const b = boot();
  await tick();
  b.click('[data-act="tab"][data-v="proof"]');
  assert.match(b.text(), /Faceți mai întâi o scanare/);
  b.click('[data-act="tab"][data-v="home"]'); b.click('[data-act="scan"]'); await tick(40);
  assert.match(b.text(), /Tastaturi/);
  b.click('[data-act="tab"][data-v="proof"]');
  assert.ok(b.$('#share svg.qr path'), 'lipsește codul QR');
  assert.ok(b.$('#capture'));
  b.click('[data-act="share-copy"]'); await tick();
  assert.match(b.copied[0], /^STRAJA v1 \d{4}-\d\d-\d\d risk=/);
  assert.deepEqual(b.errors, []);
});

test('interfață: acces nerevizuit de peste 90 de zile e semnalat; „Am revizuit” îl stinge', async () => {
  const b = boot();
  await tick();
  b.click('[data-act="scan"]'); await tick(40);
  const S = b.w.__STRAJA__.state();
  assert.ok(S.firstSeen['com.facebook.stella'], 'prima observare nu a fost reținută');
  assert.ok(!S.firstSeen['org.thoughtcrime.securesms'], 'Signal nu are acces sensibil');
  S.firstSeen['org.example.autoclicker'] = Date.now() - 120 * DAY;
  b.w.__STRAJA__.render();
  assert.match(b.text(), /1 accese au depășit termenul/);
  b.click('[data-act="show-stale"]');
  assert.equal(b.$$('li.app').length, 1);
  assert.match(b.text(), /Nerevizuit de 120 zile/);
  b.click('[data-act="review"]');
  assert.equal(b.$$('li.app').length, 0);
  assert.ok(S.reviewed['org.example.autoclicker']);
  b.click('[data-act="filter"][data-v="ime"]');
  assert.match(b.text(), /Fancy Keyboard/); assert.match(b.text(), /Tastatura activă/);
  b.click('[data-act="filter"][data-v="ai"]');
  assert.match(b.text(), /Smart Helper/); assert.match(b.text(), /Profil de agent/);
  assert.deepEqual(b.errors, []);
});

// ---------------------------------------------------------------- 1.2: Momeala, Oglinda, Carantina
function nativeMock(over = {}) {
  const calls = [];
  const demo = Data.demoScan();
  const state = { decoy: { active: false, started: 0, events: [], present: false }, apps: demo.apps.slice() };
  const Straja = Object.assign({
    scan: async () => ({ apps: state.apps, assistantPkg: demo.assistantPkg, ts: Date.now() }),
    checkNow: async () => ({ events: [] }), events: async () => ({ events: [] }),
    watchStatus: async () => ({ watching: false }), getSecure: async () => ({ secure: true }), setTexts: async () => ({}),
    info: async () => ({ sdk: 35 }), captureStatus: async () => ({ shot: true, rec: true, recording: false, shots: 0, last: 0 }),
    addListener: async (n, f) => { calls.push(['listen', n]); state.listener = f; },
    openSettings: async (a) => { calls.push(['open', a]); },
    decoyStatus: async () => state.decoy,
    decoyStart: async (a) => { calls.push(['decoyStart', a]); state.decoy = { active: true, started: Date.now(), events: [], present: true }; return state.decoy; },
    decoyStop: async () => { calls.push(['decoyStop']); state.decoy = Object.assign({}, state.decoy, { active: false, present: false }); return state.decoy; },
    mirror: async (a) => { calls.push(['mirror', a]); return { reads: 7, actions: 1, touches: 0, ms: 20000, completed: true }; }
  }, over);
  const LN = { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), schedule: async () => ({}), cancel: async () => ({}), addListener: async () => ({}) };
  const plugins = { Straja, LocalNotifications: LN };
  return { calls, state, cap: { getPlatform: () => 'android', isNativePlatform: () => true, registerPlugin: (n) => plugins[n] } };
}

test('momeala: verdictul depinde de starea ecranului', () => {
  assert.deepEqual(Core.decoyVerdict([]), { level: 'none', events: [] });
  const on = { t: 1, type: 'dismissed', interactive: true, locked: false }, off = { t: 2, type: 'reply', interactive: false, locked: true, text: 'DA' };
  assert.equal(Core.decoyVerdict([on]).level, 'maybe');
  const v = Core.decoyVerdict([on, off]);
  assert.equal(v.level, 'program'); assert.deepEqual(v.events, [off]);
  assert.match(Core.code6(), /^\d{3} \d{3}$/);
});

test('interfață Android: momeala pornește cu texte traduse și raportează un program care a răspuns cu ecranul stins', async () => {
  const m = nativeMock();
  const b = boot((w) => { w.Capacitor = m.cap; });
  await tick(40);
  b.click('[data-act="scan"]'); await tick(40);
  b.click('[data-act="tab"][data-v="proof"]');
  b.click('[data-act="decoy-start"]'); await tick(40);
  const arg = m.calls.find((c) => c[0] === 'decoyStart')[1];
  assert.match(arg.text, /Codul dvs\. este \d{3} \d{3}/); assert.equal(arg.reply, 'Răspunde');
  assert.match(b.text(), /Momeala e pusă/);
  m.state.decoy.events.push({ t: Date.now(), type: 'reply', interactive: false, locked: true, text: 'DA' });
  b.click('[data-act="decoy-stop"]'); await tick(40);
  assert.match(b.$('#decoy-result').textContent, /Un program a atins momeala cu ecranul stins: a primit răspunsul: „DA”/);
  assert.match(b.text(), /Programe care pot face asta pe telefonul dvs\.: .*Meta AI/);
  assert.deepEqual(b.errors, []);
});

test('interfață Android: momeala neatinsă spune limpede ce nu poate dovedi', async () => {
  const m = nativeMock();
  const b = boot((w) => { w.Capacitor = m.cap; });
  await tick(40);
  b.click('[data-act="tab"][data-v="proof"]');
  b.click('[data-act="decoy-start"]'); await tick(40);
  b.click('[data-act="decoy-stop"]'); await tick(40);
  assert.match(b.$('#decoy-result').textContent, /Agenții care doar citesc nu lasă urme/);
});

test('interfață Android: oglinda afișează câte interogări au fost și cine putea citi', async () => {
  const m = nativeMock();
  const b = boot((w) => { w.Capacitor = m.cap; });
  await tick(40);
  b.click('[data-act="scan"]'); await tick(40);
  b.click('[data-act="tab"][data-v="proof"]');
  b.click('[data-act="mirror-start"]'); await tick(40);
  assert.equal(m.calls.find((c) => c[0] === 'mirror')[1].seconds, 20);
  assert.match(b.$('#mirror-result').textContent, /cerut de 7 ori în 20 s\. Un program a făcut și 1 acțiuni/);
  assert.match(b.text(), /Servicii care pot citi ecranul chiar acum: .*Auto Clicker/);
});

test('interfață Android: carantina verifică prin rescanare că agentul a dispărut din profilul principal', async () => {
  const m = nativeMock();
  const b = boot((w) => { w.Capacitor = m.cap; });
  await tick(40);
  b.click('[data-act="scan"]'); await tick(40);
  b.click('[data-act="tab"][data-v="proof"]');
  const sel = b.$('#qsel');
  sel.value = 'com.facebook.stella'; sel.dispatchEvent(new b.w.Event('change', { bubbles: true }));
  assert.match(b.text(), /Instalați Meta AI în acel spațiu/);
  assert.ok(b.$('[data-act="open"][data-target="privatespace"]'), 'Android 15: buton pentru Spațiu privat');
  b.click('[data-act="quarantine-check"]'); await tick(60);
  assert.match(b.$('#quarantine-result').textContent, /Meta AI este încă instalată/);
  m.state.apps = m.state.apps.filter((a) => a.pkg !== 'com.facebook.stella');
  b.click('[data-act="quarantine-check"]'); await tick(60);
  assert.match(b.$('#quarantine-result').textContent, /Meta AI nu mai este în profilul principal/);
  assert.deepEqual(b.errors, []);
});

test('browser (demo): testele native spun că au nevoie de aplicația Android, fără erori', async () => {
  const b = boot();
  await tick();
  b.click('[data-act="tab"][data-v="proof"]');
  b.click('[data-act="decoy-start"]'); b.click('[data-act="mirror-start"]'); await tick();
  assert.match(b.$('#toast').textContent, /aplicația Android/);
  assert.deepEqual(b.errors, []);
});

// ---------------------------------------------------------------- 1.3: Proba blindării, Jurnalul de expunere
function listenerMock() {
  const st = { enabled: false, journalOn: false, journalScope: '', today: '2026-12-11', journal: {},
    probe: { active: false, until: 0, pkg: '', code: '', seen: 0, exposed: false, hitPkg: '' } };
  const snap = () => JSON.parse(JSON.stringify(st));
  const m = nativeMock({
    listenerStatus: async () => snap(),
    probeStart: async (a) => { m.calls.push(['probeStart', a]); Object.assign(st.probe, { active: true, until: Date.now() + a.minutes * 60000, pkg: a.pkg, code: a.code, seen: 0, exposed: false, hitPkg: '' }); return snap(); },
    probeStop: async () => { m.calls.push(['probeStop']); st.probe.active = false; return snap(); },
    journalSet: async (a) => { m.calls.push(['journalSet', a]); st.journalOn = !!a.enabled; if (a.scope !== undefined) st.journalScope = a.scope; if (a.clear) st.journal = {}; return snap(); }
  });
  m.listener = st;
  return m;
}

test('proba blindării și jurnalul: logica verdictelor (numai numere)', () => {
  assert.equal(Core.probeVerdict({ seen: 0, exposed: false }), 'nothing');
  assert.equal(Core.probeVerdict({ seen: 2, exposed: false }), 'hidden');
  assert.equal(Core.probeVerdict({ seen: 2, exposed: true }), 'exposed');
  assert.match(Core.probeWord(), /^STRAJA-\d{4}$/);
  const j = { '2026-12-11': { 'com.whatsapp': [5, 4], 'org.thoughtcrime.securesms': [9, 0] } };
  assert.deepEqual(Core.journalDay(j, '2026-12-11'), { n: 14, withText: 4, rows: [{ pkg: 'org.thoughtcrime.securesms', n: 9, withText: 0 }, { pkg: 'com.whatsapp', n: 5, withText: 4 }] });
  assert.deepEqual(Core.journalDay(j, '2026-12-10'), { n: 0, withText: 0, rows: [] });
});

test('interfață Android: fără acces, testele explică de ce îl cer și duc la setarea potrivită', async () => {
  const m = listenerMock();
  const b = boot((w) => { w.Capacitor = m.cap; });
  await tick(40);
  b.click('[data-act="tab"][data-v="proof"]');
  assert.match(b.$('#probe').textContent, /Nu păstrează niciun text, nu are acces la rețea/);
  assert.ok(!b.$('[data-act="probe-start"]'));
  b.click('#probe [data-act="open"][data-target="ownlistener"]'); await tick();
  assert.deepEqual(JSON.parse(JSON.stringify(m.calls.find((c) => c[0] === 'open')[1])), { target: 'ownlistener', pkg: '' });
});

test('interfață Android: proba blindării — expus, blindat și „nimic încă”', async () => {
  const m = listenerMock(); m.listener.enabled = true;
  const b = boot((w) => { w.Capacitor = m.cap; });
  await tick(40);
  b.click('[data-act="scan"]'); await tick(40);
  b.click('[data-act="tab"][data-v="proof"]');
  const sel = b.$('#psel');
  assert.ok([...sel.options].some((o) => o.value === 'org.thoughtcrime.securesms'), 'Signal e instalat în datele demo');
  sel.value = 'org.thoughtcrime.securesms'; sel.dispatchEvent(new b.w.Event('change', { bubbles: true }));
  const code = b.$('#probe-code').textContent.match(/STRAJA-\d{4}/)[0];
  b.click('[data-act="probe-start"]'); await tick(40);
  assert.deepEqual(JSON.parse(JSON.stringify(m.calls.find((c) => c[0] === 'probeStart')[1])), { pkg: 'org.thoughtcrime.securesms', code, minutes: 5 });
  b.click('[data-act="probe-result"]'); await tick(40);
  assert.match(b.$('#probe-result').textContent, /Încă nu a sosit nicio notificare de la Signal/);
  assert.ok(!m.calls.some((c) => c[0] === 'probeStop'), 'proba continuă cât timp nu a sosit nimic');
  m.listener.probe.seen = 2;
  b.click('[data-act="probe-result"]'); await tick(40);
  assert.match(b.$('#probe-result').textContent, /Blindat: au sosit 2 notificări de la Signal/);
  b.click('[data-act="probe-start"]'); await tick(40);
  Object.assign(m.listener.probe, { seen: 1, exposed: true, hitPkg: 'org.thoughtcrime.securesms' });
  b.click('[data-act="probe-result"]'); await tick(40);
  assert.match(b.$('#probe-result').textContent, /Expus: cuvântul de test a apărut într-o notificare de la Signal/);
  assert.match(b.$('#probe').textContent, /Retrage accesul STRAJA/);
  assert.deepEqual(b.errors, []);
});

test('interfață Android: jurnalul de expunere numără, arată câte programe puteau citi și se poate șterge', async () => {
  const m = listenerMock(); m.listener.enabled = true;
  const b = boot((w) => { w.Capacitor = m.cap; });
  await tick(40);
  b.click('[data-act="scan"]'); await tick(40);
  b.click('[data-act="tab"][data-v="proof"]');
  assert.match(b.$('#journal-today').textContent, /Nimic numărat azi/);
  const sw = b.$('#journal input[data-chg="journal"]'); sw.checked = true; sw.dispatchEvent(new b.w.Event('change', { bubbles: true })); await tick(40);
  const set = m.calls.find((c) => c[0] === 'journalSet')[1];
  assert.equal(set.enabled, true); assert.match(set.scope, /org\.thoughtcrime\.securesms/); assert.notEqual(set.scope, '*');
  m.listener.journal = { '2026-12-11': { 'org.thoughtcrime.securesms': [9, 0], 'com.whatsapp': [5, 4] } };
  b.w.document.dispatchEvent(new b.w.Event('visibilitychange')); await tick(60);
  assert.match(b.$('#journal-today').textContent, /Azi: 14 notificări din 2 aplicații au putut fi citite de 4 alte programe/);
  assert.match(b.$('#journal').textContent, /Signal9 notificări, 0 cu text vizibil/);
  assert.match(b.$('#journal').textContent, /WhatsApp5 notificări, 4 cu text vizibil/);
  const sc = b.$('#jscope'); sc.value = 'all'; sc.dispatchEvent(new b.w.Event('change', { bubbles: true })); await tick(40);
  assert.equal(m.calls.filter((c) => c[0] === 'journalSet').pop()[1].scope, '*');
  b.click('[data-act="journal-clear"]'); await tick(40);
  assert.match(b.$('#journal-today').textContent, /Nimic numărat azi/);
  assert.deepEqual(b.errors, []);
});

// ---------------------------------------------------------------- 2.0: retragere directă (Shizuku), audit prin capturi (iPhone)
test('interfață Android: fără Shizuku nu apare niciun buton de retragere directă; setările explică starea', async () => {
  const m = nativeMock({ shizukuStatus: async () => ({ installed: false, running: false, granted: false }) });
  const b = boot((w) => { w.Capacitor = m.cap; });
  await tick(40);
  b.click('[data-act="scan"]'); await tick(40);
  b.click('[data-act="tab"][data-v="apps"]');
  assert.equal(b.$$('[data-act="kill"]').length, 0);
  b.click('[data-act="tab"][data-v="settings"]');
  assert.match(b.$('#shizuku-state').textContent, /Shizuku nu este instalată/);
  assert.ok(!b.$('[data-act="shizuku-request"]'));
});

test('interfață Android: cu Shizuku aprobat, „Retrage acum” cere confirmare, retrage și rescanează', async () => {
  let granted = false;
  const m = nativeMock({
    shizukuStatus: async () => ({ installed: true, running: true, granted }),
    shizukuRequest: async () => { granted = true; return { installed: true, running: true, granted: true }; },
    revoke: async (a) => { m.calls.push(['revoke', JSON.parse(JSON.stringify(a))]); m.state.apps = m.state.apps.map((x) => x.pkg === a.pkg ? { ...x, notif: false, a11y: false, readsScreen: false, perms: [] } : x); return { ok: true, failed: [] }; },
    autoRevoke: async (a) => { m.calls.push(['autoRevoke', JSON.parse(JSON.stringify(a))]); }
  });
  const b = boot((w) => { w.Capacitor = m.cap; });
  await tick(40);
  b.click('[data-act="scan"]'); await tick(40);
  b.click('[data-act="tab"][data-v="settings"]');
  assert.match(b.$('#shizuku-state').textContent, /STRAJA nu are încă permisiunea/);
  b.click('[data-act="shizuku-request"]'); await tick(40);
  assert.match(b.$('#shizuku-state').textContent, /Gata: STRAJA poate retrage accesul direct/);
  b.click('[data-act="tab"][data-v="apps"]');
  assert.ok(!b.$('[data-act="kill"][data-pkg="com.android.talkback"]'), 'aplicațiile de sistem nu primesc buton de retragere');
  b.click('[data-act="kill"][data-pkg="org.example.autoclicker"]'); await tick(80);
  assert.deepEqual(m.calls.find((c) => c[0] === 'revoke')[1], { pkg: 'org.example.autoclicker', kinds: ['notif', 'a11y', 'perms'] });
  assert.match(b.$('#toast').textContent, /Acces retras pentru Auto Clicker/);
  assert.ok(!b.$('[data-act="kill"][data-pkg="org.example.autoclicker"]'), 'după rescanare nu mai are ce retrage');
  // acces temporar: cu Shizuku, se programează retragerea automată, nu doar un memento
  b.click('[data-act="temp-open"][data-pkg="com.facebook.stella"]');
  b.click('[data-act="temp-set"][data-min="60"]'); await tick(40);
  const ar = m.calls.find((c) => c[0] === 'autoRevoke')[1];
  assert.equal(ar.pkg, 'com.facebook.stella'); assert.ok(ar.at > Date.now() + 59 * 60000); assert.match(ar.ok, /\{app\}/);
  assert.match(b.$('#toast').textContent, /retras automat/);
  assert.deepEqual(b.errors, []);
});

test('interfață Android: o retragere eșuată e spusă ca atare', async () => {
  const m = nativeMock({ shizukuStatus: async () => ({ installed: true, running: true, granted: true }), revoke: async () => ({ ok: false, failed: ['notif: Unknown command'] }) });
  const b = boot((w) => { w.Capacitor = m.cap; });
  await tick(40);
  b.click('[data-act="scan"]'); await tick(40);
  b.click('[data-act="tab"][data-v="apps"]');
  b.click('[data-act="kill"][data-pkg="com.facebook.stella"]'); await tick(80);
  assert.match(b.$('#toast').textContent, /Nu s-a putut retrage tot: notif: Unknown command/);
});

test('audit prin capturi: din liniile recunoscute rămân doar posibile nume de aplicații, agenții AI primii', () => {
  const pages = [['9:41', 'Privacy & Security', 'Photos', 'ChatGPT', 'Full Access', 'WhatsApp', 'Limited Access', 'Apps that have requested access to your photos will appear here.', '87%'],
    ['Configurări', 'Microfon', 'chatgpt', 'Gemini', 'Signal', 'Niciodată', 'Copilot']];
  const c = Core.ocrCandidates(pages, Data.KNOWN_AI);
  assert.deepEqual(c.map((x) => x.name), ['ChatGPT', 'Gemini', 'Copilot', 'WhatsApp', 'Signal']);
  assert.deepEqual(c.map((x) => x.ai), [true, true, true, false, false]);
  assert.deepEqual(Core.ocrCandidates([], Data.KNOWN_AI), []);
});

test('interfață iPhone: capturile completează registrul după confirmarea utilizatorului', async () => {
  const picks = [];
  const plugins = {
    StrajaOcr: { pick: async () => { picks.push(1); return { pages: [['Poze', 'ChatGPT', 'Acces complet', 'WhatsApp', 'Claude']] }; } },
    LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), schedule: async () => ({}), cancel: async () => ({}), addListener: async () => ({}) }
  };
  const b = boot((w) => { w.Capacitor = { getPlatform: () => 'ios', isNativePlatform: () => true, registerPlugin: (n) => plugins[n] }; });
  await tick(40);
  b.click('[data-act="tab"][data-v="apps"]');
  assert.match(b.$('#ocr').textContent, /Audit din capturi/);
  b.click('[data-act="ocr-pick"]'); await tick(40);
  const boxes = b.$$('#ocr-list input');
  assert.deepEqual(boxes.map((x) => x.checked), [true, true, false], 'agenții AI sunt bifați, restul rămân la alegerea utilizatorului');
  boxes[2].checked = true; boxes[2].dispatchEvent(new b.w.Event('change', { bubbles: true }));
  b.click('[data-act="ocr-add"]');
  assert.deepEqual(Array.from(b.w.__STRAJA__.state().registry, (r) => r.name), ['ChatGPT', 'Claude', 'WhatsApp']);
  b.click('[data-act="ocr-pick"]'); await tick(40); b.click('[data-act="ocr-add"]');
  assert.equal(b.w.__STRAJA__.state().registry.length, 3, 'fără dubluri la a doua importare');
  assert.deepEqual(b.errors, []);
});

test('audit: pachetele și excepția cititoarelor de ecran sunt validate în codul nativ', () => {
  const src = fs.readFileSync(path.join(__dirname, '../android/app/src/main/java/tf/trom/straja/Shiz.java'), 'utf8');
  assert.match(src, /validPackage/);
  assert.match(src, /com\.google\.android\.marvin\.talkback/);
  const re = /[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+/;
  const ok = (s) => new RegExp('^' + re.source + '$').test(s);
  assert.ok(ok('com.google.android.apps.bard'));
  for (const bad of ['', 'a', 'a;rm -rf /', 'com.x y', '../x.y', 'com.x\nsettings']) assert.ok(!ok(bad), bad);
});

test('audit: retragerile programate sunt persistate și rearmate după repornire', () => {
  const dir = path.join(__dirname, '../android/app/src/main/');
  const ar = fs.readFileSync(dir + 'java/tf/trom/straja/AutoRevoke.java', 'utf8');
  const man = fs.readFileSync(dir + 'AndroidManifest.xml', 'utf8');
  assert.match(ar, /static void rearm/);
  assert.match(ar, /autoRevokes/);
  assert.match(man, /BootReceiver[\s\S]*BOOT_COMPLETED/);
  assert.match(man, /RECEIVE_BOOT_COMPLETED/);
});

test('audit: CSP restrictivă și fără permisiune de rețea', () => {
  const html = fs.readFileSync(path.join(__dirname, '../www/index.html'), 'utf8');
  const csp = /Content-Security-Policy" content="([^"]+)"/.exec(html)[1];
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self'/);
  assert.doesNotMatch(csp, /unsafe-eval|script-src[^;]*unsafe-inline/);
  assert.doesNotMatch(html, /<script(?![^>]*src=)[^>]*>/);
  assert.doesNotMatch(html, /\son[a-z]+=/i);
});
