/* STRAJA - generator de coduri QR (mod octet, corecție M, versiunile 1-10). Fără rețea, fără biblioteci. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StrajaQR = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // [cuvinte EC pe bloc, blocuri grupa 1, date/bloc grupa 1, blocuri grupa 2, date/bloc grupa 2]
  var BLOCKS = [null,
    [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0],
    [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]];
  var ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

  var EXP = [], LOG = [];
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
    for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();
  function mul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }

  function rsGen(n) {
    var g = [1];
    for (var i = 0; i < n; i++) {
      var next = new Array(g.length + 1).fill(0);
      for (var j = 0; j < g.length; j++) { next[j] ^= g[j]; next[j + 1] ^= mul(g[j], EXP[i]); }
      g = next;
    }
    return g;
  }
  function rsEncode(data, n) {
    var g = rsGen(n), r = new Array(n).fill(0);
    for (var i = 0; i < data.length; i++) {
      var f = data[i] ^ r[0];
      r.shift(); r.push(0);
      for (var j = 0; j < n; j++) r[j] ^= mul(g[j + 1], f);
    }
    return r;
  }

  function utf8(s) {
    var out = [], e = unescape(encodeURIComponent(String(s)));
    for (var i = 0; i < e.length; i++) out.push(e.charCodeAt(i));
    return out;
  }
  function capacity(v) { var b = BLOCKS[v]; return b[1] * b[2] + b[3] * b[4]; }

  function codewords(bytes) {
    var v = 0;
    for (var k = 1; k <= 10; k++) {
      var need = bytes.length + (k < 10 ? 2 : 3);
      if (need <= capacity(k)) { v = k; break; }
    }
    if (!v) throw new Error('qr_too_long');
    var bits = [];
    function put(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); }
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16);
    bytes.forEach(function (b) { put(b, 8); });
    var cap = capacity(v) * 8;
    for (var z = 0; z < 4 && bits.length < cap; z++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    var data = [];
    for (var i = 0; i < bits.length; i += 8) { var x = 0; for (var j = 0; j < 8; j++) x = (x << 1) | bits[i + j]; data.push(x); }
    for (var pad = 0; data.length < capacity(v); pad++) data.push(pad % 2 ? 0x11 : 0xec);

    var B = BLOCKS[v], blocks = [], ecs = [], p = 0;
    for (var g = 0; g < 2; g++) for (var n = 0; n < B[1 + g * 2]; n++) {
      var d = data.slice(p, p + B[2 + g * 2]); p += d.length;
      blocks.push(d); ecs.push(rsEncode(d, B[0]));
    }
    var out = [], max = Math.max(B[2], B[4]);
    for (i = 0; i < max; i++) blocks.forEach(function (d) { if (i < d.length) out.push(d[i]); });
    for (i = 0; i < B[0]; i++) ecs.forEach(function (e) { out.push(e[i]); });
    return { version: v, words: out };
  }

  /** Cod BCH: `val` urmat de restul împărțirii la `poly` (rest de `len` biți, cuvânt de `total` biți). */
  function bch(val, poly, len, total) {
    var d = val << len;
    for (var i = total - 1; i >= len; i--) if ((d >> i) & 1) d ^= poly << (i - len);
    return (val << len) | d;
  }

  var MASKS = [
    function (r, c) { return (r + c) % 2 === 0; }, function (r) { return r % 2 === 0; },
    function (r, c) { return c % 3 === 0; }, function (r, c) { return (r + c) % 3 === 0; },
    function (r, c) { return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; },
    function (r, c) { return (r * c) % 2 + (r * c) % 3 === 0; },
    function (r, c) { return ((r * c) % 2 + (r * c) % 3) % 2 === 0; },
    function (r, c) { return ((r + c) % 2 + (r * c) % 3) % 2 === 0; }];

  function build(v, words, mask) {
    var n = 17 + 4 * v, m = [], fn = [], r, c, i;
    for (r = 0; r < n; r++) { m.push(new Array(n).fill(0)); fn.push(new Array(n).fill(false)); }
    function set(rr, cc, val) { if (rr >= 0 && rr < n && cc >= 0 && cc < n) { m[rr][cc] = val ? 1 : 0; fn[rr][cc] = true; } }
    function finder(r0, c0) {
      for (var dr = -1; dr <= 7; dr++) for (var dc = -1; dc <= 7; dc++) {
        var on = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        set(r0 + dr, c0 + dc, on);
      }
    }
    finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
    for (i = 8; i < n - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    var al = ALIGN[v];
    var last = al[al.length - 1];
    al.forEach(function (ar) { al.forEach(function (ac) {
      if ((ar === 6 && ac === 6) || (ar === 6 && ac === last) || (ar === last && ac === 6)) return; // peste reperele de colț
      for (var dr = -2; dr <= 2; dr++) for (var dc = -2; dc <= 2; dc++) set(ar + dr, ac + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
    }); });
    set(n - 8, 8, 1);
    // rezervă zona de format
    for (i = 0; i < 9; i++) { if (!fn[8][i]) set(8, i, 0); if (!fn[i][8]) set(i, 8, 0); }
    for (i = 0; i < 8; i++) { set(8, n - 1 - i, 0); if (i < 7) set(n - 1 - i, 8, 0); }
    if (v >= 7) {
      var vi = bch(v, 0x1f25, 12, 18);
      for (i = 0; i < 18; i++) { var b = (vi >> i) & 1; set(Math.floor(i / 3), n - 11 + i % 3, b); set(n - 11 + i % 3, Math.floor(i / 3), b); }
    }
    // date, în zigzag de la dreapta jos
    var bits = [];
    words.forEach(function (w) { for (var k = 7; k >= 0; k--) bits.push((w >> k) & 1); });
    var idx = 0, up = true;
    for (c = n - 1; c > 0; c -= 2) {
      if (c === 6) c--;
      for (var s = 0; s < n; s++) {
        r = up ? n - 1 - s : s;
        for (var k = 0; k < 2; k++) {
          var cc = c - k;
          if (fn[r][cc]) continue;
          var bit = idx < bits.length ? bits[idx] : 0; idx++;
          m[r][cc] = bit ^ (MASKS[mask](r, cc) ? 1 : 0);
        }
      }
      up = !up;
    }
    // format: nivel M (00) + mască
    var f = bch(mask, 0x537, 10, 15) ^ 0x5412;
    for (i = 0; i < 15; i++) {
      var fb = (f >> (14 - i)) & 1;
      // copia 1: în jurul reperului stânga-sus
      if (i < 6) m[8][i] = fb; else if (i === 6) m[8][7] = fb; else if (i === 7) m[8][8] = fb; else if (i === 8) m[7][8] = fb; else m[14 - i][8] = fb;
      // copia 2: jos-stânga și sus-dreapta
      if (i < 7) m[n - 1 - i][8] = fb; else m[8][n - 15 + i] = fb;
    }
    return m;
  }

  function penalty(m) {
    var n = m.length, p = 0, r, c, dark = 0;
    for (r = 0; r < n; r++) {
      var runH = 1, runV = 1;
      for (c = 0; c < n; c++) {
        dark += m[r][c];
        if (c) {
          if (m[r][c] === m[r][c - 1]) { runH++; if (runH === 5) p += 3; else if (runH > 5) p++; } else runH = 1;
          if (m[c][r] === m[c - 1][r]) { runV++; if (runV === 5) p += 3; else if (runV > 5) p++; } else runV = 1;
        }
        if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3;
      }
    }
    return p + Math.floor(Math.abs(dark * 100 / (n * n) - 50) / 5) * 10;
  }

  /** Matricea codului (tablou de rânduri cu 0/1). */
  function matrix(text) {
    var cw = codewords(utf8(text)), best = null, bp = Infinity;
    for (var k = 0; k < 8; k++) { var m = build(cw.version, cw.words, k), p = penalty(m); if (p < bp) { bp = p; best = m; } }
    return best;
  }

  function svg(text, label) {
    var m = matrix(text), n = m.length, q = 4, d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c]) d += 'M' + (c + q) + ' ' + (r + q) + 'h1v1h-1z';
    var s = n + 2 * q;
    return '<svg class="qr" viewBox="0 0 ' + s + ' ' + s + '" role="img" aria-label="' + String(label || 'QR').replace(/[<>&"]/g, '') + '" shape-rendering="crispEdges">' +
      '<rect width="' + s + '" height="' + s + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }

  return { matrix: matrix, svg: svg };
});
