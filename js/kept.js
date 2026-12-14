/* SkyBound: what this browser keeps, and a way to erase it, save it to a file and bring it back.

   Everything SkyBound remembers lives in this browser only: localStorage keys "skybound.*" and, for the
   in-browser skybound.py, the star lists in IndexedDB (Emscripten's IDBFS, database "/cones"). Nothing is sent
   anywhere. The section lists them in groups, with how much each holds; the selected groups can be erased
   (the page then reloads, as on a new visit for them), saved to a JSON file, or replaced from such a file.
   Star lists are not saved to the file: they are downloaded again when needed. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const FORMAT = "skybound-browser", FORMAT_V = 1, NOTE = "skybound.kept.note";
  const STARS_DB = "/cones";               // IDBFS: the database is named after the mount point
  const GROUPS = [
    { id: "site", name: "Observatory and pointing limits", keys: ["skybound.site.v1", "skybound.limits.v1", "skybound.altlim.v1"] },
    { id: "targets", name: "Target list", keys: ["skybound.targets.v1"] },
    { id: "names", name: "Names already looked up", keys: ["skybound.names.v1"] },
    { id: "stars", name: "Star lists of the in-browser skybound.py", keys: ["skybound.engine.v1", "skybound.engine.esaDownUntil"], idb: true },
    { id: "field", name: "Comparison-field settings", keys: ["skybound.v1", "skybound.helper.v1", "skybound.sky.v1"] },
    { id: "fovs", name: "Instruments you added", keys: ["skybound.fovs.v1", "skybound.fov.sel.v1"] },
    { id: "mosaics", name: "Mosaics", keys: ["skybound.mosaics.v1"] },
    { id: "cams", name: "All-sky cameras", keys: ["skybound.cam.v1"] },
    { id: "display", name: "Display choices and small caches", keys: ["skybound.night.v1", "skybound.side.v1", "skybound.shade.v1", "skybound.vis.v1",
      "skybound.skysync.v1", "skybound.wxopen.v1", "skybound.wxlayers.v1", "skybound.fold.v1", "skybound.newpin.v1", "skybound.hips.v2"] },
  ];
  const known = new Set(GROUPS.flatMap((g) => g.keys));
  const ls = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const json = (k, d) => { try { return JSON.parse(ls(k) || "null") ?? d; } catch (e) { return d; } };
  const size = (s) => (s ? new Blob([s]).size : 0);
  const kb = (n) => (n < 1024 ? n + " B" : n < 1048576 ? (n / 1024).toFixed(n < 10240 ? 1 : 0) + " kB" : (n / 1048576).toFixed(1) + " MB");
  // any "skybound.*" key no group names (a later version's, or one forgotten here): its own group, so nothing hides
  function others() {
    const out = [];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^skybound\./.test(k) && !known.has(k) && k !== NOTE) out.push(k); } } catch (e) { /* none */ }
    return out;
  }
  const groups = () => { const o = others(); return o.length ? GROUPS.concat([{ id: "other", name: "Other SkyBound data", keys: o }]) : GROUPS; };

  /* ---- what each group holds, in words ----------------------------------------------- */
  function describe(g) {
    const n = (x) => (x ? Object.keys(x).length : 0), pl = (k, w) => `${k} ${w}${k === 1 ? "" : "s"}`;
    switch (g.id) {
      case "site": {
        const s = json("skybound.site.v1", null), l = json("skybound.limits.v1", null), a = json("skybound.altlim.v1", null), parts = [];
        if (s && s.name) parts.push(s.name); else if (s && s.custom) parts.push(`custom site ${(+s.lat).toFixed(3)}, ${(+s.lon).toFixed(3)}`);
        if (l && l.label) parts.push(`limits: ${l.label}`);
        if (a && isFinite(a.lo) && (a.lo > 0 || a.hi < 90)) parts.push(`altitude ${a.lo}° to ${a.hi}°`);
        return parts.join(" · ");
      }
      case "targets": { const t = json("skybound.targets.v1", null); return t && t.list ? pl(t.list.length, "target") : ""; }
      case "names": { const m = json("skybound.names.v1", null); return m ? pl(n(m), "name") : ""; }
      case "field": return ls("skybound.v1") || ls("skybound.helper.v1") ? "tab, mode, ΔV window, filters, helper choice, sky image" : "";
      case "fovs": { const f = json("skybound.fovs.v1", null); return Array.isArray(f) && f.length ? pl(f.length, "instrument") : ""; }
      case "mosaics": {
        const m = json("skybound.mosaics.v1", null); if (!m || !n(m)) return "";
        const st = Object.values(m).reduce((s, x) => s + n(x && x.status), 0);
        return `${pl(n(m), "mosaic")} (target and instrument)${st ? `, ${pl(st, "tile status")}` : ""}`;
      }
      case "cams": { const c = json("skybound.cam.v1", null); const k = c ? Object.values(c).filter((x) => x && x.url).length : 0; return k ? pl(k, "camera") : ""; }
      case "display": { const k = g.keys.filter((x) => ls(x) != null).length; return k ? pl(k, "choice") : ""; }
      default: return g.keys.filter((x) => ls(x) != null).join(", ");
    }
  }

  /* ---- the star lists in IndexedDB ----------------------------------------------------- */
  function idbOpen() {
    return new Promise((res) => {
      if (!window.indexedDB) { res(null); return; }
      let made = false;
      const rq = indexedDB.open(STARS_DB);
      rq.onupgradeneeded = () => { made = true; };          // none yet: an empty one was just made
      rq.onsuccess = () => {
        const db = rq.result;
        if (made || !db.objectStoreNames.contains("FILE_DATA")) { db.close(); if (made) indexedDB.deleteDatabase(STARS_DB); res(null); return; }
        res(db);
      };
      rq.onerror = () => res(null);
    });
  }
  async function starLists() {
    const db = await idbOpen(); if (!db) return { n: 0, bytes: 0 };
    return new Promise((res) => {
      const out = { n: 0, bytes: 0 }, tx = db.transaction("FILE_DATA", "readonly"), cur = tx.objectStore("FILE_DATA").openCursor();
      cur.onsuccess = () => {
        const c = cur.result;
        if (!c) return;
        const v = c.value;
        if (v && v.contents) { out.bytes += v.contents.byteLength || v.contents.length || 0; out.n++; }   // a file (folders have no contents)
        c.continue();
      };
      tx.oncomplete = () => { db.close(); res(out); };
      tx.onerror = () => { db.close(); res(out); };
    });
  }
  function starsErase() {
    if (typeof PyEngine !== "undefined" && PyEngine.stop) { try { PyEngine.stop(); } catch (e) { /* not running */ } }
    return new Promise((res) => {
      if (!window.indexedDB) { res(); return; }
      const rq = indexedDB.deleteDatabase(STARS_DB);
      rq.onsuccess = rq.onerror = () => res();
      rq.onblocked = () => setTimeout(res, 800);          // an open copy elsewhere: gone when that page closes
    });
  }

  // one target's star lists, with the in-browser skybound.py not running (when it runs, it deletes them itself:
  // its own copy would otherwise write them back): the cones whose saved target is one of `texts`, or whose
  // centre lies within 1' of ra, dec [deg] (skybound.py reuses those for typed coordinates). Resolves to the
  // number of files deleted
  async function forgetStars(ra, dec, texts) {
    const db = await idbOpen(); if (!db) return 0;
    const near = (r, d) => {
      const rad = Math.PI / 180, s1 = Math.sin((d - dec) * rad / 2), s2 = Math.sin((r - ra) * rad / 2);
      const h = s1 * s1 + Math.cos(d * rad) * Math.cos(dec * rad) * s2 * s2;
      return 2 * Math.asin(Math.min(1, Math.sqrt(h))) / rad * 3600 <= 60;
    };
    return new Promise((res) => {
      const stems = new Set(), keys = [], tx = db.transaction("FILE_DATA", "readwrite"), store = tx.objectStore("FILE_DATA");
      const cur = store.openCursor();
      cur.onsuccess = () => {
        const c = cur.result;
        if (c) {
          const k = String(c.key); keys.push(k);
          const m = /^(.*\/cone_.+)\.json$/.exec(k);
          if (m && c.value && c.value.contents) {
            try {
              const j = JSON.parse(new TextDecoder().decode(c.value.contents));
              if (texts.includes(j.target) || (isFinite(ra) && isFinite(dec) && near(+j.ra, +j.dec))) stems.add(m[1]);
            } catch (e) { /* not a star list's description */ }
          }
          c.continue(); return;
        }
        let n = 0;                                   // all read: delete the chosen files
        for (const k of keys) {
          const stem = k.replace(/\.(csv|json)(\.part)?$/, "");
          if (stem !== k && stems.has(stem)) { store.delete(k); n++; }
        }
        tx.oncomplete = () => { db.close(); res(n); };
      };
      tx.onerror = () => { db.close(); res(0); };
    });
  }
  window.KeptStars = { forget: forgetStars };

  /* ---- the table ------------------------------------------------------------------------- */
  let stars = { n: 0, bytes: 0 };
  async function show() {
    const tb = $("keptRows"); if (!tb) return;
    stars = await starLists();
    const was = new Set([...tb.querySelectorAll("input[data-g]:checked")].map((c) => c.dataset.g));
    tb.innerHTML = groups().map((g) => {
      const bytes = g.keys.reduce((s, k) => s + size(ls(k)), 0) + (g.idb ? stars.bytes : 0);
      let what = describe(g);
      if (g.idb) what = [stars.n ? `${stars.n} file${stars.n > 1 ? "s" : ""} of star lists` : "", ls("skybound.engine.v1") === "on" ? "in-browser skybound.py on" : ""].filter(Boolean).join(" · ");
      const empty = !bytes;
      return `<tr class="${empty ? "empty" : ""}"><td><input type="checkbox" data-g="${g.id}" aria-label="${esc(g.name)}"${was.has(g.id) && !empty ? " checked" : ""}${empty ? " disabled" : ""}></td>`
        + `<td><b>${esc(g.name)}</b>${g.id === "stars" ? ' <span class="hint">(not saved to the file: downloaded again when needed)</span>' : ""}</td>`
        + `<td>${empty ? '<span class="hint">nothing kept</span>' : esc(what || "kept")}</td><td class="num">${empty ? "" : kb(bytes)}</td></tr>`;
    }).join("");
    buttons();
  }
  const picked = () => [...document.querySelectorAll("#keptRows input[data-g]:checked")].map((c) => c.dataset.g);
  function buttons() {
    const p = picked(), ex = p.filter((g) => g !== "stars");
    $("keptErase").disabled = !p.length; $("keptExport").disabled = !ex.length;
    if (!p.length) armReset();
  }
  function msg(cls, html) { const m = $("keptMsg"); m.className = "note" + (cls ? " " + cls : ""); m.innerHTML = html; }

  // erasing asks for a second click (the page uses no dialog boxes)
  let armed = 0, armT = 0;
  function armReset() { armed = 0; clearTimeout(armT); const b = $("keptErase"); if (b) { b.textContent = "Erase the selected"; b.classList.remove("arm"); } }
  async function erase() {
    const p = picked(); if (!p.length) return;
    if (!armed) {
      armed = 1; const b = $("keptErase"); b.textContent = `Click again to erase ${p.length === 1 ? "it" : "these " + p.length}`; b.classList.add("arm");
      clearTimeout(armT); armT = setTimeout(armReset, 5000); return;
    }
    armReset();
    const G = groups().filter((g) => p.includes(g.id));
    for (const g of G) {
      for (const k of g.keys) { try { localStorage.removeItem(k); } catch (e) { /* gone already */ } }
      if (g.idb) await starsErase();
    }
    // without an observatory, the page opens as on a first visit (not on the first telescope, as for a visitor of before v1.10.0)
    if (p.includes("site")) { try { localStorage.setItem("skybound.site.v1", JSON.stringify({ none: true })); } catch (e) { /* first visit then */ } }
    note(`Erased: ${G.map((g) => g.name.toLowerCase()).join(", ")}.`);
    location.reload();
  }
  function note(t) { try { sessionStorage.setItem(NOTE, t); } catch (e) { /* no note after the reload */ } }

  /* ---- a file of it, and back ------------------------------------------------------------ */
  function exportFile() {
    const p = picked().filter((g) => g !== "stars"), data = {};
    for (const g of groups()) {
      if (!p.includes(g.id)) continue;
      const o = {}; for (const k of g.keys) { const v = ls(k); if (v != null) o[k] = v; }
      if (Object.keys(o).length) data[g.id] = o;
    }
    const ver = (document.querySelector(".ver") || {}).textContent || "";
    const doc = { format: FORMAT, version: FORMAT_V, saved: new Date().toISOString(), made_by: "SkyBound " + ver.trim(),
                  note: "SkyBound's settings from one browser: Import in SkyBound's 'Kept in this browser' to bring them to another.", groups: data };
    const blob = new Blob([JSON.stringify(doc, null, 1) + "\n"], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `skybound_settings_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
    msg("", `Saved ${Object.keys(data).length} group${Object.keys(data).length === 1 ? "" : "s"} to <b>${esc(a.download)}</b>.`);
  }
  let incoming = null;
  async function importPick(file) {
    let doc;
    try { doc = JSON.parse(await file.text()); } catch (e) { msg("bad", "This file can't be read as JSON."); return; }
    if (!doc || doc.format !== FORMAT || typeof doc.groups !== "object") { msg("bad", "This isn't a file of SkyBound's settings (made by <i>Save to a file</i> here)."); return; }
    if (doc.version > FORMAT_V) { msg("bad", "This file was made by a newer SkyBound: update this page first."); return; }
    // only SkyBound's own keys, in the groups this page knows (a later version's extra keys go to "Other")
    const G = {}, ids = new Set(GROUPS.map((g) => g.id).concat(["other"]));
    for (const [id, o] of Object.entries(doc.groups)) {
      if (!ids.has(id) || id === "stars" || !o || typeof o !== "object") continue;
      const keep = Object.entries(o).filter(([k, v]) => /^skybound\./.test(k) && typeof v === "string");
      if (keep.length) G[id] = Object.fromEntries(keep);
    }
    if (!Object.keys(G).length) { msg("bad", "This file holds nothing SkyBound can bring back."); return; }
    incoming = G;
    const names = Object.keys(G).map((id) => (GROUPS.find((g) => g.id === id) || { name: "Other SkyBound data" }).name);
    $("keptImpText").innerHTML = `<b>${esc(file.name)}</b>${doc.saved ? `, saved ${esc(String(doc.saved).slice(0, 16).replace("T", " "))}` : ""}${doc.made_by ? ` by ${esc(doc.made_by)}` : ""}, holds: `
      + names.map(esc).join(", ") + ". Importing <b>replaces</b> these groups in this browser; the others stay as they are. The page then reloads.";
    $("keptImp").hidden = false; msg("", "");
  }
  function importApply() {
    const G = incoming; if (!G) return;
    for (const [id, o] of Object.entries(G)) {
      const g = GROUPS.find((x) => x.id === id);
      if (g) for (const k of g.keys) { try { localStorage.removeItem(k); } catch (e) { /* gone */ } }
      for (const [k, v] of Object.entries(o)) { try { localStorage.setItem(k, v); } catch (e) { msg("bad", "This browser's storage is full: nothing more could be kept."); return; } }
    }
    note(`Imported: ${Object.keys(G).map((id) => (GROUPS.find((g) => g.id === id) || { name: "other data" }).name.toLowerCase()).join(", ")}.`);
    location.reload();
  }

  /* ---- wiring ---------------------------------------------------------------------------- */
  function init() {
    if (!$("keptCard")) return;
    try { const t = sessionStorage.getItem(NOTE); if (t) { sessionStorage.removeItem(NOTE); msg("ok", esc(t)); } } catch (e) { /* none */ }
    $("keptRows").addEventListener("change", buttons);
    $("keptAll").addEventListener("click", () => { document.querySelectorAll("#keptRows input[data-g]:not(:disabled)").forEach((c) => { c.checked = true; }); buttons(); });
    $("keptNone").addEventListener("click", () => { document.querySelectorAll("#keptRows input[data-g]").forEach((c) => { c.checked = false; }); buttons(); });
    $("keptErase").addEventListener("click", erase);
    $("keptExport").addEventListener("click", exportFile);
    $("keptImport").addEventListener("click", () => $("keptFile").click());
    $("keptFile").addEventListener("change", (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) importPick(f); });
    $("keptImpGo").addEventListener("click", importApply);
    $("keptImpNo").addEventListener("click", () => { incoming = null; $("keptImp").hidden = true; });
    $("keptRefresh").addEventListener("click", show);
    // the numbers when the section comes into view (and on demand): the page keeps changing them
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) show(); }).observe($("keptCard"));
    show();
  }
  window.Kept = { show, groups: () => groups().map((g) => ({ id: g.id, name: g.name, keys: g.keys.slice() })) };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
