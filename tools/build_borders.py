"""Build js/borders.js: country and state/province borders for SkyBound's observatory map.

Source: Natural Earth (public domain), https://github.com/nvkelso/natural-earth-vector
  countries: ne_50m_admin_0_boundary_lines_land.geojson (land borders between countries)
  states:    ne_10m_admin_1_states_provinces_lines.geojson (borders inside countries; the first-level
             divisions Natural Earth draws from zoom 6.7, about 60 countries)

Lines that meet end to end are joined, each is simplified (Douglas-Peucker), and it is written as SVG path data in the map's own units,
tenths of a degree (x = longitude, y = -latitude), like js/worldmap.js. The page loads the file
only when the map is first opened.

    python3 tools/build_borders.py COUNTRIES.geojson STATES.geojson > js/borders.js
"""
import json
import sys

TOL_COUNTRY = 0.6    # map units (0.06 deg): fine enough for the zoom the map allows
TOL_STATE = 0.8
STATE_MIN_ZOOM = 6.7  # Natural Earth's MIN_ZOOM: first-level divisions of about 60 countries (Chile, Argentina,
                      # Mexico, Spain, the USA, Brazil, ...), not every province of every country


def dp(pts, tol):
    """Douglas-Peucker simplification of a polyline (list of (x, y)), iterative."""
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = pts[a]
        bx, by = pts[b]
        dx, dy = bx - ax, by - ay
        L2 = dx * dx + dy * dy
        best, bi = -1.0, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            if L2 == 0:
                d = (px - ax) ** 2 + (py - ay) ** 2
            else:
                t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / L2))
                d = (px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2
            if d > best:
                best, bi = d, i
        if bi >= 0 and best > tol * tol:
            keep[bi] = True
            stack.append((a, bi))
            stack.append((bi, b))
    return [p for p, k in zip(pts, keep) if k]


def lines(path, min_zoom=None):
    with open(path) as f:
        js = json.load(f)
    for ft in js["features"]:
        if min_zoom is not None and (ft.get("properties") or {}).get("MIN_ZOOM", 0) > min_zoom:
            continue                           # the smaller subdivisions: the map never zooms that far in
        g = ft.get("geometry") or {}
        if g.get("type") == "LineString":
            yield g["coordinates"]
        elif g.get("type") == "MultiLineString":
            yield from g["coordinates"]


def chain(polys):
    """Join lines that meet end to end, so the path has fewer moves (Natural Earth cuts a border
    wherever a third region meets it)."""
    polys = [list(p) for p in polys]
    ends = {}
    for i, p in enumerate(polys):
        ends.setdefault(p[0], []).append(i)
        ends.setdefault(p[-1], []).append(i)
    used = [False] * len(polys)
    out = []
    for i in range(len(polys)):
        if used[i]:
            continue
        used[i] = True
        cur = polys[i]
        for _ in range(2):                    # grow forwards, then backwards
            while True:
                nxt = next((j for j in ends.get(cur[-1], []) if not used[j]), None)
                if nxt is None:
                    break
                used[nxt] = True
                q = polys[nxt]
                cur += (q if q[0] == cur[-1] else q[::-1])[1:]
            cur.reverse()
        out.append(cur)
    return out


def path_data(path, tol, min_zoom=None):
    polys = []
    for line in lines(path, min_zoom):
        pts = [(lon * 10, -lat * 10) for lon, lat, *_ in line]
        q = []
        for x, y in pts:                       # whole map units, no repeated points
            p = (round(x), round(y))
            if not q or q[-1] != p:
                q.append(p)
        if len(q) >= 2:
            polys.append(q)
    out = []
    for q in chain(polys):
        q = dp(q, tol)
        if len(q) < 2:
            continue
        s = "M%d %d" % q[0]
        for (x0, y0), (x1, y1) in zip(q, q[1:]):
            s += "l%d %d" % (x1 - x0, y1 - y0)
        out.append(s)
    return "".join(out)


def main():
    countries, states = sys.argv[1], sys.argv[2]
    c = path_data(countries, TOL_COUNTRY)
    s = path_data(states, TOL_STATE, STATE_MIN_ZOOM)
    print("/* Borders for SkyBound's observatory map: Natural Earth (public domain), countries from the 1:50m")
    print("   boundary lines, states and provinces from the 1:10m ones; simplified, as SVG paths in tenths of a")
    print("   degree (x = longitude, y = -latitude). Built by tools/build_borders.py; loaded when the map opens. */")
    print("window.SB_BORDERS = " + json.dumps({"countries": c, "states": s}, separators=(",", ":")) + ";")


if __name__ == "__main__":
    main()
