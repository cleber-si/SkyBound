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
    sel.dispatchEvent(new Event("change"));
    drawMap();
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
    const dots = svgEl("g", { id: "mapDots" });
    SITES.forEach((s, i) => { const c = svgEl("circle", { class: "obs" + (i < 15 ? " ours" : ""), cx: s[3] * 10, cy: -s[2] * 10, r: 6, "data-i": i }); dots.appendChild(c); });
    g.appendChild(dots);
    g.appendChild(svgEl("path", { id: "mapHere", class: "here", d: "" }));
    svg.appendChild(g);
    st.view = Object.assign({}, WORLD);
    setView();
  }
  function setView() {
    const v = st.view, svg = $("mapSvg");
    // never wider than the world, never off its edges
    v.w = Math.min(WORLD.w, Math.max(40, v.w)); v.h = v.w / 2;
    v.x = Math.min(WORLD.x + WORLD.w - v.w, Math.max(WORLD.x, v.x)); v.y = Math.min(WORLD.y + WORLD.h - v.h, Math.max(WORLD.y, v.y));
    svg.setAttribute("viewBox", `${v.x} ${v.y} ${v.w} ${v.h}`);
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
      const r = custom(lat, lon, null, null);
      msg("", `Custom site at ${fmtLat(lat)} ${fmtLon(lon)}; ${r.zoneNote}. <b>Check the height</b> (kept: ${esc($("alt").value)} m) under <i>Site coordinates</i>.`);
      drawMap();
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
      msg("", `Your location: ${fmtLat(c.latitude)} ${fmtLon(c.longitude)}${c.accuracy ? ` (±${Math.round(c.accuracy)} m)` : ""},
        ${c.altitude != null ? `height ${Math.round(c.altitude)} m` : "height not given by the device (kept: " + esc($("alt").value) + " m)"}; ${r.zoneNote}.
        ${near ? `Nearest observatory: <b>${esc(near[1])}</b>, ${n.km < 10 ? n.km.toFixed(1) : Math.round(n.km)} km away.
        <button type="button" class="btn-ghost btn-sm" id="siteUseNear">use it</button>` : ""}`);
      const b = $("siteUseNear"); if (b) b.onclick = () => { choose(n.i); msg("", `${esc(near[1])} chosen.`); };
      drawMap();
    }, (e) => {
      msg("bad", e.code === 1 ? "The location wasn't shared (the browser asked, and it was refused or blocked for this page)."
        : e.code === 3 ? "The device took too long to give its location. Try again." : "The device's location isn't available right now.");
    }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
  }

  /* ---- tonight's weather (Open-Meteo) --------------------------------------------- */
  const WX_VARS = ["cloud_cover", "cloud_cover_low", "cloud_cover_mid", "cloud_cover_high", "precipitation_probability", "relative_humidity_2m", "wind_speed_10m", "temperature_2m"];
  const ymd = (ms) => new Date(ms).toISOString().slice(0, 10);
  function wxUpdate() {
    const S = st.S, body = $("wxBody");
    if (!S || !$("wxBox").open) return;
    const lat = +S.lat, lon = +S.lon, start = ymd(S.cw.base), end = ymd(S.cw.end);
    const k = `${lat.toFixed(3)},${lon.toFixed(3)},${start},${end}`;
    const today = Date.now();
    if (S.cw.end < today - 92 * 86400000 || S.cw.base > today + 15 * 86400000) {
      body.innerHTML = "Open-Meteo's forecasts reach 16 days ahead (and 92 days back): no weather for this night."; st.wxKey = k; return;
    }
    const hit = st.wx.get(k);
    if (hit && today - hit.at < 30 * 60000) { if (st.wxKey !== k + "|" + hit.at) wxShow(hit, S); return; }
    if (st.wxBusy === k) return;
    st.wxBusy = k;
    body.innerHTML = "asking Open-Meteo…";
    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat.toFixed(4) + "&longitude=" + lon.toFixed(4)
      + "&hourly=" + WX_VARS.join(",") + "&timeformat=unixtime&timezone=GMT&start_date=" + start + "&end_date=" + end;
    fetch(url).then((r) => r.json().then((js) => ({ ok: r.ok, js }))).then(({ ok, js }) => {
      st.wxBusy = "";
      if (!ok || js.error) throw new Error(js.reason || "no answer");
      const rec = { at: Date.now(), js };
      st.wx.set(k, rec);
      if (st.S && `${(+st.S.lat).toFixed(3)},${(+st.S.lon).toFixed(3)},${ymd(st.S.cw.base)},${ymd(st.S.cw.end)}` === k) wxShow(rec, st.S);
    }).catch((e) => {
      st.wxBusy = "";
      body.innerHTML = "Open-Meteo didn't answer (" + esc(e.message || "no network") + "). The rest of the page works without it.";
    });
  }
  function wxShow(rec, S) {
    const h = rec.js.hourly || {}, t = h.time || [], sc = siteCtx(+S.lat, +S.lon);
    st.wxKey = `${(+S.lat).toFixed(3)},${(+S.lon).toFixed(3)},${ymd(S.cw.base)},${ymd(S.cw.end)}|${rec.at}`;
    // the night's hours: from the hour before sunset to the hour after sunrise
    const cols = [];
    t.forEach((s, k) => {
      const ms = s * 1000;
      if (ms < S.cw.base || ms > S.cw.end) return;
      if (sunAlt(new Date(ms), sc) < 0 || sunAlt(new Date(ms - 3600000), sc) < 0 || sunAlt(new Date(ms + 3600000), sc) < 0) cols.push(k);
    });
    if (!cols.length) { $("wxBody").innerHTML = "No hourly forecast for this night."; return; }
    const v = (name, k) => { const a = h[name]; return a && a[k] != null ? a[k] : null; };
    const now = Date.now();
    const cloud = (x) => x == null ? "" : `background:rgba(91,107,125,${(0.08 + 0.62 * x / 100).toFixed(2)});color:${x > 60 ? "#fff" : "inherit"}`;
    const row = (lab, name, unit, style) => `<tr><th>${lab}</th>` + cols.map((k) => {
      const x = v(name, k), on = Math.abs(t[k] * 1000 - now) < 1800000;
      return `<td class="${on ? "now" : ""}" style="${style ? style(x) : ""}">${x == null ? "—" : Math.round(x) + unit}</td>`; }).join("") + "</tr>";
    const lat = rec.js.latitude, lon = rec.js.longitude, el = rec.js.elevation;
    $("wxBody").innerHTML = `<div class="wx-scroll"><table class="wx-tab">
      <thead><tr><th>local time</th>${cols.map((k) => `<td>${hmL(t[k] * 1000)}</td>`).join("")}</tr></thead><tbody>
      ${row("clouds", "cloud_cover", "%", cloud)}
      ${row("· low", "cloud_cover_low", "%", cloud)}
      ${row("· mid", "cloud_cover_mid", "%", cloud)}
      ${row("· high", "cloud_cover_high", "%", cloud)}
      ${row("rain chance", "precipitation_probability", "%")}
      ${row("humidity", "relative_humidity_2m", "%")}
      ${row("wind", "wind_speed_10m", "")}
      ${row("temperature", "temperature_2m", "°")}
      </tbody></table></div>
      <div class="wx-note">Wind in km/h, temperature in °C; clouds: low below 3 km, mid 3–8 km, high above. A model forecast for the grid point
      ${fmtLat(lat)} ${fmtLon(lon)}${el != null ? `, ${Math.round(el)} m` : ""}: a mountain site can be above the low clouds the model puts there.
      Fetched ${hmL(rec.at)}. Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a> (CC BY 4.0).</div>`;
  }

  /* ---- called by the page after each redraw -------------------------------------- */
  function update(S) {
    st.S = S;
    drawMap();
    wxUpdate();
  }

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
    $("siteMapBtn").addEventListener("click", () => {
      const open = $("siteMap").hidden;
      $("siteMap").hidden = !open; $("siteMapBtn").setAttribute("aria-expanded", String(open));
      $("siteMapBtn").classList.toggle("on", open);
      if (open) { buildMap(); drawMap(); }
    });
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
    $("wxBox").addEventListener("toggle", () => { if ($("wxBox").open) wxUpdate(); });
    window.addEventListener("resize", drawMap);
  }
  window.SiteTools = { update, nearest, km, search };
  init();
})();
