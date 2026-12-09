#!/usr/bin/env python3
"""Build Milford Track artboard path from Trailsplits + personal side trips.

- Official spine: public/gpx/trailsplits-milford-track.gpx (Glade → Sandfly)
- Inserts Sutherland Falls side trip (public/gpx/sutherland-falls-side-trip.gpx)
- Fixes straight-line GPS gaps by preferring the Trailsplits line
- Projects huts/landmarks + OSM water into the Route frame
"""

from __future__ import annotations

import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "scripts" / "gpx-raw"
GPX = ROOT / "public" / "gpx"
OUT_TS = ROOT / "src" / "components" / "trail" / "pathData.ts"
OUT_CARDS = ROOT / "src" / "components" / "trail" / "cards.ts"
OUT_TRIPS = ROOT / "src" / "components" / "trail" / "trips.ts"
OUT_WATER = ROOT / "public" / "images" / "trail" / "water.svg"
OUT_LAND = ROOT / "public" / "images" / "trail" / "land.svg"
OUT_META = RAW / "projection-meta.json"

ARTBOARD_W = 1939.2
# Trail/cards crop: Glade → Sandfly finish.
ARTBOARD_H = 4052
# Extended upward so Te Anau Downs + boat run sit above Glade (negative Y).
ARTBOARD_Y_MIN = -3200.0
# Extended past Sandfly so Milford Sound (fjord) sits below the finish.
ARTBOARD_Y_MAX = 5820.0
ARTBOARD_VIEW_H = ARTBOARD_Y_MAX - ARTBOARD_Y_MIN
Y0, Y1 = 727.95, 4039.95
X_PAD = 80.0

# Hydro corridor: Lake Te Anau / Downs through track valleys to Milford Sound.
# Lon is wide so Lake Te Anau ring stays continuous (viewBox clips west fiords).
WATER_LAT = (-45.26, -44.54)
WATER_LON = (167.45, 168.05)

# Landmark GPS (Trailsplits / DOC / Strava summit)
LANDMARKS = {
    "glade": (-44.932056, 167.930204),
    "clinton": (-44.90459, 167.90950),
    "mintaro": (-44.80851, 167.77414),
    "mackinnon": (-44.80244, 167.77176),
    "sutherland": (-44.797009, 167.734494),
    "dumpling": (-44.76829, 167.76463),
    "sandfly": (-44.68358, 167.90251),
    # Te Anau Downs Boat Harbour (Ōtara) — DOC Milford boat dock.
    "te_anau_downs": (-45.193388, 167.826847),
}

# Ferry midline Te Anau Downs → Glade Wharf.
# Mid-lake through lower basin is pulled left (west on screen) into open water;
# Glade approach keeps the spit-safe hand path into the North Fiord.
BOAT_WAYPOINTS = [
    (-45.193388, 167.826847),
    (-45.191804, 167.806626),
    (-45.190220, 167.786405),
    (-45.188636, 167.766183),
    (-45.188107, 167.759443),
    (-45.186507, 167.757488),
    (-45.184972, 167.756710),
    (-45.183642, 167.759585),
    (-45.182749, 167.770235),
    (-45.181895, 167.781591),
    (-45.180499, 167.783288),
    (-45.179070, 167.784395),
    (-45.177648, 167.785621),
    (-45.176225, 167.786846),
    (-45.174816, 167.788307),
    (-45.173414, 167.789886),
    (-45.172018, 167.791583),
    (-45.170629, 167.793397),
    (-45.169219, 167.794858),
    (-45.167810, 167.796319),
    (-45.166375, 167.797309),
    (-45.163451, 167.798346),
    (-45.160487, 167.798676),
    (-45.157576, 167.799949),
    (-45.154699, 167.801811),
    (-45.151848, 167.804144),
    (-45.149155, 167.809304),
    (-45.146548, 167.815996),
    (-45.143737, 167.819036),
    (-45.140872, 167.821133),
    (-45.137988, 167.822877),
    (-45.135103, 167.824621),
    (-45.132173, 167.825540),
    (-45.129196, 167.825635),
    (-45.126166, 167.824787),
    (-45.123077, 167.822879),
    (-45.120047, 167.822032),
    (-45.116912, 167.819299),
    (-45.113558, 167.812679),
    (-45.110290, 167.807590),
    (-45.107228, 167.806154),
    (-45.104238, 167.806013),
    (-45.101519, 167.810702),
    (-45.099434, 167.826700),
    (-45.096794, 167.832803),
    (-45.093930, 167.834900),
    (-45.091092, 167.837469),
    (-45.088280, 167.840509),
    (-45.085469, 167.843548),
    (-45.082591, 167.845410),
    (-45.079654, 167.846212),
    (-45.076677, 167.846306),
    (-45.073680, 167.846048),
    (-45.070710, 167.846260),
    (-45.067779, 167.847180),
    (-45.064869, 167.848452),
    (-45.061964, 167.849843),
    (-45.059001, 167.850173),
    (-45.056057, 167.850857),
    (-45.053760, 167.851113),
    (-45.046288, 167.855075),
    (-45.039047, 167.860019),
    (-45.032474, 167.873769),
    (-45.025636, 167.879666),
    (-45.019009, 167.886209),
    (-45.012594, 167.893397),
    (-45.009884, 167.896335),
    (-45.005884, 167.897335),
    (-45.001884, 167.896835),
    (-44.997884, 167.896335),
    (-44.993884, 167.895835),
    (-44.989884, 167.895335),
    (-44.985884, 167.896335),
    (-44.981884, 167.895835),
    (-44.977884, 167.895335),
    (-44.973884, 167.894835),
    (-44.969558, 167.888530),
    (-44.965388, 167.885000),
    (-44.961388, 167.884500),
    (-44.957388, 167.884000),
    (-44.953388, 167.883500),
    (-44.949388, 167.883000),
    (-44.945388, 167.882500),
    (-44.941388, 167.886500),
    (-44.940500, 167.900000),
    (-44.939200, 167.908000),
    (-44.938200, 167.915000),
    (-44.937400, 167.920000),
    (-44.936200, 167.923500),
    (-44.934500, 167.926000),
    (-44.933000, 167.927500),
    (-44.932056, 167.928204),
]


def haversine_m(a, b):
    r = 6371000.0
    lat1, lon1 = map(math.radians, a)
    lat2, lon2 = map(math.radians, b)
    dlat, dlon = lat2 - lat1, lon2 - lon1
    h = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def parse_gpx(path: Path):
    text = path.read_text(errors="ignore")
    return [
        (float(lat), float(lon))
        for lat, lon in re.findall(r'<trkpt lat="([^"]+)" lon="([^"]+)"', text)
    ]


def load_strava(aid: int):
    stream = json.loads((RAW / f"{aid}.json").read_text())
    return [(float(lat), float(lon)) for lat, lon in stream["latlng"]["data"]]


def simplify(pts, min_m=12.0):
    if len(pts) < 3:
        return pts[:]
    out = [pts[0]]
    for p in pts[1:-1]:
        if haversine_m(out[-1], p) >= min_m:
            out.append(p)
    if out[-1] != pts[-1]:
        out.append(pts[-1])
    return out


def closest_idx(pts, target):
    best_i, best_d = 0, float("inf")
    for i, p in enumerate(pts):
        d = haversine_m(p, target)
        if d < best_d:
            best_d, best_i = d, i
    return best_i, best_d


def path_d(pts):
    parts = [f"M{pts[0][0]:.2f} {pts[0][1]:.2f}"]
    parts.extend(f"L{x:.2f} {y:.2f}" for x, y in pts[1:])
    return "".join(parts)


def chaikin(pts, iterations=2, closed=False):
    """Corner-cut polylines so shorelines read as curves, not facets."""
    if len(pts) < 3:
        return pts[:]
    out = pts[:]
    for _ in range(iterations):
        nxt = []
        n = len(out)
        last = n if closed else n - 1
        for i in range(last):
            p = out[i]
            q = out[(i + 1) % n]
            nxt.append((0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]))
            nxt.append((0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1]))
        if not closed:
            nxt = [out[0], *nxt, out[-1]]
        out = nxt
    return out


def path_d_smooth(pts, closed=False, iterations=2):
    """Quadratic mid-point path — soft corners without ballooning file size."""
    if len(pts) < 2:
        return path_d(pts)
    sm = chaikin(pts, iterations=iterations, closed=closed)
    if closed and len(sm) >= 3 and sm[0] != sm[-1]:
        sm = sm + [sm[0]]
    if len(sm) < 3:
        d = path_d(sm)
        return d + (" Z" if closed else "")

    parts = [f"M{sm[0][0]:.2f} {sm[0][1]:.2f}"]
    # Line to first midpoint, then Q through each vertex to the next midpoint.
    mx = (sm[0][0] + sm[1][0]) / 2
    my = (sm[0][1] + sm[1][1]) / 2
    parts.append(f"L{mx:.2f} {my:.2f}")
    for i in range(1, len(sm) - 1):
        nx = (sm[i][0] + sm[i + 1][0]) / 2
        ny = (sm[i][1] + sm[i + 1][1]) / 2
        parts.append(f"Q{sm[i][0]:.2f} {sm[i][1]:.2f} {nx:.2f} {ny:.2f}")
    if closed:
        parts.append("Z")
    else:
        parts.append(f"L{sm[-1][0]:.2f} {sm[-1][1]:.2f}")
    return "".join(parts)


def stitch_skip_dup(head, tail, thresh_m=20.0):
    if not head:
        return tail[:]
    if not tail:
        return head[:]
    start = 1 if haversine_m(head[-1], tail[0]) < thresh_m else 0
    return head + tail[start:]


def build_hybrid():
    official = simplify(parse_gpx(GPX / "trailsplits-milford-track.gpx"), min_m=14)
    suth = simplify(parse_gpx(GPX / "sutherland-falls-side-trip.gpx"), min_m=10)

    mintaro_i, mintaro_d = closest_idx(official, LANDMARKS["mintaro"])
    suth_i, suth_d = closest_idx(official, suth[0])
    print(f"Mintaro @ official[{mintaro_i}] ({mintaro_d:.0f}m)")
    print(f"Sutherland junction @ official[{suth_i}] ({suth_d:.0f}m)")
    print(f"official {len(official)}, suth {len(suth)}")

    if suth_i <= mintaro_i:
        raise SystemExit("Sutherland junction should be after Mintaro on the official track")

    # Glade → Quintin, Sutherland out-and-back, Quintin → Sandfly.
    # (No Mintaro↔Mackinnon double-back — the official spine already climbs the pass once.)
    full = official[:suth_i]
    full = stitch_skip_dup(full, suth)
    full = stitch_skip_dup(full, official[suth_i:])
    print(f"hybrid points {len(full)}")
    return full


def make_projector(full):
    lat0 = sum(p[0] for p in full) / len(full)
    lon0 = sum(p[1] for p in full) / len(full)
    m_lat = 111_320.0
    m_lon = 111_320.0 * math.cos(math.radians(lat0))
    en = [((p[1] - lon0) * m_lon, (p[0] - lat0) * m_lat) for p in full]
    dx, dy = en[-1][0] - en[0][0], en[-1][1] - en[0][1]
    ang = math.atan2(dx, dy)
    ca, sa = math.cos(-ang), math.sin(-ang)
    xy = [(e * ca - n * sa, e * sa + n * ca) for e, n in en]
    xs, ys = [p[0] for p in xy], [p[1] for p in xy]
    minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
    sx = (ARTBOARD_W - 2 * X_PAD) / max(maxx - minx, 1)
    sy = (Y1 - Y0) / max(maxy - miny, 1)
    # Align hike progress with +Y (down the page).
    flip_y = ys[-1] < ys[0]
    # When north maps downward (south-up / start-at-top), also flip X so the
    # result is a true 180° turn of a north-up map — not a mirror. Matches
    # Trailsplits-style overview: Glade/Te Anau on the start side, Sutherland west.
    flip_x = not flip_y

    def project_latlon(lat, lon):
        e = (lon - lon0) * m_lon
        n = (lat - lat0) * m_lat
        x = e * ca - n * sa
        y = e * sa + n * ca
        ax = X_PAD + (x - minx) * sx
        if flip_x:
            ax = ARTBOARD_W - ax
        ay = Y0 + ((maxy - y) if flip_y else (y - miny)) * sy
        return ax, ay

    art = [project_latlon(lat, lon) for lat, lon in full]
    meta = {
        "lat0": lat0,
        "lon0": lon0,
        "m_lat": m_lat,
        "m_lon": m_lon,
        "ang": ang,
        "ca": ca,
        "sa": sa,
        "minx": minx,
        "maxx": maxx,
        "miny": miny,
        "maxy": maxy,
        "sx": sx,
        "sy": sy,
        "flip_y": flip_y,
        "flip_x": flip_x,
    }
    return art, project_latlon, meta


def write_path_files(art, project_latlon):
    milford_d = path_d(art)
    join = {"x": round(art[0][0], 3), "y": round(art[0][1], 3)}
    t1, t2 = art[min(4, len(art) - 1)], art[min(12, len(art) - 1)]
    tangent = [
        {"x": round(t1[0], 3), "y": round(t1[1], 3)},
        {"x": round(t2[0], 3), "y": round(t2[1], 3)},
    ]
    finish = {"x": round(art[-1][0], 3), "y": round(art[-1][1], 3)}

    src = OUT_TS.read_text()
    lead_in = re.search(r"export const LEAD_IN_NORM[\s\S]*?\];\n", src).group(0)
    lead_stub = f"M720.50 -598.35 L{join['x']:.2f} {join['y']:.2f}"

    # Preserve boat constants if present (written alongside water rebuilds).
    boat_block = ""
    boat_m = re.search(
        r"(/\*\* DOC boat[\s\S]*?export const BOAT_PATH_D = `[^`]*`;\n)",
        src,
    )
    if boat_m:
        boat_block = boat_m.group(1) + "\n"

    # Preserve HomeTrail crop / lake-join constants when regenerating GPS path.
    crop_block = ""
    crop_m = re.search(
        r"(/\*\*\n \* /v2 HomeTrail[\s\S]*?export const LAKE_JOIN_TANGENT = \[[\s\S]*?\] as const;\n)",
        src,
    )
    if crop_m:
        crop_block = "\n" + crop_m.group(1) + "\n"
    else:
        crop_block = """
/**
 * /v2 HomeTrail visible map — Figma Frame 85 top (6207:1487 Group 81 offset),
 * bottom trimmed to Sandfly Point so the footer rests on the finish.
 */
export const TRAIL_CROP_Y_MIN = -282.5;
/** Sandfly Point / path end (same as MILFORD_FINISH.y). */
export const TRAIL_CROP_Y_MAX = 4039.95;
export const TRAIL_CROP_H = TRAIL_CROP_Y_MAX - TRAIL_CROP_Y_MIN;

/**
 * Where the /v2 hero lead-in meets the GPS boat track over Lake Te Anau
 * (near the top of the HomeTrail crop).
 */
export const LAKE_JOIN = { x: 290.88, y: -280.45 };
/** First samples after LAKE_JOIN — shapes the lead-in end tangent. */
export const LAKE_JOIN_TANGENT = [
  { x: 291.48, y: -273.76 },
  { x: 292.08, y: -267.07 },
] as const;
"""

    OUT_TS.write_text(
        f"""/** Figma Route frame artboard (node 6068:387). Height cropped to the finish waypoint so the footer meets the path end. */
export const ARTBOARD_W = {ARTBOARD_W};
/** Trail/cards crop: Glade → Sandfly finish. */
export const ARTBOARD_H = {ARTBOARD_H};
/** Top of extended frame (Te Anau Downs / boat approach above Glade). */
export const ARTBOARD_Y_MIN = {int(ARTBOARD_Y_MIN)};
/** Bottom of hike sandbox (past Sandfly into Milford Sound). */
export const ARTBOARD_Y_MAX = {int(ARTBOARD_Y_MAX)};
export const ARTBOARD_VIEW_H = ARTBOARD_Y_MAX - ARTBOARD_Y_MIN;
{crop_block}
/**
 * Milford Track projected into the Route frame (`scripts/build-milford-path.py`).
 * Spine from Trailsplits/OSM (Glade Wharf → Sandfly Point), plus personal
 * Sutherland Falls out-and-back.
 */
{boat_block}export const MILFORD_JOIN = {{ x: {join['x']}, y: {join['y']} }};

/** First points after the join — used so the lead-in ends with a matching tangent. */
export const MILFORD_JOIN_TANGENT = [
  {{ x: {tangent[0]['x']}, y: {tangent[0]['y']} }},
  {{ x: {tangent[1]['x']}, y: {tangent[1]['y']} }},
] as const;

{lead_in}
/** Milford Track GPS (Route-frame coordinates). */
export const MILFORD_PATH_D = `{milford_d}`;

/**
 * Join two path `d` strings into one continuous stroke. Drops the tail's opening
 * moveto point (already at the end of head) so the next draw command continues
 * the line without a zero-length kink at the join.
 */
export function mergePathD(head: string, tail: string): string {{
  const h = head.trim();
  const t = tail.trim();
  if (!h) return t;
  if (!t) return h;
  const rest = t.replace(/^[Mm]\\s*-?[\\d.]+\\s+-?[\\d.]+\\s*/, '');
  if (!rest) return h;
  return /^[LlHhVvCcSsQqTtAa]/.test(rest) ? `${{h}} ${{rest}}` : `${{h}} L${{rest}}`;
}}

/** Default continuous path: S-curve lead-in → Milford Track (single subpath). */
export const TRAIL_PATH_D = mergePathD(
  `{lead_stub}`,
  MILFORD_PATH_D,
);

/** Projected Sandfly Point (path end). */
export const MILFORD_FINISH = {{ x: {finish['x']}, y: {finish['y']} }};
"""
    )

    cards = OUT_CARDS.read_text()
    cards = re.sub(
        r"finish: \{ x: [^,]+, y: [^}]+ \}",
        f"finish: {{ x: {finish['x']}, y: {finish['y']} }}",
        cards,
        count=1,
    )
    cards = re.sub(
        r"Matches path end / Sandfly Point \([^)]+\)\.",
        f"Matches path end / Sandfly Point (MILFORD_FINISH ≈ {finish['x']}, {finish['y']}).",
        cards,
        count=1,
    )
    OUT_CARDS.write_text(cards)

    projected = {k: project_latlon(*ll) for k, ll in LANDMARKS.items()}
    # Boat sits on the lead-in above Glade (hero period area on /v2).
    boat = (617.0, -392.0)

    trips = OUT_TRIPS.read_text()
    # Boat photo is hand-placed on the /v2 lead-in (not Te Anau Downs pier coords).
    photos = f"""export const TRAIL_PHOTOS: TrailPhoto[] = [
  // On the spine just below the first Google card (measurement-setup bottom ≈ −32.5).
  photoAt('boat', 340, 90),
  photoAt('glade', {projected['glade'][0]:.0f}, {projected['glade'][1]:.0f}), // Glade Wharf
  photoAt('clinton', {projected['clinton'][0]:.0f}, {projected['clinton'][1]:.0f}), // Clinton Hut
  photoAt('mintaro', {projected['mintaro'][0]:.0f}, {projected['mintaro'][1]:.0f}), // Mintaro Hut
  photoAt('mackinnon', {projected['mackinnon'][0]:.0f}, {projected['mackinnon'][1]:.0f}), // Mackinnon Pass
  photoAt('waterfalls', {projected['sutherland'][0]:.0f}, {projected['sutherland'][1]:.0f}), // Sutherland Falls
  photoAt('dumpling', {projected['dumpling'][0]:.0f}, {projected['dumpling'][1]:.0f}), // Dumpling Hut
  photoAt('sandfly', {projected['sandfly'][0]:.1f}, {projected['sandfly'][1]:.0f}), // Sandfly Point / finish
];"""
    trips = re.sub(
        r"export const TRAIL_PHOTOS: TrailPhoto\[\] = \[[\s\S]*?\];",
        photos,
        trips,
        count=1,
    )

    OUT_TRIPS.write_text(trips)

    return join, finish, projected


def in_water_bbox(lat, lon):
    return WATER_LAT[0] <= lat <= WATER_LAT[1] and WATER_LON[0] <= lon <= WATER_LON[1]


def intersects_artboard(art):
    return any(
        -200 <= x <= ARTBOARD_W + 200
        and ARTBOARD_Y_MIN - 200 <= y <= ARTBOARD_Y_MAX + 200
        for x, y in art
    )


def ring_to_path(ring, project_latlon, simplify_m=80.0, smooth_iters=3):
    if len(ring) < 3:
        return None
    # GeoJSON rings are [lon, lat]
    pts = [(lat, lon) for lon, lat in ring]
    pts = [p for p in pts if in_water_bbox(*p)]
    if len(pts) < 3:
        return None
    simp = simplify(pts, min_m=simplify_m)
    if len(simp) < 3:
        return None
    art = [project_latlon(lat, lon) for lat, lon in simp]
    if not intersects_artboard(art):
        return None
    # Drop duplicate closing vertex if present — path_d_smooth re-closes.
    if len(art) >= 2 and art[0] == art[-1]:
        art = art[:-1]
    return path_d_smooth(art, closed=True, iterations=smooth_iters)


def line_to_path(line, project_latlon, simplify_m=40.0):
    pts = [(lat, lon) for lon, lat in line]
    pts = [p for p in pts if in_water_bbox(*p)]
    if len(pts) < 2:
        return None
    simp = simplify(pts, min_m=simplify_m)
    art = [project_latlon(lat, lon) for lat, lon in simp]
    if not intersects_artboard(art):
        return None
    return path_d_smooth(art, closed=False, iterations=2)


def boat_path_d(project_latlon):
    art = [project_latlon(lat, lon) for lat, lon in BOAT_WAYPOINTS]
    return path_d_smooth(art, closed=False, iterations=2)


def write_water(project_latlon):
    water = json.loads((RAW / "osm-water.json").read_text())
    lake_paths = []
    river_paths = []

    for el in water.get("elements", []):
        name = el.get("name", "water")
        kind = el.get("kind", "lake")
        gj = el.get("geojson") or {}
        gtype = gj.get("type")
        coords = gj.get("coordinates")
        if not coords:
            continue

        if gtype == "Polygon":
            # Te Anau: keep Boat Harbour indent — light simplify, light smooth.
            # Other lakes: a bit more simplify + Chaikin.
            if "Te Anau" in name:
                d = ring_to_path(coords[0], project_latlon, simplify_m=22, smooth_iters=1)
            else:
                d = ring_to_path(coords[0], project_latlon, simplify_m=28, smooth_iters=3)
            if d:
                lake_paths.append((name, d))
        elif gtype == "MultiPolygon":
            for poly in coords:
                if "Te Anau" in name:
                    d = ring_to_path(poly[0], project_latlon, simplify_m=22, smooth_iters=1)
                else:
                    d = ring_to_path(poly[0], project_latlon, simplify_m=28, smooth_iters=3)
                if d:
                    lake_paths.append((name, d))
        elif gtype == "LineString":
            d = line_to_path(coords, project_latlon)
            if d:
                river_paths.append((name, d))
        elif gtype == "MultiLineString":
            for line in coords:
                d = line_to_path(line, project_latlon)
                if d:
                    river_paths.append((name, d))

    boat_d = boat_path_d(project_latlon)
    downs = project_latlon(*LANDMARKS["te_anau_downs"])

    # Contour-matching cobalt language: faint fill + hairline stroke
    parts = [
        f'''<?xml version="1.0" encoding="UTF-8"?>
<svg preserveAspectRatio="none" overflow="visible" width="{ARTBOARD_W}" height="{ARTBOARD_VIEW_H}" viewBox="0 {ARTBOARD_Y_MIN} {ARTBOARD_W} {ARTBOARD_VIEW_H}" fill="none" xmlns="http://www.w3.org/2000/svg">
<g id="Water" fill="#3A6FD8" fill-opacity="0.22" stroke="#2F48D8" stroke-opacity="0.55" stroke-width="1.2">
'''
    ]  # viewBox covers Downs (top) through Milford Sound (bottom)
    for name, d in lake_paths:
        safe = name.replace('"', "")
        parts.append(f'  <path id="{safe}" d="{d}" />\n')
    parts.append("</g>\n")
    parts.append(
        '<g id="Rivers" fill="none" stroke="#3A6FD8" stroke-opacity="0.55" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round">\n'
    )
    for name, d in river_paths:
        safe = name.replace('"', "")
        parts.append(f'  <path id="{safe}" d="{d}" />\n')
    parts.append("</g>\n</svg>\n")
    OUT_WATER.write_text("".join(parts))
    print(f"water: {len(lake_paths)} lakes/sounds, {len(river_paths)} river strokes → {OUT_WATER}")

    # Land = artboard fill with lake/sound rings punched out (evenodd).
    outer = f"M0 {ARTBOARD_Y_MIN}H{ARTBOARD_W}V{ARTBOARD_Y_MAX}H0Z"
    land_d = outer + "".join(d for _, d in lake_paths)
    OUT_LAND.write_text(
        f'''<?xml version="1.0" encoding="UTF-8"?>
<svg preserveAspectRatio="none" overflow="visible" width="{ARTBOARD_W}" height="{ARTBOARD_VIEW_H}" viewBox="0 {ARTBOARD_Y_MIN} {ARTBOARD_W} {ARTBOARD_VIEW_H}" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path id="Land" fill="#FFFFFF" fill-rule="evenodd" d="{land_d}" />
</svg>
'''
    )
    print(f"land: white fill minus {len(lake_paths)} water rings → {OUT_LAND}")
    print(f"boat Downs→Glade: ({downs[0]:.0f},{downs[1]:.0f}) → Glade")
    return boat_d, downs


def main():
    full = build_hybrid()
    art, project_latlon, proj_meta = make_projector(full)
    print("art start", art[0], "end", art[-1])
    print(
        "art x",
        min(p[0] for p in art),
        max(p[0] for p in art),
        "y",
        min(p[1] for p in art),
        max(p[1] for p in art),
    )

    join, finish, projected = write_path_files(art, project_latlon)
    boat_d, downs = write_water(project_latlon)

    # write_path_files preserves any existing boat block; replace with the fresh stroke.
    boat_block = (
        "/** DOC boat Te Anau Downs → Glade Wharf (Route-frame). */\n"
        "/** Te Anau Downs Boat Harbour pier (OSM). */\n"
        f"export const TE_ANAU_DOWNS = {{ x: {downs[0]:.3f}, y: {downs[1]:.3f} }};\n"
        f"export const BOAT_PATH_D = `{boat_d}`;\n"
    )
    path_src = OUT_TS.read_text()
    path_src, n_boat = re.subn(
        r"/\*\* DOC boat[\s\S]*?export const BOAT_PATH_D = `[^`]*`;\n",
        boat_block,
        path_src,
        count=1,
    )
    if n_boat != 1:
        raise SystemExit(f"Expected to replace 1 boat block in {OUT_TS}, got {n_boat}")
    if "HIKE_FULL_PATH_D" not in path_src:
        path_src = path_src.replace(
            "/** Projected Sandfly Point (path end). */",
            "/**\n"
            " * Sandbox scroll spine: DOC boat Te Anau Downs → Glade, then the track to Sandfly.\n"
            " * South at top; scroll tip travels down (north along the trip).\n"
            " */\n"
            "export const HIKE_FULL_PATH_D = mergePathD(BOAT_PATH_D, MILFORD_PATH_D);\n\n"
            "/** Projected Sandfly Point (path end). */",
        )
    OUT_TS.write_text(path_src)

    # Export hybrid GPX for reference
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<gpx version="1.1" creator="kstew.co" xmlns="http://www.topografix.com/GPX/1/1">',
        "<trk><name>Milford hybrid (Trailsplits + Sutherland side trip)</name><trkseg>",
    ]
    for lat, lon in full:
        lines.append(f'<trkpt lat="{lat:.6f}" lon="{lon:.6f}"></trkpt>')
    lines.append("</trkseg></trk></gpx>")
    (GPX / "milford-hybrid.gpx").write_text("\n".join(lines))

    OUT_META.write_text(
        json.dumps(
            {
                "join": join,
                "finish": finish,
                "points": len(art),
                "landmarks": {
                    k: {"lat": LANDMARKS[k][0], "lon": LANDMARKS[k][1], "x": round(v[0], 1), "y": round(v[1], 1)}
                    for k, v in projected.items()
                },
                "projection": {k: (round(v, 6) if isinstance(v, float) else v) for k, v in proj_meta.items()},
                "sources": [
                    "trailsplits-milford-track.gpx",
                    "sutherland-falls-side-trip.gpx",
                ],
            },
            indent=2,
        )
    )
    print(f"wrote {OUT_TS} ({len(art)} pts)")
    for k, v in projected.items():
        print(f"  {k}: ({v[0]:.0f}, {v[1]:.0f})")


if __name__ == "__main__":
    main()
