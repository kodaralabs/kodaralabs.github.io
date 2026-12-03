/*!
 * KODARA Labs · motion.js
 * Motor de motion graphics en <canvas> (sin dependencias) + 3 spots publicitarios.
 *
 * Todo se calcula en función del tiempo t (segundos): render(t) es determinista,
 * por eso seek() funciona y el video se puede grabar o pausar en cualquier cuadro.
 *
 * API:
 *   KodaraMotion.spots                      → { marca, invitaciones, negocios } (metadatos + render)
 *   KodaraMotion.mount(canvas, id, opts)    → controlador { play, pause, seek, duration, onTick, destroy, ... }
 *   KodaraMotion.renderStill(canvas, id, t, opts) → Promise (dibuja un cuadro fijo, útil para miniaturas)
 *   KodaraMotion.ready()                    → Promise (fuentes web listas)
 *
 * opts: { format: 'vertical' | 'square', scale: 0.25..1, loop: true, autoplay: false, t: 0 }
 * Lienzo de diseño: 1080×1920 (vertical 9:16) o 1080×1080 (cuadrado 1:1).
 */
(function (root) {
  'use strict';

  /* =====================================================================
   * 1. Matemáticas, easing y utilidades
   * ===================================================================== */
  const TAU = Math.PI * 2;
  function clamp(v, a, b) { if (a === undefined) { a = 0; b = 1; } return v < a ? a : v > b ? b : v; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function prog(t, a, b) { return clamp((t - a) / (b - a)); }

  const E = {
    lin: p => p,
    inQuad: p => p * p,
    outQuad: p => 1 - (1 - p) * (1 - p),
    inOutQuad: p => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2),
    inCubic: p => p * p * p,
    outCubic: p => 1 - Math.pow(1 - p, 3),
    inOutCubic: p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    outQuart: p => 1 - Math.pow(1 - p, 4),
    inOutQuart: p => (p < 0.5 ? 8 * p * p * p * p : 1 - Math.pow(-2 * p + 2, 4) / 2),
    outQuint: p => 1 - Math.pow(1 - p, 5),
    inExpo: p => (p === 0 ? 0 : Math.pow(2, 10 * p - 10)),
    outExpo: p => (p === 1 ? 1 : 1 - Math.pow(2, -10 * p)),
    inOutExpo: p => (p === 0 ? 0 : p === 1 ? 1 : p < 0.5 ? Math.pow(2, 20 * p - 10) / 2 : (2 - Math.pow(2, -20 * p + 10)) / 2),
    outBack: p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); },
    outBackBig: p => { const c1 = 2.6, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); },
    outElastic: p => (p === 0 ? 0 : p === 1 ? 1 : Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * (TAU / 3)) + 1),
    outBounce: p => {
      const n1 = 7.5625, d1 = 2.75;
      if (p < 1 / d1) return n1 * p * p;
      if (p < 2 / d1) { p -= 1.5 / d1; return n1 * p * p + 0.75; }
      if (p < 2.5 / d1) { p -= 2.25 / d1; return n1 * p * p + 0.9375; }
      p -= 2.625 / d1; return n1 * p * p + 0.984375;
    },
  };
  function ez(t, a, b, fn) { return (fn || E.outCubic)(prog(t, a, b)); }
  /** Entra en [a, a+din] y sale en [b-dout, b] → 0..1..0 */
  function inout(t, a, b, din, dout) {
    return Math.min(E.outCubic(prog(t, a, a + din)), 1 - E.inCubic(prog(t, b - dout, b)));
  }
  /** PRNG determinista (mulberry32). */
  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let x = s;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtNum(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* =====================================================================
   * 2. Paleta
   * ===================================================================== */
  const C = {
    bg: '#070A1A', bg2: '#0B1028', ink: '#0E1431', violet: '#7C5CFF', blue: '#5B7BFF', cyan: '#22D3EE',
    magenta: '#F472B6', text: '#F5F7FF', muted: '#9AA3C7', green: '#34D399', amber: '#FBBF24', red: '#FB7185',
  };
  const WM = { // paleta cálida (invitaciones)
    base: '#0D0716', gold: '#F2C879', goldL: '#FCE7B2', goldD: '#C9943F', blush: '#FBCFE8', rose: '#F472B6',
    plum: '#2A1430', wine: '#7A2E5C', ivory: '#FFF8EE', mauve: '#D9C3D6',
  };
  const BRAND = [C.violet, C.blue, C.cyan];
  const HOT = [C.magenta, C.violet, C.cyan];
  const GOLD = ['#C9943F', '#F7DFA0', '#F2C879', '#FCE7B2', '#D9A955'];

  const _rgb = {};
  function hexRgb(h) {
    let c = _rgb[h];
    if (!c) { const n = parseInt(h.slice(1), 16); c = _rgb[h] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    return c;
  }
  const _rgba = new Map();
  function rgba(h, a) {
    const k = h + ((clamp(a) * 100) | 0);
    let s = _rgba.get(k);
    if (!s) { const c = hexRgb(h); s = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (((clamp(a) * 100) | 0) / 100) + ')'; _rgba.set(k, s); }
    return s;
  }
  function hgrad(ctx, x0, x1, cols) {
    const g = ctx.createLinearGradient(x0, 0, x1, 0), n = cols.length - 1;
    for (let i = 0; i <= n; i++) g.addColorStop(i / n, cols[i]);
    return g;
  }
  function vgrad(ctx, y0, y1, cols) {
    const g = ctx.createLinearGradient(0, y0, 0, y1), n = cols.length - 1;
    for (let i = 0; i <= n; i++) g.addColorStop(i / n, cols[i]);
    return g;
  }
  function dgrad(ctx, x0, y0, x1, y1, cols) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1), n = cols.length - 1;
    for (let i = 0; i <= n; i++) g.addColorStop(i / n, cols[i]);
    return g;
  }

  /* =====================================================================
   * 3. Sprites de luz (pre-renderizados una sola vez → baratos por cuadro)
   * ===================================================================== */
  const _spr = new Map();
  function sprite(col, kind) {
    const key = col + kind;
    let c = _spr.get(key);
    if (c) return c;
    const s = kind === 'soft' ? 256 : 64;
    c = document.createElement('canvas'); c.width = c.height = s;
    const x = c.getContext('2d'), g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    const rgb = hexRgb(col), b = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',';
    if (kind === 'dot') {
      g.addColorStop(0, b + '1)'); g.addColorStop(0.16, b + '0.9)'); g.addColorStop(0.4, b + '0.22)'); g.addColorStop(1, b + '0)');
    } else {
      g.addColorStop(0, b + '1)'); g.addColorStop(0.22, b + '0.6)'); g.addColorStop(0.48, b + '0.22)'); g.addColorStop(0.74, b + '0.05)'); g.addColorStop(1, b + '0)');
    }
    x.fillStyle = g; x.fillRect(0, 0, s, s);
    _spr.set(key, c);
    return c;
  }
  function glow(ctx, x, y, r, col, a, kind) {
    if (a <= 0.003 || r <= 0) return;
    const pa = ctx.globalAlpha;
    ctx.globalAlpha = pa * clamp(a);
    ctx.drawImage(sprite(col, kind || 'soft'), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = pa;
  }
  function addGlow(ctx, x, y, r, col, a) {
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, x, y, r, col, a);
    ctx.globalCompositeOperation = 'source-over';
  }

  /* =====================================================================
   * 4. Formas
   * ===================================================================== */
  function rr(ctx, x, y, w, h, r) {
    if (w < 0) { x += w; w = -w; }
    if (h < 0) { y += h; h = -h; }
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); }
  function ring(ctx, x, y, r, a, col, lw) {
    if (a <= 0.003 || r <= 0) return;
    const pa = ctx.globalAlpha;
    ctx.globalAlpha = pa * clamp(a);
    circle(ctx, x, y, r); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke();
    ctx.globalAlpha = pa;
  }
  function bar(ctx, x, y, w, h, p, fill) {
    if (p <= 0.001) return;
    rr(ctx, x, y, w * p, h, h / 2); ctx.fillStyle = fill; ctx.fill();
  }
  function heartPath(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.9);
    ctx.bezierCurveTo(x - s * 1.3, y + s * 0.05, x - s * 0.95, y - s * 1.0, x, y - s * 0.38);
    ctx.bezierCurveTo(x + s * 0.95, y - s * 1.0, x + s * 1.3, y + s * 0.05, x, y + s * 0.9);
    ctx.closePath();
  }
  /** Morph círculo (m=0) → corazón (m=1), misma parametrización. */
  function morphHeart(ctx, x, y, s, m) {
    ctx.beginPath();
    for (let i = 0; i <= 72; i++) {
      const th = (i / 72) * TAU, st = Math.sin(th), ct = Math.cos(th);
      const hx = st * st * st, hy = -(13 * ct - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th)) / 16 - 0.155;
      const px = x + lerp(st, hx, m) * s, py = y + lerp(-ct, hy, m) * s;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }
  /** Superelipse: n=2 círculo, n≈4–5 "squircle" de app. Morph cambiando n. */
  function superPath(ctx, x, y, a, b, n) {
    const e = 2 / n;
    ctx.beginPath();
    for (let i = 0; i <= 96; i++) {
      const th = (i / 96) * TAU, c = Math.cos(th), s = Math.sin(th);
      const px = x + a * (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), e);
      const py = y + b * (s < 0 ? -1 : 1) * Math.pow(Math.abs(s), e);
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }
  function sparkle(ctx, x, y, s, rot, col) {
    if (s <= 0.2) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -s); ctx.quadraticCurveTo(0, 0, s, 0); ctx.quadraticCurveTo(0, 0, 0, s);
    ctx.quadraticCurveTo(0, 0, -s, 0); ctx.quadraticCurveTo(0, 0, 0, -s);
    ctx.fillStyle = col; ctx.fill();
    ctx.restore();
  }
  function petal(ctx, x, y, s, rot, flip, col, a) {
    const pa = ctx.globalAlpha;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(flip, 1);
    ctx.globalAlpha = pa * a;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.9, -s * 0.55, s * 0.62, s * 0.78, 0, s);
    ctx.bezierCurveTo(-s * 0.62, s * 0.78, -s * 0.9, -s * 0.55, 0, -s);
    ctx.fillStyle = col; ctx.fill();
    ctx.globalAlpha = pa * a * 0.45;
    ctx.beginPath(); ctx.moveTo(0, -s * 0.7); ctx.quadraticCurveTo(s * 0.12, 0, 0, s * 0.75);
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(1, s * 0.08); ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = pa;
  }
  function gearPath(ctx, x, y, r, rot, teeth) {
    const n = teeth * 4;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = rot + (i / n) * TAU, rad = i % 4 < 2 ? r : r * 0.76;
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }
  const _head = { x: 0, y: 0 };
  /** Traza una polilínea hasta la fracción p de su longitud; devuelve la "cabeza". */
  function polyPath(ctx, pts, p) {
    const n = pts.length >> 1;
    let total = 0;
    for (let i = 1; i < n; i++) total += Math.hypot(pts[2 * i] - pts[2 * i - 2], pts[2 * i + 1] - pts[2 * i - 1]);
    let rem = total * clamp(p);
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    _head.x = pts[0]; _head.y = pts[1];
    for (let i = 1; i < n && rem > 0; i++) {
      const x0 = pts[2 * i - 2], y0 = pts[2 * i - 1], x1 = pts[2 * i], y1 = pts[2 * i + 1];
      const len = Math.hypot(x1 - x0, y1 - y0), f = Math.min(1, rem / len);
      _head.x = x0 + (x1 - x0) * f; _head.y = y0 + (y1 - y0) * f;
      ctx.lineTo(_head.x, _head.y);
      rem -= len;
    }
    return _head;
  }
  /** Catmull-Rom → polilínea densa (con caché). */
  const _curves = new Map();
  function smoothPts(key, pts, seg) {
    let out = _curves.get(key);
    if (out) return out;
    out = [];
    const n = pts.length >> 1;
    for (let i = 0; i < n - 1; i++) {
      const i0 = Math.max(0, i - 1), i2 = i + 1, i3 = Math.min(n - 1, i + 2);
      for (let s = 0; s < seg; s++) {
        const t = s / seg, t2 = t * t, t3 = t2 * t;
        for (let k = 0; k < 2; k++) {
          const p0 = pts[i0 * 2 + k], p1 = pts[i * 2 + k], p2 = pts[i2 * 2 + k], p3 = pts[i3 * 2 + k];
          out.push(0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3));
        }
      }
    }
    out.push(pts[(n - 1) * 2], pts[(n - 1) * 2 + 1]);
    _curves.set(key, out);
    return out;
  }

  /* =====================================================================
   * 5. Tipografía cinética
   * ===================================================================== */
  const F_HEAD = '"Space Grotesk", "Inter", system-ui, sans-serif';
  const F_BODY = '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const F_SERIF = '"Playfair Display", Georgia, "Times New Roman", serif';
  const F_MONO = 'ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace';
  const HAS_LS = typeof CanvasRenderingContext2D !== 'undefined' && 'letterSpacing' in CanvasRenderingContext2D.prototype;
  function setLS(ctx, px) { if (HAS_LS) ctx.letterSpacing = px ? px + 'px' : '0px'; }
  function font(w, s, f) { return w + ' ' + (Math.round(s * 10) / 10) + 'px ' + (f || F_BODY); }

  const _meas = new Map();
  function measure(ctx, str, f, ls) {
    const k = f + '|' + (ls || 0) + '|' + str;
    let w = _meas.get(k);
    if (w === undefined) {
      ctx.font = f; setLS(ctx, ls || 0);
      w = ctx.measureText(str).width;
      setLS(ctx, 0);
      if (_meas.size > 800) _meas.clear();
      _meas.set(k, w);
    }
    return w;
  }
  /** Texto simple; y = línea media visual (altura de mayúsculas). */
  function text(ctx, str, x, y, o) {
    const s = o.size;
    ctx.font = font(o.weight || 600, s, o.font || F_BODY);
    if (o.ls) setLS(ctx, o.ls);
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = o.color || C.text;
    const pa = ctx.globalAlpha;
    if (o.alpha !== undefined) ctx.globalAlpha = pa * clamp(o.alpha);
    ctx.fillText(str, x, y + s * 0.35);
    ctx.globalAlpha = pa;
    if (o.ls) setLS(ctx, 0);
  }

  const _lay = new Map();
  function layoutText(ctx, str, fnt, maxW, ls, hlFnt) {
    const key = fnt + '|' + (hlFnt || '') + '|' + ls + '|' + maxW + '|' + str;
    let r = _lay.get(key);
    if (r) return r;
    ctx.font = fnt; setLS(ctx, ls);
    const sp = ctx.measureText(' ').width;
    const lines = [];
    const paras = str.split('\n');
    for (let pi = 0; pi < paras.length; pi++) {
      const words = paras[pi].split(' ');
      let line = { words: [], w: 0 };
      for (let wi = 0; wi < words.length; wi++) {
        let raw = words[wi];
        if (!raw) continue;
        let hl = false;
        if (raw[0] === '*' && raw.length > 1) { hl = true; raw = raw.slice(1); }
        ctx.font = hl && hlFnt ? hlFnt : fnt;
        const w = ctx.measureText(raw).width;
        if (maxW && line.words.length && line.w + sp + w > maxW) { lines.push(line); line = { words: [], w: 0 }; }
        const x = line.words.length ? line.w + sp : 0;
        line.words.push({ s: raw, x: x, w: w, hl: hl, i: 0 });
        line.w = x + w;
      }
      lines.push(line);
    }
    let mw = 0, n = 0;
    for (const l of lines) { if (l.w > mw) mw = l.w; for (const w of l.words) w.i = n++; }
    r = { lines: lines, w: mw, n: n };
    setLS(ctx, 0);
    if (_lay.size > 500) _lay.clear();
    _lay.set(key, r);
    return r;
  }

  /**
   * Texto cinético por palabra.
   * o: size, weight, font, color | grad[], hl | hlGrad[] (palabras con *), hlFont, hlWeight,
   *    align (center|left|right), valign (middle|top), maxW, lh, ls,
   *    t (tiempo local), st (stagger), d (duración por palabra), mode (rise|fade|pop|slam|none),
   *    ease, out (tiempo local de salida), od, ost.
   */
  function kText(ctx, str, x, y, o) {
    const size = o.size, lh = size * (o.lh || 1.1), ls = o.ls || 0;
    const fnt = font(o.weight || 700, size, o.font || F_HEAD);
    const hlFnt = o.hlFont ? font(o.hlWeight || o.weight || 700, size, o.hlFont) : null;
    const lay = layoutText(ctx, str, fnt, o.maxW || 0, ls, hlFnt);
    const nL = lay.lines.length, H = nL * lh;
    const top = o.valign === 'top' ? y : y - H / 2;
    const t = o.t === undefined ? 1e3 : o.t;
    const mode = o.mode || 'rise', st = o.st === undefined ? 0.06 : o.st, d = o.d || 0.8;
    const ef = o.ease || (mode === 'pop' ? E.outBack : E.outExpo);
    const out = o.out, od = o.od || 0.5, ost = o.ost === undefined ? 0.035 : o.ost;
    const align = o.align || 'center';
    const pa = ctx.globalAlpha;
    if (t <= 0 || (out !== undefined && t > out + od + lay.n * ost + 0.05)) return { w: lay.w, h: H, top: top, lay: lay };
    setLS(ctx, ls);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const bx = align === 'center' ? x - lay.w / 2 : align === 'right' ? x - lay.w : x;
    let fill = o.color || C.text;
    if (o.grad) fill = hgrad(ctx, bx, bx + lay.w, o.grad);
    for (let li = 0; li < nL; li++) {
      const line = lay.lines[li];
      const lx = align === 'center' ? x - line.w / 2 : align === 'right' ? x - line.w : x;
      const ltop = top + li * lh, base = ltop + lh / 2 + size * 0.35;
      const clip = mode === 'rise';
      if (clip) { ctx.save(); ctx.beginPath(); ctx.rect(-4000, ltop - size * 0.2, 9000, lh + size * 0.42); ctx.clip(); }
      for (let wi = 0; wi < line.words.length; wi++) {
        const wd = line.words[wi];
        const p = mode === 'none' ? 1 : ef(prog(t, wd.i * st, wd.i * st + d));
        const q = out === undefined ? 0 : E.inCubic(prog(t, out + wd.i * ost, out + wd.i * ost + od));
        if (p <= 0.001 || q >= 0.999) continue;
        const wx = lx + wd.x;
        ctx.font = wd.hl && hlFnt ? hlFnt : fnt;
        if (mode === 'rise' || mode === 'fade' || mode === 'none') {
          ctx.fillStyle = wd.hl ? (o.hlGrad ? hgrad(ctx, wx, wx + wd.w, o.hlGrad) : (o.hl || fill)) : fill;
          if (mode === 'fade') {
            ctx.globalAlpha = pa * p * (1 - q);
            ctx.fillText(wd.s, wx, base + (1 - p) * size * 0.45 - q * size * 0.35);
          } else {
            ctx.globalAlpha = pa * clamp(p * 1.4) * (mode === 'none' ? 1 - q : 1);
            ctx.fillText(wd.s, wx, base + (1 - p) * lh * 1.05 - q * lh * 1.05);
          }
        } else { // pop | slam
          const sc = (mode === 'slam' ? lerp(1.9, 1, p) : lerp(0.3, 1, p)) * (1 + q * 0.18);
          ctx.globalAlpha = pa * clamp(p * 1.6) * (1 - q);
          ctx.save();
          ctx.translate(wx + wd.w / 2, base - size * 0.35);
          ctx.scale(sc, sc);
          ctx.fillStyle = wd.hl && o.hlGrad ? hgrad(ctx, -wd.w / 2, wd.w / 2, o.hlGrad)
            : wd.hl && o.hl ? o.hl : o.grad ? hgrad(ctx, -wd.w / 2, wd.w / 2, o.grad) : fill;
          ctx.fillText(wd.s, -wd.w / 2, size * 0.35);
          ctx.restore();
        }
      }
      if (clip) ctx.restore();
    }
    ctx.globalAlpha = pa;
    setLS(ctx, 0);
    return { w: lay.w, h: H, top: top, lay: lay };
  }

  /* =====================================================================
   * 6. Fondos y partículas
   * ===================================================================== */
  function makeField(seed, n, o) {
    const r = rng(seed), a = [];
    for (let i = 0; i < n; i++) {
      a.push({
        x: r(), y: r(), vx: (r() - 0.5) * 0.012, vy: -(0.006 + r() * (o.vy || 0.022)),
        s: 1.1 + r() * 2.8, ph: r() * TAU, f: 0.6 + r() * 1.8, c: (r() * 3) | 0,
      });
    }
    return a;
  }
  function drawField(ctx, L, t, field, cols, alpha) {
    const pa = ctx.globalAlpha;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < field.length; i++) {
      const p = field[i];
      let x = (p.x + p.vx * t) % 1; if (x < 0) x += 1;
      let y = (p.y + p.vy * t) % 1; if (y < 0) y += 1;
      const tw = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * p.f + p.ph));
      const r = p.s * 4.5;
      ctx.globalAlpha = pa * alpha * tw;
      ctx.drawImage(sprite(cols[p.c % cols.length], 'dot'), x * L.W - r, y * L.H - r, r * 2, r * 2);
    }
    ctx.globalAlpha = pa;
    ctx.globalCompositeOperation = 'source-over';
  }
  function drawGlows(ctx, L, t, glows) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < glows.length; i++) {
      const g = glows[i];
      const x = (g.x + Math.sin(t * g.sp + g.ph) * g.amp) * L.W;
      const y = (g.y + Math.cos(t * g.sp * 0.83 + g.ph) * g.amp * 0.6) * L.H;
      glow(ctx, x, y, g.r * (L.v ? 1.2 : 1), g.c, g.a);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  function floorGrid(ctx, L, t, col, a) {
    const hor = L.H * (L.v ? 0.7 : 0.62), bot = L.H + 40, cx = L.cx;
    const key = 'grid' + col;
    let g = L.cache[key];
    if (!g) {
      g = ctx.createLinearGradient(0, hor, 0, L.H);
      g.addColorStop(0, rgba(col, 0)); g.addColorStop(1, rgba(col, 0.3));
      L.cache[key] = g;
    }
    const pa = ctx.globalAlpha;
    ctx.globalAlpha = pa * a;
    ctx.strokeStyle = g; ctx.lineWidth = 2;
    ctx.beginPath();
    const sp = (t * 0.35) % 1;
    for (let i = 0; i < 16; i++) {
      const d = i + 1 - sp, y = hor + (bot - hor) * (0.9 / d);
      if (y > L.H + 2) continue;
      ctx.moveTo(0, y); ctx.lineTo(L.W, y);
    }
    for (let k = -12; k <= 12; k++) { ctx.moveTo(cx + k * 30, hor); ctx.lineTo(cx + k * 300, bot + 400); }
    ctx.stroke();
    ctx.globalAlpha = pa;
  }
  function vignette(ctx, L) {
    let g = L.cache.vig;
    if (!g) {
      g = ctx.createRadialGradient(L.cx, L.cy, Math.min(L.W, L.H) * 0.38, L.cx, L.cy, Math.hypot(L.W, L.H) * 0.6);
      g.addColorStop(0, 'rgba(3,5,14,0)'); g.addColorStop(1, 'rgba(3,5,14,0.62)');
      L.cache.vig = g;
    }
    ctx.fillStyle = g; ctx.fillRect(0, 0, L.W, L.H);
  }
  const _bursts = {};
  /** Ráfaga determinista de partículas (lt = segundos desde el inicio). */
  function burst(ctx, x, y, lt, seed, o) {
    const life = o.life || 1.2;
    if (lt <= 0 || lt >= life) return;
    let B = _bursts[seed];
    if (!B) {
      const r = rng(seed); B = _bursts[seed] = [];
      for (let i = 0; i < (o.n || 18); i++) B.push({ a: r() * TAU, v: 0.45 + r() * 0.55, s: 0.5 + r() * 0.8, c: (r() * 3) | 0, rs: (r() - 0.5) * 6 });
    }
    const R = o.r || 300, cols = o.cols, pa = ctx.globalAlpha, k = 1 - Math.exp(-lt * 4.2);
    const fade = 1 - prog(lt, life * 0.35, life);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < B.length; i++) {
      const b = B[i], dd = R * b.v * k;
      const px = x + Math.cos(b.a) * dd, py = y + Math.sin(b.a) * dd + lt * lt * (o.g || 0);
      ctx.globalAlpha = pa * fade;
      if (o.star) sparkle(ctx, px, py, (o.size || 14) * b.s * (1 - (lt / life) * 0.5), b.rs * lt, cols[b.c % cols.length]);
      else { const rr_ = (o.size || 14) * b.s * 2; ctx.drawImage(sprite(cols[b.c % cols.length], 'dot'), px - rr_, py - rr_, rr_ * 2, rr_ * 2); }
    }
    ctx.globalAlpha = pa;
    ctx.globalCompositeOperation = 'source-over';
  }

  /* =====================================================================
   * 7. Piezas de interfaz reutilizables
   * ===================================================================== */
  function card(ctx, x, y, w, h, r, o) {
    o = o || {};
    const pa = ctx.globalAlpha;
    ctx.globalAlpha = pa * (o.shadow === undefined ? 0.6 : o.shadow);
    ctx.drawImage(sprite('#000000', 'soft'), x - w * 0.14, y + h * 0.04, w * 1.28, h * 1.22);
    ctx.globalAlpha = pa;
    rr(ctx, x, y, w, h, r);
    ctx.fillStyle = o.fill || C.ink; ctx.fill();
    const g = ctx.createLinearGradient(0, y, 0, y + h * 0.6);
    g.addColorStop(0, 'rgba(255,255,255,0.07)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = o.lw || 2; ctx.strokeStyle = o.stroke || 'rgba(255,255,255,0.12)'; ctx.stroke();
  }
  /** Reflejo diagonal que barre una forma redondeada (p: 0..1). */
  function shine(ctx, x, y, w, h, r, p, a) {
    if (p <= 0 || p >= 1) return;
    ctx.save();
    rr(ctx, x, y, w, h, r); ctx.clip();
    ctx.translate(lerp(x - w * 0.3, x + w * 1.3, p), y + h / 2);
    ctx.transform(1, 0, -0.5, 1, 0, 0);
    const g = ctx.createLinearGradient(-70, 0, 70, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,' + (a || 0.35) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-70, -h, 140, h * 2);
    ctx.restore();
  }
  function chip(ctx, x, y, label, o) {
    const s = o.size, f = font(600, s, F_BODY), ls = s * 0.14;
    const tw = measure(ctx, label, f, ls);
    const dotR = s * 0.3, padX = s * 0.95, gap = s * 0.55;
    const w = padX * 2 + dotR * 2 + gap + tw, h = s * 2.05;
    const p = o.p === undefined ? 1 : o.p;
    if (p <= 0.001) return w;
    const pa = ctx.globalAlpha;
    ctx.globalAlpha = pa * clamp(p * 1.5);
    const ww = lerp(h, w, clamp(p));
    rr(ctx, x - ww / 2, y - h / 2, ww, h, h / 2);
    ctx.fillStyle = o.fill || 'rgba(255,255,255,0.06)'; ctx.fill();
    ctx.strokeStyle = o.stroke || 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.save(); ctx.clip();
    const dx = x - w / 2 + padX + dotR;
    circle(ctx, dx, y, dotR); ctx.fillStyle = o.dot || C.cyan; ctx.fill();
    ctx.globalAlpha = pa * clamp((p - 0.35) / 0.65);
    ctx.font = f; setLS(ctx, ls); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = o.color || C.text;
    ctx.fillText(label, dx + dotR + gap, y + s * 0.36);
    setLS(ctx, 0);
    ctx.restore();
    ctx.globalAlpha = pa;
    return w;
  }
  function cursor(ctx, x, y, s, press) {
    ctx.save(); ctx.translate(x, y); const k = s * (press ? 0.88 : 1); ctx.scale(k, k);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, 34); ctx.lineTo(9, 26); ctx.lineTo(15, 40); ctx.lineTo(21, 37); ctx.lineTo(15, 24); ctx.lineTo(27, 24); ctx.closePath();
    ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.lineJoin = 'round'; ctx.lineWidth = 2.5; ctx.strokeStyle = '#070A1A'; ctx.stroke();
    ctx.restore();
  }
  /** Iconos lineales en caja de 24 unidades centrada en (x, y). */
  function icon(ctx, name, x, y, s, col, lw) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw || 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    switch (name) {
      case 'music':
        ctx.moveTo(-3, 6); ctx.lineTo(-3, -8); ctx.lineTo(7, -10); ctx.lineTo(7, 4); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(-6.2, 6.2, 3.6, 2.8, -0.35, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(3.8, 4.2, 3.6, 2.8, -0.35, 0, TAU); ctx.fill();
        break;
      case 'clock':
        ctx.arc(0, 0, 9.5, 0, TAU); ctx.moveTo(0, -5.5); ctx.lineTo(0, 0); ctx.lineTo(4, 3); ctx.stroke();
        break;
      case 'pin':
        ctx.moveTo(0, 10.5); ctx.bezierCurveTo(-4, 5.5, -8, 1, -8, -3); ctx.arc(0, -3, 8, Math.PI, 0); ctx.bezierCurveTo(8, 1, 4, 5.5, 0, 10.5); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -3, 2.8, 0, TAU); ctx.stroke();
        break;
      case 'chat':
        ctx.arc(0, -1, 9, 2.2, 2.2 + 5.6); ctx.lineTo(-9, 10); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.arc(-4, -1, 1.3, 0, TAU); ctx.moveTo(1.3, -1); ctx.arc(0, -1, 1.3, 0, TAU); ctx.moveTo(5.3, -1); ctx.arc(4, -1, 1.3, 0, TAU); ctx.fill();
        break;
      case 'check':
        ctx.moveTo(-7, 0.5); ctx.lineTo(-2, 5.5); ctx.lineTo(8, -5.5); ctx.stroke();
        break;
      case 'bell':
        ctx.moveTo(-7, 5); ctx.bezierCurveTo(-7, -1, -7, -9, 0, -9); ctx.bezierCurveTo(7, -9, 7, -1, 7, 5); ctx.lineTo(9, 7.5); ctx.lineTo(-9, 7.5); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 9.5, 2.6, 0, Math.PI); ctx.stroke();
        break;
      case 'bag':
        rr(ctx, -8, -4, 16, 14, 3); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -4, 4.5, Math.PI, 0); ctx.stroke();
        break;
      case 'lock':
        rr(ctx, -6, -1, 12, 10, 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -1, 4, Math.PI, 0); ctx.stroke();
        break;
      case 'play':
        ctx.moveTo(-4, -7); ctx.lineTo(8, 0); ctx.lineTo(-4, 7); ctx.closePath(); ctx.fill();
        break;
      case 'pause':
        ctx.rect(-6, -7, 4, 14); ctx.rect(2, -7, 4, 14); ctx.fill();
        break;
      case 'users':
        ctx.arc(-3, -4, 4, 0, TAU); ctx.moveTo(-11, 9); ctx.bezierCurveTo(-11, 2, 5, 2, 5, 9); ctx.stroke();
        ctx.beginPath(); ctx.arc(6, -5, 3, 0, TAU); ctx.moveTo(8, 2); ctx.bezierCurveTo(11, 3, 12, 5, 12, 8); ctx.stroke();
        break;
      case 'trend':
        ctx.moveTo(-10, 7); ctx.lineTo(-3, 0); ctx.lineTo(2, 4); ctx.lineTo(10, -5); ctx.moveTo(4, -5); ctx.lineTo(10, -5); ctx.lineTo(10, 1); ctx.stroke();
        break;
      case 'moon':
        ctx.arc(0, 0, 9, 0.9, 0.9 + 4.8); ctx.quadraticCurveTo(-2, -1, 4.8, 7.1); ctx.stroke();
        break;
    }
    ctx.restore();
  }
  function wifi(ctx, x, y, s, col, lvl, a) {
    const pa = ctx.globalAlpha;
    ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.lineWidth = s * 0.11;
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = pa * a * (lvl === undefined ? 1 : clamp(lvl * 3 - i));
      ctx.beginPath(); ctx.arc(0, s * 0.35, s * (0.28 + i * 0.3), -Math.PI * 0.78, -Math.PI * 0.22); ctx.stroke();
    }
    ctx.globalAlpha = pa * a;
    circle(ctx, 0, s * 0.35, s * 0.08); ctx.fillStyle = col; ctx.fill();
    ctx.restore();
    ctx.globalAlpha = pa;
  }
  /** Teléfono: (cx, cy) centro, w×h. drawScreen(ctx, sx, sy, sw, sh). */
  function phone(ctx, cx, cy, w, h, screenBg, drawScreen) {
    const x = cx - w / 2, y = cy - h / 2, r = w * 0.16, b = w * 0.035;
    const pa = ctx.globalAlpha;
    ctx.globalAlpha = pa * 0.7;
    ctx.drawImage(sprite('#000000', 'soft'), x - w * 0.35, y + h * 0.05, w * 1.7, h * 1.12);
    ctx.globalAlpha = pa;
    ctx.fillStyle = '#262B4A';
    rr(ctx, x + w - 2, y + h * 0.2, 6, h * 0.09, 3); ctx.fill();
    rr(ctx, x - 4, y + h * 0.17, 6, h * 0.06, 3); ctx.fill();
    rr(ctx, x - 4, y + h * 0.25, 6, h * 0.06, 3); ctx.fill();
    rr(ctx, x, y, w, h, r); ctx.fillStyle = '#0A0D1C'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = dgrad(ctx, x, y, x + w, y + h, ['#5B6194', '#A9AEE0', '#3A3F66', '#8A90C4']); ctx.stroke();
    const sx = x + b, sy = y + b, sw = w - b * 2, sh = h - b * 2;
    ctx.save();
    rr(ctx, sx, sy, sw, sh, r - b); ctx.clip();
    ctx.fillStyle = screenBg; ctx.fillRect(sx, sy, sw, sh);
    drawScreen(ctx, sx, sy, sw, sh);
    rr(ctx, cx - w * 0.15, sy + h * 0.016, w * 0.3, h * 0.034, h * 0.017); ctx.fillStyle = '#000000'; ctx.fill();
    const g = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh * 0.6);
    g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(0.45, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(sx, sy, sw, sh);
    ctx.restore();
  }

  /** Isotipo KODARA (rx ≈ 25%, degradado violeta → azul → cian, "K" de dos trazos). draw: 0..1 */
  function drawLogo(ctx, x, y, size, draw) {
    if (size <= 0.5) return;
    const k = size / 64;
    ctx.save();
    ctx.translate(x - size / 2, y - size / 2); ctx.scale(k, k);
    const g = ctx.createLinearGradient(6, 4, 58, 60);
    g.addColorStop(0, '#7C5CFF'); g.addColorStop(0.55, '#5B7BFF'); g.addColorStop(1, '#22D3EE');
    rr(ctx, 2, 2, 60, 60, 16); ctx.fillStyle = g; ctx.fill();
    const s = ctx.createLinearGradient(0, 2, 0, 40);
    s.addColorStop(0, 'rgba(255,255,255,0.28)'); s.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = s; ctx.fill();
    rr(ctx, 2.75, 2.75, 58.5, 58.5, 15.25); ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.5; ctx.stroke();
    const d = draw === undefined ? 1 : draw;
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 6.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const p1 = E.outCubic(prog(d, 0, 0.5)), p2 = E.outCubic(prog(d, 0.3, 1));
    if (p1 > 0) { ctx.beginPath(); ctx.moveTo(19.5, 47); ctx.lineTo(lerp(19.5, 26.5, p1), lerp(47, 17, p1)); ctx.stroke(); }
    if (p2 > 0) {
      ctx.beginPath(); ctx.moveTo(45, 17.5);
      if (p2 < 0.5) { const q = p2 * 2; ctx.lineTo(lerp(45, 30.5, q), lerp(17.5, 32, q)); }
      else { const q = (p2 - 0.5) * 2; ctx.lineTo(30.5, 32); ctx.lineTo(lerp(30.5, 45, q), lerp(32, 46.5, q)); }
      ctx.stroke();
    }
    ctx.restore();
  }
  function brandBug(ctx, L, a) {
    if (a <= 0.003) return;
    const pa = ctx.globalAlpha, s = L.bugS;
    ctx.globalAlpha = pa * a;
    drawLogo(ctx, L.bugX + s / 2, L.bugY + s / 2, s, 1);
    const fs = s * 0.5, f1 = font(700, fs, F_HEAD), tx = L.bugX + s + s * 0.28;
    text(ctx, 'KODARA', tx, L.bugY + s / 2, { size: fs, weight: 700, font: F_HEAD, align: 'left', ls: 1 });
    const w = measure(ctx, 'KODARA', f1, 1);
    text(ctx, 'Labs', tx + w + fs * 0.3, L.bugY + s / 2, { size: fs, weight: 500, font: F_HEAD, align: 'left', color: C.muted });
    ctx.globalAlpha = pa;
  }
  /** Indicador de progreso tipo "dots" (el activo se estira como píldora). */
  function dots(ctx, x, y, n, active, p, cols) {
    const dw = 14, aw = 70, gap = 16, pa = ctx.globalAlpha;
    let total = 0;
    for (let i = 0; i < n; i++) total += (i === active ? lerp(dw, aw, p) : dw) + (i ? gap : 0);
    let cx = x - total / 2;
    for (let i = 0; i < n; i++) {
      const w = i === active ? lerp(dw, aw, p) : dw;
      rr(ctx, cx, y - dw / 2, w, dw, dw / 2);
      ctx.fillStyle = i === active ? hgrad(ctx, cx, cx + w, cols) : 'rgba(255,255,255,0.2)';
      ctx.fill();
      cx += w + gap;
    }
    ctx.globalAlpha = pa;
  }
  /** Encabezado estándar de escena: chip + título + subtítulo. */
  function header(ctx, L, lt, o) {
    const s = L.ts;
    let y = L.hdrY;
    chip(ctx, L.cx, y, o.kicker, { size: 24 * s, p: ez(lt, 0.05, 0.6, E.outExpo), dot: o.dot || C.cyan });
    y += 52 * s;
    const r = kText(ctx, o.title, L.cx, y, {
      size: (o.tsize || 104) * s, valign: 'top', t: lt - 0.12, st: 0.08, hlGrad: o.grad || BRAND, maxW: 1000, lh: 1.08,
    });
    y += r.h + 18 * s;
    if (o.sub) {
      kText(ctx, o.sub, L.cx, y, {
        size: 37 * s, weight: 400, font: F_BODY, color: C.muted, valign: 'top', mode: 'fade', t: lt - 0.4, st: 0.025, d: 0.6, maxW: 940, lh: 1.3,
      });
    }
  }

  /* =====================================================================
   * 8. Transiciones
   * ===================================================================== */
  function wipe(ctx, L, p, tr) {
    const D = Math.hypot(L.W, L.H) / 2 + 40, f = E.inOutCubic;
    ctx.save(); ctx.translate(L.cx, L.cy); ctx.rotate(tr.angle || 0);
    const l0 = -D + 2 * D * f(prog(p, 0, 0.44)), t0 = -D + 2 * D * f(prog(p, 0.56, 0.96));
    const l1 = -D + 2 * D * f(prog(p, 0.06, 0.5)), t1 = -D + 2 * D * f(prog(p, 0.5, 0.9));
    if (l0 - t0 > 0.5) { ctx.fillStyle = tr.cols[0]; ctx.fillRect(t0, -D, l0 - t0, 2 * D); }
    if (l1 - t1 > 0.5) {
      ctx.fillStyle = tr.cols[1]; ctx.fillRect(t1, -D, l1 - t1, 2 * D);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      if (l1 < D - 1) ctx.fillRect(l1 - 3, -D, 3, 2 * D);
    }
    ctx.restore();
  }
  function drawScene(ctx, L, sc, t) { sc.fn(ctx, L, t - sc.s, sc.d); }
  function transition(ctx, L, t, sp, A, B, p, tr) {
    const pa = ctx.globalAlpha;
    if (tr.type === 'iris') {
      drawScene(ctx, L, A, t);
      const o = tr.o(L), ox = o[0], oy = o[1];
      const R = Math.hypot(Math.max(ox, L.W - ox), Math.max(oy, L.H - oy)) + 30;
      const e = E.inOutCubic(p), r = R * e;
      if (r > 1) {
        ctx.save(); circle(ctx, ox, oy, r); ctx.clip();
        sp.bg(ctx, L, t);
        drawScene(ctx, L, B, t);
        ctx.restore();
        ring(ctx, ox, oy, r, (1 - e) * 0.95, tr.col || C.cyan, 4 + 16 * (1 - e));
        ring(ctx, ox, oy, r * 0.94, (1 - e) * 0.4, '#FFFFFF', 2);
      }
      return;
    }
    if (tr.type === 'push') {
      const e = E.inOutCubic(p);
      const qa = 1 - ez(p, 0, 0.55, E.outQuad), qb = ez(p, 0.3, 1, E.outCubic);
      if (qa > 0) { ctx.save(); ctx.translate(0, -e * L.H * 0.5); ctx.globalAlpha = pa * qa; drawScene(ctx, L, A, t); ctx.restore(); }
      if (qb > 0) { ctx.save(); ctx.translate(0, (1 - E.outCubic(p)) * L.H * 0.38); ctx.globalAlpha = pa * qb; drawScene(ctx, L, B, t); ctx.restore(); }
      return;
    }
    if (tr.type === 'zoom') {
      const o = tr.o(L), e = E.inCubic(p);
      ctx.save();
      const za = 1 + e * 4;
      ctx.translate(o[0], o[1]); ctx.scale(za, za); ctx.translate(-o[0], -o[1]);
      ctx.globalAlpha = pa * (1 - E.inQuad(clamp(p * 1.5)));
      drawScene(ctx, L, A, t);
      ctx.restore();
      ctx.save();
      const zb = lerp(0.8, 1, E.outCubic(p));
      ctx.translate(L.cx, L.cy); ctx.scale(zb, zb); ctx.translate(-L.cx, -L.cy);
      ctx.globalAlpha = pa * E.outCubic(prog(p, 0.25, 1));
      drawScene(ctx, L, B, t);
      ctx.restore();
      addGlow(ctx, o[0], o[1], 700 * (0.5 + e), C.violet, Math.sin(Math.PI * p) * 0.55);
    }
  }
  function runScenes(ctx, L, t, sp) {
    const S = sp.scenes;
    let i = 0;
    while (i < S.length - 1 && t >= S[i + 1].s) i++;
    const cur = S[i], next = S[i + 1];
    if (next && next.tr && next.tr.type === 'wipe' && t >= next.s - next.tr.d / 2) {
      drawScene(ctx, L, cur, t);
      wipe(ctx, L, (t - (next.s - next.tr.d / 2)) / next.tr.d, next.tr);
      return;
    }
    const tr = cur.tr, lt = t - cur.s;
    if (tr && i > 0) {
      if (tr.type === 'wipe' && lt < tr.d / 2) { drawScene(ctx, L, cur, t); wipe(ctx, L, 0.5 + lt / tr.d, tr); return; }
      if (tr.type !== 'wipe' && lt < tr.d) { transition(ctx, L, t, sp, S[i - 1], cur, lt / tr.d, tr); return; }
    }
    drawScene(ctx, L, cur, t);
  }

  /* =====================================================================
   * 9. Tarjeta final (común a los 3 spots)
   * ===================================================================== */
  function endCard(ctx, L, lt, o) {
    const v = L.v, cx = L.cx;
    const P = v
      ? { logo: 680, ls: 230, name: 910, nameS: 92, tag: 1002, tagS: 40, cta: 1152, ctaH: 118, ctaS: 40, ph: 1308, phS: 60, sv: 1412, svS: 28 }
      : { logo: 262, ls: 168, name: 432, nameS: 76, tag: 506, tagS: 33, cta: 622, ctaH: 102, ctaS: 35, ph: 760, phS: 54, sv: 850, svS: 25 };
    // luz de fondo
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, cx, P.logo, P.ls * 2.8 * ez(lt, 0, 0.9), o.glow1, 0.42 + 0.08 * Math.sin(lt * 3));
    glow(ctx, cx, P.logo, P.ls * 1.5, o.glow2, 0.28 * ez(lt, 0.2, 1));
    glow(ctx, cx, P.cta, P.ls * 2.2, o.glow1, 0.16 * ez(lt, 0.8, 1.4));
    ctx.globalCompositeOperation = 'source-over';
    // ondas
    for (let k = 0; k < 3; k++) {
      const rp = prog(lt, 0.12 + k * 0.2, 1.1 + k * 0.2);
      if (rp > 0 && rp < 1) ring(ctx, cx, P.logo, P.ls * (0.5 + E.outCubic(rp) * 1.5), (1 - rp) * 0.55, k === 1 ? o.glow2 : o.ring, 2 + 4 * (1 - rp));
    }
    // órbita
    const oa = ez(lt, 0.5, 1.1);
    if (oa > 0) {
      const pa = ctx.globalAlpha;
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const an = lt * 0.9 + (i * TAU) / 6, rx = P.ls * 0.95, ry = P.ls * 0.42;
        const px = cx + Math.cos(an) * rx, py = P.logo + Math.sin(an) * ry;
        ctx.globalAlpha = pa * oa * (0.5 + 0.5 * Math.sin(an));
        const s = 12 + 6 * (i % 2);
        ctx.drawImage(sprite(i % 2 ? o.glow2 : o.ring, 'dot'), px - s, py - s, s * 2, s * 2);
      }
      ctx.globalAlpha = pa;
      ctx.globalCompositeOperation = 'source-over';
    }
    // logotipo
    const a = ez(lt, 0, 0.7, E.outBack);
    ctx.save();
    ctx.translate(cx, P.logo + Math.sin(lt * 2) * 4);
    ctx.rotate(lerp(-0.6, 0, ez(lt, 0, 0.85, E.outExpo)));
    drawLogo(ctx, 0, 0, P.ls * a, ez(lt, 0.25, 0.9, E.inOutCubic));
    ctx.restore();
    shine(ctx, cx - P.ls * 0.47, P.logo - P.ls * 0.47, P.ls * 0.94, P.ls * 0.94, P.ls * 0.25, prog(lt, 1.0, 1.6), 0.4);
    burst(ctx, cx, P.logo, lt - 0.2, o.seed || 91, { n: 16, r: P.ls * 1.6, cols: [o.ring, o.glow2, '#FFFFFF'], star: true, size: v ? 14 : 11, life: 1.3 });
    // nombre
    kText(ctx, 'KODARA *Labs', cx, P.name, {
      size: P.nameS, weight: 700, ls: P.nameS * 0.04, t: lt - 0.42, st: 0.12, hlGrad: o.nameGrad || [C.violet, C.cyan], hlWeight: 500, hlFont: F_HEAD,
    });
    kText(ctx, o.tagline, cx, P.tag, { size: P.tagS, weight: 400, font: F_BODY, color: o.tagColor || C.muted, mode: 'fade', t: lt - 0.62, st: 0.035 });
    // CTA
    const cp = ez(lt, 0.85, 1.35, E.outBack);
    if (cp > 0) {
      const label = 'Cotiza gratis por WhatsApp', f = font(700, P.ctaS, F_BODY);
      const tw = measure(ctx, label, f, 0), ic = P.ctaS * 1.15;
      const w = tw + ic + P.ctaS * 0.55 + P.ctaH * 0.9, h = P.ctaH;
      const pulse = 1 + 0.018 * Math.sin(Math.max(0, lt - 1.4) * 5);
      const pa = ctx.globalAlpha;
      ctx.save();
      ctx.translate(cx, P.cta); ctx.scale(cp * pulse, cp * pulse);
      ctx.globalAlpha = pa * clamp(cp * 1.4);
      addGlow(ctx, 0, h * 0.25, w * 0.6, o.cta[o.cta.length - 1], 0.35);
      rr(ctx, -w / 2, -h / 2, w, h, h / 2);
      ctx.fillStyle = hgrad(ctx, -w / 2, w / 2, o.cta); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
      const sx = -w / 2 + h * 0.45;
      icon(ctx, 'chat', sx + ic / 2, 0, ic, '#FFFFFF', 2.4);
      text(ctx, label, sx + ic + P.ctaS * 0.55, 0, { size: P.ctaS, weight: 700, align: 'left', color: '#FFFFFF' });
      const sp = ((lt - 1.5) % 1.8) / 0.9;
      if (lt > 1.5) shine(ctx, -w / 2, -h / 2, w, h, h / 2, sp, 0.45);
      ctx.restore();
      ctx.globalAlpha = pa;
    }
    kText(ctx, '+52 56 5349 1725', cx, P.ph, { size: P.phS, weight: 700, ls: 2, t: lt - 1.05, st: 0.07, color: C.text });
    kText(ctx, 'Páginas web · Sistemas · Invitaciones · Software · Videos', cx, P.sv, {
      size: P.svS, weight: 500, font: F_BODY, color: C.muted, mode: 'fade', t: lt - 1.35, st: 0.03, maxW: 980,
    });
  }

  /* =====================================================================
   * 10. Ilustraciones animadas
   * ===================================================================== */
  // ---- Navegador que se construye solo ----
  function artWeb(ctx, lt) {
    const w = 820, h = 560, x = -w / 2, y = -h / 2, pa = ctx.globalAlpha;
    const a = ez(lt, 0, 0.55, E.outExpo);
    ctx.save();
    const sc = lerp(0.9, 1, a); ctx.scale(sc, sc);
    ctx.globalAlpha = pa * clamp(a * 1.6);
    const ga = ctx.globalAlpha;
    card(ctx, x, y, w, h, 28, { fill: C.ink });
    ctx.save(); rr(ctx, x, y, w, h, 28); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.045)'; ctx.fillRect(x, y, w, 64);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x, y + 63, w, 1.5);
    const dc = [C.magenta, C.amber, C.green];
    for (let i = 0; i < 3; i++) {
      const p = ez(lt, 0.15 + i * 0.06, 0.48 + i * 0.06, E.outBack);
      if (p > 0) { circle(ctx, x + 38 + i * 28, y + 32, 8 * p); ctx.fillStyle = dc[i]; ctx.fill(); }
    }
    const up = ez(lt, 0.25, 0.7, E.outExpo);
    if (up > 0) { rr(ctx, x + 150, y + 15, 520 * up, 34, 17); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill(); }
    const url = 'www.tunegocio.mx', n = Math.floor(prog(lt, 0.4, 0.85) * url.length);
    if (n > 0) {
      icon(ctx, 'lock', x + 176, y + 32, 17, C.green, 2.4);
      text(ctx, url.slice(0, n), x + 196, y + 32, { size: 19, weight: 500, color: C.muted, align: 'left' });
    }
    const y0 = y + 64;
    const np = ez(lt, 0.35, 0.78, E.outExpo);
    if (np > 0) {
      ctx.globalAlpha = ga * np;
      rr(ctx, x + 36, y0 + 18, 30, 30, 9); ctx.fillStyle = dgrad(ctx, x + 36, y0 + 18, x + 66, y0 + 48, BRAND); ctx.fill();
      bar(ctx, x + 76, y0 + 27, 90, 12, np, 'rgba(255,255,255,0.5)');
      for (let i = 0; i < 3; i++) bar(ctx, x + w - 290 + i * 84, y0 + 28, 60, 9, np, 'rgba(255,255,255,0.2)');
      ctx.globalAlpha = ga;
    }
    bar(ctx, x + 40, y0 + 92, 340, 34, ez(lt, 0.45, 0.92, E.outExpo), '#E9ECFF');
    bar(ctx, x + 40, y0 + 138, 260, 34, ez(lt, 0.53, 1.0, E.outExpo), hgrad(ctx, x + 40, x + 300, BRAND));
    const PL = [340, 300, 210];
    for (let i = 0; i < 3; i++) bar(ctx, x + 40, y0 + 200 + i * 24, PL[i], 11, ez(lt, 0.62 + i * 0.05, 1.08 + i * 0.05, E.outExpo), 'rgba(154,163,199,0.38)');
    const bp = ez(lt, 0.8, 1.2, E.outBack), press = lt > 1.48 && lt < 1.62;
    const bx = x + 40 + 88, by = y0 + 300;
    if (bp > 0) {
      ctx.save(); ctx.translate(bx, by); const k = bp * (press ? 0.93 : 1); ctx.scale(k, k);
      rr(ctx, -88, -26, 176, 52, 26); ctx.fillStyle = hgrad(ctx, -88, 88, [C.violet, C.cyan]); ctx.fill();
      text(ctx, 'Cotizar', 0, 0, { size: 21, weight: 700, color: '#FFFFFF' });
      ctx.restore();
    }
    const ip = ez(lt, 0.5, 1.02, E.outExpo);
    if (ip > 0) {
      const ix = x + 430, iy = y0 + 88, iw = 350, ih = 240;
      ctx.save(); rr(ctx, ix, iy + ih * (1 - ip), iw, ih * ip, 18); ctx.clip();
      ctx.fillStyle = vgrad(ctx, iy, iy + ih, ['#2B2370', '#0E4F63']); ctx.fillRect(ix, iy, iw, ih);
      addGlow(ctx, ix + 260, iy + 72, 90, C.magenta, 0.5);
      circle(ctx, ix + 260, iy + 72 + (1 - ip) * 30, 30); ctx.fillStyle = '#FBCFE8'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(ix - 10, iy + ih); ctx.lineTo(ix + 110, iy + 110 + (1 - ip) * 40); ctx.lineTo(ix + 215, iy + ih); ctx.fillStyle = 'rgba(124,92,255,0.9)'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(ix + 120, iy + ih); ctx.lineTo(ix + 245, iy + 135 + (1 - ip) * 60); ctx.lineTo(ix + iw + 20, iy + ih); ctx.fillStyle = 'rgba(34,211,238,0.75)'; ctx.fill();
      ctx.restore();
    }
    const FC = [C.violet, C.cyan, C.magenta];
    for (let i = 0; i < 3; i++) {
      const fp = ez(lt, 0.9 + i * 0.08, 1.32 + i * 0.08, E.outExpo);
      if (fp <= 0) continue;
      const fx = x + 40 + i * 252, fy = y0 + 356 + (1 - fp) * 50;
      ctx.globalAlpha = ga * fp;
      rr(ctx, fx, fy, 236, 116, 16); ctx.fillStyle = 'rgba(255,255,255,0.045)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1.5; ctx.stroke();
      circle(ctx, fx + 38, fy + 38, 16); ctx.fillStyle = FC[i]; ctx.fill();
      bar(ctx, fx + 24, fy + 70, 160, 10, 1, 'rgba(255,255,255,0.22)');
      bar(ctx, fx + 24, fy + 90, 110, 10, 1, 'rgba(255,255,255,0.12)');
      ctx.globalAlpha = ga;
    }
    ctx.restore();
    if (lt > 0.95) {
      const cp = ez(lt, 1.0, 1.45, E.inOutCubic);
      const rp = prog(lt, 1.5, 2.0);
      if (rp > 0 && rp < 1) ring(ctx, bx, by, 30 + rp * 100, (1 - rp) * 0.85, C.cyan, 3);
      cursor(ctx, lerp(x + w + 60, bx + 12, cp), lerp(y + h + 40, by + 4, cp), 1.3, press);
    }
    ctx.restore();
    ctx.globalAlpha = pa;
  }

  // ---- Dashboard con barras que crecen ----
  const DASH_H = [0.35, 0.52, 0.44, 0.63, 0.58, 0.78, 0.7, 0.94];
  const DASH_K = [['Ventas', 48250, '$', C.violet], ['Clientes', 1284, '', C.cyan], ['Pedidos', 326, '', C.magenta]];
  function artDash(ctx, lt) {
    const w = 820, h = 560, x = -w / 2, y = -h / 2, pa = ctx.globalAlpha;
    const a = ez(lt, 0, 0.55, E.outExpo);
    ctx.save();
    const sc = lerp(0.9, 1, a); ctx.scale(sc, sc);
    ctx.globalAlpha = pa * clamp(a * 1.6);
    const ga = ctx.globalAlpha;
    card(ctx, x, y, w, h, 28, { fill: C.ink });
    ctx.save(); rr(ctx, x, y, w, h, 28); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.035)'; ctx.fillRect(x, y, 150, h);
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x + 150, y, 1.5, h);
    rr(ctx, x + 30, y + 30, 40, 40, 12); ctx.fillStyle = dgrad(ctx, x + 30, y + 30, x + 70, y + 70, HOT); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const p = ez(lt, 0.18 + i * 0.05, 0.58 + i * 0.05, E.outExpo);
      const yy = y + 118 + i * 58;
      if (i === 1 && p > 0) { ctx.globalAlpha = ga * p; rr(ctx, x + 14, yy - 22, 122, 44, 12); ctx.fillStyle = 'rgba(124,92,255,0.28)'; ctx.fill(); ctx.globalAlpha = ga; }
      ctx.globalAlpha = ga * p;
      rr(ctx, x + 28, yy - 9, 18, 18, 5); ctx.fillStyle = i === 1 ? C.cyan : 'rgba(255,255,255,0.28)'; ctx.fill();
      ctx.globalAlpha = ga;
      bar(ctx, x + 56, yy - 5, 64, 10, p, i === 1 ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.18)');
    }
    const mx = x + 182, mw = w - 182 - 32;
    text(ctx, 'Panel de ventas', mx, y + 50, { size: 27, weight: 700, font: F_HEAD, align: 'left', alpha: ez(lt, 0.2, 0.6) });
    ctx.globalAlpha = ga * ez(lt, 0.25, 0.65);
    rr(ctx, x + w - 122, y + 32, 90, 36, 18); ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, 'Hoy', x + w - 77, y + 50, { size: 17, weight: 600, color: C.muted });
    ctx.globalAlpha = ga;
    const kw = (mw - 32) / 3;
    for (let i = 0; i < 3; i++) {
      const p = ez(lt, 0.28 + i * 0.08, 0.78 + i * 0.08, E.outExpo);
      if (p <= 0) continue;
      const kx = mx + i * (kw + 16), ky = y + 86 + (1 - p) * 30;
      ctx.globalAlpha = ga * p;
      rr(ctx, kx, ky, kw, 114, 18); ctx.fillStyle = 'rgba(255,255,255,0.045)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1.5; ctx.stroke();
      text(ctx, DASH_K[i][0], kx + 20, ky + 30, { size: 17, weight: 500, color: C.muted, align: 'left' });
      text(ctx, '+12%', kx + kw - 18, ky + 30, { size: 15, weight: 700, color: C.green, align: 'right' });
      const val = DASH_K[i][1] * ez(lt, 0.42, 1.4, E.outCubic);
      text(ctx, DASH_K[i][2] + fmtNum(val), kx + 20, ky + 70, { size: 34, weight: 700, font: F_HEAD, align: 'left' });
      bar(ctx, kx + 20, ky + 96, kw - 40, 5, p, DASH_K[i][3]);
      ctx.globalAlpha = ga;
    }
    const cx0 = mx, cy0 = y + 222, cw = mw, ch = 306;
    rr(ctx, cx0, cy0, cw, ch, 18); ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fill();
    const n = 8, bw = 42, gap = (cw - 56 - n * bw) / (n - 1), base = cy0 + ch - 30, maxH = 220;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let k = 1; k <= 3; k++) ctx.fillRect(cx0 + 20, base - (maxH * k) / 3, cw - 40, 1.5);
    const g = vgrad(ctx, base - maxH, base, [C.violet, 'rgba(34,211,238,0.55)']);
    const pts = [];
    for (let i = 0; i < n; i++) {
      const p = ez(lt, 0.48 + i * 0.06, 0.98 + i * 0.06, E.outBack);
      const bx = cx0 + 28 + i * (bw + gap);
      if (p > 0) { const bh = DASH_H[i] * maxH * p; rr(ctx, bx, base - bh, bw, bh, 8); ctx.fillStyle = g; ctx.fill(); }
      pts.push(bx + bw / 2, base - DASH_H[i] * maxH - 26);
    }
    const lp = ez(lt, 0.8, 1.65, E.inOutCubic);
    if (lp > 0) {
      const hd = polyPath(ctx, pts, lp);
      ctx.strokeStyle = C.cyan; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
      addGlow(ctx, hd.x, hd.y, 40, C.cyan, 0.9);
      circle(ctx, hd.x, hd.y, 7); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    }
    ctx.restore();
    ctx.restore();
    ctx.globalAlpha = pa;
  }

  // ---- Sobre que se abre ----
  const ENV_BRAND = { back: '#1B1650', flap: '#3A2F9A', flapIn: '#14103A', front: '#2C2486', front2: '#1A1558', edge: 'rgba(34,211,238,0.4)', seal: '#E0457B', sealHi: '#F9A8D4', heart: '#FFFFFF' };
  const ENV_WARM = { back: '#3A1C3A', flap: '#5C2C57', flapIn: '#24102A', front: '#4C2449', front2: '#311431', edge: 'rgba(242,200,121,0.45)', seal: '#B8264F', sealHi: '#E0567A', heart: '#FFE1E8' };
  function flapPath(ctx, x, y, w, h, k) {
    if (k < 0) k *= 0.6; // abierta: escorzo
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 6); ctx.quadraticCurveTo(x, y, x + 10, y);
    ctx.lineTo(x + w - 10, y); ctx.quadraticCurveTo(x + w, y, x + w - 2, y + 6);
    ctx.lineTo(x + w / 2 + 12, y + h * 0.56 * k - 6 * Math.sign(k));
    ctx.quadraticCurveTo(x + w / 2, y + h * 0.56 * k + 4 * Math.sign(k), x + w / 2 - 12, y + h * 0.56 * k - 6 * Math.sign(k));
    ctx.closePath();
  }
  function drawEnvelope(ctx, o) {
    const w = o.w, h = o.h, x = -w / 2, y = -h / 2, c = o.col;
    const k = Math.cos(clamp(o.open) * Math.PI), pa = ctx.globalAlpha;
    ctx.globalAlpha = pa * 0.65;
    ctx.drawImage(sprite('#000000', 'soft'), x - w * 0.2, y + h * 0.3, w * 1.4, h * 1.05);
    ctx.globalAlpha = pa;
    rr(ctx, x, y, w, h, 16); ctx.fillStyle = c.back; ctx.fill();
    if (k < 0) {
      flapPath(ctx, x, y, w, h, k); ctx.fillStyle = c.flapIn; ctx.fill();
      ctx.strokeStyle = c.edge; ctx.lineWidth = 2; ctx.stroke();
    }
    if (o.card) {
      const cw = w * 0.86, chh = h * 0.94, cy = y + h * 0.07 - clamp(o.up) * h * 0.42;
      ctx.save(); ctx.translate(-cw / 2, cy); o.card(ctx, cw, chh, o.up); ctx.restore();
    }
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.28); ctx.lineTo(0, y + h * 0.64); ctx.lineTo(x + w, y + h * 0.28);
    ctx.lineTo(x + w, y + h - 16); ctx.quadraticCurveTo(x + w, y + h, x + w - 16, y + h);
    ctx.lineTo(x + 16, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - 16); ctx.closePath();
    ctx.fillStyle = vgrad(ctx, y + h * 0.3, y + h, [c.front, c.front2]); ctx.fill();
    ctx.strokeStyle = c.edge; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 6, y + h * 0.28 + 3); ctx.lineTo(0, y + h * 0.64); ctx.lineTo(x + w - 6, y + h * 0.28 + 3); ctx.stroke();
    ctx.globalAlpha = pa * 0.45;
    ctx.beginPath(); ctx.moveTo(x + 12, y + h - 10); ctx.lineTo(-w * 0.1, y + h * 0.62); ctx.moveTo(x + w - 12, y + h - 10); ctx.lineTo(w * 0.1, y + h * 0.62); ctx.stroke();
    ctx.globalAlpha = pa;
    if (k >= 0) {
      flapPath(ctx, x, y, w, h, Math.max(k, 0.02));
      ctx.fillStyle = vgrad(ctx, y, y + h * 0.56, [c.flap, c.front]); ctx.fill();
      ctx.strokeStyle = c.edge; ctx.lineWidth = 2; ctx.stroke();
    }
    if (o.seal > 0.01 && k > 0.05) {
      const sy = y + h * 0.56 * k, ss = 1 + (1 - o.seal) * 0.5;
      ctx.save(); ctx.translate(0, sy); ctx.scale(ss, ss * Math.max(0.2, k));
      ctx.globalAlpha = pa * o.seal;
      addGlow(ctx, 0, 0, 90, c.sealHi, 0.35);
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const an = (i / 24) * TAU, rad = 40 + Math.sin(an * 7) * 2.5;
        if (i) ctx.lineTo(Math.cos(an) * rad, Math.sin(an) * rad); else ctx.moveTo(rad, 0);
      }
      ctx.closePath();
      ctx.fillStyle = dgrad(ctx, -40, -40, 40, 40, [c.sealHi, c.seal]); ctx.fill();
      circle(ctx, 0, 0, 29); ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.stroke();
      morphHeart(ctx, 0, 1, 15, o.heart); ctx.fillStyle = c.heart; ctx.fill();
      ctx.restore();
      ctx.globalAlpha = pa;
    }
  }
  function cardBrand(ctx, cw, ch) {
    rr(ctx, 0, 0, cw, ch, 14); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    rr(ctx, 12, 12, cw - 24, ch - 24, 10); ctx.strokeStyle = 'rgba(124,92,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, '¡Nos casamos!', cw / 2, 66, { size: 42, weight: 'italic 600', font: F_SERIF, color: '#4B2BC8' });
    heartPath(ctx, cw / 2, 112, 11); ctx.fillStyle = C.magenta; ctx.fill();
    text(ctx, 'Te esperamos para celebrar', cw / 2, 150, { size: 18, weight: 500, color: '#6B7195' });
  }
  function cardWarm(ctx, cw, ch) {
    rr(ctx, 0, 0, cw, ch, 14); ctx.fillStyle = WM.ivory; ctx.fill();
    rr(ctx, 12, 12, cw - 24, ch - 24, 10); ctx.strokeStyle = 'rgba(201,148,63,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(201,148,63,0.7)'; ctx.fillRect(cw / 2 - 60, 36, 120, 1.5);
    text(ctx, '¡Nos casamos!', cw / 2, 78, { size: 44, weight: 'italic 600', font: F_SERIF, color: '#7A2E5C' });
    text(ctx, 'Valeria & Andrés', cw / 2, 126, { size: 27, weight: 600, font: F_SERIF, color: '#A8762A' });
    text(ctx, '20 · 03 · 2027', cw / 2, 164, { size: 15, weight: 600, color: '#8C6A7F', ls: 4 });
  }
  function artEnv(ctx, lt) {
    const pa = ctx.globalAlpha, a = ez(lt, 0, 0.6, E.outExpo);
    ctx.save();
    ctx.translate(0, 70 + (1 - a) * 80 + Math.sin(lt * 2) * 6);
    ctx.rotate((1 - a) * 0.12);
    ctx.scale(1.15, 1.15);
    ctx.globalAlpha = pa * clamp(a * 1.5);
    addGlow(ctx, 0, -40, 380, C.magenta, 0.25 * a);
    drawEnvelope(ctx, {
      w: 560, h: 360, col: ENV_BRAND, card: cardBrand,
      open: ez(lt, 0.55, 1.0, E.inOutCubic), up: ez(lt, 0.95, 1.5, E.outExpo),
      seal: 1 - ez(lt, 0.45, 0.62), heart: ez(lt, 0.1, 0.42, E.inOutCubic),
    });
    burst(ctx, 0, -150, lt - 1.0, 12, { n: 14, r: 280, cols: [C.magenta, '#FBCFE8', C.cyan], star: true, size: 14, life: 1.1 });
    ctx.restore();
    for (let i = 0; i < 6; i++) {
      const hp = prog(lt, 1.05 + i * 0.1, 2.3 + i * 0.1);
      if (hp <= 0 || hp >= 1) continue;
      ctx.globalAlpha = pa * Math.sin(hp * Math.PI);
      heartPath(ctx, (i - 2.5) * 120 + Math.sin(hp * 6 + i) * 22, -170 - hp * 240, 13 + (i % 3) * 5);
      ctx.fillStyle = i % 2 ? C.magenta : '#FBCFE8'; ctx.fill();
    }
    ctx.globalAlpha = pa;
  }

  // ---- Editor de código que se escribe solo ----
  const CODE = [
    [['const ', 'kw'], ['app', 'v'], [' = ', 'p'], ['crear', 'fn'], ['({', 'p']],
    [['  módulos', 'pr'], [': [', 'p'], ['"ventas"', 's'], [', ', 'p'], ['"stock"', 's'], ['],', 'p']],
    [['  aTuMedida', 'pr'], [': ', 'p'], ['true', 'b'], [',', 'p']],
    [['});', 'p']],
    [['app', 'v'], ['.', 'p'], ['lanzar', 'fn'], ['();', 'p'], ['  // ¡listo!', 'c']],
  ];
  const CODE_COL = { kw: '#C4B5FD', v: '#F5F7FF', p: '#8E97C0', fn: '#22D3EE', pr: '#F9A8D4', s: '#FCD34D', b: '#A78BFA', c: '#5F6A93' };
  let CODE_LEN = 0;
  for (const ln of CODE) for (const tk of ln) CODE_LEN += tk[0].length;
  function artCode(ctx, lt) {
    const w = 820, h = 500, x = -w / 2, y = -h / 2, pa = ctx.globalAlpha;
    const a = ez(lt, 0, 0.55, E.outExpo);
    ctx.save();
    const sc = lerp(0.9, 1, a); ctx.scale(sc, sc);
    ctx.globalAlpha = pa * clamp(a * 1.6);
    const ga = ctx.globalAlpha;
    // engrane detrás
    const gr = lt * 1.4;
    gearPath(ctx, x + w - 30, y - 10, 64, gr, 9); ctx.fillStyle = '#1A2150'; ctx.fill();
    ctx.strokeStyle = C.violet; ctx.lineWidth = 3; ctx.stroke();
    circle(ctx, x + w - 30, y - 10, 20); ctx.fillStyle = C.bg; ctx.fill(); ctx.stroke();
    gearPath(ctx, x + w + 50, y + 60, 34, -gr * 1.8, 7); ctx.fillStyle = '#16314A'; ctx.fill();
    ctx.strokeStyle = C.cyan; ctx.lineWidth = 3; ctx.stroke();
    card(ctx, x, y, w, h, 26, { fill: '#0C1129' });
    ctx.save(); rr(ctx, x, y, w, h, 26); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(x, y, w, 58);
    const dc = [C.magenta, C.amber, C.green];
    for (let i = 0; i < 3; i++) { circle(ctx, x + 34 + i * 26, y + 29, 7); ctx.fillStyle = dc[i]; ctx.fill(); }
    rr(ctx, x + 130, y + 12, 150, 46, 10); ctx.fillStyle = '#0C1129'; ctx.fill();
    text(ctx, 'app.js', x + 205, y + 35, { size: 18, weight: 600, color: C.text });
    text(ctx, 'tu-sistema', x + 340, y + 35, { size: 18, weight: 500, color: C.muted, alpha: 0.6 });
    const fs = 29, lh = 58, cx0 = x + 86, cy0 = y + 112;
    const fnt = font(500, fs, F_MONO);
    const typed = Math.floor(clamp((lt - 0.25) * 80, 0, CODE_LEN));
    let left = typed, curX = cx0, curY = cy0, curLine = 0;
    for (let li = 0; li < CODE.length; li++) {
      const ly = cy0 + li * lh;
      text(ctx, String(li + 1), x + 46, ly, { size: 20, weight: 500, font: F_MONO, color: '#3E4770' });
      if (left <= 0 && li > 0) continue;
      let lx = cx0;
      curLine = li;
      for (let k = 0; k < CODE[li].length && left > 0; k++) {
        const tk = CODE[li][k];
        const s = left >= tk[0].length ? tk[0] : tk[0].slice(0, left);
        left -= s.length;
        ctx.font = fnt; ctx.textAlign = 'left'; ctx.fillStyle = CODE_COL[tk[1]];
        ctx.fillText(s, lx, ly + fs * 0.35);
        lx += measure(ctx, s, fnt, 0);
      }
      curX = lx; curY = ly;
      if (left <= 0) break;
    }
    if (typed < CODE_LEN) {
      ctx.fillStyle = 'rgba(255,255,255,0.035)'; ctx.fillRect(x, curY - lh / 2, w, lh);
    }
    const blink = typed < CODE_LEN || ((lt * 2.2) | 0) % 2 === 0;
    if (blink && lt > 0.25) { ctx.fillStyle = C.cyan; ctx.fillRect(curX + 2, curY - fs * 0.55, 3, fs * 1.1); }
    ctx.restore();
    const tp = ez(lt, 1.5, 1.85, E.outBack);
    if (tp > 0) {
      ctx.save(); ctx.translate(x + w - 170, y + h - 6); ctx.scale(tp, tp);
      ctx.globalAlpha = ga * clamp(tp * 1.5);
      addGlow(ctx, 0, 0, 200, C.green, 0.25);
      rr(ctx, -165, -36, 330, 72, 36); ctx.fillStyle = '#0F2A2C'; ctx.fill();
      ctx.strokeStyle = 'rgba(52,211,153,0.6)'; ctx.lineWidth = 2; ctx.stroke();
      circle(ctx, -125, 0, 20); ctx.fillStyle = C.green; ctx.fill();
      icon(ctx, 'check', -125, 0, 22, '#062016', 3.2);
      text(ctx, 'Proyecto en línea', -92, 0, { size: 23, weight: 700, align: 'left', color: C.text });
      ctx.restore();
    }
    ctx.restore();
    ctx.globalAlpha = pa;
  }

  /* =====================================================================
   * 11. SPOT 1 · marca — "Tu idea, convertida en software"
   * ===================================================================== */
  const GL_MARCA = [
    { c: C.violet, x: 0.16, y: 0.2, r: 950, a: 0.3, sp: 0.32, amp: 0.08, ph: 0 },
    { c: C.cyan, x: 0.88, y: 0.74, r: 900, a: 0.2, sp: 0.27, amp: 0.07, ph: 2.1 },
    { c: C.magenta, x: 0.6, y: 0.02, r: 650, a: 0.14, sp: 0.41, amp: 0.1, ph: 4.2 },
  ];
  const FIELD_MARCA = makeField(7, 44, {});
  function bgMarca(ctx, L, t) {
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, L.W, L.H);
    drawGlows(ctx, L, t, GL_MARCA);
    floorGrid(ctx, L, t, C.violet, 0.6);
    drawField(ctx, L, t, FIELD_MARCA, [C.violet, C.cyan, C.magenta], 0.85);
  }
  function ideaIcon(ctx, x, y, size, lt) {
    const a = ez(lt, 0.05, 0.75, E.outBack);
    if (a <= 0) return;
    const m = ez(lt, 0.95, 1.45, E.inOutCubic), r = size / 2, pa = ctx.globalAlpha;
    const lit = ez(lt, 0.55, 0.75) * (1 - ez(lt, 0.95, 1.2));
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, x, y, size * 2.2 * a, C.violet, 0.45 + 0.25 * lit);
    glow(ctx, x, y, size * 1.2 * a, C.cyan, 0.15 + 0.3 * m);
    glow(ctx, x, y, size * 1.4 * a, C.amber, 0.35 * lit);
    ctx.globalCompositeOperation = 'source-over';
    let rp = prog(lt, 0.2, 1.1); if (rp > 0 && rp < 1) ring(ctx, x, y, r * (1 + E.outCubic(rp) * 1.7), (1 - rp) * 0.6, C.cyan, 3);
    rp = prog(lt, 1.0, 1.9); if (rp > 0 && rp < 1) ring(ctx, x, y, r * (1 + E.outCubic(rp) * 1.9), (1 - rp) * 0.5, C.violet, 3);
    ctx.save();
    ctx.translate(x, y + Math.sin(lt * 2.2) * 6);
    ctx.rotate(lerp(-0.5, 0, ez(lt, 0.05, 1.0, E.outExpo)));
    ctx.scale(a, a);
    superPath(ctx, 0, 0, r, r, lerp(2, 4.6, m));
    ctx.fillStyle = dgrad(ctx, -r, -r, r, r, BRAND); ctx.fill();
    ctx.fillStyle = vgrad(ctx, -r, r * 0.2, ['rgba(255,255,255,0.3)', 'rgba(255,255,255,0)']); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.stroke();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#FFFFFF';
    const bulbA = 1 - ez(lt, 0.9, 1.15);
    if (bulbA > 0) {
      ctx.globalAlpha = pa * bulbA;
      ctx.lineWidth = r * 0.085;
      ctx.beginPath(); ctx.arc(0, -r * 0.14, r * 0.34, Math.PI * 0.78, Math.PI * 2.22); ctx.lineTo(r * 0.14, r * 0.3); ctx.lineTo(-r * 0.14, r * 0.3); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.12, r * 0.44); ctx.lineTo(r * 0.12, r * 0.44); ctx.stroke();
      if (lit > 0) {
        ctx.globalAlpha = pa * bulbA * lit;
        for (let i = 0; i < 7; i++) {
          const an = -Math.PI / 2 + (i - 3) * 0.42;
          ctx.beginPath(); ctx.moveTo(Math.cos(an) * r * 0.55, -r * 0.14 + Math.sin(an) * r * 0.55); ctx.lineTo(Math.cos(an) * r * 0.72, -r * 0.14 + Math.sin(an) * r * 0.72); ctx.stroke();
        }
      }
      ctx.globalAlpha = pa;
    }
    const cp = ez(lt, 1.1, 1.65, E.outCubic);
    if (cp > 0) {
      ctx.lineWidth = r * 0.11;
      polyPath(ctx, [-r * 0.2, -r * 0.3, -r * 0.46, 0, -r * 0.2, r * 0.3], cp); ctx.stroke();
      polyPath(ctx, [r * 0.2, -r * 0.3, r * 0.46, 0, r * 0.2, r * 0.3], cp); ctx.stroke();
      polyPath(ctx, [r * 0.09, -r * 0.38, -r * 0.09, r * 0.38], ez(lt, 1.25, 1.7)); ctx.stroke();
    }
    ctx.restore();
  }
  function marcaIntro(ctx, L, lt) {
    const v = L.v, iy = v ? 560 : 196, isz = v ? 190 : 140;
    ideaIcon(ctx, L.cx, iy, isz, lt);
    const size = v ? 136 : 106, ty = v ? 1010 : 580;
    const r = kText(ctx, 'Tu idea,\nconvertida en\n*software.', L.cx, ty, {
      size: size, t: lt - 0.3, st: 0.11, d: 0.9, hlGrad: [C.violet, C.blue, C.cyan], out: 1.7, od: 0.4, lh: 1.08,
    });
    const l3 = r.lay.lines[2];
    if (l3) {
      const lh = size * 1.08, by = r.top + 2 * lh + lh / 2 + size * 0.35 + size * 0.2, w = l3.w * 1.04;
      const up = ez(lt, 1.25, 1.85, E.inOutCubic) * (1 - ez(lt, 1.95, 2.3, E.inCubic));
      if (up > 0) {
        const pts = [];
        for (let i = 0; i <= 20; i++) { const f = i / 20; pts.push(L.cx - w / 2 + w * f, by + Math.sin(f * Math.PI) * -12 + f * 6); }
        polyPath(ctx, pts, up);
        ctx.strokeStyle = hgrad(ctx, L.cx - w / 2, L.cx + w / 2, [C.magenta, C.violet, C.cyan]);
        ctx.lineWidth = v ? 11 : 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      }
    }
    kText(ctx, 'Páginas web · Sistemas · Invitaciones · Software', L.cx, v ? 1335 : 868, {
      size: v ? 34 : 28, weight: 500, font: F_BODY, color: C.muted, mode: 'fade', t: lt - 1.15, st: 0.04, out: 0.85, od: 0.3, ost: 0.01,
    });
  }
  function svc(idx, kicker, title, sub, art, dot, artDy) {
    return function (ctx, L, lt) {
      header(ctx, L, lt, { kicker: kicker, title: title, sub: sub, dot: dot, tsize: 100 });
      ctx.save();
      const z = 1 + 0.025 * lt;
      ctx.translate(L.cx, L.artY + (artDy || 0) + (1 - ez(lt, 0, 0.8, E.outExpo)) * 120);
      ctx.scale(L.artS * z, L.artS * z);
      art(ctx, lt);
      ctx.restore();
      dots(ctx, L.cx, L.footY, 4, idx, ez(lt, 0.1, 0.6, E.outExpo), [C.violet, C.cyan]);
    };
  }
  function marcaYears(ctx, L, lt) {
    const v = L.v, cx = L.cx, cy = v ? 860 : 420, R = v ? 290 : 205, pa = ctx.globalAlpha;
    addGlow(ctx, cx, cy, R * 2.4, C.violet, 0.35);
    ring(ctx, cx, cy, R, 1, 'rgba(255,255,255,0.08)', v ? 14 : 11);
    const p = ez(lt, 0.1, 1.2, E.outExpo);
    if (p > 0) {
      ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + TAU * p * 0.999);
      ctx.strokeStyle = dgrad(ctx, cx - R, cy - R, cx + R, cy + R, [C.magenta, C.violet, C.cyan]);
      ctx.lineWidth = v ? 14 : 11; ctx.lineCap = 'round'; ctx.stroke();
      const an = -Math.PI / 2 + TAU * p;
      addGlow(ctx, cx + Math.cos(an) * R, cy + Math.sin(an) * R, 70, C.cyan, 0.9);
    }
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(lt * 0.25);
    ctx.setLineDash([3, 16]); ring(ctx, 0, 0, R + (v ? 40 : 30), 0.45, C.cyan, 3); ctx.setLineDash([]);
    ctx.restore();
    const size = v ? 300 : 215, f = font(700, size, F_HEAD);
    const pw = measure(ctx, '+', f, 0), dw = measure(ctx, '9', f, 0), tw = pw + dw;
    const x0 = cx - tw / 2, roll = ez(lt, 0.12, 1.15, E.outExpo) * 9, k = Math.floor(roll), fr = roll - k;
    const ap = ez(lt, 0.05, 0.4);
    ctx.globalAlpha = pa * ap;
    ctx.font = f; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const g = hgrad(ctx, x0, x0 + tw, [C.violet, C.blue, C.cyan]);
    ctx.fillStyle = g;
    const ps = ez(lt, 0.5, 0.85, E.outBackBig);
    if (ps > 0) {
      ctx.save(); ctx.translate(x0 + pw / 2, cy); ctx.scale(ps, ps); ctx.fillText('+', -pw / 2, size * 0.35); ctx.restore();
    }
    ctx.save(); ctx.beginPath(); ctx.rect(x0 + pw - 10, cy - size * 0.62, dw + 30, size * 1.24); ctx.clip();
    const step = size * 1.1;
    ctx.fillText(String(k), x0 + pw, cy + size * 0.35 - fr * step);
    if (k < 9) ctx.fillText(String(k + 1), x0 + pw, cy + size * 0.35 + (1 - fr) * step);
    ctx.restore();
    ctx.globalAlpha = pa;
    burst(ctx, cx, cy, lt - 1.0, 44, { n: 18, r: R * 1.5, cols: [C.violet, C.cyan, C.magenta], size: 10, life: 1.0 });
    kText(ctx, 'años de experiencia', cx, cy + R + (v ? 140 : 100), { size: v ? 84 : 64, t: lt - 0.35, st: 0.08 });
    kText(ctx, 'creando tecnología para negocios en México', cx, cy + R + (v ? 245 : 178), {
      size: v ? 36 : 29, weight: 400, font: F_BODY, color: C.muted, mode: 'fade', t: lt - 0.6, st: 0.03, maxW: 940,
    });
  }
  const END_MARCA = { tagline: 'Tu idea, convertida en software', cta: [C.violet, C.blue, C.cyan], glow1: C.violet, glow2: C.cyan, ring: C.violet, seed: 91 };

  /* =====================================================================
   * 12. SPOT 2 · invitaciones — cálido y elegante
   * ===================================================================== */
  const GL_INV = [
    { c: WM.rose, x: 0.14, y: 0.16, r: 900, a: 0.24, sp: 0.3, amp: 0.07, ph: 0 },
    { c: WM.gold, x: 0.9, y: 0.8, r: 850, a: 0.18, sp: 0.25, amp: 0.06, ph: 2 },
    { c: C.violet, x: 0.55, y: 0.5, r: 700, a: 0.1, sp: 0.4, amp: 0.1, ph: 4 },
  ];
  const FIELD_INV = makeField(31, 34, { vy: 0.015 });
  function makePetals(seed, n) {
    const r = rng(seed), a = [];
    for (let i = 0; i < n; i++) {
      a.push({ x: r(), y: r(), v: 0.035 + r() * 0.05, amp: 0.02 + r() * 0.04, f: 0.5 + r() * 1.2, ph: r() * TAU, rot: r() * TAU, rs: (r() - 0.5) * 2.4, fs: 0.8 + r() * 2, s: 9 + r() * 13, c: (r() * 4) | 0, z: r() });
    }
    return a;
  }
  const PETALS = makePetals(23, 28);
  const PETAL_COLS = [WM.blush, WM.rose, '#F9A8D4', '#F6B8A0'];
  function drawPetals(ctx, L, t, front) {
    for (let i = 0; i < PETALS.length; i++) {
      const p = PETALS[i], isFront = p.z > 0.82;
      if (isFront !== front) continue;
      const yy = (p.y + p.v * t) % 1;
      const y = (yy * 1.15 - 0.075) * L.H, x = (p.x + Math.sin(t * p.f + p.ph) * p.amp) * L.W;
      petal(ctx, x, y, isFront ? p.s * 2 : p.s, p.rot + t * p.rs, Math.cos(t * p.fs + p.ph), PETAL_COLS[p.c], isFront ? 0.5 : 0.45 + 0.3 * p.z);
    }
  }
  function bgInv(ctx, L, t) {
    ctx.fillStyle = WM.base; ctx.fillRect(0, 0, L.W, L.H);
    drawGlows(ctx, L, t, GL_INV);
    drawField(ctx, L, t, FIELD_INV, [WM.gold, WM.goldL, WM.blush], 0.8);
    drawPetals(ctx, L, t, false);
  }
  function ornament(ctx, x, y, half, a) {
    if (half <= 1 || a <= 0) return;
    const pa = ctx.globalAlpha;
    ctx.globalAlpha = pa * a;
    ctx.fillStyle = hgrad(ctx, x - half, x + half, [rgba(WM.gold, 0), WM.gold, rgba(WM.gold, 0)]);
    ctx.fillRect(x - half, y - 1, half * 2, 2);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = WM.base; ctx.fillRect(-9, -9, 18, 18);
    ctx.strokeStyle = WM.gold; ctx.lineWidth = 2; ctx.strokeRect(-9, -9, 18, 18);
    ctx.fillStyle = WM.gold; ctx.fillRect(-3.5, -3.5, 7, 7);
    ctx.restore();
    ctx.beginPath(); ctx.arc(x - half * 0.55, y, 3.5, 0, TAU); ctx.moveTo(x + half * 0.55 + 3.5, y); ctx.arc(x + half * 0.55, y, 3.5, 0, TAU);
    ctx.fillStyle = WM.gold; ctx.fill();
    ctx.globalAlpha = pa;
  }
  const SPARKS = [[-0.8, -0.55, 1], [0.78, -0.42, 0.6], [-0.62, 0.5, 0.5], [0.7, 0.6, 0.9], [0.1, -0.9, 0.4], [-0.95, 0.05, 0.7], [0.95, 0.1, 0.5]];
  function invIntro(ctx, L, lt) {
    const v = L.v, cy = v ? 900 : 520, out = 2.25;
    const op = ez(lt, 0.1, 0.9, E.inOutCubic) * (1 - ez(lt, out, out + 0.4, E.inCubic));
    ornament(ctx, L.cx, cy - (v ? 250 : 200), (v ? 270 : 210) * op, op);
    kText(ctx, 'Invitaciones', L.cx, cy - (v ? 75 : 58), { size: v ? 156 : 122, font: F_SERIF, weight: 'italic 600', grad: GOLD, t: lt - 0.25, st: 0, d: 1.1, out: out - 0.25, lh: 1.3 });
    kText(ctx, 'digitales', L.cx, cy + (v ? 85 : 64), { size: v ? 100 : 80, weight: 700, color: WM.ivory, ls: v ? 3 : 2, t: lt - 0.5, out: out - 0.45 });
    kText(ctx, 'para momentos inolvidables', L.cx, cy + (v ? 200 : 156), { size: v ? 40 : 33, font: F_BODY, weight: 400, color: WM.mauve, mode: 'fade', t: lt - 0.85, st: 0.06, out: out - 0.75, ost: 0.01 });
    ornament(ctx, L.cx, cy + (v ? 290 : 228), (v ? 120 : 90) * op, op);
    const pa = ctx.globalAlpha;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < SPARKS.length; i++) {
      const s = SPARKS[i], sp = inout(lt, 0.4 + i * 0.12, out + 0.35, 0.35, 0.3);
      if (sp <= 0) continue;
      const tw = 0.6 + 0.4 * Math.sin(lt * 4 + i * 2);
      const sx = L.cx + s[0] * (v ? 440 : 420), sy = cy + s[1] * (v ? 330 : 250);
      ctx.globalAlpha = pa * sp;
      glow(ctx, sx, sy, 60 * s[2] + 20, WM.gold, 0.4 * tw);
      sparkle(ctx, sx, sy, (12 + s[2] * 16) * sp * tw, lt * 0.6 + i, WM.goldL);
    }
    ctx.globalAlpha = pa;
    ctx.globalCompositeOperation = 'source-over';
  }
  function invEnvelope(ctx, L, lt) {
    const v = L.v;
    kText(ctx, 'Sorprende a tus *invitados', L.cx, v ? 400 : 150, {
      size: v ? 84 : 70, color: WM.ivory, hlFont: F_SERIF, hlWeight: 'italic 600', hlGrad: GOLD, t: lt - 0.15, st: 0.08, maxW: 1000, lh: 1.25,
    });
    const ey = v ? 1040 : 640, es = v ? 1.22 : 0.9, a = ez(lt, 0, 0.7, E.outExpo);
    ctx.save();
    ctx.translate(L.cx, ey + (1 - a) * 300 + Math.sin(lt * 1.8) * 5);
    ctx.rotate((1 - a) * -0.15);
    ctx.scale(es, es);
    ctx.globalAlpha *= clamp(a * 1.5);
    addGlow(ctx, 0, -60, 420, WM.gold, 0.22 + 0.2 * ez(lt, 1.2, 1.7));
    drawEnvelope(ctx, {
      w: 560, h: 360, col: ENV_WARM, card: cardWarm,
      open: ez(lt, 0.85, 1.35, E.inOutCubic), up: ez(lt, 1.3, 1.95, E.outExpo),
      seal: 1 - ez(lt, 0.78, 0.95), heart: ez(lt, 0.3, 0.7, E.inOutCubic),
    });
    burst(ctx, 0, -190, lt - 1.3, 401, { n: 16, r: 380, cols: [WM.gold, WM.goldL, WM.blush], star: true, size: 16, life: 1.3 });
    ctx.restore();
    kText(ctx, 'Envíala por WhatsApp en segundos', L.cx, v ? 1450 : 950, { size: v ? 38 : 32, font: F_BODY, weight: 500, color: WM.mauve, mode: 'fade', t: lt - 1.5, st: 0.04 });
  }
  // Pantalla de la invitación (contenido desplazable dentro del teléfono)
  const INV_FEATS = [['music', 'Música'], ['clock', 'Cuenta regresiva'], ['pin', 'Mapa'], ['chat', 'Confirmación por WhatsApp']];
  const INV_SCROLL = [40, 300, 500, 538];
  const INV_FOCUS = [[14, 482, 132], [14, 636, 214], [14, 876, 318], [14, 1202, 186]];
  const SEG0 = 0.5, SEGD = 0.85;
  const MAP_ROUTE = [40, 180, 92, 140, 92, 82, 228, 82, 228, 120, 300, 120];
  function invScreen(ctx, sx, sy, sw, sh, lt, scroll, seg, segT) {
    ctx.save();
    ctx.translate(sx, sy - scroll);
    ctx.fillStyle = vgrad(ctx, 0, 1420, ['#2A1430', '#160A1D']); ctx.fillRect(0, 0, sw, 1420);
    // Portada
    ctx.fillStyle = dgrad(ctx, 0, 0, sw, 470, ['#6A2352', '#2A1430']); ctx.fillRect(0, 0, sw, 470);
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, sw * 0.85, 70, 230, WM.gold, 0.35);
    glow(ctx, 0, 400, 260, WM.rose, 0.3);
    ctx.globalCompositeOperation = 'source-over';
    petal(ctx, 40, 70, 22, 0.6, 1, WM.blush, 0.55); petal(ctx, 70, 40, 16, -0.4, 1, WM.rose, 0.6);
    petal(ctx, sw - 50, 430, 20, 2.4, 1, WM.blush, 0.5); petal(ctx, sw - 26, 400, 14, 1.2, 1, WM.goldL, 0.5);
    text(ctx, 'NOS CASAMOS', sw / 2, 140, { size: 16, weight: 600, color: WM.goldL, ls: 6 });
    ornament(ctx, sw / 2, 176, 80, 1);
    text(ctx, 'Valeria', sw / 2, 240, { size: 64, weight: 'italic 600', font: F_SERIF, color: WM.ivory });
    text(ctx, '& Andrés', sw / 2, 312, { size: 52, weight: 'italic 600', font: F_SERIF, color: WM.gold });
    text(ctx, '20 · MARZO · 2027', sw / 2, 382, { size: 17, weight: 600, color: WM.mauve, ls: 3 });
    // Música
    rr(ctx, 20, 490, sw - 40, 116, 22); ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fill();
    circle(ctx, 76, 548, 32); ctx.fillStyle = WM.gold; ctx.fill();
    icon(ctx, lt > SEG0 ? 'pause' : 'play', 78, 548, 26, '#2A1430', 2);
    text(ctx, 'Nuestra canción', 124, 528, { size: 20, weight: 600, align: 'left', color: WM.ivory });
    for (let i = 0; i < 7; i++) {
      const hh = 6 + 18 * Math.abs(Math.sin(lt * (5 + i * 0.7) + i * 1.3));
      rr(ctx, 124 + i * 12, 576 - hh, 7, hh, 3.5); ctx.fillStyle = i % 2 ? WM.rose : WM.gold; ctx.fill();
    }
    rr(ctx, 224, 566, sw - 264, 6, 3); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fill();
    rr(ctx, 224, 566, (sw - 264) * (0.25 + 0.06 * lt), 6, 3); ctx.fillStyle = WM.gold; ctx.fill();
    // Cuenta regresiva
    text(ctx, 'Faltan', sw / 2, 668, { size: 32, weight: 'italic 600', font: F_SERIF, color: WM.goldL });
    const R0 = 107 * 86400 + 14 * 3600 + 32 * 60 + 47, el = Math.floor(lt), R = R0 - el, Rp = R + 1;
    const fp = prog(lt - el, 0, 0.35);
    const vals = [Math.floor(R / 86400), Math.floor((R % 86400) / 3600), Math.floor((R % 3600) / 60), R % 60];
    const prev = [Math.floor(Rp / 86400), Math.floor((Rp % 86400) / 3600), Math.floor((Rp % 3600) / 60), Rp % 60];
    const LB = ['DÍAS', 'HRS', 'MIN', 'SEG'], tw = 80, tg = (sw - 40 - 4 * tw) / 3;
    for (let i = 0; i < 4; i++) {
      const tx = 20 + i * (tw + tg), ty = 706, th = 110;
      rr(ctx, tx, ty, tw, th, 16); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill();
      ctx.strokeStyle = 'rgba(242,200,121,0.3)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.rect(tx, ty + 6, tw, 70); ctx.clip();
      const s1 = i === 0 ? String(vals[i]) : pad2(vals[i]), s0 = i === 0 ? String(prev[i]) : pad2(prev[i]);
      const sz = i === 0 ? 34 : 40;
      if (s1 !== s0 && fp < 1) {
        const e = E.outCubic(fp);
        text(ctx, s0, tx + tw / 2, ty + 42 + e * 50, { size: sz, weight: 700, font: F_HEAD, color: WM.ivory, alpha: 1 - e });
        text(ctx, s1, tx + tw / 2, ty + 42 - (1 - e) * 50, { size: sz, weight: 700, font: F_HEAD, color: i === 3 ? WM.gold : WM.ivory, alpha: e });
      } else {
        text(ctx, s1, tx + tw / 2, ty + 42, { size: sz, weight: 700, font: F_HEAD, color: i === 3 ? WM.gold : WM.ivory });
      }
      ctx.restore();
      text(ctx, LB[i], tx + tw / 2, ty + 88, { size: 13, weight: 600, color: WM.mauve, ls: 2 });
    }
    // Mapa
    text(ctx, '¿Dónde?', sw / 2, 902, { size: 32, weight: 'italic 600', font: F_SERIF, color: WM.goldL });
    const mx = 20, my = 930, mw = sw - 40, mh = 200;
    ctx.save(); rr(ctx, mx, my, mw, mh, 20); ctx.clip();
    ctx.fillStyle = '#21162F'; ctx.fillRect(mx, my, mw, mh);
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { rr(ctx, mx + 10 + i * 92, my + 10 + j * 64, 76, 48, 8); ctx.fill(); }
    circle(ctx, mx + 300, my + 50, 34); ctx.fillStyle = 'rgba(52,211,153,0.22)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,248,238,0.14)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(mx, my + 82); ctx.lineTo(mx + mw, my + 82); ctx.moveTo(mx, my + 140); ctx.lineTo(mx + mw, my + 140);
    ctx.moveTo(mx + 92, my); ctx.lineTo(mx + 92, my + mh); ctx.moveTo(mx + 228, my); ctx.lineTo(mx + 228, my + mh); ctx.stroke();
    const mapT = lt - (SEG0 + SEGD * 2);
    const rp = seg >= 2 ? ez(mapT, 0.05, 0.75, E.inOutCubic) : 0;
    const pts = [];
    for (let i = 0; i < MAP_ROUTE.length; i += 2) pts.push(mx + MAP_ROUTE[i], my + MAP_ROUTE[i + 1]);
    if (rp > 0) { polyPath(ctx, pts, rp); ctx.strokeStyle = WM.gold; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke(); }
    const pinX = mx + 300, pinY = my + 120;
    const drop = seg >= 2 ? ez(mapT, 0.2, 0.75, E.outBounce) : 0;
    if (drop > 0) {
      ctx.beginPath(); ctx.ellipse(pinX, pinY + 2, 14 * drop, 5 * drop, 0, 0, TAU); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill();
      const py = pinY - (1 - drop) * 80;
      addGlow(ctx, pinX, py - 26, 70, WM.rose, 0.5);
      ctx.beginPath(); ctx.moveTo(pinX, py); ctx.bezierCurveTo(pinX - 8, py - 12, pinX - 18, py - 20, pinX - 18, py - 32); ctx.arc(pinX, py - 32, 18, Math.PI, 0); ctx.bezierCurveTo(pinX + 18, py - 20, pinX + 8, py - 12, pinX, py); ctx.closePath();
      ctx.fillStyle = WM.rose; ctx.fill();
      circle(ctx, pinX, py - 32, 7); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    }
    ctx.restore();
    text(ctx, 'Jardín Los Olivos', sw / 2, 1158, { size: 19, weight: 600, color: WM.ivory });
    text(ctx, 'Ver ubicación', sw / 2, 1186, { size: 15, weight: 600, color: WM.gold });
    // Confirmación
    text(ctx, '¿Nos acompañas?', sw / 2, 1232, { size: 32, weight: 'italic 600', font: F_SERIF, color: WM.goldL });
    const rsT = lt - (SEG0 + SEGD * 3), tapped = seg === 3 && rsT > 0.42;
    const bx = 34, by = 1268, bw = sw - 68, bh = 68;
    const press = seg === 3 && rsT > 0.32 && rsT < 0.46 ? 0.95 : 1;
    ctx.save(); ctx.translate(bx + bw / 2, by + bh / 2); ctx.scale(press, press);
    rr(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2); ctx.fillStyle = tapped ? '#1E8E4E' : '#25B864'; ctx.fill();
    if (tapped) {
      icon(ctx, 'check', -bw / 2 + 42, 0, 24, '#FFFFFF', 3.2);
      text(ctx, '¡Asistencia confirmada!', 14, 0, { size: 19, weight: 700, color: '#FFFFFF' });
    } else {
      icon(ctx, 'chat', -bw / 2 + 40, 0, 26, '#FFFFFF', 2.4);
      text(ctx, 'Confirmar por WhatsApp', 16, 0, { size: 19, weight: 700, color: '#FFFFFF' });
    }
    ctx.restore();
    const rip = prog(rsT, 0.35, 0.9);
    if (seg === 3 && rip > 0 && rip < 1) {
      ctx.save(); rr(ctx, bx, by, bw, bh, bh / 2); ctx.clip();
      circle(ctx, bx + bw * 0.62, by + bh / 2, 20 + rip * 220); ctx.fillStyle = 'rgba(255,255,255,' + (0.35 * (1 - rip)).toFixed(3) + ')'; ctx.fill();
      ctx.restore();
    }
    text(ctx, 'Responde antes del 1 de marzo', sw / 2, 1364, { size: 14, weight: 500, color: WM.mauve });
    // Resaltado de la sección activa
    const fcs = INV_FOCUS[seg], fa = ez(segT, 0, 0.3) * (0.6 + 0.4 * Math.sin(lt * 5));
    if (lt > SEG0 && fa > 0) {
      const pa = ctx.globalAlpha;
      ctx.globalAlpha = pa * fa;
      rr(ctx, fcs[0] - 2, fcs[1], sw - 2 * fcs[0] + 4, fcs[2], 24); ctx.strokeStyle = WM.gold; ctx.lineWidth = 3; ctx.stroke();
      ctx.globalAlpha = pa;
    }
    ctx.restore();
  }
  function featChip(ctx, x, y, feat, ap, act, s, align) {
    if (ap <= 0.001) return;
    const f = font(600, s, F_BODY), tw = measure(ctx, feat[1], f, 0);
    const ic = s * 1.75, h = s * 2.7, w = h * 0.18 + ic + s * 0.6 + tw + s * 1.1;
    const x0 = align === 'left' ? x : x - w / 2, pa = ctx.globalAlpha;
    ctx.save();
    ctx.translate(x0 + w / 2, y); const k = lerp(0.6, 1, ap) * (1 + act * 0.04); ctx.scale(k, k);
    ctx.globalAlpha = pa * clamp(ap * 1.5);
    if (act > 0) addGlow(ctx, 0, 0, w * 0.6, WM.gold, 0.28 * act);
    rr(ctx, -w / 2, -h / 2, w, h, h / 2);
    ctx.fillStyle = act > 0.5 ? 'rgba(242,200,121,0.16)' : 'rgba(255,255,255,0.05)'; ctx.fill();
    ctx.strokeStyle = rgba(WM.gold, 0.25 + 0.7 * act); ctx.lineWidth = 2; ctx.stroke();
    const icx = -w / 2 + h * 0.18 + ic / 2;
    circle(ctx, icx, 0, ic / 2); ctx.fillStyle = act > 0.5 ? WM.gold : 'rgba(255,255,255,0.08)'; ctx.fill();
    icon(ctx, feat[0], icx, 0, ic * 0.62, act > 0.5 ? '#2A1430' : WM.goldL, 2.4);
    text(ctx, feat[1], icx + ic / 2 + s * 0.6, 0, { size: s, weight: 600, align: 'left', color: act > 0.5 ? WM.ivory : WM.mauve });
    ctx.restore();
    ctx.globalAlpha = pa;
    return w;
  }
  function featChipW(ctx, label, s) {
    return s * 2.7 * 0.18 + s * 1.75 + s * 0.6 + measure(ctx, label, font(600, s, F_BODY), 0) + s * 1.1;
  }
  function invPhone(ctx, L, lt) {
    const v = L.v, pa = ctx.globalAlpha;
    const seg = clamp(Math.floor((lt - SEG0) / SEGD), 0, 3), segT = lt - SEG0 - seg * SEGD;
    let scroll = INV_SCROLL[0];
    for (let i = 1; i < 4; i++) scroll = lerp(scroll, INV_SCROLL[i], ez(lt, SEG0 + i * SEGD - 0.05, SEG0 + i * SEGD + 0.4, E.inOutCubic));
    kText(ctx, 'Todo en un *solo enlace', L.cx, v ? 330 : 150, {
      size: v ? 86 : 64, color: WM.ivory, hlFont: F_SERIF, hlWeight: 'italic 600', hlGrad: GOLD, t: lt - 0.1, st: 0.07, lh: 1.25,
    });
    const a = ez(lt, 0, 0.75, E.outExpo);
    const px = v ? L.cx : 300, py = v ? 935 : 640, ps = v ? 0.92 : 0.62;
    ctx.save();
    ctx.translate(px, py + (1 - a) * 500 + Math.sin(lt * 1.6) * 6);
    ctx.rotate((1 - a) * 0.18 + Math.sin(lt * 1.1) * 0.012);
    ctx.scale(ps, ps);
    ctx.globalAlpha = pa * clamp(a * 1.4);
    addGlow(ctx, 0, 0, 620, WM.rose, 0.18);
    phone(ctx, 0, 0, 430, 880, '#160A1D', function (c, sx, sy, sw, sh) { invScreen(c, sx, sy, sw, sh, lt, scroll, seg, segT); });
    ctx.restore();
    ctx.globalAlpha = pa;
    // Chips de funciones
    const fs = v ? 28 : 24;
    for (let i = 0; i < 4; i++) {
      const ap = ez(lt, 0.3 + i * 0.1, 0.8 + i * 0.1, E.outBack);
      const act = lt < SEG0 ? 0 : i === seg ? ez(segT, 0, 0.25) : i === seg - 1 ? 1 - ez(segT, 0, 0.25) : 0;
      let x, y, al;
      if (v) {
        if (i < 3) {
          const w0 = featChipW(ctx, INV_FEATS[0][1], fs), w1 = featChipW(ctx, INV_FEATS[1][1], fs), w2 = featChipW(ctx, INV_FEATS[2][1], fs), g = 16;
          const tot = w0 + w1 + w2 + g * 2, ws = [w0, w1, w2];
          x = L.cx - tot / 2; for (let k = 0; k < i; k++) x += ws[k] + g;
          y = 1425; al = 'left';
        } else { x = L.cx; y = 1522; al = 'center'; }
      } else { x = 560; y = 450 + i * 100; al = 'left'; }
      featChip(ctx, x, y, INV_FEATS[i], ap, act, fs, al);
    }
    // Burbuja de confirmación
    const bt = lt - (SEG0 + SEGD * 3) - 0.55, bp = ez(bt, 0, 0.4, E.outBack);
    if (bp > 0) {
      const bx = v ? L.cx + 160 : 600, by = v ? 1250 : 880, bw = v ? 360 : 330, bh = v ? 92 : 84;
      ctx.save(); ctx.translate(bx + bw / 2, by); ctx.scale(bp, bp);
      ctx.globalAlpha = pa * clamp(bp * 1.5);
      ctx.globalAlpha = pa * clamp(bp * 1.5) * 0.6; ctx.drawImage(sprite('#000000', 'soft'), -bw * 0.7, -bh, bw * 1.4, bh * 2.2); ctx.globalAlpha = pa * clamp(bp * 1.5);
      rr(ctx, -bw / 2, -bh / 2, bw, bh, 22); ctx.fillStyle = '#D9FDD3'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-bw / 2 + 4, bh / 2 - 26); ctx.lineTo(-bw / 2 - 16, bh / 2 + 4); ctx.lineTo(-bw / 2 + 26, bh / 2 - 2); ctx.closePath(); ctx.fill();
      text(ctx, '¡Ahí estaremos!', -bw / 2 + 26, -bh * 0.16, { size: v ? 27 : 25, weight: 700, align: 'left', color: '#0B2A17' });
      text(ctx, 'Confirmó 2 lugares  ✓✓', -bw / 2 + 26, bh * 0.24, { size: v ? 19 : 17, weight: 500, align: 'left', color: '#3B6B4E' });
      ctx.restore();
      ctx.globalAlpha = pa;
    }
  }
  function invRecap(ctx, L, lt) {
    const v = L.v;
    chip(ctx, L.cx, v ? 560 : 150, 'PARA CADA CELEBRACIÓN', { size: v ? 24 : 20, p: ez(lt, 0.1, 0.6, E.outExpo), dot: WM.gold, stroke: 'rgba(242,200,121,0.4)' });
    const words = ['Bodas', 'XV años', 'Bautizos'], y0 = v ? 730 : 290, gap = v ? 158 : 122, size = v ? 132 : 100;
    for (let i = 0; i < 3; i++) {
      kText(ctx, words[i], L.cx, y0 + i * gap, { size: size, font: F_SERIF, weight: 'italic 600', grad: GOLD, t: lt - 0.15 - i * 0.16, st: 0.05, d: 0.9, lh: 1.25 });
      const sp = ez(lt, 0.45 + i * 0.16, 0.8 + i * 0.16, E.outBack);
      if (sp > 0) {
        const sx = L.cx + (i % 2 ? -1 : 1) * (v ? 300 : 250), sy = y0 + i * gap - size * 0.3;
        addGlow(ctx, sx, sy, 60, WM.gold, 0.5 * sp);
        sparkle(ctx, sx, sy, 16 * sp, lt, WM.goldL);
      }
    }
    kText(ctx, 'Música · Cuenta regresiva · Mapa ·\nConfirmación por WhatsApp', L.cx, v ? 1215 : 690, {
      size: v ? 34 : 29, font: F_BODY, weight: 500, color: WM.mauve, mode: 'fade', t: lt - 0.6, st: 0.03, lh: 1.45,
    });
  }
  const END_INV = { tagline: 'Invitaciones digitales que enamoran', cta: [C.magenta, C.violet], glow1: C.magenta, glow2: WM.gold, ring: WM.gold, nameGrad: [WM.rose, WM.gold], tagColor: WM.mauve, seed: 92 };

  /* =====================================================================
   * 13. SPOT 3 · negocios — "¿Tu negocio aún no está en internet?"
   * ===================================================================== */
  const GL_NEG = [
    { c: C.violet, x: 0.82, y: 0.18, r: 950, a: 0.28, sp: 0.3, amp: 0.08, ph: 1 },
    { c: C.cyan, x: 0.1, y: 0.75, r: 900, a: 0.2, sp: 0.26, amp: 0.07, ph: 3 },
    { c: C.green, x: 0.6, y: 0.95, r: 650, a: 0.1, sp: 0.38, amp: 0.1, ph: 5 },
  ];
  const FIELD_NEG = makeField(53, 40, {});
  function bgNeg(ctx, L, t) {
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, L.W, L.H);
    drawGlows(ctx, L, t, GL_NEG);
    floorGrid(ctx, L, t, C.cyan, 0.45);
    drawField(ctx, L, t, FIELD_NEG, [C.cyan, C.violet, C.green], 0.8);
  }
  function artStore(ctx, lt, open, flip) {
    const pa = ctx.globalAlpha;
    ctx.globalAlpha = pa * 0.7;
    ctx.drawImage(sprite('#000000', 'soft'), -380, 150, 760, 150);
    ctx.globalAlpha = pa;
    if (open > 0) addGlow(ctx, 0, 40, 520, C.amber, 0.22 * open);
    // fachada
    rr(ctx, -265, -90, 530, 310, 10); ctx.fillStyle = '#121838'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 2; ctx.stroke();
    // letrero
    rr(ctx, -250, -238, 500, 76, 18); ctx.fillStyle = '#151B3D'; ctx.fill(); ctx.stroke();
    if (open > 0) addGlow(ctx, 0, -200, 300, C.cyan, 0.35 * open);
    text(ctx, 'TU NEGOCIO', 0, -200, { size: 36, weight: 700, font: F_HEAD, ls: 8, color: open > 0.5 ? C.text : '#4A5078' });
    // toldo
    const sw = 580 / 8;
    for (let i = 0; i < 8; i++) {
      const x0 = -290 + i * sw;
      const cOff = i % 2 ? '#1C2038' : '#2A2F4C', cOn = i % 2 ? '#ECEBFF' : C.violet;
      for (let k = 0; k < 2; k++) {
        const col = k ? cOn : cOff, al = k ? open : 1;
        if (al <= 0) continue;
        ctx.globalAlpha = pa * al;
        ctx.beginPath(); ctx.moveTo(x0 + 6, -150); ctx.lineTo(x0 + sw - 6 + 6, -150); ctx.lineTo(x0 + sw, -78); ctx.arc(x0 + sw / 2, -78, sw / 2, 0, Math.PI); ctx.closePath();
        ctx.fillStyle = col; ctx.fill();
      }
      ctx.globalAlpha = pa;
    }
    // ventanas
    for (let s = -1; s <= 1; s += 2) {
      const wx = s < 0 ? -235 : 85;
      rr(ctx, wx, -30, 150, 130, 10); ctx.fillStyle = '#0A0E22'; ctx.fill();
      if (open > 0) { ctx.fillStyle = rgba(C.amber, 0.3 * open); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.save(); ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(wx + 20, 100); ctx.lineTo(wx + 110, -30); ctx.stroke();
      ctx.restore();
    }
    // puerta
    rr(ctx, -62, -30, 124, 250, 10); ctx.fillStyle = '#0A0E22'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 2; ctx.stroke();
    rr(ctx, -46, -14, 92, 100, 8); ctx.fillStyle = open > 0 ? rgba(C.amber, 0.12 + 0.25 * open) : '#131A3D'; ctx.fill();
    circle(ctx, 40, 110, 6); ctx.fillStyle = C.amber; ctx.fill();
    // cartel colgante
    ctx.save();
    ctx.translate(0, -24);
    ctx.rotate(Math.sin(lt * 2.6) * 0.07 * (1 - open) + Math.sin(flip * Math.PI) * 0.12);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-40, 40); ctx.lineTo(0, 0); ctx.lineTo(40, 40); ctx.stroke();
    const fx = Math.cos(flip * Math.PI), isOpen = flip >= 0.5;
    ctx.translate(0, 66); ctx.scale(Math.max(0.02, Math.abs(fx)), 1);
    rr(ctx, -88, -28, 176, 56, 12);
    ctx.fillStyle = isOpen ? '#0E2A22' : '#2A1020'; ctx.fill();
    ctx.strokeStyle = isOpen ? C.green : C.red; ctx.lineWidth = 3; ctx.stroke();
    if (isOpen) addGlow(ctx, 0, 0, 140, C.green, 0.35 * open);
    text(ctx, isOpen ? 'ABIERTO' : 'CERRADO', 0, 0, { size: 26, weight: 700, font: F_HEAD, ls: 4, color: isOpen ? C.green : C.red });
    ctx.restore();
    // wifi
    const wo = 1 - open, fl = 0.55 + 0.45 * Math.abs(Math.sin(lt * 9) * Math.sin(lt * 3.1));
    if (wo > 0) {
      wifi(ctx, 222, -320, 110, '#4A5078', undefined, wo * fl);
      ctx.globalAlpha = pa * wo * fl;
      ctx.strokeStyle = C.red; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(172, -370); ctx.lineTo(272, -270); ctx.stroke();
      ctx.globalAlpha = pa;
    }
    if (open > 0) {
      addGlow(ctx, 222, -300, 160, C.cyan, 0.4 * open);
      wifi(ctx, 222, -320, 110, C.cyan, (lt * 1.4) % 1.3, open);
    }
  }
  function negHook(ctx, L, lt) {
    const v = L.v;
    kText(ctx, v ? '¿Tu negocio\naún no está\nen *internet?' : '¿Tu negocio aún\nno está en *internet?', L.cx, v ? 600 : 225, {
      size: v ? 124 : 96, t: lt - 0.1, mode: 'slam', st: 0.09, d: 0.55, ease: E.outQuart, hlGrad: [C.magenta, C.violet, C.cyan], out: 2.1, od: 0.4, lh: 1.08,
    });
    const open = ez(lt, 1.85, 2.25, E.inOutCubic), flip = ez(lt, 1.6, 2.0, E.inOutCubic);
    const a = ez(lt, 0.25, 0.95, E.outExpo);
    ctx.save();
    ctx.translate(L.cx, (v ? 1270 : 720) + (1 - a) * 200);
    const s = (v ? 0.95 : 0.64) * lerp(0.9, 1, a) * (1 + lt * 0.01);
    ctx.scale(s, s);
    ctx.globalAlpha *= clamp(a * 1.5);
    artStore(ctx, lt, open, flip);
    burst(ctx, 0, 40, lt - 2.0, 61, { n: 16, r: 420, cols: [C.cyan, C.violet, C.amber], star: true, size: 16, life: 1.0 });
    ctx.restore();
  }
  // Sitio web de ejemplo (negocio ficticio "La Espiga · Panadería")
  function loaf(ctx, x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.beginPath(); ctx.ellipse(0, 0, 46 * s, 26 * s, 0, 0, TAU);
    ctx.fillStyle = dgrad(ctx, -40 * s, -26 * s, 40 * s, 26 * s, ['#E7A95A', '#B7702F']); ctx.fill();
    ctx.strokeStyle = '#8E5122'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = -1; i <= 1; i++) { ctx.moveTo(i * 18 * s - 8 * s, -12 * s); ctx.lineTo(i * 18 * s + 8 * s, 12 * s); }
    ctx.stroke();
    ctx.restore();
  }
  function siteDesktop(ctx, x, y, w, h, lt) {
    ctx.fillStyle = '#FFF8EF'; ctx.fillRect(x, y, w, h);
    const np = ez(lt, 0, 0.4, E.outExpo);
    if (np > 0) {
      const pa = ctx.globalAlpha; ctx.globalAlpha = pa * np;
      circle(ctx, x + 32, y + 28, 13); ctx.fillStyle = '#E8A33D'; ctx.fill();
      text(ctx, 'La Espiga', x + 54, y + 28, { size: 19, weight: 700, font: F_HEAD, align: 'left', color: '#3A2614' });
      for (let i = 0; i < 3; i++) bar(ctx, x + w - 250 + i * 66, y + 24, 48, 8, np, '#D9C7B0');
      ctx.globalAlpha = pa;
    }
    kText(ctx, 'Pan recién\nhorneado', x + 34, y + 76, { size: 40, weight: 700, align: 'left', valign: 'top', color: '#2B1B0E', t: lt - 0.15, st: 0.08, lh: 1.05 });
    for (let i = 0; i < 2; i++) bar(ctx, x + 34, y + 176 + i * 20, [250, 190][i], 9, ez(lt, 0.4 + i * 0.06, 0.8 + i * 0.06, E.outExpo), '#D8C4AA');
    const bp = ez(lt, 0.55, 0.9, E.outBack);
    if (bp > 0) {
      ctx.save(); ctx.translate(x + 34 + 80, y + 248); ctx.scale(bp, bp);
      rr(ctx, -80, -22, 160, 44, 22); ctx.fillStyle = '#E8A33D'; ctx.fill();
      text(ctx, 'Pide en línea', 0, 0, { size: 16, weight: 700, color: '#FFFFFF' });
      ctx.restore();
    }
    const ip = ez(lt, 0.3, 0.85, E.outExpo);
    if (ip > 0) {
      const ix = x + 372, iy = y + 64, iw = 286, ih = 200;
      ctx.save(); rr(ctx, ix, iy, iw * ip, ih, 18); ctx.clip();
      ctx.fillStyle = dgrad(ctx, ix, iy, ix + iw, iy + ih, ['#FBE3BD', '#EDB36A']); ctx.fillRect(ix, iy, iw, ih);
      circle(ctx, ix + iw * 0.55, iy + ih * 0.55, 80); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
      loaf(ctx, ix + 120, iy + 120, 1.15, -0.3); loaf(ctx, ix + 190, iy + 92, 0.95, 0.4); loaf(ctx, ix + 200, iy + 150, 0.8, -0.1);
      ctx.restore();
    }
    for (let i = 0; i < 3; i++) {
      const cp = ez(lt, 0.7 + i * 0.08, 1.1 + i * 0.08, E.outExpo);
      if (cp <= 0) continue;
      const cx = x + 34 + i * 214, cy = y + 300 + (1 - cp) * 30, pa = ctx.globalAlpha;
      ctx.globalAlpha = pa * cp;
      rr(ctx, cx, cy, 196, 92, 14); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = '#EFE2D0'; ctx.lineWidth = 1.5; ctx.stroke();
      circle(ctx, cx + 42, cy + 46, 26); ctx.fillStyle = ['#F2C98A', '#E9B7A0', '#D9C08A'][i]; ctx.fill();
      bar(ctx, cx + 80, cy + 32, 90, 10, 1, '#3A2614'); bar(ctx, cx + 80, cy + 54, 60, 9, 1, '#E8A33D');
      ctx.globalAlpha = pa;
    }
  }
  function siteMobile(ctx, x, y, w, h, lt) {
    ctx.fillStyle = '#FFF8EF'; ctx.fillRect(x, y, w, h);
    circle(ctx, x + 22, y + 46, 9); ctx.fillStyle = '#E8A33D'; ctx.fill();
    text(ctx, 'La Espiga', x + 38, y + 46, { size: 14, weight: 700, font: F_HEAD, align: 'left', color: '#3A2614' });
    for (let i = 0; i < 3; i++) { ctx.fillStyle = '#3A2614'; ctx.fillRect(x + w - 30, y + 40 + i * 6, 16, 2.2); }
    const ip = ez(lt, 0.05, 0.6, E.outExpo);
    if (ip > 0) {
      ctx.save(); rr(ctx, x + 12, y + 70, (w - 24) * ip, 130, 14); ctx.clip();
      ctx.fillStyle = dgrad(ctx, x, y + 70, x + w, y + 200, ['#FBE3BD', '#EDB36A']); ctx.fillRect(x + 12, y + 70, w - 24, 130);
      loaf(ctx, x + w * 0.42, y + 140, 0.85, -0.3); loaf(ctx, x + w * 0.62, y + 122, 0.65, 0.4);
      ctx.restore();
    }
    kText(ctx, 'Pan recién\nhorneado', x + 14, y + 214, { size: 22, weight: 700, align: 'left', valign: 'top', color: '#2B1B0E', t: lt - 0.25, st: 0.08, lh: 1.08 });
    bar(ctx, x + 14, y + 270, w - 50, 7, ez(lt, 0.45, 0.8, E.outExpo), '#D8C4AA');
    const bp = ez(lt, 0.55, 0.9, E.outBack);
    if (bp > 0) {
      ctx.save(); ctx.translate(x + w / 2, y + 310); ctx.scale(bp, bp);
      rr(ctx, -(w - 28) / 2, -18, w - 28, 36, 18); ctx.fillStyle = '#E8A33D'; ctx.fill();
      text(ctx, 'Pide en línea', 0, 0, { size: 13, weight: 700, color: '#FFFFFF' });
      ctx.restore();
    }
    for (let i = 0; i < 2; i++) {
      const cp = ez(lt, 0.7 + i * 0.1, 1.05 + i * 0.1, E.outExpo);
      if (cp <= 0) continue;
      const cx = x + 12 + i * ((w - 30) / 2 + 6), cw = (w - 30) / 2;
      rr(ctx, cx, y + 342 + (1 - cp) * 20, cw, 70, 10); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = '#EFE2D0'; ctx.stroke();
      circle(ctx, cx + cw / 2, y + 368 + (1 - cp) * 20, 14); ctx.fillStyle = '#F2C98A'; ctx.fill();
    }
  }
  function artDevices(ctx, lt) {
    const pa = ctx.globalAlpha, lx = -110, ly = -10;
    const a = ez(lt, 0, 0.6, E.outExpo);
    ctx.save();
    ctx.translate(0, (1 - a) * 60); const s = lerp(0.92, 1, a); ctx.scale(s, s);
    ctx.globalAlpha = pa * clamp(a * 1.6);
    const ga = ctx.globalAlpha;
    addGlow(ctx, lx, ly, 560, C.violet, 0.3);
    ctx.globalAlpha = ga * 0.7; ctx.drawImage(sprite('#000000', 'soft'), lx - 480, ly + 150, 960, 200); ctx.globalAlpha = ga;
    rr(ctx, lx - 360, ly - 235, 720, 450, 24); ctx.fillStyle = '#0A0E22'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = dgrad(ctx, lx - 360, ly - 235, lx + 360, ly + 215, ['#5B6194', '#A9AEE0', '#3A3F66']); ctx.stroke();
    ctx.save(); rr(ctx, lx - 344, ly - 219, 688, 418, 10); ctx.clip();
    siteDesktop(ctx, lx - 344, ly - 219, 688, 418, lt - 0.3);
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(lx - 420, ly + 215); ctx.lineTo(lx + 420, ly + 215); ctx.lineTo(lx + 385, ly + 248); ctx.lineTo(lx - 385, ly + 248); ctx.closePath();
    ctx.fillStyle = vgrad(ctx, ly + 215, ly + 248, ['#A9AEE0', '#3A3F66']); ctx.fill();
    rr(ctx, lx - 60, ly + 215, 120, 9, 4.5); ctx.fillStyle = '#2A2F4F'; ctx.fill();
    ctx.restore();
    const pp = ez(lt, 0.85, 1.5, E.outExpo);
    if (pp > 0) {
      ctx.save();
      ctx.translate(310 + (1 - pp) * 300, 70 + Math.sin(lt * 1.7) * 6);
      ctx.rotate((1 - pp) * 0.35);
      ctx.globalAlpha = pa * clamp(pp * 1.5);
      phone(ctx, 0, 0, 212, 430, '#FFF8EF', function (c, sx, sy, sw, sh) { siteMobile(c, sx, sy, sw, sh, lt - 1.1); });
      ctx.restore();
      ctx.globalAlpha = pa;
    }
    const CH = [['Se ve perfecto en celular', 270, -300, 1.7], ['Lista para vender 24/7', -330, 310, 1.95]];
    for (let i = 0; i < 2; i++) {
      const cp = ez(lt, CH[i][3], CH[i][3] + 0.4, E.outBack);
      if (cp <= 0) continue;
      const lab = CH[i][0], f = font(600, 24, F_BODY), tw = measure(ctx, lab, f, 0), w = tw + 90, h = 58;
      ctx.save(); ctx.translate(CH[i][1], CH[i][2]); ctx.scale(cp, cp);
      ctx.globalAlpha = pa * clamp(cp * 1.5);
      rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = 'rgba(14,20,49,0.92)'; ctx.fill();
      ctx.strokeStyle = 'rgba(52,211,153,0.55)'; ctx.lineWidth = 2; ctx.stroke();
      circle(ctx, -w / 2 + 32, 0, 16); ctx.fillStyle = C.green; ctx.fill();
      icon(ctx, 'check', -w / 2 + 32, 0, 18, '#062016', 3.4);
      text(ctx, lab, -w / 2 + 60, 0, { size: 24, weight: 600, align: 'left' });
      ctx.restore();
      ctx.globalAlpha = pa;
    }
  }
  function negOnline(ctx, L, lt) {
    header(ctx, L, lt, { kicker: 'PÁGINAS WEB', title: 'Te ponemos\n*en *línea', sub: 'Tu página profesional, en computadora y celular', dot: C.cyan, tsize: 100 });
    ctx.save();
    ctx.translate(L.cx + 20, L.artY + (L.v ? 40 : 40) + (1 - ez(lt, 0, 0.8, E.outExpo)) * 120);
    const s = (L.v ? 1.0 : 0.7) * (1 + lt * 0.012);
    ctx.scale(s, s);
    artDevices(ctx, lt);
    ctx.restore();
  }
  // POS / Dashboard con pedidos
  const ORDERS = [[0.9, '#1042', 350], [1.6, '#1043', 520], [2.3, '#1044', 180]];
  const AREA = [0, 210, 60, 180, 120, 196, 180, 150, 240, 160, 300, 112, 360, 124, 420, 70, 480, 84, 540, 30, 606, 18];
  const PROD = [['Conchas', 0.92, C.violet], ['Bolillos', 0.74, C.cyan], ['Café de olla', 0.55, C.magenta]];
  function artPOS(ctx, lt) {
    const w = 820, h = 560, x = -w / 2, y = -h / 2, pa = ctx.globalAlpha;
    const a = ez(lt, 0, 0.55, E.outExpo);
    ctx.save();
    const sc = lerp(0.9, 1, a); ctx.scale(sc, sc);
    ctx.globalAlpha = pa * clamp(a * 1.6);
    const ga = ctx.globalAlpha;
    card(ctx, x, y, w, h, 28, { fill: C.ink });
    ctx.save(); rr(ctx, x, y, w, h, 28); ctx.clip();
    let val = 11580 * ez(lt, 0.25, 1.1, E.outCubic), arrived = 0;
    for (let i = 0; i < 3; i++) { const op = ez(lt, ORDERS[i][0] + 0.1, ORDERS[i][0] + 0.45, E.outCubic); val += ORDERS[i][2] * op; if (lt >= ORDERS[i][0]) arrived++; }
    text(ctx, 'Ventas de hoy', x + 38, y + 50, { size: 20, weight: 500, color: C.muted, align: 'left' });
    text(ctx, '$' + fmtNum(val), x + 38, y + 108, { size: 66, weight: 700, font: F_HEAD, align: 'left' });
    const dp = ez(lt, 0.6, 1.0, E.outBack);
    if (dp > 0) {
      ctx.save(); ctx.translate(x + 130, y + 162); ctx.scale(dp, dp);
      rr(ctx, -92, -18, 184, 36, 18); ctx.fillStyle = 'rgba(52,211,153,0.15)'; ctx.fill();
      icon(ctx, 'trend', -66, 0, 20, C.green, 2.6);
      text(ctx, '+18% vs. ayer', 14, 0, { size: 16, weight: 700, color: C.green });
      ctx.restore();
    }
    const ST = [['Pedidos', String(45 + arrived)], ['Ticket prom.', '$263']];
    for (let i = 0; i < 2; i++) {
      const sp = ez(lt, 0.3 + i * 0.1, 0.8 + i * 0.1, E.outExpo);
      if (sp <= 0) continue;
      const bx = x + 420 + i * 190, by = y + 36;
      ctx.globalAlpha = ga * sp;
      rr(ctx, bx, by, 172, 104, 18); ctx.fillStyle = 'rgba(255,255,255,0.045)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1.5; ctx.stroke();
      text(ctx, ST[i][0], bx + 20, by + 32, { size: 17, weight: 500, color: C.muted, align: 'left' });
      text(ctx, ST[i][1], bx + 20, by + 70, { size: 34, weight: 700, font: F_HEAD, align: 'left' });
      ctx.globalAlpha = ga;
    }
    // gráfica de área
    const gx = x + 38, gy = y + 196, gw = 606, gh = 214;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let k = 0; k < 4; k++) ctx.fillRect(gx, gy + (gh * k) / 3, w - 76, 1.5);
    const pts = smoothPts('area', AREA, 8);
    const rp = ez(lt, 0.35, 1.9, E.inOutCubic);
    if (rp > 0) {
      ctx.save(); ctx.beginPath(); ctx.rect(gx - 10, gy - 40, (gw + 20) * rp, gh + 60); ctx.clip();
      ctx.beginPath(); ctx.moveTo(gx + pts[0], gy + pts[1]);
      for (let i = 2; i < pts.length; i += 2) ctx.lineTo(gx + pts[i], gy + pts[i + 1]);
      ctx.lineTo(gx + gw, gy + gh); ctx.lineTo(gx, gy + gh); ctx.closePath();
      ctx.fillStyle = vgrad(ctx, gy, gy + gh, ['rgba(34,211,238,0.38)', 'rgba(124,92,255,0.02)']); ctx.fill();
      ctx.beginPath(); ctx.moveTo(gx + pts[0], gy + pts[1]);
      for (let i = 2; i < pts.length; i += 2) ctx.lineTo(gx + pts[i], gy + pts[i + 1]);
      ctx.strokeStyle = hgrad(ctx, gx, gx + gw, [C.violet, C.cyan]); ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.restore();
      const hx = gw * rp;
      let hy = pts[1];
      for (let i = 2; i < pts.length; i += 2) if (pts[i] >= hx) { const f = (hx - pts[i - 2]) / Math.max(1, pts[i] - pts[i - 2]); hy = lerp(pts[i - 1], pts[i + 1], f); break; }
      addGlow(ctx, gx + hx, gy + hy, 50, C.cyan, 0.9);
      circle(ctx, gx + hx, gy + hy, 8); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    }
    // productos
    for (let i = 0; i < 3; i++) {
      const bp = ez(lt, 0.9 + i * 0.12, 1.6 + i * 0.12, E.outExpo);
      const by = y + 448 + i * 36;
      text(ctx, PROD[i][0], x + 38, by, { size: 17, weight: 600, color: C.muted, align: 'left', alpha: clamp(bp * 2) });
      rr(ctx, x + 200, by - 6, 560, 12, 6); ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fill();
      bar(ctx, x + 200, by - 6, 560 * PROD[i][1], 12, bp, PROD[i][2]);
    }
    ctx.restore();
    // campana
    let wig = 0;
    for (let i = 0; i < 3; i++) { const d = lt - ORDERS[i][0]; if (d > 0 && d < 0.6) wig = Math.sin(d * 40) * (1 - d / 0.6) * 0.5; }
    ctx.save(); ctx.translate(x + w - 4, y + 4); ctx.rotate(wig);
    circle(ctx, 0, 0, 34); ctx.fillStyle = '#1A2150'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 2; ctx.stroke();
    icon(ctx, 'bell', 0, 0, 34, C.text, 2.4);
    ctx.restore();
    if (arrived > 0) {
      const bp = ez(lt - ORDERS[arrived - 1][0], 0, 0.3, E.outBack);
      ctx.save(); ctx.translate(x + w + 22, y - 18); ctx.scale(lerp(0.6, 1, bp), lerp(0.6, 1, bp));
      circle(ctx, 0, 0, 17); ctx.fillStyle = C.magenta; ctx.fill();
      text(ctx, String(arrived), 0, 0, { size: 19, weight: 700, color: '#FFFFFF' });
      ctx.restore();
    }
    // notificaciones
    for (let i = 0; i < 3; i++) {
      const o = ORDERS[i], d = lt - o[0];
      if (d <= 0) continue;
      const ip = E.outBack(prog(d, 0, 0.45));
      let stack = 0;
      for (let k = i + 1; k < 3; k++) stack += ez(lt - ORDERS[k][0], 0, 0.4, E.outCubic);
      const nw = 420, nh = 98, nx = x + w - nw / 2 + 30 + (1 - ip) * 220, ny = y + 218 + stack * 112;
      ctx.save(); ctx.translate(nx, ny); const k = lerp(0.85, 1, ip) * (1 - stack * 0.03); ctx.scale(k, k);
      ctx.globalAlpha = pa * clamp(ip * 1.5) * (1 - stack * 0.12);
      const na = ctx.globalAlpha;
      ctx.globalAlpha = na * 0.7; ctx.drawImage(sprite('#000000', 'soft'), -nw * 0.65, -nh * 0.6, nw * 1.3, nh * 1.6); ctx.globalAlpha = na;
      rr(ctx, -nw / 2, -nh / 2, nw, nh, 24); ctx.fillStyle = '#161D44'; ctx.fill();
      ctx.strokeStyle = 'rgba(52,211,153,0.45)'; ctx.lineWidth = 2; ctx.stroke();
      circle(ctx, -nw / 2 + 50, 0, 28); ctx.fillStyle = dgrad(ctx, -nw / 2 + 22, -28, -nw / 2 + 78, 28, [C.green, C.cyan]); ctx.fill();
      icon(ctx, 'bag', -nw / 2 + 50, 1, 28, '#062016', 2.6);
      text(ctx, 'Nuevo pedido', -nw / 2 + 94, -16, { size: 24, weight: 700, align: 'left' });
      text(ctx, o[1] + ' · $' + fmtNum(o[2]) + '.00', -nw / 2 + 94, 18, { size: 19, weight: 500, color: C.muted, align: 'left' });
      text(ctx, 'ahora', nw / 2 - 22, -16, { size: 15, weight: 500, color: C.muted, align: 'right' });
      ctx.restore();
      ctx.globalAlpha = pa;
    }
    ctx.restore();
    ctx.globalAlpha = pa;
  }
  function negVentas(ctx, L, lt) {
    header(ctx, L, lt, { kicker: 'SISTEMAS WEB', title: 'Vende más con tu\n*propio *sistema', sub: 'Ventas, pedidos e inventario en tiempo real', dot: C.green, tsize: 96 });
    ctx.save();
    ctx.translate(L.cx - (L.v ? 20 : 20), L.artY + (L.v ? 50 : 52) + (1 - ez(lt, 0, 0.8, E.outExpo)) * 120);
    const s = (L.v ? 1.0 : 0.66) * (1 + lt * 0.01);
    ctx.scale(s, s);
    artPOS(ctx, lt);
    ctx.restore();
  }
  const BENEF = ['Más clientes.', 'Más ventas.', 'Abierto *24/7.'];
  function negBenefits(ctx, L, lt) {
    const v = L.v, cx = L.cx;
    const pts = v ? [90, 1720, 330, 1500, 520, 1590, 760, 1330, 880, 1400, 1000, 1170]
      : [70, 1040, 300, 900, 470, 960, 700, 800, 820, 850, 1010, 640];
    const gp = ez(lt, 0.1, 1.4, E.inOutCubic);
    if (gp > 0) {
      const pa = ctx.globalAlpha;
      ctx.globalAlpha = pa * 0.5;
      const hd = polyPath(ctx, pts, gp);
      ctx.strokeStyle = hgrad(ctx, pts[0], pts[pts.length - 2], [C.violet, C.cyan, C.green]);
      ctx.lineWidth = v ? 16 : 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.globalAlpha = pa;
      addGlow(ctx, hd.x, hd.y, 140, C.green, 0.6);
      if (gp > 0.98) {
        const n = pts.length, an = Math.atan2(pts[n - 1] - pts[n - 3], pts[n - 2] - pts[n - 4]);
        ctx.save(); ctx.translate(pts[n - 2], pts[n - 1]); ctx.rotate(an); ctx.globalAlpha = pa * 0.6;
        ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-30, -30); ctx.lineTo(-30, 30); ctx.closePath(); ctx.fillStyle = C.green; ctx.fill();
        ctx.restore();
        ctx.globalAlpha = pa;
      }
    }
    chip(ctx, cx, v ? 600 : 170, 'CON TU NEGOCIO EN LÍNEA', { size: v ? 24 : 20, p: ez(lt, 0.1, 0.6, E.outExpo), dot: C.green });
    const size = v ? 96 : 78, f = font(700, size, F_HEAD), ys = v ? [770, 912, 1054] : [300, 418, 536];
    let mw = 0;
    for (let i = 0; i < 3; i++) mw = Math.max(mw, measure(ctx, BENEF[i].replace('*', ''), f, 0));
    const d = size * 0.74, gap = size * 0.32, bw = d + gap + mw, x0 = cx - bw / 2;
    for (let i = 0; i < 3; i++) {
      const tt = lt - 0.3 - i * 0.22, cp = ez(tt, 0, 0.45, E.outBackBig);
      if (cp > 0) {
        ctx.save(); ctx.translate(x0 + d / 2, ys[i]); ctx.scale(cp, cp);
        addGlow(ctx, 0, 0, d * 1.3, C.green, 0.4);
        circle(ctx, 0, 0, d / 2); ctx.fillStyle = dgrad(ctx, -d / 2, -d / 2, d / 2, d / 2, [C.green, C.cyan]); ctx.fill();
        ctx.lineWidth = d * 0.1; ctx.strokeStyle = '#062016'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        polyPath(ctx, [-d * 0.22, 0, -d * 0.06, d * 0.16, d * 0.24, -d * 0.16], ez(tt, 0.2, 0.5)); ctx.stroke();
        ctx.restore();
      }
      kText(ctx, BENEF[i], x0 + d + gap, ys[i], { size: size, align: 'left', t: tt - 0.05, st: 0.07, hlGrad: [C.green, C.cyan] });
    }
    kText(ctx, 'Nosotros nos encargamos de todo', cx, v ? 1250 : 690, { size: v ? 40 : 33, weight: 400, font: F_BODY, color: C.muted, mode: 'fade', t: lt - 1.0, st: 0.05 });
  }
  const END_NEG = { tagline: 'Lleva tu negocio a internet', cta: [C.violet, C.blue, C.cyan], glow1: C.violet, glow2: C.cyan, ring: C.green, nameGrad: [C.cyan, C.green], seed: 93 };

  /* =====================================================================
   * 13b. SPOT 4 · negocio-en-linea — anuncio estrella para TikTok / Reels
   *      Cortes al ritmo de 120 BPM (un golpe cada 0.5 s)
   * ===================================================================== */
  const BEAT = 0.5;
  const GL_NL = [
    { c: C.violet, x: 0.2, y: 0.18, r: 1000, a: 0.3, sp: 0.35, amp: 0.09, ph: 0.5 },
    { c: C.cyan, x: 0.85, y: 0.7, r: 900, a: 0.22, sp: 0.29, amp: 0.08, ph: 2.4 },
    { c: C.magenta, x: 0.5, y: 0.98, r: 700, a: 0.14, sp: 0.44, amp: 0.1, ph: 4.4 },
  ];
  const FIELD_NL = makeField(77, 46, {});
  function bgNL(ctx, L, t) {
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, L.W, L.H);
    drawGlows(ctx, L, t, GL_NL);
    floorGrid(ctx, L, t * 1.6, C.violet, 0.5);
    drawField(ctx, L, t, FIELD_NL, [C.violet, C.cyan, C.magenta], 0.9);
    const k = Math.pow(1 - ((t / BEAT) % 1), 4); // pulso de luz en cada golpe
    if (t > 2.4 && k > 0.01) addGlow(ctx, L.cx, L.cy, L.H * 0.55, C.violet, 0.1 * k);
  }
  /** Sacudida determinista que decae (para los golpes fuertes). */
  function shakeAt(lt, t0, amp, dur) {
    const d = lt - t0;
    if (d < 0 || d > dur) return [0, 0];
    const k = amp * Math.pow(1 - d / dur, 2);
    return [Math.sin(d * 97) * k, Math.cos(d * 83) * k];
  }
  /** Texto con separación RGB tipo glitch (g: 0..1 intensidad). */
  function glitchText(ctx, str, x, y, o, g) {
    if (g > 0.01) {
      const pa = ctx.globalAlpha, off = 12 * g;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = pa * 0.8 * g;
      kText(ctx, str, x - off, y, Object.assign({}, o, { color: C.cyan, grad: null, hlGrad: null, hl: C.cyan }));
      kText(ctx, str, x + off, y + off * 0.3, Object.assign({}, o, { color: C.magenta, grad: null, hlGrad: null, hl: C.magenta }));
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = pa;
    }
    return kText(ctx, str, x, y, o);
  }

  // 1 · Gancho: detener el scroll
  function nlHook(ctx, L, lt) {
    const v = L.v, cx = L.cx;
    const s1 = shakeAt(lt, 0.45, v ? 28 : 20, 0.5), s2 = shakeAt(lt, 1.2, v ? 18 : 13, 0.4);
    const z = lt < 0.42 ? 1 : 1 + 0.09 * Math.exp(-(lt - 0.42) * 7);
    ctx.save();
    ctx.translate(s1[0] + s2[0], s1[1] + s2[1]);
    ctx.translate(cx, L.cy); ctx.scale(z, z); ctx.translate(-cx, -L.cy);
    chip(ctx, cx, v ? 470 : 250, 'ATENCIÓN, DUEÑO DE NEGOCIO', { size: v ? 26 : 20, p: ez(lt, 0.05, 0.4, E.outExpo), dot: C.red });
    const g = clamp(Math.max(0, 1 - Math.abs(lt - 0.55) / 0.25) + Math.max(0, 1 - Math.abs(lt - 1.25) / 0.14) * 0.8 + (lt > 1.95 && lt < 2.05 ? 1 : 0));
    glitchText(ctx, v ? '¿Tu negocio\nsigue\n*INVISIBLE\nen internet?' : '¿Tu negocio sigue\n*INVISIBLE\nen internet?', cx, v ? 900 : 520, {
      size: v ? 138 : 104, mode: 'slam', t: lt - 0.1, st: 0.07, d: 0.45, ease: E.outQuart, hlGrad: [C.magenta, C.red], out: 2.15, od: 0.35, lh: 1.04,
    }, g);
    ctx.restore();
    kText(ctx, 'Si no te encuentran, no te compran.', cx, v ? 1380 : 800, {
      size: v ? 42 : 32, weight: 500, font: F_BODY, color: C.muted, mode: 'fade', t: lt - 1.0, st: 0.04, out: 2.1, od: 0.3,
    });
  }

  // 2 · Problema: te buscan y encuentran a otros
  const RESULTS = [['Sabores del Centro', '4.8', C.amber], ['La Parrilla Norte', '4.7', C.red], ['Cocina Doña Lupe', '4.6', C.green]];
  function stars(ctx, x, y, s, n, col) {
    for (let i = 0; i < n; i++) {
      ctx.save(); ctx.translate(x + i * s * 2.3, y); ctx.beginPath();
      for (let k = 0; k < 10; k++) { const r = k % 2 ? s * 0.45 : s, an = -Math.PI / 2 + (k * Math.PI) / 5; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
      ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.restore();
    }
  }
  function nlSearch(ctx, L, lt) {
    const v = L.v, cx = L.cx, pa = ctx.globalAlpha;
    kText(ctx, 'Tus clientes te buscan…', cx, v ? 420 : 110, { size: v ? 76 : 56, t: lt - 0.05, st: 0.07, out: 1.75, od: 0.3 });
    kText(ctx, '…y encuentran a\n*tu *competencia.', cx, v ? 420 : 110, { size: v ? 76 : 56, t: lt - 2.05, st: 0.06, hlGrad: [C.red, C.magenta], lh: 1.05 });
    ctx.save();
    ctx.translate(cx, v ? 1010 : 590);
    const s = v ? 1 : 0.6; ctx.scale(s, s);
    const a = ez(lt, 0.1, 0.6, E.outExpo);
    ctx.translate(0, (1 - a) * 120);
    ctx.globalAlpha = pa * clamp(a * 1.5);
    // barra de búsqueda
    const bw = 900, bh = 124, by = -440;
    card(ctx, -bw / 2, by, bw, bh, bh / 2, { fill: '#FFFFFF', stroke: 'rgba(255,255,255,0.7)' });
    ctx.strokeStyle = '#5B6385'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    circle(ctx, -bw / 2 + 66, by + bh / 2 - 6, 20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-bw / 2 + 80, by + bh / 2 + 8); ctx.lineTo(-bw / 2 + 94, by + bh / 2 + 22); ctx.stroke();
    const q = 'restaurante cerca de mí', n = Math.floor(clamp((lt - 0.3) / 0.85) * q.length), shown = q.slice(0, n);
    const fq = font(500, 42, F_BODY);
    text(ctx, shown, -bw / 2 + 124, by + bh / 2, { size: 42, weight: 500, color: '#1A1F3A', align: 'left' });
    if (lt < 1.5 && Math.floor(lt * 4) % 2 === 0) { ctx.fillStyle = C.violet; ctx.fillRect(-bw / 2 + 128 + measure(ctx, shown, fq, 0), by + 34, 4, 56); }
    // resultados de la competencia
    for (let i = 0; i < 3; i++) {
      const rp = ez(lt, 1.2 + i * 0.16, 1.6 + i * 0.16, E.outBack);
      if (rp <= 0) continue;
      const y = by + 170 + i * 190, R = RESULTS[i];
      ctx.save(); ctx.translate(0, (1 - rp) * 80); ctx.globalAlpha = pa * clamp(rp * 1.5);
      card(ctx, -bw / 2, y, bw, 160, 28, { fill: C.ink });
      rr(ctx, -bw / 2 + 28, y + 28, 104, 104, 22); ctx.fillStyle = dgrad(ctx, -bw / 2 + 28, y + 28, -bw / 2 + 132, y + 132, [R[2], C.bg2]); ctx.fill();
      icon(ctx, 'bag', -bw / 2 + 80, y + 82, 46, '#FFFFFF', 2.6);
      text(ctx, R[0], -bw / 2 + 160, y + 56, { size: 36, weight: 700, font: F_HEAD, align: 'left' });
      stars(ctx, -bw / 2 + 172, y + 108, 12, 5, C.amber);
      text(ctx, R[1] + ' · Abierto ahora', -bw / 2 + 318, y + 108, { size: 26, weight: 500, color: C.green, align: 'left' });
      rr(ctx, bw / 2 - 170, y + 52, 136, 56, 28); ctx.fillStyle = 'rgba(52,211,153,0.15)'; ctx.fill();
      text(ctx, 'Pedir', bw / 2 - 102, y + 80, { size: 26, weight: 700, color: C.green });
      ctx.restore();
    }
    // tu negocio: no aparece
    const gp = ez(lt, 2.15, 2.55, E.outBack);
    if (gp > 0) {
      const y = by + 170 + 3 * 190, sh = shakeAt(lt, 2.5, 16, 0.45);
      ctx.save(); ctx.translate(sh[0], (1 - gp) * 60); ctx.globalAlpha = pa * clamp(gp * 1.5);
      ctx.setLineDash([14, 12]); rr(ctx, -bw / 2, y, bw, 160, 28); ctx.strokeStyle = 'rgba(251,113,133,0.7)'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(251,113,133,0.06)'; ctx.fill();
      text(ctx, 'Tu negocio', -bw / 2 + 60, y + 80, { size: 40, weight: 700, font: F_HEAD, align: 'left', color: 'rgba(245,247,255,0.35)' });
      rr(ctx, bw / 2 - 330, y + 48, 290, 64, 32); ctx.fillStyle = C.red; ctx.fill();
      text(ctx, '✕  No aparece', bw / 2 - 185, y + 80, { size: 28, weight: 700, color: '#FFFFFF' });
      ctx.restore();
    }
    ctx.restore();
    ctx.globalAlpha = pa;
  }

  // 3 · Giro: aparece KODARA
  function nlTurn(ctx, L, lt) {
    const v = L.v, cx = L.cx, ly = v ? 760 : 300, ls = v ? 300 : 200;
    const a = ez(lt, 0.05, 0.6, E.outBackBig);
    addGlow(ctx, cx, ly, ls * 2.6, C.violet, 0.5 * a);
    for (let k = 0; k < 3; k++) {
      const rp = prog(lt, 0.1 + k * 0.18, 1.0 + k * 0.18);
      if (rp > 0 && rp < 1) ring(ctx, cx, ly, ls * (0.55 + E.outCubic(rp) * 1.6), (1 - rp) * 0.6, k === 1 ? C.cyan : C.violet, 2 + 5 * (1 - rp));
    }
    ctx.save(); ctx.translate(cx, ly); ctx.rotate(lerp(-0.5, 0, ez(lt, 0.05, 0.7, E.outExpo)));
    drawLogo(ctx, 0, 0, ls * a, ez(lt, 0.15, 0.75, E.inOutCubic));
    ctx.restore();
    burst(ctx, cx, ly, lt - 0.15, 71, { n: 22, r: ls * 1.8, cols: [C.violet, C.cyan, '#FFFFFF'], star: true, size: v ? 16 : 12, life: 1.2 });
    kText(ctx, 'Con KODARA Labs,', cx, v ? 1110 : 560, { size: v ? 72 : 54, weight: 600, t: lt - 0.35, st: 0.07 });
    kText(ctx, '*eso *cambia.', cx, v ? 1240 : 670, { size: v ? 128 : 100, mode: 'slam', t: lt - 0.7, st: 0.12, d: 0.4, hlGrad: [C.violet, C.blue, C.cyan] });
    const fl = 1 - ez(lt, 0, 0.35, E.outQuad);
    if (fl > 0) { const pa = ctx.globalAlpha; ctx.globalAlpha = pa * fl * 0.9; ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, L.W, L.H); ctx.globalAlpha = pa; }
  }

  // 4 · Montaje rápido: lo que construimos
  function artReel(ctx, lt) {
    const a = ez(lt, 0, 0.5, E.outExpo), pa = ctx.globalAlpha;
    ctx.save(); const k = lerp(0.85, 1, a); ctx.scale(k, k); ctx.globalAlpha = pa * clamp(a * 1.5);
    addGlow(ctx, 0, 0, 560, C.magenta, 0.3);
    phone(ctx, 0, 0, 300, 610, '#0B0F2A', function (c, sx, sy, sw, sh) {
      const base = c.globalAlpha;
      c.fillStyle = dgrad(c, sx, sy, sx + sw, sy + sh, [C.violet, '#2A1F6B', C.magenta]); c.fillRect(sx, sy, sw, sh);
      const words = ['TU', 'MARCA', 'AQUÍ'], i = Math.floor(lt * 2.4) % 3, ph = (lt * 2.4) % 1, sc = 1 + 0.3 * Math.pow(1 - ph, 3);
      c.save(); c.translate(sx + sw / 2, sy + sh * 0.4); c.scale(sc, sc);
      text(c, words[i], 0, 0, { size: 66, weight: 700, font: F_HEAD, color: '#FFFFFF' });
      c.restore();
      for (let j = 0; j < 7; j++) {
        const hh = 14 + 46 * Math.abs(Math.sin(lt * 6 + j * 1.3));
        rr(c, sx + sw / 2 - 84 + j * 24, sy + sh * 0.6 - hh / 2, 14, hh, 7); c.fillStyle = 'rgba(255,255,255,0.85)'; c.fill();
      }
      rr(c, sx + 22, sy + sh - 44, sw - 44, 6, 3); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fill();
      rr(c, sx + 22, sy + sh - 44, (sw - 44) * ((lt * 0.45) % 1), 6, 3); c.fillStyle = '#FFFFFF'; c.fill();
      for (let j = 0; j < 5; j++) {
        const p = (lt * 0.8 + j * 0.23) % 1;
        c.globalAlpha = base * (1 - p);
        heartPath(c, sx + sw - 44 + Math.sin(p * 6 + j) * 10, sy + sh - 100 - p * 260, 13);
        c.fillStyle = j % 2 ? C.magenta : '#FF6B8A'; c.fill();
      }
      c.globalAlpha = base;
    });
    chip(ctx, -250, -210, 'Reels', { size: 26, p: ez(lt, 0.35, 0.7, E.outBack), dot: C.magenta });
    chip(ctx, 250, 170, 'TikTok', { size: 26, p: ez(lt, 0.5, 0.85, E.outBack), dot: C.cyan });
    ctx.restore(); ctx.globalAlpha = pa;
  }
  function mont(idx, kicker, title, art, dot, sc, dy) {
    return function (ctx, L, lt) {
      const v = L.v;
      chip(ctx, L.cx, v ? 330 : 80, kicker, { size: v ? 24 : 19, p: ez(lt, 0.02, 0.35, E.outExpo), dot: dot });
      kText(ctx, title, L.cx, v ? 392 : 112, {
        size: v ? 98 : 64, valign: 'top', mode: 'slam', t: lt - 0.05, st: 0.06, d: 0.38, ease: E.outQuart, hlGrad: [dot, C.cyan], maxW: 980, lh: 1.04,
      });
      ctx.save();
      const z = 1 + 0.05 * lt;
      ctx.translate(L.cx, (v ? 1110 : 640) + (dy || 0) + (1 - ez(lt, 0, 0.5, E.outExpo)) * 160);
      const s = (v ? 1.05 : 0.6) * (sc || 1) * z; ctx.scale(s, s);
      art(ctx, lt * 1.35 + 0.2);
      ctx.restore();
      dots(ctx, L.cx, v ? 1540 : 1030, 5, idx, ez(lt, 0.05, 0.35, E.outExpo), [C.violet, C.cyan]);
    };
  }

  // 5 · Beneficios: uno por golpe
  const BEN = [
    ['moon', 'Vende *24/7', 'incluso mientras duermes', C.violet],
    ['users', 'Más *clientes', 'que te encuentran en Google y redes', C.cyan],
    ['chat', 'Pedidos por *WhatsApp', 'directo a tu celular, al instante', C.green],
    ['trend', 'Controla *todo', 'ventas, citas e inventario desde tu celular', C.amber],
    ['check', 'Imagen *profesional', 'que genera confianza', C.magenta],
  ];
  const BEN_D = 1.5;
  function nlBenefits(ctx, L, lt) {
    const v = L.v, cx = L.cx, pa = ctx.globalAlpha;
    chip(ctx, cx, v ? 330 : 80, 'LO QUE GANA TU NEGOCIO', { size: v ? 24 : 19, p: ez(lt, 0.05, 0.4, E.outExpo), dot: C.green });
    const i = Math.min(BEN.length - 1, Math.floor(lt / BEN_D)), bt = lt - i * BEN_D, b = BEN[i], last = i === BEN.length - 1;
    dots(ctx, cx, v ? 1540 : 1030, BEN.length, i, ez(bt, 0, 0.3, E.outExpo), [C.green, C.cyan]);
    ctx.globalAlpha = pa * 0.06 * ez(bt, 0, 0.3) * (last ? 1 : 1 - ez(bt, BEN_D - 0.25, BEN_D));
    text(ctx, '0' + (i + 1), cx, v ? 880 : 470, { size: v ? 640 : 420, weight: 700, font: F_HEAD, color: '#FFFFFF' });
    ctx.globalAlpha = pa;
    const ip = ez(bt, 0, 0.35, E.outBackBig), out = last ? 0 : ez(bt, BEN_D - 0.22, BEN_D, E.inCubic);
    const iy = v ? 660 : 255, R = v ? 118 : 80;
    if (ip > 0) {
      ctx.save(); ctx.translate(cx, iy - out * 120); const k = ip * (1 - out * 0.3); ctx.scale(k, k); ctx.globalAlpha = pa * (1 - out);
      addGlow(ctx, 0, 0, R * 3, b[3], 0.55);
      circle(ctx, 0, 0, R); ctx.fillStyle = dgrad(ctx, -R, -R, R, R, [b[3], C.bg2]); ctx.fill();
      ring(ctx, 0, 0, R, 0.7, b[3], 4);
      icon(ctx, b[0], 0, 0, R * 0.95, '#FFFFFF', 2.4);
      ctx.restore(); ctx.globalAlpha = pa;
      const rp = prog(bt, 0.05, 0.7);
      if (rp > 0 && rp < 1) ring(ctx, cx, iy, R * (1 + E.outCubic(rp) * 1.2), (1 - rp) * 0.6, b[3], 3);
    }
    burst(ctx, cx, iy, bt - 0.1, 200 + i, { n: 14, r: R * 2.2, cols: [b[3], '#FFFFFF', C.cyan], star: true, size: v ? 12 : 9, life: 0.9 });
    kText(ctx, b[1], cx, v ? 960 : 500, {
      size: v ? 128 : 92, mode: 'slam', t: bt - 0.08, st: 0.08, d: 0.38, ease: E.outQuart, hlGrad: [b[3], C.cyan], out: last ? undefined : BEN_D - 0.3, od: 0.25, maxW: 1000, lh: 1.02,
    });
    kText(ctx, b[2], cx, v ? 1150 : 650, {
      size: v ? 46 : 34, weight: 500, font: F_BODY, color: C.muted, mode: 'fade', t: bt - 0.3, st: 0.04, out: last ? undefined : BEN_D - 0.3, od: 0.2, maxW: 940,
    });
  }
  const END_NL = { tagline: 'Lleva tu negocio al siguiente nivel', cta: [C.green, '#1EBE5A'], glow1: C.violet, glow2: C.cyan, ring: C.green, nameGrad: [C.violet, C.cyan], seed: 94 };

  /* =====================================================================
   * 14. Definición de spots
   * ===================================================================== */
  function defineSpot(def) {
    let s = 0;
    for (const sc of def.scenes) { sc.s = s; s += sc.d; }
    def.duration = Math.round(s * 1000) / 1000;
    const S = def.scenes;
    def.bug = [S[1].s + 0.1, S[S.length - 1].s - 0.3];
    def.render = function (ctx, t, L) {
      t = clamp(t, 0, def.duration);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      def.bg(ctx, L, t);
      runScenes(ctx, L, t, def);
      if (def.front) def.front(ctx, L, t);
      vignette(ctx, L);
      brandBug(ctx, L, Math.min(ez(t, def.bug[0], def.bug[0] + 0.5), 1 - ez(t, def.bug[1] - 0.4, def.bug[1])));
      const f = Math.max(1 - prog(t, 0, 0.3), prog(t, def.duration - 0.3, def.duration));
      if (f > 0.001) { ctx.globalAlpha = f; ctx.fillStyle = def.base; ctx.fillRect(0, 0, L.W, L.H); ctx.globalAlpha = 1; }
    };
    return def;
  }

  const spots = {
    marca: defineSpot({
      id: 'marca',
      title: 'Tu idea, convertida en software',
      short: 'Lanzamiento de marca',
      desc: 'Presenta tus servicios con energía: páginas web, sistemas, invitaciones y software a la medida.',
      poster: 3.95,
      base: C.bg, bg: bgMarca,
      scenes: [
        { d: 2.6, fn: marcaIntro },
        { d: 2.0, fn: svc(0, 'SERVICIO 01', 'Páginas *web', 'Rápidas, modernas y hechas para vender', artWeb, C.cyan), tr: { type: 'zoom', d: 0.7, o: L => [L.cx, L.v ? 560 : 196] } },
        { d: 2.0, fn: svc(1, 'SERVICIO 02', 'Sistemas *web', 'Controla ventas, clientes e inventario', artDash, C.violet), tr: { type: 'wipe', d: 0.6, cols: [C.cyan, C.violet], angle: -0.32 } },
        { d: 2.0, fn: svc(2, 'SERVICIO 03', 'Invitaciones *digitales', 'Bodas, XV años, bautizos y más', artEnv, C.magenta), tr: { type: 'wipe', d: 0.6, cols: [C.magenta, '#2A1F6B'], angle: Math.PI + 0.32 } },
        { d: 2.0, fn: svc(3, 'SERVICIO 04', 'Software\n*a *la *medida', 'Hecho exactamente para tu operación', artCode, C.green), tr: { type: 'push', d: 0.7 } },
        { d: 1.7, fn: marcaYears, tr: { type: 'iris', d: 0.75, o: L => [L.cx, L.v ? 860 : 420], col: C.cyan } },
        { d: 2.7, fn: (ctx, L, lt) => endCard(ctx, L, lt, END_MARCA), tr: { type: 'wipe', d: 0.7, cols: [C.violet, C.bg2], angle: -0.5 } },
      ],
    }),
    invitaciones: defineSpot({
      id: 'invitaciones',
      title: 'Invitaciones digitales',
      short: 'Bodas · XV años · Bautizos',
      desc: 'Un spot cálido y elegante: sobre que se abre, cuenta regresiva, mapa y confirmación por WhatsApp.',
      poster: 4.75,
      base: WM.base, bg: bgInv, front: (ctx, L, t) => drawPetals(ctx, L, t, true),
      scenes: [
        { d: 2.8, fn: invIntro },
        { d: 2.6, fn: invEnvelope, tr: { type: 'wipe', d: 0.7, cols: [WM.gold, WM.wine], angle: -0.35 } },
        { d: 3.9, fn: invPhone, tr: { type: 'iris', d: 0.8, o: L => [L.cx, L.v ? 1040 : 640], col: WM.gold } },
        { d: 2.0, fn: invRecap, tr: { type: 'push', d: 0.7 } },
        { d: 2.7, fn: (ctx, L, lt) => endCard(ctx, L, lt, END_INV), tr: { type: 'wipe', d: 0.7, cols: [WM.rose, '#1A0F24'], angle: Math.PI - 0.4 } },
      ],
    }),
    negocios: defineSpot({
      id: 'negocios',
      title: '¿Tu negocio aún no está en internet?',
      short: 'Para negocios',
      desc: 'De la tienda cerrada a vender en línea: página web, punto de venta y pedidos en tiempo real.',
      poster: 7.4,
      base: C.bg, bg: bgNeg,
      scenes: [
        { d: 2.8, fn: negHook },
        { d: 3.0, fn: negOnline, tr: { type: 'wipe', d: 0.6, cols: [C.cyan, C.violet], angle: -0.3 } },
        { d: 3.4, fn: negVentas, tr: { type: 'push', d: 0.7 } },
        { d: 2.6, fn: negBenefits, tr: { type: 'iris', d: 0.75, o: L => [L.cx, L.v ? 900 : 430], col: C.green } },
        { d: 3.2, fn: (ctx, L, lt) => endCard(ctx, L, lt, END_NEG), tr: { type: 'wipe', d: 0.7, cols: [C.violet, C.bg2], angle: -0.45 } },
      ],
    }),
    'negocio-en-linea': defineSpot({
      id: 'negocio-en-linea',
      title: '¿Tu negocio sigue invisible en internet?',
      short: 'Anuncio estrella · 30 s',
      desc: 'El anuncio principal para TikTok e Instagram: el problema, todo lo que creamos y los beneficios de vender en línea.',
      poster: 1.6,
      base: C.bg, bg: bgNL,
      scenes: [
        { d: 2.6, fn: nlHook },
        { d: 3.5, fn: nlSearch, tr: { type: 'zoom', d: 0.5, o: L => [L.cx, L.v ? 900 : 520] } },
        { d: 2.0, fn: nlTurn, tr: { type: 'push', d: 0.4 } },
        { d: 1.8, fn: mont(0, 'PÁGINAS WEB', 'Una web\nque *vende', artDevices, C.cyan, 0.95, 20), tr: { type: 'wipe', d: 0.5, cols: [C.cyan, C.violet], angle: -0.3 } },
        { d: 1.8, fn: mont(1, 'TIENDA Y PEDIDOS', 'Pedidos en\n*tiempo *real', artPOS, C.green, 0.95, 30), tr: { type: 'push', d: 0.45 } },
        { d: 1.8, fn: mont(2, 'SISTEMAS WEB', 'Tu negocio\n*bajo *control', artDash, C.violet, 1.0, 10), tr: { type: 'wipe', d: 0.5, cols: [C.violet, C.bg2], angle: Math.PI + 0.3 } },
        { d: 1.8, fn: mont(3, 'INVITACIONES', 'Eventos que\n*enamoran', artEnv, C.magenta, 1.0, 10), tr: { type: 'wipe', d: 0.5, cols: [C.magenta, '#2A1F6B'], angle: -0.35 } },
        { d: 1.8, fn: mont(4, 'VIDEOS ANIMADOS', 'Tu marca en\n*movimiento', artReel, C.amber, 1.0, 20), tr: { type: 'zoom', d: 0.45, o: L => [L.cx, L.v ? 1110 : 640] } },
        { d: 7.5, fn: nlBenefits, tr: { type: 'iris', d: 0.6, o: L => [L.cx, L.v ? 660 : 255], col: C.green } },
        { d: 2.0, fn: marcaYears, tr: { type: 'push', d: 0.45 } },
        { d: 3.6, fn: (ctx, L, lt) => endCard(ctx, L, lt, END_NL), tr: { type: 'wipe', d: 0.6, cols: [C.green, C.bg2], angle: -0.45 } },
      ],
    }),
  };

  /* =====================================================================
   * 15. Layout por formato
   * ===================================================================== */
  function makeLayout(fmt) {
    const v = fmt !== 'square', W = 1080, H = v ? 1920 : 1080;
    return {
      fmt: v ? 'vertical' : 'square', v: v, W: W, H: H, cx: W / 2, cy: H / 2,
      ts: v ? 1 : 0.84,
      hdrY: v ? 320 : 104,
      artY: v ? 1080 : 640,
      artS: v ? 1.1 : 0.7,
      footY: v ? 1500 : 968,
      bugX: v ? 60 : 34, bugY: v ? 120 : 30, bugS: v ? 58 : 42,
      cache: {},
    };
  }

  /* =====================================================================
   * 16. Fuentes
   * ===================================================================== */
  const FONT_SPECS = [
    '700 64px "Space Grotesk"', '600 64px "Space Grotesk"', '500 64px "Space Grotesk"',
    '400 32px "Inter"', '500 32px "Inter"', '600 32px "Inter"', '700 32px "Inter"',
    'italic 600 64px "Playfair Display"', '600 64px "Playfair Display"',
  ];
  let _ready = null;
  function ready() {
    if (_ready) return _ready;
    if (typeof document === 'undefined' || !document.fonts || !document.fonts.load) return (_ready = Promise.resolve());
    const loads = Promise.all(FONT_SPECS.map(f => document.fonts.load(f, 'ÁÉÍÓÚáéíóúñÑ¿¡KODARA Labs 0123456789').catch(() => null)))
      .then(() => document.fonts.ready);
    const timeout = new Promise(r => setTimeout(r, 2200));
    _ready = Promise.race([loads, timeout]).then(() => { _lay.clear(); _meas.clear(); });
    return _ready;
  }

  /* =====================================================================
   * 17. Controlador
   * ===================================================================== */
  function mount(canvas, spotId, opts) {
    opts = opts || {};
    const ctx = canvas.getContext('2d', { alpha: false });
    let spot = spots[spotId] || spots.marca;
    let L = makeLayout(opts.format);
    let scale = clamp(opts.scale || 1, 0.2, 1);
    let loop = opts.loop !== false;
    let t = clamp(+opts.t || 0, 0, spot.duration);
    let playing = false, wantPlay = !!opts.autoplay, raf = 0, last = 0, isReady = false, dead = false;
    const ticks = new Set(), ends = new Set();

    function size() {
      const w = Math.round(L.W * scale), h = Math.round(L.H * scale);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
    }
    function draw() {
      if (!isReady || dead) return;
      ctx.setTransform(canvas.width / L.W, 0, 0, canvas.height / L.H, 0, 0);
      spot.render(ctx, t, L);
    }
    function emit(set, arg) { set.forEach(cb => { try { cb(arg); } catch (e) { console.error(e); } }); }
    function frame(now) {
      raf = 0;
      if (!playing || dead) return;
      let dt = last ? (now - last) / 1000 : 0;
      last = now;
      if (dt > 0.1) dt = 0.1;
      if (dt < 0) dt = 0;
      t += dt;
      let ended = false;
      if (t >= spot.duration) {
        if (loop) t = t % spot.duration;
        else { t = spot.duration; playing = false; ended = true; }
      }
      draw();
      emit(ticks, t);
      if (ended) emit(ends, t);
      if (playing) raf = requestAnimationFrame(frame);
    }
    function start() {
      if (!isReady || dead || playing) return;
      if (t >= spot.duration - 1e-3) t = 0;
      playing = true; last = 0;
      if (!raf) raf = requestAnimationFrame(frame);
    }
    function onFonts() { _lay.clear(); _meas.clear(); if (!playing) draw(); }
    if (typeof document !== 'undefined' && document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', onFonts);

    size();
    ctx.fillStyle = spot.base; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ready().then(() => {
      if (dead) return;
      isReady = true;
      draw();
      emit(ticks, t);
      if (wantPlay) start();
      if (typeof opts.onReady === 'function') opts.onReady(api);
    });

    const api = {
      canvas: canvas,
      play() { wantPlay = true; start(); return api; },
      pause() { wantPlay = false; playing = false; if (raf) cancelAnimationFrame(raf); raf = 0; return api; },
      toggle() { return playing || (wantPlay && !isReady) ? api.pause() : api.play(); },
      seek(nt) { t = clamp(+nt || 0, 0, spot.duration); last = 0; draw(); emit(ticks, t); return api; },
      render(nt) { if (nt !== undefined) t = clamp(+nt || 0, 0, spot.duration); draw(); return api; },
      get duration() { return spot.duration; },
      get time() { return t; },
      get playing() { return playing || (wantPlay && !isReady); },
      get spot() { return spot.id; },
      get format() { return L.fmt; },
      get width() { return L.W; },
      get height() { return L.H; },
      get ready() { return isReady; },
      onTick(cb) { ticks.add(cb); return () => ticks.delete(cb); },
      onEnd(cb) { ends.add(cb); return () => ends.delete(cb); },
      setSpot(id) { if (spots[id]) { spot = spots[id]; t = 0; draw(); emit(ticks, t); } return api; },
      setFormat(fmt) { L = makeLayout(fmt); size(); draw(); return api; },
      setScale(s) { s = clamp(+s || 1, 0.2, 1); if (Math.abs(s - scale) > 0.001) { scale = s; size(); draw(); } return api; },
      setLoop(b) { loop = !!b; return api; },
      destroy() {
        dead = true; playing = false; if (raf) cancelAnimationFrame(raf); raf = 0; ticks.clear(); ends.clear();
        if (document.fonts && document.fonts.removeEventListener) document.fonts.removeEventListener('loadingdone', onFonts);
      },
    };
    return api;
  }

  function renderStill(canvas, spotId, t, opts) {
    opts = opts || {};
    const sp = spots[spotId] || spots.marca, L = makeLayout(opts.format), sc = clamp(opts.scale || 0.25, 0.05, 1);
    canvas.width = Math.round(L.W * sc); canvas.height = Math.round(L.H * sc);
    return ready().then(() => {
      const ctx = canvas.getContext('2d', { alpha: false });
      ctx.setTransform(canvas.width / L.W, 0, 0, canvas.height / L.H, 0, 0);
      sp.render(ctx, t === undefined ? sp.poster : t, L);
      return canvas;
    });
  }

  root.KodaraMotion = {
    version: '1.0.0',
    spots: spots,
    mount: mount,
    renderStill: renderStill,
    ready: ready,
    formats: { vertical: { w: 1080, h: 1920, label: 'Vertical 9:16' }, square: { w: 1080, h: 1080, label: 'Cuadrado 1:1' } },
  };
})(typeof window !== 'undefined' ? window : this);
