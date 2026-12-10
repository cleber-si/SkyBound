/* SkyBound sky view: the whole sky over the site at one moment, as seen looking up
   (zenith in the centre, horizon at the edge, North up, East left).

   It shows every target of the list (a dot, and a faint track through the night), the Moon
   with its lit part turned toward the Sun, the pointing limits (security zone and beyond,
   from the limits table or the altitude slider), and, if you give its address, an all-sky
   camera's image underneath, lined up by hand against a few bright stars.

   The time bar moves this view only, marked on the pointing bar, or, with "move the page's
   date & time" ticked, the whole page. index.html calls SkyView.update() after each redraw. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const D2R = Math.PI / 180;
  // named bright stars (PyEphem's list): name, RA and Dec (J2000, degrees), V magnitude
  const STARS = [["Sirius",101.2872,-16.7161,-1.44],["Canopus",95.988,-52.6957,-0.62],["Arcturus",213.9153,19.1824,-0.05],["Rigil Kentaurus",219.9021,-60.834,-0.01],["Vega",279.2347,38.7837,0.03],["Capella",79.1723,45.998,0.08],["Rigel",78.6345,-8.2016,0.18],["Procyon",114.8255,5.225,0.4],["Achernar",24.4285,-57.2368,0.45],["Betelgeuse",88.7929,7.4071,0.45],["Agena",210.9559,-60.373,0.61],["Hadar",210.9559,-60.373,0.61],["Altair",297.6958,8.8683,0.76],["Acrux",186.6496,-63.0991,0.77],["Aldebaran",68.9802,16.5093,0.87],["Spica",201.2982,-11.1613,0.98],["Antares",247.3519,-26.432,1.06],["Pollux",116.329,28.0262,1.16],["Fomalhaut",344.4127,-29.6222,1.17],["Formalhaut",344.4127,-29.6222,1.17],["Deneb",310.358,45.2803,1.25],["Mimosa",191.9303,-59.6888,1.25],["Regulus",152.093,11.9672,1.36],["Adara",104.6565,-28.9721,1.5],["Adhara",104.6565,-28.9721,1.5],["Castor",113.6494,31.8883,1.58],["Gacrux",187.7915,-57.1132,1.59],["Shaula",263.4022,-37.1038,1.62],["Bellatrix",81.2828,6.3497,1.64],["Elnath",81.573,28.6074,1.65],["Miaplacidus",138.2999,-69.7172,1.67],["Alnilam",84.0534,-1.2019,1.69],["Alnair",332.0583,-46.961,1.73],["Alnitak",85.1897,-1.9426,1.74],["Alioth",193.5073,55.9598,1.76],["Kaus Australis",276.043,-34.3846,1.79],["Mirfak",51.0807,49.8612,1.79],["Dubhe",165.932,61.751,1.81],["Wezen",107.0979,-26.3932,1.83],["Alcaid",206.8852,49.3133,1.85],["Alkaid",206.8852,49.3133,1.85],["Avior",125.6285,-59.5095,1.86],["Menkalinan",89.8822,44.9474,1.9],["Atria",252.1662,-69.0277,1.91],["Alhena",99.4279,16.3993,1.93],["Peacock",306.4119,-56.7351,1.94],["Polaris",37.9545,89.2641,1.97],["Mirzam",95.6749,-17.9559,1.98],["Alphard",141.8968,-8.6586,1.99],["Algieba",154.9931,19.8415,2.01],["Hamal",31.7934,23.4624,2.01],["Diphda",10.8974,-17.9866,2.04],["Nunki",283.8164,-26.2967,2.05],["Menkent",211.6706,-36.37,2.06],["Alpheratz",2.0969,29.0904,2.07],["Kochab",222.6764,74.1555,2.07],["Mirach",17.433,35.6206,2.07],["Saiph",86.9391,-9.6696,2.07],["Sirrah",2.0969,29.0904,2.07],["Rasalhague",263.7336,12.56,2.08],["Algol",47.0422,40.9556,2.09],["Almach",30.9748,42.3297,2.1],["Denebola",177.2649,14.5721,2.14],["Naos",120.896,-40.0031,2.21],["Alphecca",233.672,26.7147,2.22],["Mizar",200.9814,54.9254,2.23],["Sadr",305.5571,40.2567,2.23],["Suhail",136.999,-43.4326,2.23],["Eltanin",269.1515,51.4889,2.24],["Etamin",269.1515,51.4889,2.24],["Schedar",10.1268,56.5373,2.24],["Mintaka",83.0017,-0.2991,2.25],["Caph",2.2945,59.1498,2.28],["Merak",165.4603,56.3824,2.34],["Izar",221.2467,27.0742,2.35],["Enif",326.0465,9.875,2.38],["Ankaa",6.571,-42.306,2.4],["Phecda",178.4577,53.6948,2.41],["Sabik",257.5945,-15.7249,2.43],["Scheat",345.9436,28.0828,2.44],["Alderamin",319.6449,62.5856,2.45],["Markab",346.1902,15.2053,2.49],["Menkar",45.5699,4.0897,2.54],["Arneb",83.1826,-17.8223,2.58],["Gienah",183.9515,-17.5419,2.58],["Gienah Corvi",183.9515,-17.5419,2.58],["Unukalhai",236.067,6.4256,2.63],["Tarazed",296.5649,10.6133,2.72],["Zubenelgenubi",222.7196,-16.0418,2.75],["Cebalrai",265.8681,4.5673,2.76],["Rasalgethi",258.6619,14.3903,2.78],["Nihal",82.0613,-20.7594,2.81],["Algenib",3.309,15.1836,2.83],["Alcyone",56.8712,24.1051,2.85],["Vindemiatrix",195.5442,10.9592,2.85],["Acamar",44.5653,-40.3047,2.88],["Sadalmelik",331.446,-0.3199,2.95],["Zaurak",59.5074,-13.5085,2.97],["Minkar",182.5312,-22.6198,3.02],["Albereo",292.6803,27.9597,3.05],["Albireo",292.6803,27.9597,3.05],["Alfirk",322.165,70.5607,3.23],["Sulafat",284.7359,32.6896,3.25],["Megrez",183.8565,57.0326,3.32],["Sheliak",282.52,33.3627,3.52],["Atlas",57.2906,24.0534,3.62],["Thuban",211.0973,64.3759,3.67],["Alshain",298.8283,6.4068,3.71],["Electra",56.2189,24.1133,3.72],["Maia",56.4567,24.3677,3.87],["Arkab Prior",290.6596,-44.459,3.96],["Rukbat",290.9716,-40.6159,3.96],["Alcor",201.3064,54.988,3.99],["Merope",56.5816,23.9484,4.14],["Arkab Posterior",290.8047,-44.7998,4.27],["Taygeta",56.3021,24.4673,4.3]];
  const VIS_STORE = "skybound.vis.v1", SYNC_STORE = "skybound.skysync.v1", CAM_STORE = "skybound.cam.v1";
  const CAM_DEF = { url: "", on: false, cx: 0.5, cy: 0.5, r: 0.375, rot: 0, flip: false, op: 0.85, stars: true };
  const st = { on: false, S: null, t: null, night: null, play: null, lastSync: 0, tracks: null, trackKey: "",
               dots: [], geom: null, cam: null, camKey: null, img: null, imgOk: false, imgAt: 0, refresh: null };
  const NV = () => document.documentElement.classList.contains("night");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---- the camera of this telescope, kept in this browser ------------------ */
  function siteKey() {
    const sel = $("scope");
    if (sel && sel.value !== "custom" && sel.selectedOptions[0]) return sel.selectedOptions[0].textContent;
    return "custom " + (+$("lat").value).toFixed(3) + "," + (+$("lon").value).toFixed(3);
  }
  function camAll() { try { return JSON.parse(localStorage.getItem(CAM_STORE) || "{}") || {}; } catch (e) { return {}; } }
  function camLoad() { return Object.assign({}, CAM_DEF, camAll()[siteKey()] || {}); }
  function camSave() {
    const all = camAll(); all[siteKey()] = st.cam;
    try { localStorage.setItem(CAM_STORE, JSON.stringify(all)); } catch (e) { /* this visit only */ }
  }

  /* ---- called by the page after each redraw --------------------------------- */
  function update(S) {
    if (S) st.S = S;
    const k = siteKey();
    if (k !== st.camKey) { st.camKey = k; st.cam = camLoad(); camUI(); if (st.cam.on && st.cam.url) camFetch(); else camDrop(); }
    if (!st.on || !st.S) return;
    const cw = st.S.cw;
    if ($("skySync").checked || st.t == null || st.night !== cw.base || st.t < cw.base || st.t > cw.end) st.t = st.S.refMs;
    st.night = cw.base;
    sliderFromT();
    draw();
  }
  // the moment the sky view shows, marked on the pointing bar when it is not the page's own
  function markMs() { return st.on && !$("skySync").checked && st.t != null && st.S && Math.abs(st.t - st.S.refMs) > 30000 ? st.t : null; }

  /* ---- the time bar ---------------------------------------------------------- */
  function sliderFromT() {
    const cw = st.S.cw, r = $("skyT");
    r.max = Math.round((cw.end - cw.base) / 60000);
    r.value = Math.round((st.t - cw.base) / 60000);
    $("skyTime").textContent = hmL(st.t);
  }
  function setPage(t) {                    // the page follows the sky view
    st.lastSync = Date.now();
    liveMode = false;
    $("when").value = fmtISO(t);
    render();
  }
  function moved(final) {
    $("skyTime").textContent = hmL(st.t);
    draw();
    if ($("skySync").checked) { if (final || Date.now() - st.lastSync > 1000) setPage(st.t); }
    else if (typeof redrawTimeline === "function") redrawTimeline();
  }
  function stop() {
    if (!st.play) return;
    clearInterval(st.play); st.play = null; $("skyPlay").textContent = "▶"; $("skyPlay").title = "play the night";
    if ($("skySync").checked) setPage(st.t);
  }
  function play() {
    if (st.play) { stop(); return; }
    const cw = st.S.cw;
    if (st.t >= cw.end - 60000) st.t = cw.base;
    $("skyPlay").textContent = "❚❚"; $("skyPlay").title = "pause";
    st.play = setInterval(() => {
      st.t = Math.min(cw.end, st.t + 4 * 60000);
      sliderFromT(); moved(false);
      if (st.t >= cw.end) stop();
    }, 80);
  }

  /* ---- drawing ------------------------------------------------------------- */
  function draw() {
    const S = st.S; if (!S) return;
    const cv = $("skyCv"), W = Math.max(240, Math.min($("skyWrap").clientWidth, 640)), dpr = window.devicePixelRatio || 1;
    cv.style.width = W + "px"; cv.style.height = W + "px"; cv.width = W * dpr; cv.height = W * dpr;
    const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, W);
    const c = W / 2, R = c - (W < 420 ? 22 : 28), night = NV();
    const P = (alt, az) => { const r = R * (90 - alt) / 90; return [c - r * Math.sin(az * D2R), c - r * Math.cos(az * D2R)]; };
    st.geom = { c, R, W };
    const date = new Date(st.t), lat = S.lat, lon = S.lon;
    const sun = sunEqu(date), sAlt = altOfRaw(sun.ra_h, sun.dec, date, lat, lon), sAz = azOfRaw(sun.ra_h, sun.dec, date, lat, lon);
    let sh = Math.max(0, Math.min(1, -sAlt / 18)); sh = sh * sh * (3 - 2 * sh);
    const DAY = night ? [70, 74, 82] : [196, 214, 238], NIGHT = [10, 17, 40], sky = mix(DAY, NIGHT, sh), dark = sh > 0.45 || night;
    const LBL = night ? "#c3ccd8" : "#3d4b5c", GRID = dark ? "rgba(205,215,235,.28)" : "rgba(30,45,70,.25)";
    const circle = (r) => { g.beginPath(); g.arc(c, c, r, 0, 2 * Math.PI); };
    // the sky, and the camera's image on it
    circle(R); g.fillStyle = rgb(sky); g.fill();
    const cam = st.cam && st.cam.on && st.imgOk && st.img;
    if (cam) {
      const C = st.cam, w = st.img.naturalWidth, h = st.img.naturalHeight, k = R / (C.r * w);
      g.save(); circle(R); g.clip(); g.globalAlpha = C.op;
      g.translate(c, c); g.rotate(C.rot * D2R); g.scale(C.flip ? -k : k, k);
      g.drawImage(st.img, -C.cx * w, -C.cy * h);
      g.restore();
    }
    limits(g, c, R);
    // grid: horizon, 30° and 60°, the cardinal directions
    g.lineWidth = 1; g.strokeStyle = GRID; g.setLineDash([3, 4]);
    for (const a of [30, 60]) { circle(R * (90 - a) / 90); g.stroke(); }
    for (let az = 0; az < 360; az += 45) { const [x, y] = P(0, az); g.beginPath(); g.moveTo(c, c); g.lineTo(x, y); g.stroke(); }
    g.setLineDash([]);
    g.strokeStyle = night ? "#5a6478" : "#8896a6"; g.lineWidth = 1.5; circle(R); g.stroke();
    g.font = "600 12px " + FF; g.fillStyle = LBL; g.textAlign = "center"; g.textBaseline = "middle";
    for (const [lab, az] of [["N", 0], ["E", 90], ["S", 180], ["W", 270]]) {
      const r = R + (W < 420 ? 11 : 14), [x, y] = [c - r * Math.sin(az * D2R), c - r * Math.cos(az * D2R)]; g.fillText(lab, x, y); }
    g.font = "10px " + FF; g.fillStyle = dark ? "rgba(205,215,235,.65)" : "rgba(30,45,70,.6)";
    for (const a of [30, 60]) g.fillText(a + "°", c + 12, c - R * (90 - a) / 90 + 7);
    // bright stars, to line a camera image up
    if (cam && st.cam.stars) {
      g.textAlign = "left";
      for (const [nm, ra, de, mag] of STARS) {
        const p = precessOnly(ra / 15, de, date), a = altOfRaw(p.ra_h, p.dec, date, lat, lon);
        if (a < 2) continue;
        const [x, y] = P(a, azOfRaw(p.ra_h, p.dec, date, lat, lon)), rr = Math.max(1.6, 4.2 - mag);
        g.beginPath(); g.arc(x, y, rr + 2, 0, 2 * Math.PI); g.strokeStyle = "rgba(255,214,102,.95)"; g.lineWidth = 1.2; g.stroke();
        if (mag < 1.3) { g.fillStyle = "rgba(255,214,102,.95)"; g.fillText(nm, x + rr + 4, y); }
      }
    }
    // the targets: tracks through the night (Sun below the horizon), and where they are now
    tracksFor(S);
    st.dots = [];
    const act = typeof ACTIVE === "number" ? ACTIVE : -1;
    st.tracks.list.forEach((tr, i) => {
      if (!tr) return;
      const on = i === act;
      g.strokeStyle = tr.col; g.globalAlpha = on ? 0.7 : 0.38; g.lineWidth = on ? 2 : 1.2;
      g.beginPath(); let pen = false;
      tr.pts.forEach(([a, az], k) => {
        if (a <= 0 || st.tracks.sun[k] >= 0) { pen = false; return; }
        const [x, y] = P(a, az); if (pen) g.lineTo(x, y); else { g.moveTo(x, y); pen = true; } });
      g.stroke(); g.globalAlpha = 1;
    });
    g.font = "600 11px " + FF; g.textBaseline = "middle";
    const order = st.tracks.list.map((_, i) => i).sort((a, b) => (a === act) - (b === act));   // the selected one on top
    for (const i of order) {
      const tr = st.tracks.list[i]; if (!tr) continue;
      const p = observedAltAz(date, tr.ctx); if (p.alt <= 0) continue;
      const [x, y] = P(p.alt, p.az), on = i === act, rr = on ? 6.5 : 4.5;
      g.beginPath(); g.arc(x, y, rr, 0, 2 * Math.PI); g.fillStyle = tr.col; g.fill();
      g.lineWidth = on ? 2 : 1.2; g.strokeStyle = dark ? "rgba(255,255,255,.9)" : "rgba(15,23,42,.8)"; g.stroke();
      g.textAlign = x > c + R * 0.55 ? "right" : "left";
      const lx = x + (g.textAlign === "right" ? -(rr + 4) : rr + 4);
      g.lineWidth = 3; g.lineJoin = "round"; g.strokeStyle = dark ? "rgba(10,17,40,.85)" : "rgba(255,255,255,.85)"; g.strokeText(tr.name, lx, y);
      g.fillStyle = dark ? "#eef2f8" : "#15202e"; g.fillText(tr.name, lx, y);
      st.dots.push({ i, x, y, name: tr.name, alt: p.alt, az: p.az });
    }
    // the Moon, its lit part turned toward the Sun (drawn larger than life)
    const m = moonAltAz(date, siteCtx(lat, lon));
    if (m.alt > 0) {
      const [mx, my] = P(m.alt, m.az), [sx, sy] = P(sAlt, sAz), k = moonIllum(date), rho = W < 420 ? 8 : 10;
      g.save(); g.translate(mx, my); g.rotate(Math.atan2(sy - my, sx - mx));
      g.beginPath(); g.arc(0, 0, rho, 0, 2 * Math.PI); g.fillStyle = "#2a2f3a"; g.fill();
      g.beginPath(); g.arc(0, 0, rho, -Math.PI / 2, Math.PI / 2, false);
      g.ellipse(0, 0, Math.abs(rho * (1 - 2 * k)), rho, 0, Math.PI / 2, -Math.PI / 2, 1 - 2 * k > 0);
      g.closePath(); g.fillStyle = "#e9ecf2"; g.fill();
      g.beginPath(); g.arc(0, 0, rho, 0, 2 * Math.PI); g.strokeStyle = "rgba(233,236,242,.55)"; g.lineWidth = 1; g.stroke();
      g.restore();
      g.font = "600 11px " + FF; g.textAlign = "left"; g.textBaseline = "middle";
      g.fillStyle = dark ? "#f2b4ab" : "#b13a37"; g.fillText("Moon " + Math.round(k * 100) + "%", mx + rho + 5, my);
    }
    // the zenith
    g.strokeStyle = dark ? "rgba(205,215,235,.6)" : "rgba(30,45,70,.5)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(c - 5, c); g.lineTo(c + 5, c); g.moveTo(c, c - 5); g.lineTo(c, c + 5); g.stroke();
    note(sAlt);
  }
  // the pointing limits on the sky: security zone (amber) and beyond the limit (red); grey where
  // the table has no measured limit. One filled band per kind, so no seams between azimuths.
  function limits(g, c, R) {
    const tbl = hasTable(), alt = altOn();
    if (!tbl && !alt) return;
    const N = 720, sec = [], past = [], none = [];
    for (let k = 0; k <= N; k++) {
      const az = k * 360 / N;
      if (tbl) {
        const s = lookup(azConv(az % 360));
        if (!s || (!s.simple && s.zmax >= NODATA_ZA)) { none.push([0, 90]); sec.push([90, 90]); past.push([90, 90]); }
        else { none.push([0, 0]); sec.push([Math.min(90, s.zfree), Math.min(90, s.zmax)]); past.push([Math.min(90, s.zmax), 90]); }
      } else {
        none.push([0, 0]); sec.push([0, 0]);
        past.push([90 - ALTLIM.lo, 90]);
      }
    }
    const band = (arr, fill) => {
      g.beginPath();
      arr.forEach(([, zo], k) => { const az = k * 360 / N * D2R, r = R * zo / 90, x = c - r * Math.sin(az), y = c - r * Math.cos(az); k ? g.lineTo(x, y) : g.moveTo(x, y); });
      for (let k = N; k >= 0; k--) { const az = k * 360 / N * D2R, r = R * arr[k][0] / 90; g.lineTo(c - r * Math.sin(az), c - r * Math.cos(az)); }
      g.closePath(); g.fillStyle = fill; g.fill();
    };
    band(none, "rgba(136,150,166,.28)");
    band(sec, "rgba(226,161,35,.30)");
    band(past, "rgba(192,57,43,.28)");
    if (!tbl && ALTLIM.hi < 90) { g.beginPath(); g.arc(c, c, R * (90 - ALTLIM.hi) / 90, 0, 2 * Math.PI); g.fillStyle = "rgba(192,57,43,.28)"; g.fill(); }
  }
  // every target's altitude and azimuth through the night, every 10 minutes (kept until something changes)
  function tracksFor(S) {
    const cw = S.cw, red = $("reduce").value;
    const key = [cw.base, S.lat, S.lon, red, ...TARGETS.map((t) => t.ra + "," + t.dec + "," + t.col + "," + t.name)].join("|");
    if (key === st.trackKey && st.tracks) return;
    const mid = new Date(cw.base + 12 * 3600000), times = [];
    for (let t = cw.base; t <= cw.end; t += 600000) times.push(t);
    const sc = siteCtx(S.lat, S.lon);
    st.tracks = {
      sun: times.map((t) => sunAlt(new Date(t), sc)),
      list: TARGETS.map((t) => {
        const ctx = makeCtx(t.ra, t.dec, S.lat, S.lon, mid);
        return { name: t.name, col: t.col, ctx, pts: times.map((tt) => { const p = observedAltAz(new Date(tt), ctx); return [p.alt, p.az]; }) };
      }),
    };
    st.trackKey = key;
  }
  function note(sAlt) {
    const n = $("skyNote"), now = Date.now(), parts = [];
    if (sAlt > 0) parts.push("The Sun is up at this time.");
    if (st.cam && st.cam.on && st.imgOk) {
      const ago = Math.round((now - st.imgAt) / 60000);
      parts.push(Math.abs(st.t - now) > 15 * 60000
        ? "The camera image is from now (" + hmL(st.imgAt) + "); the view is at " + hmL(st.t) + "."
        : "Camera image: " + hmL(st.imgAt) + (ago > 0 ? " (" + ago + " min ago)" : "") + ".");
    }
    n.textContent = parts.join(" ");
  }

  /* ---- pointing at the view -------------------------------------------------- */
  function hit(ev) {
    const r = $("skyCv").getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
    let best = null, bd = 14;
    for (const d of st.dots) { const dd = Math.hypot(d.x - x, d.y - y); if (dd < bd) { bd = dd; best = d; } }
    return { x, y, best };
  }
  function onMove(ev) {
    if (!st.geom) return;
    const { x, y, best } = hit(ev), { c, R } = st.geom, tip = $("skyTip"), rr = Math.hypot(x - c, y - c);
    let html = "";
    if (best) {
      const am = 1 / Math.sin(best.alt * D2R);
      html = `<b>${esc(best.name)}</b><br>altitude ${best.alt.toFixed(1)}° · azimuth ${azConv(best.az).toFixed(1)}°<br>airmass ${am.toFixed(2)} · ${hmL(st.t)}`;
    } else if (rr <= R) {
      const alt = 90 - rr / R * 90, az = ((Math.atan2(-(x - c), -(y - c)) / D2R) + 360) % 360;
      const lv = classify(90 - alt, alt, lookup(azConv(az)));
      html = `altitude ${alt.toFixed(1)}° · azimuth ${azConv(az).toFixed(1)}°<br>${esc(lv.label.toLowerCase())}${lv.reason ? " · " + esc(lv.reason) : ""}`;
    }
    $("skyCv").style.cursor = best ? "pointer" : "crosshair";
    if (!html) { tip.style.display = "none"; return; }
    tip.innerHTML = html; tip.style.display = "block";
    const box = $("skyCv").getBoundingClientRect(), wrap = $("skyCv").parentElement.getBoundingClientRect();
    const left = box.left - wrap.left + x + 14, top = box.top - wrap.top + y + 14;
    tip.style.left = Math.min(left, wrap.width - tip.offsetWidth - 4) + "px"; tip.style.top = top + "px";
  }
  function onClick(ev) { const { best } = hit(ev); if (best && typeof tgtUse === "function") tgtUse(best.i); }

  /* ---- the all-sky camera's image ------------------------------------------- */
  function camMsg(cls, text) { const m = $("camMsg"); m.className = "cam-msg" + (cls ? " " + cls : ""); m.textContent = text; }
  function camUI() {
    const C = st.cam;
    $("camUrl").value = C.url || "";
    $("camShow").hidden = !!C.on; $("camHide").hidden = !C.on; $("camAlign").hidden = !C.on;
    $("camCx").value = C.cx; $("camCy").value = C.cy; $("camR").value = C.r; $("camRot").value = C.rot; $("camOp").value = C.op;
    $("camFlip").checked = !!C.flip; $("camStars").checked = C.stars !== false;
    camVals();
  }
  function camVals() {
    const C = st.cam;
    $("camVals").textContent = `centre ${(+C.cx).toFixed(3)}, ${(+C.cy).toFixed(3)} · horizon ${(+C.r).toFixed(3)} of the width · rotation ${(+C.rot).toFixed(1)}° · ${C.flip ? "mirrored" : "not mirrored"}`;
  }
  function camDrop() { st.img = null; st.imgOk = false; clearInterval(st.refresh); st.refresh = null; }
  function camFetch() {
    const url = st.cam.url;
    if (!/^https?:\/\//i.test(url)) { camMsg("bad", "That address doesn't start with https:// (or http://)."); return; }
    if (location.protocol === "https:" && /^http:/i.test(url))
      camMsg("bad", "This page is on https, so the browser may refuse an http:// image. Try the same address with https://.");
    const img = new Image();
    img.onload = () => {
      if (st.cam.url !== url) return;
      st.img = img; st.imgOk = true; st.imgAt = Date.now();
      camMsg("", `Camera image ${img.naturalWidth}×${img.naturalHeight}, loaded ${hmL(st.imgAt)}, kept up to date every 2 minutes.`);
      if (st.on) draw();
    };
    img.onerror = () => {
      if (st.cam.url !== url) return;
      st.imgOk = false;
      camMsg("bad", "The image couldn't be loaded from that address: check it opens on its own in a browser tab (an image, not a web page), and that it is https.");
      if (st.on) draw();
    };
    img.src = url + (url.includes("?") ? "&" : "?") + "_sb=" + Date.now();   // never an old copy
    clearInterval(st.refresh);
    st.refresh = setInterval(() => { if (st.cam.on && !document.hidden) camFetch(); }, 120000);
  }

  /* ---- wiring ---------------------------------------------------------------- */
  function setVis(mode) {
    const sky = mode === "sky";
    st.on = sky;
    $("visCard").classList.toggle("vis-sky", sky);
    document.querySelector("#visCard .am-wrap").hidden = sky; $("skyWrap").hidden = !sky;
    $("visPlot").classList.toggle("on", !sky); $("visSky").classList.toggle("on", sky);
    $("visPlot").setAttribute("aria-selected", String(!sky)); $("visSky").setAttribute("aria-selected", String(sky));
    if (!sky) stop();
    try { localStorage.setItem(VIS_STORE, mode); } catch (e) { /* this visit only */ }
    if (sky) update();
    else if (typeof render === "function") render();   // the plot was hidden: drawn again at its width
    if (typeof redrawTimeline === "function") redrawTimeline();
  }
  function init() {
    $("visPlot").addEventListener("click", () => setVis("plot"));
    $("visSky").addEventListener("click", () => setVis("sky"));
    $("skyT").addEventListener("input", () => { if (!st.S) return; stop(); st.t = st.S.cw.base + (+$("skyT").value) * 60000; moved(false); });
    $("skyT").addEventListener("change", () => { if (st.S && $("skySync").checked) setPage(st.t); });
    $("skyPlay").addEventListener("click", () => { if (st.S) play(); });
    $("skyNow").addEventListener("click", () => { if (!st.S) return; stop(); st.t = st.S.refMs; sliderFromT(); moved(true); });
    $("skySync").addEventListener("change", () => {
      try { localStorage.setItem(SYNC_STORE, $("skySync").checked ? "1" : "0"); } catch (e) { /* this visit only */ }
      if ($("skySync").checked && st.t != null) setPage(st.t); else if (typeof redrawTimeline === "function") redrawTimeline();
    });
    $("skyCv").addEventListener("mousemove", onMove);
    $("skyCv").addEventListener("mouseleave", () => { $("skyTip").style.display = "none"; });
    $("skyCv").addEventListener("click", onClick);
    $("camShow").addEventListener("click", () => {
      st.cam.url = $("camUrl").value.trim(); st.cam.on = !!st.cam.url; camSave(); camUI();
      if (st.cam.on) { camMsg("", "loading the camera image…"); camFetch(); }
    });
    $("camUrl").addEventListener("keydown", (e) => { if (e.key === "Enter") $("camShow").click(); });
    $("camHide").addEventListener("click", () => { st.cam.on = false; camSave(); camDrop(); camUI(); camMsg("", "Camera image hidden. Show puts it back with the same alignment."); draw(); });
    const num = { camCx: "cx", camCy: "cy", camR: "r", camRot: "rot", camOp: "op" };
    for (const id in num) $(id).addEventListener("input", () => { st.cam[num[id]] = +$(id).value; camVals(); draw(); });
    for (const id in num) $(id).addEventListener("change", camSave);
    $("camFlip").addEventListener("change", () => { st.cam.flip = $("camFlip").checked; camSave(); camVals(); draw(); });
    $("camStars").addEventListener("change", () => { st.cam.stars = $("camStars").checked; camSave(); draw(); });
    $("camReset").addEventListener("click", () => {
      Object.assign(st.cam, { cx: CAM_DEF.cx, cy: CAM_DEF.cy, r: CAM_DEF.r, rot: 0, flip: false, op: CAM_DEF.op }); camSave(); camUI(); draw(); });
    try { $("skySync").checked = localStorage.getItem(SYNC_STORE) === "1"; } catch (e) { /* none kept */ }
    let v = "plot"; try { v = localStorage.getItem(VIS_STORE) || "plot"; } catch (e) { /* none kept */ }
    if (v === "sky") setVis("sky");
  }
  window.SkyView = { update, markMs, stars: STARS };
  init();
})();
