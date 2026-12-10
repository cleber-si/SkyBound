/* SkyBound: finding the observatory. Search by name, place or country; a world map of the
   observatories (drawn here, from Natural Earth's land outlines: no map service); your own
   location and the nearest observatory; a link to ask for one that is missing; and tonight's
   weather for the site, from Open-Meteo (free, no key; CC BY 4.0).

   index.html keeps the list (SITES), the select (#scope) and the site's time zone (siteZone);
   it calls SiteTools.update() after each redraw. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const D2R = Math.PI / 180;
  const ISSUE = "https://github.com/cleber-si/SkyBound/issues/new";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const key = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
  // this file's ?v=, for the borders loaded later (the same version as the page)
  const VER = ((document.currentScript && /[?&]v=([^&]+)/.exec(document.currentScript.src)) || [])[1] || "";
  const st = { S: null, hits: [], pick: -1, view: null, drag: null, wx: new Map(), wxKey: "", wxBusy: "" };

  /* ---- distances ------------------------------------------------------------ */
  function km(lat1, lon1, lat2, lon2) {          // great circle, on a sphere of radius 6371 km
    const a = Math.sin((lat2 - lat1) * D2R / 2) ** 2 + Math.cos(lat1 * D2R) * Math.cos(lat2 * D2R) * Math.sin((lon2 - lon1) * D2R / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
  }
  function nearest(lat, lon) {
    let best = -1, d = Infinity;
    SITES.forEach((s, i) => { const k = km(lat, lon, s[2], s[3]); if (k < d) { d = k; best = i; } });
    return { i: best, km: d };
  }
  const fmtLat = (v) => Math.abs(v).toFixed(3) + "°" + (v < 0 ? "S" : "N");
  const fmtLon = (v) => Math.abs(v).toFixed(3) + "°" + (v < 0 ? "W" : "E");
  function msg(cls, html) { const m = $("siteMsg"); m.className = "site-msg" + (cls ? " " + cls : ""); m.innerHTML = html; }

  /* ---- choosing a site -------------------------------------------------------- */
  function choose(i) {                          // a listed observatory, as if picked in the select
    const sel = $("scope");
    sel.value = String(i);
    sel.dispatchEvent(new Event("change"));      // (the map folds away: the select's change does it)
  }
  // a custom site: coordinates (and height when known); the time zone is given (your device's), or
  // else the nearest observatory's (flagged to check when it is more than 300 km away)
  function custom(lat, lon, h, zone, why) {
    $("lat").value = lat.toFixed(5); $("lon").value = lon.toFixed(5);
    if (h != null && isFinite(h)) $("alt").value = Math.round(h);
    const n = nearest(lat, lon);
    let zoneNote;
    if (zone) { siteZone = zone; zoneNote = `time zone ${esc(zone)} (${why})`; }
    else if (n.i >= 0 && n.km <= 300) { siteZone = SITES[n.i][5]; zoneNote = `time zone ${esc(siteZone)}, as ${esc(SITES[n.i][1])} (${Math.round(n.km)} km away)`; }
    else if (n.i >= 0) {                        // farther: still the nearest observatory's, but say so
      siteZone = SITES[n.i][5];
      zoneNote = `time zone ${esc(siteZone)}, taken from the nearest observatory (${esc(SITES[n.i][1])}, ${Math.round(n.km)} km away): <b>check it</b>`;
    }
    $("scope").value = "custom";
    $("lat").dispatchEvent(new Event("change"));           // the page: custom site, redrawn
    mapShow(false);
    return { n, zoneNote };
  }
  function askUrl(name, lat, lon) {
    const body = [
      "**Observatory:** " + (name || ""),
      "**Latitude** (deg, S negative): " + (lat != null ? lat.toFixed(5) : ""),
      "**Longitude** (deg, W negative): " + (lon != null ? lon.toFixed(5) : ""),
      "**Height** (m): ",
      "**Time zone** (e.g. America/Sao_Paulo): ",
      "**Source** of these numbers (web page, paper, the observatory): ",
    ].join("\n");
    return ISSUE + "?title=" + encodeURIComponent("Add an observatory: " + (name || "")) + "&body=" + encodeURIComponent(body);
  }

  /* ---- search ------------------------------------------------------------------ */
  function search(q) {
    const words = key(q).split(/[\s,;]+/).filter(Boolean);
    if (!words.length) return [];
    const out = [];
    SITES.forEach((s, i) => {
      const name = key(s[1]), all = key(s[1] + " | " + s[0] + " | " + (s[6] || ""));
      if (!words.every((w) => all.includes(w))) return;
      const score = (name.startsWith(words[0]) ? 0 : name.includes(words[0]) ? 1 : 2) + (i < 15 ? -0.5 : 0);
      out.push([score, i]);
    });
    return out.sort((a, b) => a[0] - b[0] || SITES[a[1]][1].localeCompare(SITES[b[1]][1])).slice(0, 12).map((x) => x[1]);
  }
  function showHits() {
    const q = $("siteFind").value.trim(), box = $("siteHits");
    st.hits = search(q); st.pick = st.hits.length ? 0 : -1;
    if (!q) { box.hidden = true; $("siteFind").setAttribute("aria-expanded", "false"); return; }
    box.innerHTML = st.hits.length
      ? st.hits.map((i, k) => `<button type="button" class="site-hit${k === 0 ? " on" : ""}" role="option" data-i="${i}">${esc(SITES[i][1])}
          <small>${esc(SITES[i][0])} · ${fmtLat(SITES[i][2])} ${fmtLon(SITES[i][3])} · ${SITES[i][4]} m</small></button>`).join("")
      : `<div class="site-none">No observatory matches “${esc(q)}”.<br>
          <a href="${esc(askUrl(q))}" target="_blank" rel="noopener">Ask for it to be added</a> (a GitHub issue, with its coordinates and source),
          or click its place on the map for a custom site.</div>`;
    box.hidden = false; $("siteFind").setAttribute("aria-expanded", "true");
  }
  function pickHit(k) {
    const hs = [...$("siteHits").querySelectorAll(".site-hit")];
    hs.forEach((h, j) => h.classList.toggle("on", j === k)); st.pick = k;
    if (hs[k]) hs[k].scrollIntoView({ block: "nearest" });
  }
  function takeHit(i) { $("siteHits").hidden = true; $("siteFind").value = ""; choose(i); msg("", ""); }

  /* ---- the map ------------------------------------------------------------------ */
  const WORLD = { x: -1800, y: -900, w: 3600, h: 1800 };
  function svgEl(tag, attrs) { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function buildMap() {
    const svg = $("mapSvg"); if (svg.dataset.built) return;
    svg.dataset.built = "1";
    const g = svgEl("g", { id: "mapWorld" });
    let grat = "";
    for (let lon = -150; lon <= 150; lon += 30) grat += `M${lon * 10} -900V900`;
    for (let lat = -60; lat <= 60; lat += 30) grat += `M-1800 ${-lat * 10}H1800`;
    g.appendChild(svgEl("path", { class: "grat", d: grat }));
    g.appendChild(svgEl("path", { class: "land", d: window.SB_LAND || "" }));
    g.appendChild(svgEl("path", { id: "mapB1", class: "bord1", d: "" }));
    g.appendChild(svgEl("path", { id: "mapB0", class: "bord0", d: "" }));
    borders();
    const dots = svgEl("g", { id: "mapDots" });
    SITES.forEach((s, i) => { const c = svgEl("circle", { class: "obs" + (i < 15 ? " ours" : ""), cx: s[3] * 10, cy: -s[2] * 10, r: 6, "data-i": i }); dots.appendChild(c); });
    g.appendChild(dots);
    g.appendChild(svgEl("path", { id: "mapHere", class: "here", d: "" }));
    svg.appendChild(g);
    st.view = Object.assign({}, WORLD);
    setView();
  }
  // country and state borders (js/borders.js, ~120 kB): loaded the first time the map opens
  function borders() {
    const put = () => { const B = window.SB_BORDERS; if (!B) return; $("mapB0").setAttribute("d", B.countries); $("mapB1").setAttribute("d", B.states); };
    if (window.SB_BORDERS) { put(); return; }
    const sc = document.createElement("script");
    sc.src = "js/borders.js" + (VER ? "?v=" + VER : ""); sc.onload = put;
    sc.onerror = () => { /* the map works without them */ };
    document.head.appendChild(sc);
  }
  function mapShow(open) {
    $("siteMap").hidden = !open; $("siteMapBtn").setAttribute("aria-expanded", String(open));
    $("siteMapBtn").classList.toggle("on", open);
    if (open) { buildMap(); drawMap(); }
  }
  function setView() {
    const v = st.view, svg = $("mapSvg");
    // never wider than the world, never off its edges
    v.w = Math.min(WORLD.w, Math.max(40, v.w)); v.h = v.w / 2;
    v.x = Math.min(WORLD.x + WORLD.w - v.w, Math.max(WORLD.x, v.x)); v.y = Math.min(WORLD.y + WORLD.h - v.h, Math.max(WORLD.y, v.y));
    svg.setAttribute("viewBox", `${v.x} ${v.y} ${v.w} ${v.h}`);
    svg.classList.toggle("near", v.w < 1500);              // zoomed in: the states' borders too
    drawMap();
  }
  function drawMap() {
    const svg = $("mapSvg"); if (!svg.dataset.built || $("siteMap").hidden) return;
    const px = st.view.w / Math.max(1, svg.clientWidth);         // map units per screen pixel
    const cur = $("scope").value;
    svg.querySelectorAll("#mapDots .obs").forEach((c) => {
      const sel = c.dataset.i === cur; c.classList.toggle("sel", sel); c.setAttribute("r", (sel ? 6 : 3.6) * px);
      if (sel) c.parentNode.appendChild(c);
    });
    const lat = parseFloat($("lat").value), lon = parseFloat($("lon").value), r = 7 * px;
    $("mapHere").setAttribute("d", cur === "custom" && isFinite(lat) && isFinite(lon)
      ? `M${lon * 10 - r} ${-lat * 10}h${2 * r}M${lon * 10} ${-lat * 10 - r}v${2 * r}` : "");
  }
  function toMap(ev) {
    const svg = $("mapSvg"), b = svg.getBoundingClientRect(), v = st.view;
    return [v.x + (ev.clientX - b.left) / b.width * v.w, v.y + (ev.clientY - b.top) / b.height * v.h];
  }
  function zoomAt(f, mx, my) {
    const v = st.view; if (mx == null) { mx = v.x + v.w / 2; my = v.y + v.h / 2; }
    const nw = Math.min(WORLD.w, Math.max(40, v.w * f));
    v.x = mx - (mx - v.x) * nw / v.w; v.y = my - (my - v.y) * nw / v.w; v.w = nw;
    setView();
  }
  function tipAt(ev, html) {
    const t = $("mapTip"), b = $("mapSvg").parentElement.getBoundingClientRect();
    if (!html) { t.style.display = "none"; return; }
    t.innerHTML = html; t.style.display = "block";
    t.style.left = Math.min(ev.clientX - b.left + 12, b.width - t.offsetWidth - 4) + "px"; t.style.top = (ev.clientY - b.top + 12) + "px";
  }
  function popAt(ev, lat, lon) {
    const p = $("mapPop"), b = $("mapSvg").parentElement.getBoundingClientRect();
    p.innerHTML = `<span><b>${fmtLat(lat)} ${fmtLon(lon)}</b></span>
      <button type="button" class="btn-primary btn-sm" id="mapUse">Use as a custom site</button>
      <button type="button" class="btn-ghost btn-sm" id="mapNo" aria-label="close">×</button>`;
    p.hidden = false;
    p.style.left = Math.max(4, Math.min(ev.clientX - b.left - 60, b.width - p.offsetWidth - 4)) + "px";
    p.style.top = Math.min(ev.clientY - b.top + 10, b.height - p.offsetHeight - 4) + "px";
    $("mapNo").onclick = () => { p.hidden = true; };
    $("mapUse").onclick = () => {
      p.hidden = true;
      const r = custom(lat, lon, null, null), head = `Custom site at ${fmtLat(lat)} ${fmtLon(lon)}; ${r.zoneNote}.`;
      msg("", `${head} Height: asking for the terrain's…`);
      fillHeight(lat, lon, (h, e) => msg("", h != null
        ? `${head} Height ${h} m, the terrain there from ${DEM_CREDIT}: check it under <i>Site coordinates</i>.`
        : `${head} The terrain's height couldn't be fetched (${esc(e.message || "no network")}): <b>check the height</b> (kept: ${esc($("alt").value)} m) under <i>Site coordinates</i>.`));
    };
  }

  /* ---- your location ---------------------------------------------------------------- */
  function locate() {
    if (!navigator.geolocation) { msg("bad", "This browser can't give its location."); return; }
    msg("", "asking the browser for this device's location…");
    navigator.geolocation.getCurrentPosition((pos) => {
      const c = pos.coords, zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const r = custom(c.latitude, c.longitude, c.altitude, zone, "this device's");
      const n = r.n, near = n.i >= 0 ? SITES[n.i] : null;
      const show = (height) => {
        msg("", `Your location: ${fmtLat(c.latitude)} ${fmtLon(c.longitude)}${c.accuracy ? ` (±${Math.round(c.accuracy)} m)` : ""}, ${height}; ${r.zoneNote}.
          ${near ? `Nearest observatory: <b>${esc(near[1])}</b>, ${n.km < 10 ? n.km.toFixed(1) : Math.round(n.km)} km away.
          <button type="button" class="btn-ghost btn-sm" id="siteUseNear">use it</button>` : ""}`);
        const b = $("siteUseNear"); if (b) b.onclick = () => { choose(n.i); msg("", `${esc(near[1])} chosen.`); };
      };
      if (c.altitude != null) { show(`height ${Math.round(c.altitude)} m (from the device)`); return; }
      // most devices give no height: the terrain's, from a digital elevation model
      show("height: asking for the terrain's…");
      fillHeight(c.latitude, c.longitude, (h, e) => show(h != null
        ? `height ${h} m, the terrain there from ${DEM_CREDIT}`
        : `height not given by the device and the terrain's couldn't be fetched (${esc(e.message || "no network")}); kept: ${esc($("alt").value)} m`));
    }, (e) => {
      msg("bad", e.code === 1 ? "The location wasn't shared (the browser asked, and it was refused or blocked for this page)."
        : e.code === 3 ? "The device took too long to give its location. Try again." : "The device's location isn't available right now.");
    }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
  }

  /* ---- the weather (Open-Meteo), noon to noon like the plot ----------------------------- */
  const WX_VARS = ["cloud_cover", "cloud_cover_low", "cloud_cover_mid", "cloud_cover_high", "precipitation_probability", "relative_humidity_2m", "wind_speed_10m", "temperature_2m"];
  const WX_OPEN = "skybound.wxopen.v1", WX_LAYERS = "skybound.wxlayers.v1";
  // the clouds by height (low, mid, high): folded under "clouds" unless opened (kept in this browser)
  const layersOn = () => { try { return localStorage.getItem(WX_LAYERS) === "1"; } catch (e) { return false; } };
  function layersSet(on) {
    try { localStorage.setItem(WX_LAYERS, on ? "1" : "0"); } catch (e) { /* this visit only */ }
    const s = $("wxStrip"), b = $("wxLayers"); if (s) s.classList.toggle("layers", on);
    if (b) { b.textContent = on ? "▾" : "▸"; b.setAttribute("aria-expanded", String(on)); }
  }
  const ymd = (ms) => new Date(ms).toISOString().slice(0, 10);
  const wxKey = (S) => `${(+S.lat).toFixed(3)},${(+S.lon).toFixed(3)},${ymd(S.cw.base)},${ymd(S.cw.end)}`;
  // colour scales: [value, [r, g, b]] stops, interpolated. Dark blue is what an observer wants.
  const SCALE = {
    cloud: [[0, [22, 58, 112]], [30, [58, 98, 160]], [60, [140, 165, 200]], [85, [222, 228, 236]], [100, [250, 250, 250]]],
    rain: [[0, [22, 58, 112]], [20, [70, 112, 168]], [50, [150, 190, 120]], [80, [235, 175, 60]], [100, [205, 70, 60]]],
    hum: [[0, [22, 58, 112]], [50, [40, 80, 140]], [75, [120, 150, 195]], [90, [220, 226, 236]], [100, [250, 250, 250]]],
    wind: [[0, [22, 58, 112]], [15, [50, 92, 150]], [30, [130, 160, 200]], [45, [235, 180, 80]], [60, [205, 70, 60]]],
    temp: [[-10, [120, 160, 220]], [0, [185, 210, 240]], [10, [236, 240, 245]], [20, [248, 220, 170]], [30, [240, 160, 100]], [40, [210, 90, 70]]],
  };
  function colour(sc, v) {
    const S = SCALE[sc]; if (v == null) return null;
    if (v <= S[0][0]) return S[0][1];
    for (let k = 1; k < S.length; k++) if (v <= S[k][0]) {
      const [a, ca] = S[k - 1], [b, cb] = S[k], t = (v - a) / (b - a);
      return ca.map((x, i) => Math.round(x + (cb[i] - x) * t));
    }
    return S[S.length - 1][1];
  }
  const css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
  const light = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] < 140;    // white numbers on it
  const gradient = (sc) => `linear-gradient(90deg,${SCALE[sc].map(([, c], k, A) => `${css(c)} ${Math.round(k / (A.length - 1) * 100)}%`).join(",")})`;
  function wxUpdate() {
    const S = st.S, body = $("wxBody");
    if (!S) { body.innerHTML = "Choose an observatory first."; st.wxKey = ""; wxSide(null); return; }
    const lat = +S.lat, lon = +S.lon, start = ymd(S.cw.base), end = ymd(S.cw.end), k = wxKey(S);
    const today = Date.now();
    if (S.cw.end < today - 92 * 86400000 || S.cw.base > today + 15 * 86400000) {
      body.innerHTML = "Open-Meteo's forecasts reach 16 days ahead (and 92 days back): no weather for this night."; st.wxKey = k; wxSide(null); return;
    }
    const hit = st.wx.get(k);
    if (hit && today - hit.at < 30 * 60000) { wxShow(hit, S); return; }
    if (st.wxBusy === k) return;
    st.wxBusy = k;
    if (!hit) { body.innerHTML = "asking Open-Meteo…"; wxSide(null); }
    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat.toFixed(4) + "&longitude=" + lon.toFixed(4)
      + "&hourly=" + WX_VARS.join(",") + "&timeformat=unixtime&timezone=GMT&start_date=" + start + "&end_date=" + end;
    fetch(url).then((r) => r.json().then((js) => ({ ok: r.ok, js }))).then(({ ok, js }) => {
      st.wxBusy = "";
      if (!ok || js.error) throw new Error(js.reason || "no answer");
      const rec = { at: Date.now(), js };
      st.wx.set(k, rec);
      if (st.S && wxKey(st.S) === k) wxShow(rec, st.S);
    }).catch((e) => {
      st.wxBusy = "";
      if (hit) { wxShow(hit, S); return; }                     // an older forecast is still worth showing
      body.innerHTML = "Open-Meteo didn't answer (" + esc(e.message || "no network") + "). The rest of the page works without it.";
      wxSide(null);
    });
  }
  // the hours of the night window (noon to noon), with every value; and the sky's darkness every 10 minutes
  function wxHours(rec, S) {
    const h = rec.js.hourly || {}, t = h.time || [], out = [];
    const v = (name, k) => { const a = h[name]; return a && a[k] != null ? a[k] : null; };
    t.forEach((s, k) => {
      const ms = s * 1000;
      if (ms + 3600000 <= S.cw.base || ms >= S.cw.end) return;
      const o = { ms }; WX_VARS.forEach((n) => { o[n] = v(n, k); }); out.push(o);
    });
    return out;
  }
  function wxShow(rec, S) {
    st.wxKey = wxKey(S) + "|" + rec.at;
    const hrs = wxHours(rec, S);
    wxSide(hrs.length ? hrs : null, S);
    if (!$("wxBox").open) return;
    if (!hrs.length) { $("wxBody").innerHTML = "No hourly forecast for this night."; st.stripKey = ""; return; }
    // the strip is rebuilt only for a new forecast, night or width; the page's time just moves its line
    const sk = st.wxKey + "|" + $("wxBody").clientWidth;
    if (sk === st.stripKey && $("wxStrip")) { wxNow(S); return; }
    st.stripKey = sk;
    const span = S.cw.end - S.cw.base, pct = (ms) => Math.max(0, Math.min(100, (ms - S.cw.base) / span * 100));
    const cellW = ($("wxBody").clientWidth - 84) / (span / 3600000), nums = cellW >= 24;
    const row = (lab, name, sc, fmt, sub) => `<div class="wx-row${sub ? " wx-layer" : ""}"><span class="wx-lab${sub ? " sub" : ""}">${lab}</span><div class="wx-bar">`
      + hrs.map((o) => {
        const x = o[name], c = colour(sc, x), l = pct(o.ms), w = pct(o.ms + 3600000) - l;
        if (w <= 0) return "";
        return `<i style="left:${l.toFixed(3)}%;width:${w.toFixed(3)}%;${c ? "background:" + css(c) : ""}"${c && light(c) ? ' class="lt"' : ""}>${fmt && nums && x != null ? fmt(x) : ""}</i>`;
      }).join("") + "</div></div>";
    // the sky: day, the twilights, night (as the plot shades them)
    const sc = siteCtx(+S.lat, +S.lon), stops = [];
    const tone = (a) => a > 0 ? "#cfe3f7" : a > -6 ? "#8fb0d6" : a > -12 ? "#4f72a3" : a > -18 ? "#27406b" : "#0f1d38";
    let prev = null;
    for (let ms = S.cw.base; ms <= S.cw.end; ms += 600000) {
      const c = tone(sunAlt(new Date(ms), sc)), p = pct(ms).toFixed(2);
      if (c !== prev) { if (prev) stops.push(`${prev} ${p}%`); stops.push(`${c} ${p}%`); prev = c; }
    }
    stops.push(`${prev} 100%`);
    // hour labels every 3 hours of local time
    let ax = "";
    for (let ms = S.cw.base; ms <= S.cw.end; ms += 3600000) {
      const hh = lp(ms).getUTCHours(); if (hh % 3) continue;
      const x = pct(ms), tr = x < 3 ? "none" : x > 97 ? "translateX(-100%)" : "translateX(-50%)";   // the ends inside the strip
      ax += `<span style="left:${x.toFixed(2)}%;transform:${tr}">${String(hh).padStart(2, "0")}h</span>`;
    }
    const lat = rec.js.latitude, lon = rec.js.longitude, el = rec.js.elevation;
    const key = (lab, sc, a, b) => `<span>${lab} <span>${a}</span><b style="background:${gradient(sc)}"></b><span>${b}</span></span>`;
    $("wxBody").innerHTML = `<div class="wx-strip${layersOn() ? " layers" : ""}" id="wxStrip">
      <div class="wx-axis">${ax}</div>
      <div class="wx-row"><span class="wx-lab">sky</span><div class="wx-bar" style="background:linear-gradient(90deg,${stops.join(",")})"></div></div>
      ${row(`<button type="button" class="wx-tog" id="wxLayers" aria-expanded="${layersOn()}" title="the clouds by height: low, mid, high">${layersOn() ? "▾" : "▸"}</button>clouds`, "cloud_cover", "cloud")}
      ${row("low", "cloud_cover_low", "cloud", null, true)}
      ${row("mid", "cloud_cover_mid", "cloud", null, true)}
      ${row("high", "cloud_cover_high", "cloud", null, true)}
      ${row("rain chance", "precipitation_probability", "rain")}
      ${row("humidity", "relative_humidity_2m", "hum")}
      ${row("wind", "wind_speed_10m", "wind", (x) => Math.round(x))}
      ${row("temperature", "temperature_2m", "temp", (x) => Math.round(x) + "°")}
      <div class="wx-now" id="wxNow"></div><div class="wx-col" id="wxCol"></div><div class="wx-tip" id="wxTip"></div></div>
      <div class="wx-key">${key("clouds", "cloud", "clear", "overcast")}${key("rain", "rain", "0", "100%")}${key("humidity", "hum", "dry", "100%")}
        ${key("wind", "wind", "calm", "60 km/h")}<span>sky: day, twilights, night</span><span>the gold line: the page's time</span></div>
      <div class="wx-note">Hover an hour for its numbers. Wind in km/h at 10 m, temperature in °C; clouds: low below 3 km, mid 3–8 km, high above.
      A model forecast for the grid point ${fmtLat(lat)} ${fmtLon(lon)}${el != null ? `, ${Math.round(el)} m` : ""}: a mountain site can be above the low clouds the model puts there.
      Fetched ${hmL(rec.at)}. Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a> (CC BY 4.0).</div>`;
    st.wxHrs = hrs;
    wxNow(S);
  }
  function wxNow(S) {                       // the gold line: the page's date and time
    const n = $("wxNow"); if (!n) return;
    const f = (S.refMs - S.cw.base) / (S.cw.end - S.cw.base);
    n.hidden = !(f >= 0 && f <= 1);
    n.style.left = `calc(84px + (100% - 84px) * ${Math.max(0, Math.min(1, f)).toFixed(4)})`;
  }
  function wxHover(ev) {
    const strip = $("wxStrip"), S = st.S; if (!strip || !S || !st.wxHrs) return;
    const r = strip.getBoundingClientRect(), x0 = 84, w = r.width - x0, fx = (ev.clientX - r.left - x0) / w;
    const tip = $("wxTip"), col = $("wxCol");
    if (fx < 0 || fx > 1) { tip.style.display = "none"; col.style.display = "none"; return; }
    const ms = S.cw.base + fx * (S.cw.end - S.cw.base), o = st.wxHrs.find((q) => ms >= q.ms && ms < q.ms + 3600000);
    if (!o) { tip.style.display = "none"; col.style.display = "none"; return; }
    const f = (v, u) => v == null ? "—" : Math.round(v) + u;
    tip.innerHTML = `<b>${hmL(o.ms)}–${hmL(o.ms + 3600000)}</b><br>clouds ${f(o.cloud_cover, "%")} (low ${f(o.cloud_cover_low, "")}, mid ${f(o.cloud_cover_mid, "")}, high ${f(o.cloud_cover_high, "")})<br>
      rain chance ${f(o.precipitation_probability, "%")} · humidity ${f(o.relative_humidity_2m, "%")}<br>wind ${f(o.wind_speed_10m, " km/h")} · ${f(o.temperature_2m, " °C")}`;
    const span = S.cw.end - S.cw.base, l = Math.max(0, (o.ms - S.cw.base) / span), rr = Math.min(1, (o.ms + 3600000 - S.cw.base) / span);
    col.style.display = "block"; col.style.left = (x0 + l * w) + "px"; col.style.width = ((rr - l) * w) + "px";
    tip.style.display = "block";
    const lx = ev.clientX - r.left + 14;
    tip.style.left = Math.max(0, Math.min(lx, r.width - tip.offsetWidth)) + "px"; tip.style.top = (ev.clientY - r.top + 16) + "px";
  }
  // one line in the sidebar: the forecast for the hour of the page's date and time
  function wxSide(hrs, S) {
    const box = $("wxSide");
    const o = hrs && S && hrs.find((q) => S.refMs >= q.ms && S.refMs < q.ms + 3600000);
    if (!o || o.cloud_cover == null) { box.hidden = true; box.innerHTML = ""; return; }
    const f = (v, u) => v == null ? "—" : Math.round(v) + u;
    box.hidden = false;
    box.innerHTML = `<i class="wx-chip" style="background:${css(colour("cloud", o.cloud_cover))}" title="cloud cover: dark blue is clear, white is overcast"></i>
      <span><b>Clouds ${f(o.cloud_cover, "%")}</b> · rain ${f(o.precipitation_probability, "%")} · humidity ${f(o.relative_humidity_2m, "%")} ·
      wind ${f(o.wind_speed_10m, " km/h")} · ${f(o.temperature_2m, " °C")} <span class="hint">(forecast, ${hmL(o.ms)}–${hmL(o.ms + 3600000)})</span></span>`;
  }

  /* ---- the height of a place: Copernicus DEM (GLO-90) through Open-Meteo's elevation API ---- */
  function elevation(lat, lon) {
    const url = "https://api.open-meteo.com/v1/elevation?latitude=" + lat.toFixed(5) + "&longitude=" + lon.toFixed(5);
    return fetch(url).then((r) => r.json().then((js) => ({ ok: r.ok, js }))).then(({ ok, js }) => {
      const h = ok && js && Array.isArray(js.elevation) ? js.elevation[0] : null;
      if (h == null || !isFinite(h)) throw new Error((js && js.reason) || "no answer");
      return h;
    });
  }
  const DEM_CREDIT = `<a href="https://open-meteo.com/en/docs/elevation-api" target="_blank" rel="noopener">Open-Meteo</a>'s terrain model
    (Copernicus DEM GLO-90, © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA; all rights reserved)`;
  // a custom site without a height: ask for the terrain's, then redraw with it
  function fillHeight(lat, lon, done) {
    elevation(lat, lon).then((h) => {
      if (Math.abs(+$("lat").value - lat) > 1e-6 || Math.abs(+$("lon").value - lon) > 1e-6) return;   // moved on meanwhile
      $("alt").value = Math.round(h);
      $("alt").dispatchEvent(new Event("change"));
      done(Math.round(h), null);
    }).catch((e) => done(null, e));
  }

  /* ---- called by the page after each redraw -------------------------------------- */
  function update(S) {
    st.S = S;
    drawMap();
    wxUpdate();
  }
  window.addEventListener("resize", () => { if (st.S && $("wxBox").open) { const h = st.wx.get(wxKey(st.S)); if (h) wxShow(h, st.S); } });   // (a new width: rebuilt)

  /* ---- wiring ------------------------------------------------------------------------ */
  function init() {
    const f = $("siteFind");
    f.placeholder = `find an observatory (${SITES.length}): name, place, country`;
    f.addEventListener("input", showHits);
    f.addEventListener("keydown", (e) => {
      if ($("siteHits").hidden) return;
      if (e.key === "ArrowDown") { e.preventDefault(); pickHit(Math.min(st.hits.length - 1, st.pick + 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); pickHit(Math.max(0, st.pick - 1)); }
      else if (e.key === "Enter") { e.preventDefault(); if (st.pick >= 0) takeHit(st.hits[st.pick]); }
      else if (e.key === "Escape") { $("siteHits").hidden = true; }
    });
    $("siteHits").addEventListener("mousedown", (e) => { const b = e.target.closest(".site-hit"); if (b) { e.preventDefault(); takeHit(+b.dataset.i); } });
    f.addEventListener("blur", () => setTimeout(() => { $("siteHits").hidden = true; f.setAttribute("aria-expanded", "false"); }, 150));
    $("siteLoc").addEventListener("click", locate);
    $("siteMapBtn").addEventListener("click", () => mapShow($("siteMap").hidden));
    // the map is open while no observatory is chosen, and folds away once one is (the Map button opens it again)
    $("scope").addEventListener("change", () => { if ($("scope").value !== "custom") mapShow(false); });
    if ($("scope").value === "") mapShow(true);
    $("mapAsk").href = askUrl("", null, null);
    $("mapIn").addEventListener("click", () => zoomAt(1 / 1.6));
    $("mapOut").addEventListener("click", () => zoomAt(1.6));
    $("mapHome").addEventListener("click", () => { st.view = Object.assign({}, WORLD); setView(); });
    const svg = $("mapSvg");
    svg.addEventListener("wheel", (e) => { e.preventDefault(); const [mx, my] = toMap(e); zoomAt(e.deltaY > 0 ? 1.25 : 0.8, mx, my); }, { passive: false });
    svg.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      // the dot under the pointer now: once the map holds the pointer, the release is the map's
      st.drag = { x: e.clientX, y: e.clientY, v: Object.assign({}, st.view), moved: false, dot: e.target.closest && e.target.closest(".obs") };
      svg.setPointerCapture(e.pointerId); });
    svg.addEventListener("pointermove", (e) => {
      if (st.drag) {
        const dx = e.clientX - st.drag.x, dy = e.clientY - st.drag.y;
        if (Math.hypot(dx, dy) > 4) { st.drag.moved = true; svg.classList.add("dragging"); }
        if (st.drag.moved) {
          const b = svg.getBoundingClientRect();
          st.view.x = st.drag.v.x - dx / b.width * st.view.w; st.view.y = st.drag.v.y - dy / b.height * st.view.h; setView();
        }
        return;
      }
      const d = e.target.closest && e.target.closest(".obs");
      if (d) { const s = SITES[+d.dataset.i]; tipAt(e, `<b>${esc(s[1])}</b><br>${esc(s[0])} · ${fmtLat(s[2])} ${fmtLon(s[3])} · ${s[4]} m`); }
      else { const [mx, my] = toMap(e); tipAt(e, `${fmtLat(-my / 10)} ${fmtLon(mx / 10)}`); }
    });
    svg.addEventListener("pointerleave", () => tipAt(null, ""));
    svg.addEventListener("pointerup", (e) => {
      const d = st.drag; st.drag = null; svg.classList.remove("dragging");
      if (!d || d.moved) return;
      const dot = d.dot;
      if (dot) { $("mapPop").hidden = true; choose(+dot.dataset.i); msg("", `${esc(SITES[+dot.dataset.i][1])} chosen.`); return; }
      const [mx, my] = toMap(e);
      popAt(e, -my / 10, mx / 10);
    });
    try { if (localStorage.getItem(WX_OPEN) === "0") $("wxBox").open = false; } catch (e) { /* none kept */ }
    $("wxBox").addEventListener("toggle", () => {
      try { localStorage.setItem(WX_OPEN, $("wxBox").open ? "1" : "0"); } catch (e) { /* this visit only */ }
      if ($("wxBox").open) { st.stripKey = ""; wxUpdate(); } });
    $("wxBody").addEventListener("mousemove", wxHover);
    $("wxBody").addEventListener("click", (e) => { if (e.target.closest("#wxLayers")) layersSet(!layersOn()); });
    $("wxBody").addEventListener("mouseleave", () => { const t = $("wxTip"), c = $("wxCol"); if (t) t.style.display = "none"; if (c) c.style.display = "none"; });
    window.addEventListener("resize", drawMap);
  }
  window.SiteTools = { update, nearest, km, search };
  init();
})();
