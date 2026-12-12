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
  const STARS = [["Sirius",101.2872,-16.7161,-1.44],["Canopus",95.988,-52.6957,-0.62],["Arcturus",213.9153,19.1824,-0.05],["Rigil Kentaurus",219.9021,-60.834,-0.01],["Vega",279.2347,38.7837,0.03],["Capella",79.1723,45.998,0.08],["Rigel",78.6345,-8.2016,0.18],["Procyon",114.8255,5.225,0.4],["Achernar",24.4285,-57.2368,0.45],["Betelgeuse",88.7929,7.4071,0.45],["Hadar",210.9559,-60.373,0.61],["Altair",297.6958,8.8683,0.76],["Acrux",186.6496,-63.0991,0.77],["Aldebaran",68.9802,16.5093,0.87],["Spica",201.2982,-11.1613,0.98],["Antares",247.3519,-26.432,1.06],["Pollux",116.329,28.0262,1.16],["Fomalhaut",344.4127,-29.6222,1.17],["Deneb",310.358,45.2803,1.25],["Mimosa",191.9303,-59.6888,1.25],["Regulus",152.093,11.9672,1.36],["Adhara",104.6565,-28.9721,1.5],["Castor",113.6494,31.8883,1.58],["Gacrux",187.7915,-57.1132,1.59],["Shaula",263.4022,-37.1038,1.62],["Bellatrix",81.2828,6.3497,1.64],["Elnath",81.573,28.6074,1.65],["Miaplacidus",138.2999,-69.7172,1.67],["Alnilam",84.0534,-1.2019,1.69],["Alnair",332.0583,-46.961,1.73],["Alnitak",85.1897,-1.9426,1.74],["Alioth",193.5073,55.9598,1.76],["Kaus Australis",276.043,-34.3846,1.79],["Mirfak",51.0807,49.8612,1.79],["Dubhe",165.932,61.751,1.81],["Wezen",107.0979,-26.3932,1.83],["Alkaid",206.8852,49.3133,1.85],["Avior",125.6285,-59.5095,1.86],["Menkalinan",89.8822,44.9474,1.9],["Atria",252.1662,-69.0277,1.91],["Alhena",99.4279,16.3993,1.93],["Peacock",306.4119,-56.7351,1.94],["Polaris",37.9545,89.2641,1.97],["Mirzam",95.6749,-17.9559,1.98],["Alphard",141.8968,-8.6586,1.99],["Algieba",154.9931,19.8415,2.01],["Hamal",31.7934,23.4624,2.01],["Diphda",10.8974,-17.9866,2.04],["Nunki",283.8164,-26.2967,2.05],["Menkent",211.6706,-36.37,2.06],["Alpheratz",2.0969,29.0904,2.07],["Kochab",222.6764,74.1555,2.07],["Mirach",17.433,35.6206,2.07],["Saiph",86.9391,-9.6696,2.07],["Rasalhague",263.7336,12.56,2.08],["Algol",47.0422,40.9556,2.09],["Almach",30.9748,42.3297,2.1],["Denebola",177.2649,14.5721,2.14],["Naos",120.896,-40.0031,2.21],["Alphecca",233.672,26.7147,2.22],["Mizar",200.9814,54.9254,2.23],["Sadr",305.5571,40.2567,2.23],["Suhail",136.999,-43.4326,2.23],["Eltanin",269.1515,51.4889,2.24],["Schedar",10.1268,56.5373,2.24],["Mintaka",83.0017,-0.2991,2.25],["Caph",2.2945,59.1498,2.28],["Merak",165.4603,56.3824,2.34],["Izar",221.2467,27.0742,2.35],["Enif",326.0465,9.875,2.38],["Ankaa",6.571,-42.306,2.4],["Phecda",178.4577,53.6948,2.41],["Sabik",257.5945,-15.7249,2.43],["Scheat",345.9436,28.0828,2.44],["Alderamin",319.6449,62.5856,2.45],["Markab",346.1902,15.2053,2.49],["Menkar",45.5699,4.0897,2.54],["Arneb",83.1826,-17.8223,2.58],["Gienah",183.9515,-17.5419,2.58],["Unukalhai",236.067,6.4256,2.63],["Tarazed",296.5649,10.6133,2.72],["Zubenelgenubi",222.7196,-16.0418,2.75],["Cebalrai",265.8681,4.5673,2.76],["Rasalgethi",258.6619,14.3903,2.78],["Nihal",82.0613,-20.7594,2.81],["Algenib",3.309,15.1836,2.83],["Alcyone",56.8712,24.1051,2.85],["Vindemiatrix",195.5442,10.9592,2.85],["Acamar",44.5653,-40.3047,2.88],["Sadalmelik",331.446,-0.3199,2.95],["Zaurak",59.5074,-13.5085,2.97],["Minkar",182.5312,-22.6198,3.02],["Albireo",292.6803,27.9597,3.05],["Alfirk",322.165,70.5607,3.23],["Sulafat",284.7359,32.6896,3.25],["Megrez",183.8565,57.0326,3.32],["Sheliak",282.52,33.3627,3.52],["Atlas",57.2906,24.0534,3.62],["Thuban",211.0973,64.3759,3.67],["Alshain",298.8283,6.4068,3.71],["Electra",56.2189,24.1133,3.72],["Maia",56.4567,24.3677,3.87],["Arkab Prior",290.6596,-44.459,3.96],["Rukbat",290.9716,-40.6159,3.96],["Alcor",201.3064,54.988,3.99],["Merope",56.5816,23.9484,4.14],["Arkab Posterior",290.8047,-44.7998,4.27],["Taygeta",56.3021,24.4673,4.3]];
  const VIS_STORE = "skybound.vis.v1", SYNC_STORE = "skybound.skysync.v1", CAM_STORE = "skybound.cam.v1";
  const CAM_DEF = { url: "", on: false, cx: 0.5, cy: 0.5, r: 0.375, rot: 0, flip: false, op: 0.85, stars: true, lens: "equidistant", w: 0, h: 0 };
  // cameras whose alignment was measured, offered only at their own site (within 10 km)
  const PRESETS = {
    // LNA's two cameras at Pico dos Dias, lined up from the stars on clear 640x480 frames of 11 Dec 2026 (20:06 to
    // 20:08 local): picole from 16 to 18 stars on each of three frames (0.6 px rms), 340c from 19 and 20 stars on two
    // frames (0.8 to 0.9 px rms); the frames agree to 0.3 px and 0.08 deg, and the page's own fit gives the same.
    // Both equidistant. Since August, picole turned by 5.8 deg; 340c's zenith sits 4.5 px right and 12.7 px lower than
    // the August value (then from 7 stars on a hazy frame). old: the values given before, to update alignments kept
    // from those presets.
    "lna-picole": { name: "LNA picole · Pico dos Dias", site: [-22.53444, -45.5825], url: "https://coopd.lna.br:8090/img/allsky_picole.jpg",
      cx: 0.5138, cy: 0.5091, r: 0.4722, rot: 49.14, flip: false, lens: "equidistant", w: 640, h: 480,
      note: "lined up from 16 to 18 stars on three clear frames (December 2026)", old: [[0.5119, 0.5082, 0.4732, 43.34]] },
    "lna-340c": { name: "LNA 340c · Pico dos Dias", site: [-22.53444, -45.5825], url: "https://coopd.lna.br:8090/img/allsky340c.jpg",
      cx: 0.5028, cy: 0.5311, r: 0.4730, rot: 47.40, flip: false, lens: "equidistant", w: 640, h: 480,
      note: "lined up from 19 and 20 stars on two clear frames (December 2026)", old: [[0.4958, 0.5047, 0.4751, 47.47]] },
    // the centre and radius of the horizon circle drawn on the image (fitted to its pixels, 1.2 px rms), North up as
    // the image is annotated, East to the right (mirrored)
    "gemini-s": { name: "Gemini South · Cerro Pachón", site: [-30.2408, -70.7367], page: "https://www2.gemini.edu/observing/telescopes-and-sites/sites/cloud-cameras/gemini-south-all-sky-camera",
      url: "https://s3.us-west-2.amazonaws.com/gemini.edu/sciops/telescopes-and-sites/weather/cerro-pachon/cloud-cam/img.png",
      cx: 867.9 / 1800, cy: 839.0 / 1760, r: 814.4 / 1800, rot: 0, flip: true, lens: "equidistant", w: 1800, h: 1760,
      note: "lined up from the horizon circle drawn on its image" },
  };
  const near = (P) => { const la = +$("lat").value, lo = +$("lon").value;
    return isFinite(la) && isFinite(lo) && typeof SiteTools !== "undefined" && SiteTools.km(la, lo, P.site[0], P.site[1]) <= 10; };
  const presetOf = (url) => Object.values(PRESETS).find((P) => P.url === url);
  // the lens: how far from the centre (0 to 1 at the horizon) a point at zenith angle z (degrees) is drawn,
  // and back. The view is drawn this way while a camera image is under it.
  const PROJ = {
    equidistant: { f: (z) => z / 90, inv: (u) => 90 * u },
    equisolid: { f: (z) => Math.sin(z * D2R / 2) / Math.SQRT1_2, inv: (u) => 2 * Math.asin(Math.min(1, u * Math.SQRT1_2)) / D2R },
    stereographic: { f: (z) => Math.tan(z * D2R / 2), inv: (u) => 2 * Math.atan(u) / D2R },
  };
  const st = { on: false, S: null, t: null, night: null, play: null, lastSync: 0, tracks: null, trackKey: "",
               dots: [], geom: null, cam: null, camKey: null, img: null, imgOk: false, imgAt: 0, refresh: null,
               zoom: 1, pan: [0, 0], drag: null, dragged: false };
  const NV = () => document.documentElement.classList.contains("night");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---- the camera of this telescope, kept in this browser ------------------ */
  function siteKey() {
    const sel = $("scope");
    if (sel && sel.value === "") return "";                // no observatory yet: no camera
    if (sel && sel.value !== "custom" && sel.selectedOptions[0]) return sel.selectedOptions[0].textContent;
    return "custom " + (+$("lat").value).toFixed(3) + "," + (+$("lon").value).toFixed(3);
  }
  function camAll() { try { return JSON.parse(localStorage.getItem(CAM_STORE) || "{}") || {}; } catch (e) { return {}; } }
  function camLoad() {
    const c = Object.assign({}, CAM_DEF, camAll()[siteKey()] || {});
    // an alignment kept from a known camera's earlier values follows the new ones; one set by hand or fitted stays
    for (const P of Object.values(PRESETS))
      if (P.old && c.url === P.url && P.old.some(o => [c.cx, c.cy, c.r, c.rot].every((v, i) => Math.abs(v - o[i]) < 1e-4)))
        { Object.assign(c, { cx: P.cx, cy: P.cy, r: P.r, rot: P.rot, flip: P.flip, lens: P.lens }); st.cam = c; camSave(); }
    return c;
  }
  function camSave() {
    if (!siteKey()) return;
    const all = camAll(); all[siteKey()] = st.cam;
    try { localStorage.setItem(CAM_STORE, JSON.stringify(all)); } catch (e) { /* this visit only */ }
  }

  /* ---- called by the page after each redraw --------------------------------- */
  function update(S) {
    if (S !== undefined) st.S = S;           // null: no observatory chosen yet
    const k = siteKey();
    if (k !== st.camKey) { st.camKey = k; st.cam = camLoad(); fitDrop(); camUI(); if (st.cam.on && st.cam.url) camFetch(); else camDrop(); }
    if (!st.on) return;
    if (!st.S) { blank(); return; }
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
  function blank() {                       // no observatory yet: an empty sky, and what to do
    stop();
    const cv = $("skyCv"), W = Math.max(240, Math.min($("skyWrap").clientWidth, 640)), dpr = window.devicePixelRatio || 1;
    cv.style.width = W + "px"; cv.style.height = W + "px"; cv.width = W * dpr; cv.height = W * dpr;
    const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, W);
    const c = W / 2, R = c - (W < 420 ? 22 : 28);
    g.beginPath(); g.arc(c, c, R, 0, 2 * Math.PI); g.fillStyle = NV() ? "#1a1f2b" : "#eef2f8"; g.fill();
    g.strokeStyle = NV() ? "#5a6478" : "#8896a6"; g.lineWidth = 1.5; g.stroke();
    g.font = "13px " + FF; g.fillStyle = NV() ? "#c3ccd8" : "#5b6b7d"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("Choose an observatory to see its sky", c, c);
    st.geom = null; st.dots = []; $("skyTime").textContent = ""; $("skyNote").textContent = "";
  }
  function draw() {
    const S = st.S; if (!S) return;
    const PV = st.preview;
    const cv = $("skyCv"), W = Math.max(240, Math.min($("skyWrap").clientWidth, 640)), dpr = window.devicePixelRatio || 1;
    cv.style.width = W + "px"; cv.style.height = W + "px"; cv.width = W * dpr; cv.height = W * dpr;
    const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, W);
    const c = W / 2, R0 = c - (W < 420 ? 22 : 28), night = NV();
    // zoomed: the sky R0 × zoom across, its zenith moved by the pan (canvas pixels)
    const R = R0 * st.zoom; clampPan(R);
    const ox = c + st.pan[0], oy = c + st.pan[1];
    // the image under the view: the camera's, or a frame just fitted (shown at its own time, to check the fit)
    const C = PV ? PV.C : st.cam, img = PV ? PV.img : st.img;
    const cam = PV ? true : !!(st.cam && st.cam.on && st.imgOk && st.img), pj = cam ? (PROJ[C.lens] || PROJ.equidistant) : PROJ.equidistant;
    const rz = (alt) => R * pj.f(90 - alt);
    const P = (alt, az) => { const r = rz(alt); return [ox - r * Math.sin(az * D2R), oy - r * Math.cos(az * D2R)]; };
    st.geom = { c, R, W, ox, oy, pj };
    const date = new Date(PV ? PV.t : st.t), lat = S.lat, lon = S.lon;
    const sun = sunEqu(date), sAlt = altOfRaw(sun.ra_h, sun.dec, date, lat, lon), sAz = azOfRaw(sun.ra_h, sun.dec, date, lat, lon);
    let sh = Math.max(0, Math.min(1, -sAlt / 18)); sh = sh * sh * (3 - 2 * sh);
    const DAY = night ? [70, 74, 82] : [196, 214, 238], NIGHT = [10, 17, 40], sky = mix(DAY, NIGHT, sh), dark = sh > 0.45 || night;
    const LBL = night ? "#c3ccd8" : "#3d4b5c", GRID = dark ? "rgba(205,215,235,.28)" : "rgba(30,45,70,.25)";
    const circle = (r) => { g.beginPath(); g.arc(ox, oy, r, 0, 2 * Math.PI); };
    // the sky, and the camera's image on it
    circle(R); g.fillStyle = rgb(sky); g.fill();
    if (cam) {
      const w = img.naturalWidth, h = img.naturalHeight, k = R / (C.r * w);
      g.save(); circle(R); g.clip(); g.globalAlpha = PV ? 1 : C.op;
      g.translate(ox, oy); g.rotate(C.rot * D2R); g.scale(C.flip ? -k : k, k);
      g.drawImage(img, -C.cx * w, -C.cy * h);
      g.restore();
    }
    limits(g, ox, oy, R, pj);
    // grid: horizon, 30° and 60°, the cardinal directions
    g.lineWidth = 1; g.strokeStyle = GRID; g.setLineDash([3, 4]);
    for (const a of [30, 60]) { circle(rz(a)); g.stroke(); }
    for (let az = 0; az < 360; az += 45) { const [x, y] = P(0, az); g.beginPath(); g.moveTo(ox, oy); g.lineTo(x, y); g.stroke(); }
    g.setLineDash([]);
    g.strokeStyle = night ? "#5a6478" : "#8896a6"; g.lineWidth = 1.5; circle(R); g.stroke();
    g.font = "600 12px " + FF; g.fillStyle = LBL; g.textAlign = "center"; g.textBaseline = "middle";
    for (const [lab, az] of [["N", 0], ["E", 90], ["S", 180], ["W", 270]]) {
      const r = R + (W < 420 ? 11 : 14), [x, y] = [ox - r * Math.sin(az * D2R), oy - r * Math.cos(az * D2R)]; g.fillText(lab, x, y); }
    g.font = "10px " + FF; g.fillStyle = dark ? "rgba(205,215,235,.65)" : "rgba(30,45,70,.6)";
    for (const a of [30, 60]) g.fillText(a + "°", ox + 12, oy - rz(a) + 7);
    // bright stars, to line a camera image up
    if (cam && (PV || st.cam.stars)) {
      g.textAlign = "left";
      for (const [nm, ra, de, mag] of STARS) {
        const p = precessOnly(ra / 15, de, date), a0 = altOfRaw(p.ra_h, p.dec, date, lat, lon), a = a0 + refraction(a0);   // where the camera sees it
        if (a < 2) continue;
        const [x, y] = P(a, azOfRaw(p.ra_h, p.dec, date, lat, lon)), rr = Math.max(1.6, 4.2 - mag);
        g.beginPath(); g.arc(x, y, rr + 2, 0, 2 * Math.PI); g.strokeStyle = "rgba(255,214,102,.95)"; g.lineWidth = 1.2; g.stroke();
        if (mag < 1.3) { g.fillStyle = "rgba(255,214,102,.95)"; g.fillText(nm, x + rr + 4, y); }
      }
    }
    // the targets: tracks through the night (Sun below the horizon), and where they are now (not over a fitted frame)
    tracksFor(S);
    st.dots = [];
    if (!PV) {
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
      g.textAlign = x > Math.min(ox + R * 0.55, W - 90) ? "right" : "left";
      const lx = x + (g.textAlign === "right" ? -(rr + 4) : rr + 4);
      g.lineWidth = 3; g.lineJoin = "round"; g.strokeStyle = dark ? "rgba(10,17,40,.85)" : "rgba(255,255,255,.85)"; g.strokeText(tr.name, lx, y);
      g.fillStyle = dark ? "#eef2f8" : "#15202e"; g.fillText(tr.name, lx, y);
      st.dots.push({ i, x, y, name: tr.name, alt: p.alt, az: p.az });
    }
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
    g.beginPath(); g.moveTo(ox - 5, oy); g.lineTo(ox + 5, oy); g.moveTo(ox, oy - 5); g.lineTo(ox, oy + 5); g.stroke();
    note(sAlt);
    zoomUI();
  }
  // the pointing limits on the sky: security zone (amber) and beyond the limit (red); grey where
  // the table has no measured limit. One filled band per kind, so no seams between azimuths.
  function limits(g, ox, oy, R, pj) {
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
      arr.forEach(([, zo], k) => { const az = k * 360 / N * D2R, r = R * pj.f(zo), x = ox - r * Math.sin(az), y = oy - r * Math.cos(az); k ? g.lineTo(x, y) : g.moveTo(x, y); });
      for (let k = N; k >= 0; k--) { const az = k * 360 / N * D2R, r = R * pj.f(arr[k][0]); g.lineTo(ox - r * Math.sin(az), oy - r * Math.cos(az)); }
      g.closePath(); g.fillStyle = fill; g.fill();
    };
    band(none, "rgba(136,150,166,.28)");
    band(sec, "rgba(226,161,35,.30)");
    band(past, "rgba(192,57,43,.28)");
    if (!tbl && ALTLIM.hi < 90) { g.beginPath(); g.arc(ox, oy, R * pj.f(90 - ALTLIM.hi), 0, 2 * Math.PI); g.fillStyle = "rgba(192,57,43,.28)"; g.fill(); }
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
    if (st.preview) { n.textContent = `Your frame at ${hmL(st.preview.t)} (${fmtISO(st.preview.t).slice(0, 10)}), lined up by the fit: the rings are the bright stars then.`; return; }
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
    const { x, y, best } = hit(ev), { ox, oy, R, pj } = st.geom, tip = $("skyTip"), rr = Math.hypot(x - ox, y - oy);
    let html = "";
    if (best) {
      const am = 1 / Math.sin(best.alt * D2R);
      html = `<b>${esc(best.name)}</b><br>altitude ${best.alt.toFixed(1)}° · azimuth ${azConv(best.az).toFixed(1)}°<br>airmass ${am.toFixed(2)} · ${hmL(st.t)}`;
    } else if (rr <= R) {
      const alt = 90 - pj.inv(rr / R), az = ((Math.atan2(-(x - ox), -(y - oy)) / D2R) + 360) % 360;
      const lv = classify(90 - alt, alt, lookup(azConv(az)));
      html = `altitude ${alt.toFixed(1)}° · azimuth ${azConv(az).toFixed(1)}°<br>${esc(lv.label.toLowerCase())}${lv.reason ? " · " + esc(lv.reason) : ""}`;
    }
    $("skyCv").style.cursor = camMouse() ? "move" : best ? "pointer" : st.zoom > 1 ? "grab" : "crosshair";
    if (!html) { tip.style.display = "none"; return; }
    tip.innerHTML = html; tip.style.display = "block";
    const box = $("skyCv").getBoundingClientRect(), wrap = $("skyCv").parentElement.getBoundingClientRect();
    const left = box.left - wrap.left + x + 14, top = box.top - wrap.top + y + 14;
    tip.style.left = Math.min(left, wrap.width - tip.offsetWidth - 4) + "px"; tip.style.top = top + "px";
  }
  function onClick(ev) {
    if (st.dragged) { st.dragged = false; return; }          // the end of a drag, not a click
    if (camMouse()) return;
    const { best } = hit(ev); if (best && typeof tgtUse === "function") tgtUse(best.i);
  }

  /* ---- zoom and pan; lining the camera image up with the mouse --------------------- */
  const camMouse = () => !!(st.cam && st.cam.on && st.imgOk && $("camMouse").checked);
  function clampPan(R) { const m = Math.max(0, R - 20); st.pan = st.pan.map((v) => Math.max(-m, Math.min(m, v))); if (st.zoom === 1) st.pan = [0, 0]; }
  function zoomTo(z) {
    z = Math.max(1, Math.min(8, z));
    st.pan = st.pan.map((v) => v * z / st.zoom); st.zoom = z;
    draw();
  }
  function zoomUI() {
    $("skyZ1").textContent = st.zoom === 1 ? "1×" : st.zoom.toFixed(st.zoom % 1 ? 1 : 0) + "×";
    $("skyZ1").disabled = st.zoom === 1; $("skyZout").disabled = st.zoom === 1; $("skyZin").disabled = st.zoom >= 8;
    $("skyCv").style.touchAction = camMouse() || st.zoom > 1 ? "none" : "";
  }
  function onDown(ev) {
    if (ev.button > 0 || !st.geom) return;
    const mode = camMouse() ? "cam" : st.zoom > 1 ? "pan" : null;
    if (!mode) return;
    st.drag = { mode, x: ev.clientX, y: ev.clientY, moved: false, pan: st.pan.slice(), cx: st.cam.cx, cy: st.cam.cy };
    $("skyCv").setPointerCapture(ev.pointerId);
  }
  function onDrag(ev) {
    const d = st.drag, dx = ev.clientX - d.x, dy = ev.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 3) return;
    d.moved = true; $("skyTip").style.display = "none";
    if (d.mode === "pan") { st.pan = [d.pan[0] + dx, d.pan[1] + dy]; draw(); return; }
    // the image follows the pointer: the move, taken back through the image's turn, mirror and scale
    const C = st.cam, w = st.img.naturalWidth, h = st.img.naturalHeight, k = st.geom.R / (C.r * w), a = C.rot * D2R;
    let ux = dx * Math.cos(a) + dy * Math.sin(a), uy = -dx * Math.sin(a) + dy * Math.cos(a);
    ux /= C.flip ? -k : k; uy /= k;
    C.cx = d.cx - ux / w; C.cy = d.cy - uy / h;
    camFields(); draw();
  }
  function onUp() {
    const d = st.drag; st.drag = null; if (!d) return;
    if (d.moved) { st.dragged = true; if (d.mode === "cam") camSave(); }
  }
  function onWheel(ev) {
    if (!camMouse()) return;                                  // the page scrolls as usual
    ev.preventDefault();
    const C = st.cam, s = Math.sign(ev.deltaY || ev.deltaX);
    if (ev.shiftKey) C.rot = ((C.rot - s * 0.2 + 540) % 360) - 180;
    else C.r = Math.max(0.05, Math.min(2, C.r * Math.exp(s * 0.006)));   // scrolling up: a bigger image
    camFields(); draw(); clearTimeout(st.wheelSave); st.wheelSave = setTimeout(camSave, 400);
  }

  /* ---- the all-sky camera's image ------------------------------------------- */
  function camMsg(cls, text) { const m = $("camMsg"); m.className = "cam-msg" + (cls ? " " + cls : ""); m.textContent = text; }
  function camUI() {
    const C = st.cam;
    $("camUrl").value = C.url || "";
    $("camShow").hidden = !!C.on; $("camHide").hidden = !C.on; $("camAlign").hidden = !C.on;
    $("camOp").value = C.op; $("camLens").value = PROJ[C.lens] ? C.lens : "equidistant";
    $("camFlip").checked = !!C.flip; $("camStars").checked = C.stars !== false;
    const keys = Object.keys(PRESETS).filter((k) => near(PRESETS[k]) || PRESETS[k].url === C.url);
    $("camPreset").innerHTML = '<option value="">known cameras here…</option>' + keys.map((k) => `<option value="${k}">${esc(PRESETS[k].name)}</option>`).join("");
    $("camPreset").hidden = !keys.length;
    const p = keys.find((k) => PRESETS[k].url === C.url); $("camPreset").value = p || "";
    camFields();
  }
  // the centre and the horizon radius in the image's pixels (its size is known once it has loaded once)
  function camFields() {
    const C = st.cam, w = C.w || 0, h = C.h || 0, set = (id, v) => { if (document.activeElement !== $(id)) $(id).value = v; };
    for (const id of ["camCx", "camCy", "camR"]) $(id).disabled = !w;
    set("camCx", w ? (C.cx * w).toFixed(1) : ""); set("camCy", h ? (C.cy * h).toFixed(1) : ""); set("camR", w ? (C.r * w).toFixed(1) : "");
    set("camRot", (+C.rot).toFixed(1));
    $("camVals").textContent = (w ? `image ${w}×${h} px · centre (${(C.cx * w).toFixed(1)}, ${(C.cy * h).toFixed(1)}) · horizon radius ${(C.r * w).toFixed(1)} px`
      : "the numbers appear once the image has loaded") + ` · rotation ${(+C.rot).toFixed(1)}° · ${C.flip ? "mirrored" : "not mirrored"} · ${C.lens || "equidistant"} lens`;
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
      if (st.cam.w !== img.naturalWidth || st.cam.h !== img.naturalHeight) { st.cam.w = img.naturalWidth; st.cam.h = img.naturalHeight; camSave(); camFields(); }
      const P = presetOf(url);
      camMsg("", `Camera image ${img.naturalWidth}×${img.naturalHeight}, loaded ${hmL(st.imgAt)}, kept up to date every 2 minutes.${P && P.note ? " Alignment " + P.note + "." : ""}`);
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

  /* ---- lining the image up from a frame of yours (js/camfit.js) ------------------------ */
  // the frame's time from its file name (2026-08-21 02-47-39, 20261210194500, ...), read as the site's local time;
  // else the file's own date
  function fitTimeFrom(file) {
    const m = /(20\d\d)[-_./]?(\d\d)[-_./]?(\d\d)[ _T.-]*(\d\d)[-_.:h]?(\d\d)[-_.:m]?(\d\d)/.exec(file.name);
    if (m && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31 && +m[4] < 24 && +m[5] < 60 && +m[6] < 60)
      return { v: `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`, from: "its file name" };
    return { v: fmtISO(file.lastModified || Date.now()), from: "the file's date" };
  }
  function fitMsg(cls, html) { const m = $("camFitMsg"); m.className = "cam-msg" + (cls ? " " + cls : ""); m.innerHTML = html; }
  function fitDrop() { st.preview = null; st.fit = null; if ($("camFitAct")) $("camFitAct").hidden = true; }
  function fitFile(file) {
    if (!file || !/^image\//.test(file.type || "image/")) { fitMsg("bad", "That isn't an image."); return; }
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      st.fitImg = img; st.fitName = file.name;
      const t = fitTimeFrom(file);
      $("camFitTime").value = t.v; $("camFitGo").disabled = false;
      $("camFitName").textContent = `${file.name} · ${img.naturalWidth}×${img.naturalHeight}`;
      fitMsg("", `Time taken from ${t.from}: check it against the time printed on the frame, in the site's local time (${esc(siteZone)}), and correct it if needed. Then <b>Fit</b>.`);
    };
    img.onerror = () => fitMsg("bad", "This image can't be read.");
    img.src = url;
  }
  function fitRun() {
    const img = st.fitImg; if (!img) return;
    const tMs = parseISO($("camFitTime").value), lat = +$("lat").value, lon = +$("lon").value;
    const sun = sunAlt(new Date(tMs), siteCtx(lat, lon));
    if (sun > -6) { fitMsg("bad", `At ${esc($("camFitTime").value.replace("T", " "))} (${esc(siteZone)}) the Sun was ${sun > 0 ? "up" : "only " + (-sun).toFixed(0) + "° below the horizon"}: a frame of the night sky is needed. Check the date and time.`); return; }
    // a large frame is fitted at up to 1000 px: the result is in fractions of the image, the same at any size
    const s = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s);
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(img, 0, 0, w, h);
    fitMsg("", "finding the stars and the camera…");
    $("camFitGo").disabled = true;
    setTimeout(() => {
      let r;
      try {
        const date = new Date(tMs);
        r = CamFit.run(cx.getImageData(0, 0, w, h), { stars: STARS, altaz: (ra, de) => {
          const p = precessOnly(ra / 15, de, date), a = altOfRaw(p.ra_h, p.dec, date, lat, lon);
          return [a + refraction(a), azOfRaw(p.ra_h, p.dec, date, lat, lon)]; } });
      } catch (e) { r = { ok: false, why: "error", err: e.message }; }
      $("camFitGo").disabled = false;
      fitShow(r, tMs);
    }, 30);
  }
  function fitShow(r, tMs) {
    const L = { equidistant: "equidistant", equisolid: "equal-area (equisolid)", stereographic: "stereographic" };
    if (!r.ok && r.why !== "weak") {
      fitMsg("bad", r.why === "few" ? `Only ${r.det} star-like points on this frame: a clear night, with the stars sharp, is needed.`
        : r.why === "error" ? "The fit failed: " + esc(r.err || "")
        : `No camera geometry puts the bright stars on this frame's ${r.det} star-like points. Clouds or haze may hide too many stars; or check the time `
          + `(the one printed on the frame, in the site's local time, ${esc(siteZone)}), that the frame is from a camera at this site, and that it holds the whole image and nothing else.`);
      fitDrop(); return;
    }
    st.fit = r;
    st.preview = { img: st.fitImg, t: tMs, C: { cx: r.cx, cy: r.cy, r: r.r, rot: r.rot, flip: r.flip, lens: r.lens } };
    $("camFitAct").hidden = false;
    const pct = (v) => (v * 100).toFixed(1) + "%";
    fitMsg(r.ok ? "" : "bad", `${r.ok ? "" : "<b>A weak fit, on few stars: check on the view that the rings sit on stars before using it.</b> "}`
      + `<b>${r.n} stars</b> matched (${r.altMin.toFixed(0)}° to ${r.altMax.toFixed(0)}° high), ${r.rms.toFixed(2)} px rms (${r.rmsDeg.toFixed(2)}°) on the frame${r.w < (st.fitImg.naturalWidth || r.w) ? ` fitted at ${r.w} px wide` : ""}: `
      + `zenith at ${pct(r.cx)}, ${pct(r.cy)} of the image, horizon radius ${pct(r.r)} of its width, rotation ${r.rot.toFixed(1)}°, ${r.flip ? "mirrored" : "not mirrored"}, ${L[r.lens]} lens. `
      + `The sky view shows the frame at ${hmL(tMs)} with the bright stars on it: <b>Use it</b> keeps this alignment for the camera.`
      + `<br><span class="hint">${r.names.slice(0, 12).map(esc).join(", ")}${r.names.length > 12 ? ", …" : ""} · ${(r.ms / 1000).toFixed(1)} s</span>`);
    if (!st.on) setVis("sky"); else draw();
    $("skyWrap").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function fitUse() {
    const r = st.fit; if (!r) return;
    Object.assign(st.cam, { cx: r.cx, cy: r.cy, r: r.r, rot: +r.rot.toFixed(2), flip: r.flip, lens: r.lens });
    camSave(); fitDrop(); camUI();
    fitMsg("", `Alignment kept for this camera (from ${esc(st.fitName || "your frame")}, ${r.n} stars, ${r.rmsDeg.toFixed(2)}° rms).`);
    draw();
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
    $("skyCv").addEventListener("pointerdown", onDown);
    $("skyCv").addEventListener("pointermove", (e) => { if (st.drag) onDrag(e); });
    $("skyCv").addEventListener("pointerup", onUp);
    $("skyCv").addEventListener("pointercancel", onUp);
    $("skyCv").addEventListener("wheel", onWheel, { passive: false });
    $("skyZin").addEventListener("click", () => zoomTo(st.zoom * 2));
    $("skyZout").addEventListener("click", () => zoomTo(st.zoom / 2));
    $("skyZ1").addEventListener("click", () => { st.pan = [0, 0]; zoomTo(1); });
    $("camMouse").addEventListener("change", () => { if (st.on) draw(); });
    $("camFitPick").addEventListener("click", () => $("camFitFile").click());
    $("camFitFile").addEventListener("change", (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) fitFile(f); });
    const box = $("camFit");
    box.addEventListener("dragover", (e) => { e.preventDefault(); box.classList.add("drop"); });
    box.addEventListener("dragleave", () => box.classList.remove("drop"));
    box.addEventListener("drop", (e) => { e.preventDefault(); box.classList.remove("drop"); const f = e.dataTransfer.files[0]; if (f) fitFile(f); });
    $("camFitGo").addEventListener("click", fitRun);
    $("camFitUse").addEventListener("click", fitUse);
    $("camFitNo").addEventListener("click", () => { fitDrop(); fitMsg("", "Fit discarded: the camera keeps its alignment."); draw(); });
    $("camPreset").addEventListener("change", () => {
      const P = PRESETS[$("camPreset").value]; if (!P) return;
      Object.assign(st.cam, { url: P.url, on: true, cx: P.cx, cy: P.cy, r: P.r, rot: P.rot, flip: P.flip, lens: P.lens, w: P.w, h: P.h });
      camSave(); camUI(); camMsg("", "loading the camera image…"); camFetch();
    });
    $("camShow").addEventListener("click", () => {
      const u = $("camUrl").value.trim(); if (u !== st.cam.url) { st.cam.w = 0; st.cam.h = 0; }
      st.cam.url = u; st.cam.on = !!st.cam.url; camSave(); camUI();
      if (st.cam.on) { camMsg("", "loading the camera image…"); camFetch(); }
    });
    $("camUrl").addEventListener("keydown", (e) => { if (e.key === "Enter") $("camShow").click(); });
    $("camHide").addEventListener("click", () => { st.cam.on = false; camSave(); camDrop(); camUI(); camMsg("", "Camera image hidden. Show puts it back with the same alignment."); draw(); });
    // typed in the image's pixels, kept as fractions of its size
    const px = { camCx: ["cx", "w"], camCy: ["cy", "h"], camR: ["r", "w"] };
    for (const id in px) $(id).addEventListener("input", () => {
      const v = parseFloat($(id).value), n = st.cam[px[id][1]];
      if (isFinite(v) && n) { st.cam[px[id][0]] = v / n; camFields(); draw(); } });
    $("camRot").addEventListener("input", () => { const v = parseFloat($("camRot").value); if (isFinite(v)) { st.cam.rot = v; camFields(); draw(); } });
    $("camOp").addEventListener("input", () => { st.cam.op = +$("camOp").value; draw(); });
    for (const id of ["camCx", "camCy", "camR", "camRot", "camOp"]) $(id).addEventListener("change", () => { camSave(); camFields(); });
    $("camLens").addEventListener("change", () => { st.cam.lens = $("camLens").value; camSave(); camFields(); draw(); });
    $("camFlip").addEventListener("change", () => { st.cam.flip = $("camFlip").checked; camSave(); camFields(); draw(); });
    $("camStars").addEventListener("change", () => { st.cam.stars = $("camStars").checked; camSave(); draw(); });
    $("camReset").addEventListener("click", () => {
      const P = presetOf(st.cam.url);      // a known camera: back to its measured alignment
      Object.assign(st.cam, P ? { cx: P.cx, cy: P.cy, r: P.r, rot: P.rot, flip: P.flip, lens: P.lens }
        : { cx: CAM_DEF.cx, cy: CAM_DEF.cy, r: CAM_DEF.r, rot: 0, flip: false, lens: "equidistant" });
      st.cam.op = CAM_DEF.op; camSave(); camUI(); draw(); });
    try { $("skySync").checked = localStorage.getItem(SYNC_STORE) === "1"; } catch (e) { /* none kept */ }
    let v = "plot"; try { v = localStorage.getItem(VIS_STORE) || "plot"; } catch (e) { /* none kept */ }
    if (v === "sky") setVis("sky");
  }
  window.SkyView = { update, markMs, stars: STARS, presets: PRESETS };
  init();
})();
