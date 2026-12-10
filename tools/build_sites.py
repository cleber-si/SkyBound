"""Build js/sites.js: SkyBound's telescopes (the list in index.html, first and in its order)
followed by astropy's observatory registry (astropy-data, coordinates/sites.json, BSD licence).

    python tools/build_sites.py [sites.json]

Without an argument it downloads
https://raw.githubusercontent.com/astropy/astropy-data/gh-pages/coordinates/sites.json

Cleaning:
- detectors that are not telescopes (neutrino, gravitational waves) are left out;
- sites already in SkyBound's list are not repeated (their astropy names join the search words);
- legacy time-zone names become canonical IANA ones, and a few wrong zones are corrected
  (Arizona keeps no summer time; Mexico has none since 2022);
- every zone is checked against the longitude (standard offset within 2.5 h of longitude/15);
- heights astropy gets wrong are replaced (HEIGHT below, with the source).
The page's own list stays in index.html, as the fallback when js/sites.js is missing.
"""
import json, re, sys, os, urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo
import pytz

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "https://raw.githubusercontent.com/astropy/astropy-data/gh-pages/coordinates/sites.json"
NOT_TELESCOPES = {"ARCA", "ORCA", "HALO", "SNO+", "HyperK", "SuperK", "IceCube", "NOvA",
                  "geo_600", "kagra", "lho_4k", "llo_4k", "virgo"}
SAME_AS_OURS = {"gemini_south": "Gemini South", "paranal": "ESO VLT", "lasilla": "ESO 3.6 m", "ctio": "CTIO",
                "gemini_north": "Gemini North", "keck": "Keck", "Subaru": "Subaru", "lapalma": "Roque de los Muchachos",
                "salt": "SALT", "aao": "AAT", "apo": "Apache Point", "kpno": "Kitt Peak", "Palomar": "Palomar"}
LEGACY = {"US/Mountain": "America/Denver", "US/Pacific": "America/Los_Angeles", "US/Hawaii": "Pacific/Honolulu",
          "US/Arizona": "America/Phoenix", "US/Central": "America/Chicago", "US/Eastern": "America/New_York",
          "Chile/Continental": "America/Santiago", "Canada/Pacific": "America/Vancouver", "Canada/Eastern": "America/Toronto",
          "Greenwich": "Europe/London", "NZ": "Pacific/Auckland", "Asia/Calcutta": "Asia/Kolkata", "Asia/Tel_Aviv": "Asia/Jerusalem"}
FIX = {"spm": "America/Tijuana",          # San Pedro Martir, Baja California (keeps US summer time)
       "tona": "America/Mexico_City"}     # Tonantzintla, Puebla (no summer time since 2022)
ARIZONA = lambda lat, lon: 31.3 <= lat <= 37.0 and -114.8 <= lon <= -109.05
# heights astropy gets wrong, with the source used instead
HEIGHT = {"tona": 2100}                   # astropy: 0 m. UNAM's OAN-Tonantzintla page: 2100 m
                                          # (https://astronomia.unam.mx/oan-tonantzintla/); Wikipedia gives 2166 m
NAMES = {"alma": "Atacama Large Millimeter Array (ALMA)", "gbt": "Green Bank Telescope (GBT)", "vla": "Very Large Array (VLA)"}

def ours():
    page = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    block = page[page.index("const SITES_BUILTIN=["):]
    block = block[block.index("[") + 1:block.index("];")]
    return [json.loads(r) for r in re.findall(r"^ (\[.*\]),?$", block, re.M)]

def country_of(zone):
    for cc, zones in pytz.country_timezones.items():
        if zone in zones:
            return {"US": "United States", "GB": "United Kingdom"}.get(cc, pytz.country_names[cc])
    return "Other"

def std_offset(zone):
    z = ZoneInfo(zone)
    return min(datetime(2026, m, 15, tzinfo=z).utcoffset().total_seconds() / 3600 for m in (1, 7))

def main():
    src = sys.argv[1] if len(sys.argv) > 1 else None
    raw = json.load(open(src)) if src else json.load(urllib.request.urlopen(URL, timeout=60))
    head = ours()
    extra = {SAME_AS_OURS[k]: v for k, v in raw.items() if k in SAME_AS_OURS}
    out, problems = [], []
    for g, name, lat, lon, h, zone, *kw in head:
        words = set(kw[0].split(" | ")) if kw and kw[0] else set()
        for pre, v in extra.items():
            if name.startswith(pre):
                words |= {v["name"], *v.get("aliases", [])}
        out.append([g, name, lat, lon, h, zone, " | ".join(sorted(w for w in words if w))])
    for key, v in sorted(raw.items(), key=lambda kv: kv[1]["name"].lower()):
        if key in NOT_TELESCOPES or key in SAME_AS_OURS:
            continue
        lat, lon = round(v["latitude"], 5), v["longitude"]
        lon = round(lon - 360 if lon > 180 else lon, 5)
        zone = FIX.get(key) or LEGACY.get(v.get("timezone"), v.get("timezone"))
        if ARIZONA(lat, lon):
            zone = "America/Phoenix"
        ZoneInfo(zone)                                  # a real zone, or this raises
        if abs(std_offset(zone) - lon / 15) > 2.5:
            problems.append(f"{key}: {zone} vs longitude {lon}")
        name = NAMES.get(key, v["name"])
        words = sorted({key, *v.get("aliases", [])} - {name})
        out.append([country_of(zone), name, lat, lon, HEIGHT.get(key, round(v["elevation"])), zone, " | ".join(words)])
    for g, name, lat, lon, h, zone, _ in out[:len(head)]:
        if abs(std_offset(zone) - lon / 15) > 2.5:
            problems.append(f"{name}: {zone} vs longitude {lon}")
    if problems:
        print("time zones far from the longitude (check them):\n  " + "\n  ".join(problems))
    body = ",\n".join(" " + json.dumps(r, ensure_ascii=False) for r in out)
    js = ("/* SkyBound observatories, built by tools/build_sites.py: SkyBound's telescopes first (in the order of\n"
          "   index.html), then astropy's observatory registry (astropy-data, BSD licence), cleaned.\n"
          "   [group, name, latitude, longitude (deg, E positive), height (m), IANA time zone, search words] */\n"
          f"window.SB_SITES = [\n{body}\n];\n")
    open(os.path.join(ROOT, "js", "sites.js"), "w", encoding="utf-8").write(js)
    print(f"js/sites.js: {len(out)} sites ({len(head)} SkyBound, {len(out) - len(head)} from astropy)")

if __name__ == "__main__":
    main()
