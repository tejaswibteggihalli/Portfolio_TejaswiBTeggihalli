(() => {
  document.documentElement.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mix = (a, p) => `color-mix(in srgb,var(--c),${a} ${p}%)`;
  const el = (cls, css, par) => { const e = document.createElement('i'); e.className = cls; e.style.cssText = css; par.appendChild(e); return e; };

  // ---- scene geometry ----
  const TAU = Math.PI * 2;
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const blend = (h, to, p) => 'rgb(' + hex(h).map(v => Math.round(v + (to - v) * p)).join(',') + ')';
  const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const segs = pl => pl.slice(1).map((p, i) => [pl[i], p]);
  const byDist = (v, d) => { const o = []; for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (Math.abs(Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2]) - d) < 1e-3) o.push([v[i], v[j]]); return o; };
  const SHAPES = {};
  { const k = 1 / Math.sqrt(3), cu = [];
    for (const x of [-k, k]) for (const y of [-k, k]) for (const z of [-k, k]) cu.push([x, y, z]);
    SHAPES.cube = { lines: byDist(cu, 2 * k), dots: cu };
    const oc = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    SHAPES.octa = { lines: byDist(oc, Math.SQRT2), dots: oc };
    const f = (1 + Math.sqrt(5)) / 2, n = Math.hypot(1, f), ic = [];
    for (const a of [-1, 1]) for (const b of [-f, f]) ic.push([0, a / n, b / n], [a / n, b / n, 0], [b / n, 0, a / n]);
    SHAPES.icosa = { lines: byDist(ic, 2 / n), dots: ic };
    const te = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(v => v.map(c => c * k));
    SHAPES.tetra = { lines: byDist(te, 2 * Math.SQRT2 * k), dots: te };
    const T = (u, v) => [(.68 + .3 * Math.cos(v)) * Math.cos(u), (.68 + .3 * Math.cos(v)) * Math.sin(u), .3 * Math.sin(v)], tl = [];
    for (let i = 0; i < 16; i++) tl.push(...segs(line(20, t => T(i / 16 * TAU, t * TAU))));
    for (let j = 0; j < 6; j++) tl.push(...segs(line(48, t => T(t * TAU, j / 6 * TAU))));
    SHAPES.torus = { lines: tl };
    const sl = [];
    for (let i = 0; i < 6; i++) sl.push(...segs(line(40, t => [Math.cos(t * TAU) * Math.cos(i * Math.PI / 6), Math.sin(t * TAU), Math.cos(t * TAU) * Math.sin(i * Math.PI / 6)])));
    for (const la of [-.9, -.45, 0, .45, .9]) sl.push(...segs(line(40, t => [Math.cos(la) * Math.cos(t * TAU), Math.sin(la), Math.cos(la) * Math.sin(t * TAU)])));
    SHAPES.sphere = { lines: sl };
    const M = (u, w) => [(.72 + w * .42 * Math.cos(u / 2)) * Math.cos(u), (.72 + w * .42 * Math.cos(u / 2)) * Math.sin(u), w * .42 * Math.sin(u / 2)], ml = [];
    for (const w of [1, .34]) ml.push(...segs(line(120, t => M(t * 2 * TAU, w))));
    for (let i = 0; i < 40; i++) ml.push(...segs(line(4, t => M(i / 40 * TAU, t * 2 - 1))));
    SHAPES.mobius = { lines: ml };
    SHAPES.trefoil = { lines: segs(line(140, t => { const a = t * TAU; return [Math.sin(a) + 2 * Math.sin(2 * a), Math.cos(a) - 2 * Math.cos(2 * a), -Math.sin(3 * a)].map(c => c / 3.3); })) };
  }
  const rotM = (ax, ay, az, a) => { const l = Math.hypot(ax, ay, az) || 1, c = Math.cos(a), s = Math.sin(a), t = 1 - c; ax /= l; ay /= l; az /= l;
    return [t * ax * ax + c, t * ax * ay - s * az, t * ax * az + s * ay, t * ax * ay + s * az, t * ay * ay + c, t * ay * az - s * ax, t * ax * az - s * ay, t * ay * az + s * ax, t * az * az + c]; };
  const ap = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]];
  const TILT = rotM(1, 0, 0, .5);
  // Orthographic wireframe: no lens distortion. Edges on the far side are drawn fainter for depth.
  function drawShape(g, sh, cx, cy, s, col, m) {
    const F = [], B = [], P = p => { const q = ap(TILT, ap(m, p)); return [cx + q[0] * s / 2, cy + q[1] * s / 2, q[2]]; };
    for (const [a, b] of sh.lines) { const A = P(a), C = P(b); ((A[2] + C[2]) > 0 ? F : B).push(A[0], A[1], C[0], C[1]); }
    const stroke = (arr, al, lw) => { g.strokeStyle = col; g.globalAlpha = al; g.lineWidth = lw; g.beginPath(); for (let i = 0; i < arr.length; i += 4) { g.moveTo(arr[i], arr[i + 1]); g.lineTo(arr[i + 2], arr[i + 3]); } g.stroke(); };
    stroke(B, .26, 1); stroke(F, .9, 1.5);
    if (sh.dots) { g.fillStyle = col; for (const p of sh.dots) { const q = P(p); g.globalAlpha = q[2] > 0 ? .95 : .35; g.beginPath(); g.arc(q[0], q[1], q[2] > 0 ? 3 : 2, 0, TAU); g.fill(); } }
    g.globalAlpha = 1;
  }
  // Impossible tribar: three real bars (x, y, z) seen along (1,1,1). It sits in the closing view, swings away to show it is open, then clicks back,
  // and the whole drawing turns slowly in the screen plane (which never breaks the illusion).
  const PL = 100, PT = 18, PBOX = [[0, PL - PT, 0, PT, 0, PT], [PL - PT, PL, 0, PL - PT, 0, PT], [PL - PT, PL, PL - PT, PL, 0, PL]];
  const pj = p => [(p[0] - p[1]) * .866, (p[0] + p[1]) * .5 - p[2]];
  const PC = (() => { const q = []; for (const b of PBOX) for (const x of [b[0], b[1]]) for (const y of [b[2], b[3]]) for (const z of [b[4], b[5]]) q.push(pj([x - PL / 2, y - PL / 2, z])); const xs = q.map(v => v[0]), ys = q.map(v => v[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; })();
  function drawPen(g, cx, cy, s, col, t, dur, spinOverride) {
    const ph = (t / dur) % 1, u = Math.max(0, (ph - .4) / .6), sw = u > 0 ? Math.sin(TAU * u) * Math.sin(Math.PI * u) * 1.3 : 0, cz = Math.cos(sw), sz = Math.sin(sw);
    const R = (x, y, z) => [x * cz - y * sz, x * sz + y * cz, z], shade = [blend(col, 255, .55), col, blend(col, 0, .3)];
    g.save(); g.translate(cx, cy); g.rotate(spinOverride !== undefined ? spinOverride : t * TAU / (dur * 2.5)); g.scale(s / 190, s / 190); g.translate(-PC[0], -PC[1]);
    const bars = PBOX.map(b => { const c = R((b[0] + b[1]) / 2 - PL / 2, (b[2] + b[3]) / 2 - PL / 2, (b[4] + b[5]) / 2); return { b, d: c[0] + c[1] + c[2] }; }).sort((p, q) => p.d - q.d);
    for (const { b } of bars) for (let a = 0; a < 3; a++) for (let e = 0; e < 2; e++) {
      const n = [0, 0, 0]; n[a] = e ? 1 : -1; const rn = R(n[0], n[1], n[2]); if (rn[0] + rn[1] + rn[2] <= 1e-6) continue;
      const bb = (a + 1) % 3, cc = (a + 2) % 3, pt = (vb, vc) => { const p = [0, 0, 0]; p[a] = b[2 * a + e]; p[bb] = vb; p[cc] = vc; return pj(R(p[0] - PL / 2, p[1] - PL / 2, p[2])); };
      const q = [pt(b[2 * bb], b[2 * cc]), pt(b[2 * bb + 1], b[2 * cc]), pt(b[2 * bb + 1], b[2 * cc + 1]), pt(b[2 * bb], b[2 * cc + 1])];
      g.fillStyle = g.strokeStyle = shade[a === 2 ? 0 : a === 0 ? 1 : 2]; g.lineWidth = .8; g.lineJoin = 'round';
      g.beginPath(); q.forEach((v, i) => i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); g.closePath(); g.fill(); g.stroke();
    }
    g.restore();
  }

  // [shape, left %, start y (% of viewport), size px, parallax depth, colour, spin axis, seconds per cycle]
  const cfg = [['penrose', 66, 10, 190, .16, '#5b6bd6', [0, 1, 0], 16], ['icosa', 8, 22, 150, .3, '#e0784f', [1, .3, 0], 24],
               ['torus', 82, 52, 150, .14, '#2fa874', [1, 1, 0], 30], ['sphere', 34, 72, 130, .26, '#d9558a', [0, 1, .5], 34],
               ['mobius', 72, 88, 130, .38, '#3a8fd6', [0, 1, 0], 20], ['penrose', 10, 62, 150, .2, '#d9a21b', [0, 1, 0], 20],
               ['trefoil', 48, 40, 120, .44, '#7a5fd6', [1, 0, .4], 26], ['octa', 90, 12, 100, .5, '#2fa874', [1, 0, 0], 20],
               ['cube', 22, 10, 110, .32, '#3a8fd6', [1, 1, .3], 26], ['tetra', 58, 96, 120, .22, '#e0784f', [1, .5, 0], 28],
               ['cube', 86, 80, 90, .46, '#d9558a', [.3, 1, 1], 19], ['penrose', 42, 110, 140, .28, '#2fa874', [0, 1, 0], 18],
               ['icosa', 4, 90, 100, .4, '#7a5fd6', [0, 1, .3], 23], ['torus', 68, 30, 90, .52, '#d9a21b', [1, 0, 1], 17]];
  const scene = document.getElementById('scene'), cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; scene.appendChild(cv);
  let W = 0, H = 0;
  const fit = () => { const r = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * r; cv.height = H * r; g.setTransform(r, 0, 0, r, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round'; };
  function draw(now) {
    const t = now / 1000, sy = scrollY; g.clearRect(0, 0, W, H);
    for (const [k, x, y0, s, d, c, [ax, ay, az], dur] of cfg) { // parallax drift that wraps around so shapes keep passing behind the glass
      const span = H + 2 * s, p = (((y0 / 100 * H - sy * d) % span) + span) % span - s, cx = x / 100 * (W - s) + s / 2, cy = p + s / 2;
      if (k === 'penrose') drawPen(g, cx, cy, s, c, t, dur); else drawShape(g, SHAPES[k], cx, cy, s, c, rotM(ax, ay, az, t * TAU / dur + sy * d * .0044));
    }
  }
  fit(); addEventListener('resize', () => { fit(); if (reduce) draw(0); });
  if (reduce) { draw(0); addEventListener('scroll', () => draw(0), { passive: true }); }
  else { const loop = now => { draw(now); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }

  const cards = document.querySelectorAll('.card');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
    cards.forEach(c => io.observe(c));
  } else cards.forEach(c => c.classList.add('in'));

  // Liquid glass plates: clean Apple-style glass whose edge carries a very slight ripple and eases toward the pointer
  const PAD = 18, RAD = 20, STEP = 10, AMP = 1.4, PUSH = 6, REACH = 140, FLOW = 4;
  let sv = 0, lastY = scrollY; // smoothed scroll speed: scrolling sends a travelling ripple around every plate
  const NS = 'http://www.w3.org/2000/svg', mk = (t, a) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); return n; };
  const plates = [...document.querySelectorAll('.card,.panel')].map((el, n) => {
    const gl = document.createElement('div'); gl.className = 'gl';
    const sh = mk('svg', { class: 'gs sh' }), shp = mk('path', {}); sh.appendChild(shp);
    const svg = mk('svg', { class: 'gs' }), id = 'rim' + n, g = mk('linearGradient', { id, x1: 0, y1: 0, x2: 1, y2: 1 });
    [['0', 1], ['.42', .2], ['.62', .2], ['1', .8]].forEach(([o, op]) => g.appendChild(mk('stop', { offset: o, 'stop-color': '#fff', 'stop-opacity': op })));
    const defs = mk('defs', {}); defs.appendChild(g);
    const cp = mk('clipPath', { id: 'cp' + n }), cpp = mk('path', {}); cp.appendChild(cpp); defs.appendChild(cp);
    const glow = mk('path', { class: 'glow', 'clip-path': `url(#cp${n})` }); // soft inner edge light, clipped to the glass shape
    const path = mk('path', { stroke: `url(#${id})` }); svg.append(defs, glow, path);
    el.prepend(sh, gl, svg);
    return { el, gl, path, shp, cpp, glow, w: 0, h: 0, pts: [], off: [], vel: [], ph: Math.random() * 6.28 };
  });
  function outline(w, h) {
    const pts = [], seg = (x0, y0, x1, y1, nx, ny) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / STEP)); for (let i = 0; i < n; i++) pts.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, nx, ny]); };
    const arc = (cx, cy, a0) => { for (let i = 0; i < 6; i++) { const a = a0 + i * Math.PI / 12; pts.push([cx + Math.cos(a) * RAD, cy + Math.sin(a) * RAD, Math.cos(a), Math.sin(a)]); } };
    seg(RAD, 0, w - RAD, 0, 0, -1); arc(w - RAD, RAD, -Math.PI / 2); seg(w, RAD, w, h - RAD, 1, 0); arc(w - RAD, h - RAD, 0);
    seg(w - RAD, h, RAD, h, 0, 1); arc(RAD, h - RAD, Math.PI / 2); seg(0, h - RAD, 0, RAD, -1, 0); arc(RAD, RAD, Math.PI);
    return pts;
  }
  const smooth = q => { const m = (a, b) => ((a[0] + b[0]) / 2).toFixed(1) + ',' + ((a[1] + b[1]) / 2).toFixed(1), n = q.length;
    let d = 'M' + m(q[n - 1], q[0]); for (let i = 0; i < n; i++) d += 'Q' + q[i][0].toFixed(1) + ',' + q[i][1].toFixed(1) + ' ' + m(q[i], q[(i + 1) % n]); return d + 'Z'; };
  let ptr = null, raf = 0, hold = 0;
  function frame(now) {
    raf = 0; let busy = false;
    const dy = scrollY - lastY; lastY = scrollY; sv = sv * .86 + dy * .14; const flow = Math.min(FLOW, Math.abs(sv) * .22);
    for (const p of plates) {
      const r = p.el.getBoundingClientRect(), first = !p.pts.length;
      if (!first && (r.bottom < -80 || r.top > innerHeight + 80)) continue;
      if (first || p.w !== p.el.offsetWidth || p.h !== p.el.offsetHeight) {
        p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; p.pts = outline(p.w, p.h);
        p.off = p.pts.map((_, i) => AMP * Math.sin(i * STEP * .11 + p.ph)); p.vel = p.pts.map(() => 0);
      }
      const px = ptr ? ptr.x - r.left : -9999, py = ptr ? ptr.y - r.top : -9999;
      let e = first ? 1 : 0; const q = [];
      p.pts.forEach(([x, y, nx, ny], i) => {
        const dist = Math.hypot(x - px, y - py), k = dist < REACH ? 1 - dist / REACH : 0;
        const target = AMP * Math.sin(i * STEP * .11 + p.ph) + flow * Math.sin(i * STEP * .07 - now * .006 + p.ph) + PUSH * k * k * (3 - 2 * k);
        p.vel[i] = (p.vel[i] + (target - p.off[i]) * .14) * .78; p.off[i] += p.vel[i];
        e += Math.abs(p.vel[i]) + Math.abs(target - p.off[i]);
        q.push([x + nx * p.off[i] + PAD, y + ny * p.off[i] + PAD]);
      });
      p.gl.style.setProperty('--mx', (px + PAD) + 'px'); p.gl.style.setProperty('--my', (py + PAD) + 'px');
      if (e > .05) { busy = true; const d = smooth(q); p.gl.style.clipPath = `path('${d}')`; p.path.setAttribute('d', d); p.shp.setAttribute('d', d); p.cpp.setAttribute('d', d); p.glow.setAttribute('d', d); }
    }
    if (busy || now < hold || Math.abs(sv) > .05) raf = requestAnimationFrame(frame);
  }
  const kick = () => { hold = performance.now() + 1200; if (!raf) raf = requestAnimationFrame(frame); };
  kick(); addEventListener('resize', kick);
  const bar = document.querySelector('.bar'); // the header pill gets the highlight only
  const barLight = e => { if (!bar) return; const r = bar.getBoundingClientRect(); bar.style.setProperty('--mx', (e ? e.clientX - r.left : -999) + 'px'); bar.style.setProperty('--my', (e ? e.clientY - r.top : -999) + 'px'); };
  if (!reduce) {
    const move = e => { ptr = { x: e.clientX, y: e.clientY }; barLight(e); kick(); }, drop = () => { ptr = null; barLight(null); kick(); };
    addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', move, { passive: true });
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop); document.addEventListener('pointerleave', drop);
    addEventListener('scroll', kick, { passive: true });
  }

  // GitHub repo for each project, keyed by its data-img name. Leave '' until the repo exists: no link is shown.
  const REPOS = { amd: '', esp32: '', collision: '', asns: '',
    quarl: 'https://github.com/tejaswibteggihalli/3rd_sem_EL', hackasm: 'https://github.com/tejaswibteggihalli/Nand2tetris_Assembler',
    grappy: 'https://github.com/tejaswibteggihalli/GrappyCube---A-scrolling-platformer', dayflow: 'https://github.com/tejaswibteggihalli/Team_Ninad',
    wastesort: 'https://github.com/tejaswibteggihalli/WasteSort-AI', chess: 'https://github.com/tejaswibteggihalli/SlowFish-a-python-based-chess-engine',
    leela: 'https://github.com/LeelaChessZero/lc0', bots: 'https://github.com/tejaswibteggihalli/discord_bots' };
  cards.forEach(c => {
    const url = REPOS[c.querySelector('.pic').dataset.img];
    if (!url) return;
    const a = document.createElement('a'); a.className = 'repo'; a.href = url;
    a.innerHTML = '<svg><use href="#gh"/></svg>View on GitHub';
    c.appendChild(a);
  });

  // GitHub contribution graph (the green boxes), rebuilt in this page's style; falls back to GitHub's own chart image if the data can't load
  const gh = document.getElementById('graph');
  if (gh) fetch('https://github-contributions-api.jogruber.de/v4/tejaswibteggihalli?y=last').then(r => r.ok ? r.json() : Promise.reject()).then(j => {
    const days = j.contributions; if (!days || !days.length) throw 0;
    days.forEach((d, i) => { const b = document.createElement('i'); b.className = 'lv' + d.level; b.title = `${d.count} contribution${d.count === 1 ? '' : 's'} on ${d.date}`;
      if (!i) b.style.gridRowStart = new Date(d.date + 'T00:00:00Z').getUTCDay() + 1; gh.appendChild(b); });
    document.getElementById('ghnote').textContent = days.reduce((a, d) => a + d.count, 0) + ' contributions in the last year'; kick();
  }).catch(() => { gh.innerHTML = '<img alt="GitHub contribution graph for tejaswibteggihalli" src="https://ghchart.rshah.org/40a374/tejaswibteggihalli">'; kick(); });

  // Real screenshots in images/<name>.png or .jpg replace the illustration automatically
  document.querySelectorAll('.pic[data-img]').forEach(p => {
    const n = p.dataset.img;
    const tryExt = i => {
      const ext = ['png', 'jpg'][i]; if (!ext) return;
      const im = new Image(); im.alt = '';
      im.onload = () => p.replaceChildren(im);
      im.onerror = () => tryExt(i + 1);
      im.src = `images/${n}.${ext}`;
    };
    tryExt(0);
  });
})();
