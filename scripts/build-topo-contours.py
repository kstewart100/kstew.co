#!/usr/bin/env python3
"""Build public/images/trail/contours-geo.svg from NZ DEM (nzdem8m).

Uses the same projection as scripts/build-milford-path.py (projection-meta.json).
Caches the DEM grid in scripts/gpx-raw/dem-grid.json.
Covers Te Anau Downs (map top) through Milford Sound (map bottom).
"""

from __future__ import annotations

import json
import math
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "scripts" / "gpx-raw"
OUT = ROOT / "public" / "images" / "trail" / "contours-geo.svg"
CACHE = RAW / "dem-grid.json"

ARTBOARD_W = 1939.2
ARTBOARD_Y_MIN = -3200.0
ARTBOARD_Y_MAX = 5820.0
ARTBOARD_VIEW_H = ARTBOARD_Y_MAX - ARTBOARD_Y_MIN
Y0, Y1 = 727.95, 4039.95
X_PAD = 80.0

# Full hydro/topo corridor: Downs hills → track → Milford Sound walls.
DEM_LAT = (-45.22, -44.54)
DEM_LON = (167.55, 167.98)
# ~2.6k samples — enough density without a huge OpenTopoData bill.
DEM_NROWS = 52
DEM_NCOLS = 48

LEVELS = [200, 400, 600, 800, 1000, 1200, 1400, 1600, 1800]
MAJOR = {400, 800, 1200, 1600}


def project_factory(proj: dict):
    lat0, lon0 = proj["lat0"], proj["lon0"]
    m_lat, m_lon = proj["m_lat"], proj["m_lon"]
    ca, sa = proj["ca"], proj["sa"]
    minx, maxx = proj["minx"], proj["maxx"]
    miny, maxy = proj["miny"], proj["maxy"]
    sx, sy = proj["sx"], proj["sy"]
    flip_x, flip_y = proj.get("flip_x", True), proj.get("flip_y", False)

    def project_latlon(lat: float, lon: float):
        e = (lon - lon0) * m_lon
        n = (lat - lat0) * m_lat
        x = e * ca - n * sa
        y = e * sa + n * ca
        ax = X_PAD + (x - minx) * sx
        if flip_x:
            ax = ARTBOARD_W - ax
        ay = Y0 + ((maxy - y) if flip_y else (y - miny)) * sy
        return ax, ay

    return project_latlon


def dem_matches(dem: dict) -> bool:
    return (
        abs(dem.get("lat_min", 0) - DEM_LAT[0]) < 1e-6
        and abs(dem.get("lat_max", 0) - DEM_LAT[1]) < 1e-6
        and abs(dem.get("lon_min", 0) - DEM_LON[0]) < 1e-6
        and abs(dem.get("lon_max", 0) - DEM_LON[1]) < 1e-6
        and dem.get("nrows") == DEM_NROWS
        and dem.get("ncols") == DEM_NCOLS
    )


def fetch_dem(nrows=DEM_NROWS, ncols=DEM_NCOLS):
    lat_min, lat_max = DEM_LAT
    lon_min, lon_max = DEM_LON
    if CACHE.exists():
        dem = json.loads(CACHE.read_text())
        if dem_matches(dem):
            print(f"loaded dem cache {dem['nrows']}×{dem['ncols']}")
            return dem
        print("dem cache bbox/resolution stale — refetching")

    lats = [lat_min + (lat_max - lat_min) * i / (nrows - 1) for i in range(nrows)]
    lons = [lon_min + (lon_max - lon_min) * j / (ncols - 1) for j in range(ncols)]
    grid = [[None] * ncols for _ in range(nrows)]
    locs = [(i, j, lats[i], lons[j]) for i in range(nrows) for j in range(ncols)]
    print(f"fetching {len(locs)} elevations from nzdem8m…")
    for start in range(0, len(locs), 100):
        batch = locs[start : start + 100]
        q = "|".join(f"{lat},{lon}" for _, _, lat, lon in batch)
        url = f"https://api.opentopodata.org/v1/nzdem8m?locations={q}"
        req = urllib.request.Request(url, headers={"User-Agent": "kstew.co-trail-map/1.0"})
        for attempt in range(4):
            try:
                with urllib.request.urlopen(req, timeout=60) as r:
                    data = json.loads(r.read().decode())
                break
            except Exception as e:
                print(" retry", attempt, e)
                time.sleep(1.5 * (attempt + 1))
        else:
            raise SystemExit("DEM fetch failed")
        for (i, j, _, _), row in zip(batch, data["results"]):
            grid[i][j] = row.get("elevation")
        print(f"  {min(start + 100, len(locs))}/{len(locs)}")
        time.sleep(1.05)
    dem = {
        "lat_min": lat_min,
        "lat_max": lat_max,
        "lon_min": lon_min,
        "lon_max": lon_max,
        "nrows": nrows,
        "ncols": ncols,
        "grid": grid,
    }
    CACHE.write_text(json.dumps(dem))
    return dem


def contours_at(dem, level):
    grid = dem["grid"]
    nrows, ncols = dem["nrows"], dem["ncols"]
    lat_min, lat_max = dem["lat_min"], dem["lat_max"]
    lon_min, lon_max = dem["lon_min"], dem["lon_max"]

    def cell(i, j):
        lat = lat_min + (lat_max - lat_min) * i / (nrows - 1)
        lon = lon_min + (lon_max - lon_min) * j / (ncols - 1)
        return lat, lon

    def lerp(a, b, t):
        return a + (b - a) * t

    segs = []
    for i in range(nrows - 1):
        for j in range(ncols - 1):
            vals = [grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]]
            if any(v is None for v in vals):
                continue
            corners = [cell(i, j), cell(i, j + 1), cell(i + 1, j + 1), cell(i + 1, j)]
            idx = 0
            for k, v in enumerate(vals):
                if v >= level:
                    idx |= 1 << k
            if idx in (0, 15):
                continue

            def edge_pt(e):
                if e == 0:
                    t = (level - vals[0]) / (vals[1] - vals[0] or 1e-9)
                    return (
                        lerp(corners[0][0], corners[1][0], t),
                        lerp(corners[0][1], corners[1][1], t),
                    )
                if e == 1:
                    t = (level - vals[1]) / (vals[2] - vals[1] or 1e-9)
                    return (
                        lerp(corners[1][0], corners[2][0], t),
                        lerp(corners[1][1], corners[2][1], t),
                    )
                if e == 2:
                    t = (level - vals[3]) / (vals[2] - vals[3] or 1e-9)
                    return (
                        lerp(corners[3][0], corners[2][0], t),
                        lerp(corners[3][1], corners[2][1], t),
                    )
                t = (level - vals[0]) / (vals[3] - vals[0] or 1e-9)
                return (
                    lerp(corners[0][0], corners[3][0], t),
                    lerp(corners[0][1], corners[3][1], t),
                )

            table = {
                1: [(3, 0)],
                2: [(0, 1)],
                3: [(3, 1)],
                4: [(1, 2)],
                5: [(3, 0), (1, 2)],
                6: [(0, 2)],
                7: [(3, 2)],
                8: [(2, 3)],
                9: [(0, 2)],
                10: [(0, 1), (2, 3)],
                11: [(1, 2)],
                12: [(1, 3)],
                13: [(0, 1)],
                14: [(0, 3)],
            }
            for a, b in table.get(idx, []):
                segs.append((edge_pt(a), edge_pt(b)))

    unused = segs[:]
    lines = []
    while unused:
        a, b = unused.pop()
        line = [a, b]
        extended = True
        while extended:
            extended = False
            for k, (p, q) in enumerate(unused):
                if math.hypot(line[-1][0] - p[0], line[-1][1] - p[1]) < 1e-5:
                    line.append(q)
                    unused.pop(k)
                    extended = True
                    break
                if math.hypot(line[-1][0] - q[0], line[-1][1] - q[1]) < 1e-5:
                    line.append(p)
                    unused.pop(k)
                    extended = True
                    break
                if math.hypot(line[0][0] - q[0], line[0][1] - q[1]) < 1e-5:
                    line.insert(0, p)
                    unused.pop(k)
                    extended = True
                    break
                if math.hypot(line[0][0] - p[0], line[0][1] - p[1]) < 1e-5:
                    line.insert(0, q)
                    unused.pop(k)
                    extended = True
                    break
        if len(line) >= 2:
            lines.append(line)
    return lines


def chaikin(pts, iterations=2):
    if len(pts) < 3:
        return pts[:]
    out = pts[:]
    for _ in range(iterations):
        nxt = [out[0]]
        for i in range(len(out) - 1):
            p, q = out[i], out[i + 1]
            nxt.append((0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]))
            nxt.append((0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1]))
        nxt.append(out[-1])
        out = nxt
    return out


def path_d_smooth(pts):
    """Soft mid-point quadratics — DEM isolines without marching-square corners."""
    if len(pts) < 2:
        return f"M{pts[0][0]:.2f} {pts[0][1]:.2f}" if pts else ""
    sm = chaikin(pts, iterations=2)
    if len(sm) < 3:
        return f"M{sm[0][0]:.2f} {sm[0][1]:.2f}" + "".join(f"L{x:.2f} {y:.2f}" for x, y in sm[1:])
    parts = [f"M{sm[0][0]:.2f} {sm[0][1]:.2f}"]
    mx = (sm[0][0] + sm[1][0]) / 2
    my = (sm[0][1] + sm[1][1]) / 2
    parts.append(f"L{mx:.2f} {my:.2f}")
    for i in range(1, len(sm) - 1):
        nx = (sm[i][0] + sm[i + 1][0]) / 2
        ny = (sm[i][1] + sm[i + 1][1]) / 2
        parts.append(f"Q{sm[i][0]:.2f} {sm[i][1]:.2f} {nx:.2f} {ny:.2f}")
    parts.append(f"L{sm[-1][0]:.2f} {sm[-1][1]:.2f}")
    return "".join(parts)


def main():
    meta_path = RAW / "projection-meta.json"
    if not meta_path.exists():
        raise SystemExit("Run scripts/build-milford-path.py first (needs projection-meta.json)")
    proj = json.loads(meta_path.read_text())["projection"]
    project = project_factory(proj)
    dem = fetch_dem()

    parts = [
        f'''<?xml version="1.0" encoding="UTF-8"?>
<svg preserveAspectRatio="none" overflow="visible" width="{ARTBOARD_W}" height="{ARTBOARD_VIEW_H}" viewBox="0 {ARTBOARD_Y_MIN} {ARTBOARD_W} {ARTBOARD_VIEW_H}" fill="none" xmlns="http://www.w3.org/2000/svg">
<g id="Contours" stroke="#2F48D8" stroke-linecap="round" stroke-linejoin="round" fill="none">
'''
    ]
    total = 0
    for level in LEVELS:
        lines = contours_at(dem, level)
        is_major = level in MAJOR
        op = 0.34 if is_major else 0.18
        sw = 1.15 if is_major else 0.65
        parts.append(f'  <g id="contour-{level}m" stroke-opacity="{op}" stroke-width="{sw}">\n')
        for line in lines:
            if len(line) < 3:
                continue
            art = [project(lat, lon) for lat, lon in line]
            if not any(
                -80 <= x <= ARTBOARD_W + 80
                and ARTBOARD_Y_MIN - 80 <= y <= ARTBOARD_Y_MAX + 80
                for x, y in art
            ):
                continue
            d = path_d_smooth(art)
            parts.append(f'    <path d="{d}" />\n')
            total += 1
        parts.append("  </g>\n")
        print(f"level {level}: {len(lines)} lines")
    parts.append("</g>\n</svg>\n")
    OUT.write_text("".join(parts))
    print(f"wrote {OUT} ({total} paths)")


if __name__ == "__main__":
    main()
