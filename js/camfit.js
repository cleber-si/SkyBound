/* SkyBound: lining an all-sky camera's image up from one of its frames, automatically.

   Given a frame (pixels the page can read: a file of yours, not the live image from another site) and the
   moment it was taken, it finds the stars on it and the camera geometry that puts the bright stars there:
   the zenith's place on the image, the horizon's radius, the turn, a mirror, and the lens (how the
   altitude is spaced from the zenith to the horizon). The result is in fractions of the image's size, so it
   holds for the live image of the same camera at any size.

     CamFit.run(imageData, { tMs, lat, lon, stars }) -> { ok, cx, cy, r, rot, flip, lens, n, rms, ... }

   The model (as the sky view draws the image): a star at zenith angle z and azimuth A lies at
   r = R f(z) from the zenith's place, at screen angle atan2(-cos A, -m sin A) + theta, with m = -1 when
   mirrored; f(z) = z/90 (equidistant), sin(z/2)/sin 45 (equisolid), tan(z/2) (stereographic). */
(function () {
  "use strict";
  const D2R = Math.PI / 180;
  const LENS = {
    equidistant: (z) => z / 90,
    equisolid: (z) => Math.sin(z * D2R / 2) / Math.SQRT1_2,
    stereographic: (z) => Math.tan(z * D2R / 2),
  };

  /* ---- the stars on the frame ------------------------------------------------------ */
  // white points: the darkest of R, G, B (coloured overlays, text in yellow or red, drop out); a point counts
  // when it stands well above a local mean and clear of its surroundings (not an edge of a dome, not a cloud)
  function detect(img) {
    const { width: w, height: h, data } = img, n = w * h, V = new Float32Array(n);
    for (let i = 0; i < n; i++) V[i] = Math.min(data[4 * i], data[4 * i + 1], data[4 * i + 2]);
    // the local mean over (2k+1)^2 pixels, from an integral image
    const k = 7, I = new Float64Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += V[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
    const mean = (x, y) => {
      const x0 = Math.max(0, x - k), x1 = Math.min(w, x + k + 1), y0 = Math.max(0, y - k), y1 = Math.min(h, y + k + 1);
      return (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
    };
    const D = new Float32Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) D[y * w + x] = V[y * w + x] - mean(x, y);
    // the noise: the spread of D (median absolute deviation, on a sample)
    const smp = []; for (let i = 0; i < n; i += 7) smp.push(D[i]);
    smp.sort((a, b) => a - b); const med = smp[smp.length >> 1];
    const dev = smp.map((v) => Math.abs(v - med)).sort((a, b) => a - b), noise = Math.max(0.5, 1.4826 * dev[dev.length >> 1]);
    const out = [], ring = [];
    for (let y = 6; y < h - 6; y++) for (let x = 6; x < w - 6; x++) {
      const i = y * w + x, v = D[i];
      if (v < 5 * noise) continue;
      let top = true;
      for (let dy = -2; dy <= 2 && top; dy++) for (let dx = -2; dx <= 2; dx++) if ((dx || dy) && D[i + dy * w + dx] > v) { top = false; break; }
      if (!top) continue;
      ring.length = 0;
      for (let t = -5; t <= 5; t++) ring.push(V[(y - 5) * w + x + t], V[(y + 5) * w + x + t], V[(y + t) * w + x - 5], V[(y + t) * w + x + 5]);
      ring.sort((a, b) => a - b);
      const rm = ring[ring.length >> 1], rs = Math.sqrt(ring.reduce((s, q) => s + (q - rm) * (q - rm), 0) / ring.length);
      const c = V[i] - rm;
      if (c < Math.max(12, 5 * noise) || rs > 20) continue;
      let sx = 0, sy = 0, s = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const q = Math.max(0, D[i + dy * w + dx]); sx += q * (x + dx); sy += q * (y + dy); s += q; }
      out.push({ x: sx / s, y: sy / s, c });
    }
    // not at the very edge of the frame (a dome's rim, the frame's border, text)
    const ok = out.filter((d) => d.x > 0.02 * w && d.x < 0.98 * w && d.y > 0.02 * h && d.y < 0.98 * h);
    ok.sort((a, b) => b.c - a.c);
    return { stars: ok.slice(0, 160), noise };
  }

  /* ---- the camera geometry -------------------------------------------------------- */
  function place(p, s, lens) {        // p: [cx, cy, R, theta (rad)], m; s: {z, A}
    const r = p[2] * LENS[lens](s.z), x0 = -p[4] * r * Math.sin(s.A), y0 = -r * Math.cos(s.A), c = Math.cos(p[3]), q = Math.sin(p[3]);
    return [p[0] + x0 * c - y0 * q, p[1] + x0 * q + y0 * c];
  }
  // for a zenith place, horizon radius and mirror: the turn that brings the most bright stars onto detected
  // points (each pair close in radius votes for the turn that would join them; a star counts once per turn)
  const bins = new Uint16Array(720), stamp = new Int32Array(720);
  let round = 0;
  function vote(cx, cy, R, m, S, P, tol) {
    bins.fill(0);
    for (const s of S) {
      round++;
      const rs = R * s.z / 90, bs = m > 0 ? s.b1 : s.b2;
      for (const d of P) {
        if (Math.abs(d.r - rs) > tol) continue;
        const da = rs > 1 ? Math.min(Math.PI, tol / rs) : Math.PI;
        let th = (d.phi - bs) / D2R; th = ((th % 360) + 360) % 360;
        const lo = Math.floor((th - da / D2R) * 2), hi = Math.floor((th + da / D2R) * 2);
        for (let b = lo; b <= hi; b++) { const k = ((b % 720) + 720) % 720; if (stamp[k] !== round) { stamp[k] = round; bins[k]++; } }
      }
    }
    let best = 0, bi = 0; for (let b = 0; b < 720; b++) if (bins[b] > best) { best = bins[b]; bi = b; }
    return [best, (bi + 0.5) / 2 * D2R];
  }
  function search(det, S, w) {
    const P0 = det.slice(0, 70);
    const polar = (cx, cy) => P0.map((d) => ({ r: Math.hypot(d.x - cx, d.y - cy), phi: Math.atan2(d.y - cy, d.x - cx) }));
    const best = [];
    const keep = (c) => { best.push(c); best.sort((a, b) => b[0] - a[0]); if (best.length > 40) best.pop(); };
    // coarse: the zenith within 12% of the width of the image's centre, the horizon 25% to 80% of the width
    const H = det.h, st = 0.015 * w, tol = 0.012 * w;
    for (let cx = w / 2 - 0.12 * w; cx <= w / 2 + 0.12 * w + 1e-6; cx += st)
      for (let cy = H / 2 - 0.12 * w; cy <= H / 2 + 0.12 * w + 1e-6; cy += st) {
        const P = polar(cx, cy);
        for (let R = 0.25 * w; R <= 0.8 * w + 1e-6; R += st)
          for (const m of [1, -1]) { const [n, th] = vote(cx, cy, R, m, S, P, tol); keep([n, cx, cy, R, th, m]); }
      }
    // fine, around each of the six best; the rest as they are (each is refined later: the votes alone can be fooled)
    const out = best.slice(6);
    for (const b of best.slice(0, 6)) {
      let top = b; const f = 0.004 * w;
      for (let cx = b[1] - 0.02 * w; cx <= b[1] + 0.02 * w + 1e-6; cx += f)
        for (let cy = b[2] - 0.02 * w; cy <= b[2] + 0.02 * w + 1e-6; cy += f) {
          const P = polar(cx, cy);
          for (let R = b[3] - 0.03 * w; R <= b[3] + 0.03 * w + 1e-6; R += f) {
            const [n, th] = vote(cx, cy, R, b[5], S, P, 0.006 * w);
            if (n > top[0]) top = [n, cx, cy, R, th, b[5]];
          }
        }
      out.push(top);
    }
    return out.sort((a, b) => b[0] - a[0]);
  }
  // least squares on the matched pairs (Gauss-Newton, numerical derivatives), the match tightened step by step
  function refine(p, m, lens, det, S, w) {
    p = p.slice(0, 4).concat([m]);
    let pairs = [], rms = Infinity;
    for (const tf of [0.02, 0.013, 0.009, 0.007, 0.006, 0.005]) {
      const tol = tf * w, used = new Set(); pairs = [];
      for (const s of S) {
        const [x, y] = place(p, s, lens);
        let bj = -1, bd = tol;
        det.forEach((d, j) => { const dd = Math.hypot(d.x - x, d.y - y); if (dd < bd && !used.has(j)) { bd = dd; bj = j; } });
        if (bj >= 0) { used.add(bj); pairs.push([s, det[bj]]); }
      }
      if (pairs.length < 5) return null;
      for (let it = 0; it < 8; it++) {
        const res = (q) => pairs.flatMap(([s, d]) => { const [x, y] = place(q, s, lens); return [x - d.x, y - d.y]; });
        const r0 = res(p), J = [];
        const hs = [0.05, 0.05, 0.05, 1e-4];
        for (let k = 0; k < 4; k++) { const q = p.slice(); q[k] += hs[k]; J.push(res(q).map((v, i) => (v - r0[i]) / hs[k])); }
        // normal equations (4x4)
        const A = [0, 1, 2, 3].map((a) => [0, 1, 2, 3].map((b) => J[a].reduce((s, v, i) => s + v * J[b][i], 0)));
        const g = [0, 1, 2, 3].map((a) => -J[a].reduce((s, v, i) => s + v * r0[i], 0));
        for (let a = 0; a < 4; a++) A[a][a] *= 1.0001;
        const dx = solve4(A, g); if (!dx) break;
        for (let k = 0; k < 4; k++) p[k] += dx[k];
        if (Math.abs(dx[0]) + Math.abs(dx[1]) + Math.abs(dx[2]) < 1e-4 * w) break;
      }
      const r = pairs.map(([s, d]) => { const [x, y] = place(p, s, lens); return (x - d.x) ** 2 + (y - d.y) ** 2; });
      rms = Math.sqrt(r.reduce((a, b) => a + b, 0) / r.length);
      var score = r.reduce((a, d2) => a + Math.max(0, 1 - d2 / (tol * tol)), 0);   // a close pair counts ~1, a chance one ~0.5
    }
    return { p, n: pairs.length, rms, score, names: pairs.map(([s]) => s.name), alts: pairs.map(([s]) => s.alt), pairs };
  }
  function solve4(A, b) {
    const n = 4, M = A.map((r, i) => r.concat([b[i]]));
    for (let c = 0; c < n; c++) {
      let piv = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
      if (Math.abs(M[piv][c]) < 1e-12) return null;
      [M[c], M[piv]] = [M[piv], M[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    return M.map((r, i) => r[n] / M[i][i]);
  }

  /* ---- the whole fit -------------------------------------------------------------- */
  // stars: [[name, ra deg, dec deg, V]]; altaz(raDeg, decDeg) -> [apparent altitude, azimuth] at the frame's time
  function run(img, o) {
    const w = img.width, h = img.height, t0 = Date.now();
    const { stars: det, noise } = detect(img); det.h = h;
    const seen = new Set(), cat = [];
    for (const [name, ra, dec, V] of o.stars) {
      const k = ra + "," + dec; if (seen.has(k)) continue; seen.add(k);
      const [alt, az] = o.altaz(ra, dec);
      if (alt > 6) cat.push({ name, V, alt, z: 90 - alt, A: az * D2R,
        b1: Math.atan2(-Math.cos(az * D2R), -Math.sin(az * D2R)), b2: Math.atan2(-Math.cos(az * D2R), Math.sin(az * D2R)) });
    }
    const bright = cat.filter((s) => s.V < 2.6 && s.alt > 12), all = cat.filter((s) => s.V < 4.4 && s.alt > 8);
    if (det.length < 8) return { ok: false, why: "few", det: det.length, noise, ms: Date.now() - t0 };
    const cands = search(det, bright, w);
    // every candidate refined (equidistant), ranked by its stars, the close ones counting more than chance ones;
    // the three best then with each lens
    const tried = cands.map((c) => { const r = refine([c[1], c[2], c[3], c[4]], c[5], "equidistant", det, all, w); if (r) { r.lens = "equidistant"; r.m = c[5]; } return r; })
      .filter(Boolean).sort((a, b) => b.score - a.score);
    let best = tried[0] || null;
    for (const t of tried.slice(0, 3))
      for (const lens of ["equisolid", "stereographic"]) {
        const r = refine(t.p.slice(0, 4), t.m, lens, det, all, w);
        if (r) { r.lens = lens; r.m = t.m; if (r.score > best.score) best = r; }
      }
    const ms = Date.now() - t0;
    if (!best) return { ok: false, why: "nomatch", det: det.length, bright: bright.length, noise, ms };
    const [cx, cy, R, th] = best.p, deg = (best.rms / Math.abs(R)) * 90;
    // a turn by 180 deg with a negative radius is the same camera
    const R1 = Math.abs(R), th1 = R < 0 ? th + Math.PI : th;
    // a sure fit: 8 stars or more within 0.15% of the image's width (rms), or 10 or more within 0.18%. On the test
    // frames (LNA picole and 340c, Manciano), true fits came out at 0.06% to 0.13% with 10 to 30 stars, and fits by
    // chance, with the time off by an hour or more, at 0.18% to 0.36% with 8 to 17. Up to 0.4%, or 6 or 7 stars:
    // shown as weak, to check by eye on the view. Otherwise no fit.
    if (best.n < 6 || best.rms > 0.004 * w) return { ok: false, why: "nomatch", det: det.length, bright: bright.length, noise, ms };
    // checks against chance: the brightest stars that fall on the frame should be found, and the brighter a star,
    // the brighter its point
    const inFrame = (s) => { const [x, y] = place(best.p, s, best.lens); return x > 0.03 * w && x < 0.97 * w && y > 0.03 * h && y < 0.97 * h; };
    const top = all.filter((s) => s.V < 1.5 && s.alt > 15 && inFrame(s)), got = new Set(best.names);
    const topHit = top.filter((s) => got.has(s.name)).length;
    const rank = (a) => { const o = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]), r = []; o.forEach(([, i], k) => { r[i] = k; }); return r; };
    const rv = rank(best.pairs.map(([s]) => s.V)), rc = rank(best.pairs.map(([, d]) => -d.c)), n = rv.length;
    const rho = n > 2 ? 1 - 6 * rv.reduce((a, v, i) => a + (v - rc[i]) ** 2, 0) / (n * (n * n - 1)) : 0;
    const ok = (best.n >= 8 && best.rms <= 0.0015 * w) || (best.n >= 10 && best.rms <= 0.0018 * w);
    return { ok, why: ok ? "" : "weak", cx: cx / w, cy: cy / h, r: R1 / w, rot: ((((-th1 / D2R) % 360) + 540) % 360) - 180, flip: best.m < 0,
             lens: best.lens, n: best.n, rms: best.rms, rmsDeg: deg, names: best.names, altMin: Math.min(...best.alts), altMax: Math.max(...best.alts),
             bright: bright.length, det: det.length, w, h, ms, top: top.length, topHit, rho };
  }
  window.CamFit = { run, detect, LENS };
})();
