const test = require('node:test');
const assert = require('node:assert/strict');
const Core = require('../www/core.js');

const app = (pkg, o) => Object.assign({ pkg: pkg, label: pkg, perms: [] }, o || {});

test('scanSignature: doar accesuri, stabilă la ordinea permisiunilor', () => {
  assert.equal(Core.scanSignature(app('a')), '');
  assert.equal(Core.scanSignature(app('a', { notif: true, perms: ['sms', 'images'] })), Core.scanSignature(app('a', { notif: true, perms: ['images', 'sms'] })));
  assert.ok(Core.scanSignature(app('a', { notif: true })).includes('n'));
  assert.equal(Core.scanSignature(app('k', { ime: true, system: true })), '', 'tastatura de sistem nu contează');
});

test('signatureMap: omite aplicațiile fără acces și intrările invalide', () => {
  const m = Core.signatureMap([app('x', { a11y: true }), app('y'), null, { pkg: 5 }]);
  assert.deepEqual(Object.keys(m), ['x']);
  assert.deepEqual(Core.signatureMap(null), {});
});

test('diffScans: fără scanare anterioară → null; detectează acces nou, extins și dispărut', () => {
  assert.equal(Core.diffScans(null, {}), null);
  assert.equal(Core.diffScans([], {}), null);
  const prev = Core.signatureMap([app('a', { notif: true }), app('b', { a11y: true })]);
  const cur = Core.signatureMap([app('a', { notif: true, perms: ['sms'] }), app('c', { assistant: true })]);
  assert.deepEqual(Core.diffScans(prev, cur), { grown: ['a', 'c'], gone: ['b'] });
  assert.deepEqual(Core.diffScans(prev, prev), { grown: [], gone: [] });
  // acces redus (mai puțin) nu e „extins”
  assert.deepEqual(Core.diffScans({ a: 'n,a' }, { a: 'n' }), { grown: [], gone: [] });
  // cheie ostilă
  assert.deepEqual(Core.diffScans({ '__proto__x': 'n' }, {}), { grown: [], gone: ['__proto__x'] });
});

test('sanitizeState: câmpurile de alt tip revin la valorile implicite', () => {
  const D = { lang: null, done: {}, userAi: [], termDays: 90, weekly: false, scan: null };
  const s = Core.sanitizeState({ done: 'x', userAi: { a: 1 }, termDays: '30', weekly: 1, lang: 'fr', scan: { apps: [] }, extra: 1 }, D);
  assert.deepEqual(s, { lang: 'fr', done: {}, userAi: [], termDays: 90, weekly: false, scan: { apps: [] } });
  assert.deepEqual(Core.sanitizeState(null, D), D);
  assert.deepEqual(Core.sanitizeState([1], D), D);
  assert.notEqual(Core.sanitizeState({}, D).done, D.done, 'copie, nu referință');
});

test('i18n: cheile noi există în toate cele 8 limbi cu aceleași variabile', () => {
  const I18n = require('../www/i18n.js');
  ['fr', 'it', 'es', 'pt', 'de', 'hu'].forEach((l) => require('../www/i18n.' + l + '.js'));
  require('../www/i18n.plus.js');
  for (const l of I18n.langs) for (const k of ['scan.diff', 'apps.count']) {
    assert.ok(I18n.dict[l][k], l + ':' + k);
    assert.ok(/\{n\}/.test(I18n.dict[l][k]), l + ':' + k + ' {n}');
  }
  for (const l of I18n.langs) assert.ok(/\{m\}/.test(I18n.dict[l]['scan.diff']));
});
