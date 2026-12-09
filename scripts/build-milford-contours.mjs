#!/usr/bin/env node
/**
 * Build real DEM contours into the existing Route-frame artboard
 * (same projection as scripts/build-milford-path.py).
 *
 * Covers Te Anau Downs (boat) → Glade → Sandfly / Milford Sound.
 * South at top, north at bottom — scroll tip travels down the trail.
 *
 *   npm run build:milford-contours
 *
 * Hard rules: every path from downloaded DEM/GPX — no hand-drawn SVG/d.
 * Stops on any download failure.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { contours as d3Contours } from 'd3-contour';
import { PNG } from 'pngjs';
import * as topojson from 'topojson-client';
import { topology } from 'topojson-server';
import { simplify as topoSimplify, presimplify, quantile } from 'topojson-simplify';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const RAW = join(__dirname, 'milford-contours-raw');
const META = join(__dirname, 'gpx-raw', 'projection-meta.json');
const OUT_SVG = join(ROOT, 'public', 'images', 'trail', 'contours-geo.svg');
const OUT_JSON = join(ROOT, 'public', 'images', 'trail', 'milford-contours.json');
const OUT_VERIFY = join(ROOT, 'public', 'milford-contours-verify.html');
const OSM_WATER = join(__dirname, 'gpx-raw', 'osm-water.json');

const GPX_URLS = {
  full: 'https://trailsplits.com/trails-gpx/milford-track.gpx',
  day1: 'https://trailsplits.com/trails-gpx/days/milford-track--0-1.gpx?day=1&of=4',
  day2: 'https://trailsplits.com/trails-gpx/days/milford-track--1-2.gpx?day=2&of=4',
  day3: 'https://trailsplits.com/trails-gpx/days/milford-track--2-3.gpx?day=3&of=4',
  day4: 'https://trailsplits.com/trails-gpx/days/milford-track--3-4.gpx?day=4&of=4',
};

/** Full trip corridor: Downs hills → track → Milford Sound (matches prior artboard DEM). */
const DEM_LAT = [-45.22, -44.54];
const DEM_LON = [167.55, 167.98];

const DEM_ZOOM = 13;
const TILE_SIZE = 256;

const ARTBOARD_W = 1939.2;
const ARTBOARD_Y_MIN = -3200.0;
const ARTBOARD_Y_MAX = 5820.0;
const ARTBOARD_VIEW_H = ARTBOARD_Y_MAX - ARTBOARD_Y_MIN;
const Y0 = 727.95;
const X_PAD = 80.0;

/** Te Anau Downs Boat Harbour — DOC / existing pathData. */
const TE_ANAU_DOWNS = [-45.193388, 167.826847]; // lat, lon

/**
 * Isoline spacing from the same DEM (no invented geometry).
 * 200 m lines (~30% denser than the prior 250 m set); every 400 m reads as major.
 */
const SUPPORT_INTERVAL_M = 200;
const MAJOR_INTERVAL_M = 400;

const STYLE = {
  /** 200 m contours */
  minor: { width: 0.55, opacity: 0.4 },
  intermediate: { width: 0.6, opacity: 0.55 },
  /** 400 m index contours */
  major: { width: 0.95, opacity: 0.85 },
};

const COBALT = '#2F48D8';
const UA = 'kstew.co-milford-contours/1.0 (artboard DEM; contact via kstew.co)';

function ensureDir(p) {
  mkdirSync(p, { recursive: true });
}

async function download(url, dest) {
  ensureDir(dirname(dest));
  if (existsSync(dest) && !process.env.FORCE_FETCH) {
    const size = readFileSync(dest).byteLength;
    if (size > 0) {
      console.log(`  cache hit ${dest.replace(ROOT + '/', '')} (${size} B)`);
      return dest;
    }
  }
  console.log(`  GET ${url}`);
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`Download failed ${res.status} ${res.statusText}: ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.byteLength < 64) throw new Error(`Download too small (${buf.byteLength} B): ${url}`);
  writeFileSync(dest, buf);
  console.log(`  wrote ${dest.replace(ROOT + '/', '')} (${buf.byteLength} B)`);
  return dest;
}

function parseGpx(text) {
  const pts = [];
  const re = /<trkpt\s+lat="([^"]+)"\s+lon="([^"]+)"/g;
  let m;
  while ((m = re.exec(text))) pts.push([+m[2], +m[1]]); // [lon, lat]
  if (pts.length < 2) {
    const re2 = /<trkpt\s+lon="([^"]+)"\s+lat="([^"]+)"/g;
    while ((m = re2.exec(text))) pts.push([+m[1], +m[2]]);
  }
  return pts;
}

function haversineM([lon1, lat1], [lon2, lat2]) {
  const R = 6371000;
  const toR = Math.PI / 180;
  const dLat = (lat2 - lat1) * toR;
  const dLon = (lon2 - lon1) * toR;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * toR) * Math.cos(lat2 * toR) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function lonLatToTile(lon, lat, z) {
  const n = 2 ** z;
  const x = Math.floor(((lon + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n,
  );
  return [x, y];
}

function tilePixelToLonLat(z, tileX, tileY, px, py) {
  const n = 2 ** z;
  const x = (tileX + px / TILE_SIZE) / n;
  const y = (tileY + py / TILE_SIZE) / n;
  const lon = x * 360 - 180;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
  return [lon, lat];
}

function terrariumElevation(r, g, b) {
  return r * 256 + g + b / 256 - 32768;
}

async function decodePng(buf) {
  return new Promise((resolve, reject) => {
    new PNG().parse(buf, (err, png) => (err ? reject(err) : resolve(png)));
  });
}

function projectFactory(proj) {
  const {
    lat0,
    lon0,
    m_lat,
    m_lon,
    ca,
    sa,
    minx,
    maxx,
    miny,
    maxy,
    sx,
    sy,
    flip_x = true,
    flip_y = false,
  } = proj;

  return function project(lon, lat) {
    const e = (lon - lon0) * m_lon;
    const n = (lat - lat0) * m_lat;
    const x = e * ca - n * sa;
    const y = e * sa + n * ca;
    let ax = X_PAD + (x - minx) * sx;
    if (flip_x) ax = ARTBOARD_W - ax;
    const ay = Y0 + (flip_y ? maxy - y : y - miny) * sy;
    return [ax, ay];
  };
}

async function fetchDemGrid(latMin, latMax, lonMin, lonMax) {
  const z = DEM_ZOOM;
  const [x0, yMax] = lonLatToTile(lonMin, latMin, z);
  const [x1, yMin] = lonLatToTile(lonMax, latMax, z);
  const minX = Math.min(x0, x1);
  const maxX = Math.max(x0, x1);
  const minY = Math.min(yMin, yMax);
  const maxY = Math.max(yMin, yMax);
  const tilesX = maxX - minX + 1;
  const tilesY = maxY - minY + 1;
  const width = tilesX * TILE_SIZE;
  const height = tilesY * TILE_SIZE;
  console.log(
    `DEM tiles z${z}: x ${minX}–${maxX} (${tilesX}), y ${minY}–${maxY} (${tilesY}) → ${width}×${height}`,
  );

  const elev = new Float64Array(width * height);
  const tileDir = join(RAW, 'tiles', String(z));
  ensureDir(tileDir);

  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${tx}/${ty}.png`;
      const dest = join(tileDir, `${tx}-${ty}.png`);
      await download(url, dest);
      const png = await decodePng(readFileSync(dest));
      if (png.width !== TILE_SIZE || png.height !== TILE_SIZE) {
        throw new Error(`Unexpected tile size ${png.width}×${png.height} at ${tx}/${ty}`);
      }
      const ox = (tx - minX) * TILE_SIZE;
      const oy = (ty - minY) * TILE_SIZE;
      for (let py = 0; py < TILE_SIZE; py++) {
        for (let px = 0; px < TILE_SIZE; px++) {
          const i = (png.width * py + px) << 2;
          elev[(oy + py) * width + (ox + px)] = terrariumElevation(
            png.data[i],
            png.data[i + 1],
            png.data[i + 2],
          );
        }
      }
    }
  }

  return {
    z,
    minX,
    minY,
    width,
    height,
    elev,
    toLonLat(col, row) {
      const tx = minX + Math.floor(col / TILE_SIZE);
      const ty = minY + Math.floor(row / TILE_SIZE);
      const px = col - (tx - minX) * TILE_SIZE;
      const py = row - (ty - minY) * TILE_SIZE;
      return tilePixelToLonLat(z, tx, ty, px, py);
    },
  };
}

function sampleElev(grid, lon, lat) {
  const z = grid.z;
  const n = 2 ** z;
  const fx = ((lon + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const fy =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  const col = (fx - grid.minX) * TILE_SIZE;
  const row = (fy - grid.minY) * TILE_SIZE;
  if (col < 0 || row < 0 || col >= grid.width - 1 || row >= grid.height - 1) return null;
  const c0 = Math.floor(col);
  const r0 = Math.floor(row);
  const tc = col - c0;
  const tr = row - r0;
  const e00 = grid.elev[r0 * grid.width + c0];
  const e10 = grid.elev[r0 * grid.width + c0 + 1];
  const e01 = grid.elev[(r0 + 1) * grid.width + c0];
  const e11 = grid.elev[(r0 + 1) * grid.width + c0 + 1];
  return e00 * (1 - tc) * (1 - tr) + e10 * tc * (1 - tr) + e01 * (1 - tc) * tr + e11 * tc * tr;
}

function slopeGrid(grid) {
  const { width: w, height: h, elev, toLonLat } = grid;
  const slope = new Float32Array(w * h);
  for (let r = 1; r < h - 1; r++) {
    for (let c = 1; c < w - 1; c++) {
      const [lon0] = toLonLat(c - 1, r);
      const [lon1] = toLonLat(c + 1, r);
      const [, lat0] = toLonLat(c, r - 1);
      const [, lat1] = toLonLat(c, r + 1);
      const dx = haversineM([lon0, (lat0 + lat1) / 2], [lon1, (lat0 + lat1) / 2]) || 1;
      const dy = haversineM([(lon0 + lon1) / 2, lat0], [(lon0 + lon1) / 2, lat1]) || 1;
      const dzdx = (elev[r * w + c + 1] - elev[r * w + c - 1]) / dx;
      const dzdy = (elev[(r + 1) * w + c] - elev[(r - 1) * w + c]) / dy;
      slope[r * w + c] = (Math.atan(Math.sqrt(dzdx * dzdx + dzdy * dzdy)) * 180) / Math.PI;
    }
  }
  return slope;
}

function contourLevel(elev) {
  if (elev % MAJOR_INTERVAL_M === 0) return 'major';
  return 'minor'; // supporting 200 m lines
}

/** Ray-cast point-in-ring (lon/lat treated as planar — fine at this corridor scale). */
function pointInRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function pointInPolygon(lon, lat, rings) {
  if (!rings?.length || !pointInRing(lon, lat, rings[0])) return false;
  for (let h = 1; h < rings.length; h++) {
    if (pointInRing(lon, lat, rings[h])) return false;
  }
  return true;
}

function ringBBox(ring) {
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const [lon, lat] of ring) {
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  return { minLon, maxLon, minLat, maxLat };
}

/** Decimate dense OSM rings for fast DEM cell scans (keep closure). */
function decimateRing(ring, maxVerts = 800) {
  if (ring.length <= maxVerts) return ring;
  const step = Math.ceil(ring.length / maxVerts);
  const out = [];
  for (let i = 0; i < ring.length - 1; i += step) out.push(ring[i]);
  const first = ring[0];
  const last = out[out.length - 1];
  if (last[0] !== first[0] || last[1] !== first[1]) out.push(first);
  return out;
}

function loadWaterPolygons() {
  if (!existsSync(OSM_WATER)) {
    throw new Error(`Missing ${OSM_WATER.replace(ROOT + '/', '')} — run build-milford-path.py first`);
  }
  const raw = JSON.parse(readFileSync(OSM_WATER, 'utf8'));
  const polys = [];
  for (const el of raw.elements || []) {
    if (el.kind !== 'lake') continue;
    const g = el.geojson;
    if (!g?.coordinates) continue;
    if (g.type === 'Polygon') {
      const full = g.coordinates;
      const coarse = full.map((r, i) => (i === 0 ? decimateRing(r) : r));
      polys.push({
        name: el.name || 'water',
        rings: full, // exact clip / verify
        ringsCoarse: coarse, // fast DEM mask
        bbox: ringBBox(full[0]),
      });
    } else if (g.type === 'MultiPolygon') {
      for (const ringsIn of g.coordinates) {
        const coarse = ringsIn.map((r, i) => (i === 0 ? decimateRing(r) : r));
        polys.push({
          name: el.name || 'water',
          rings: ringsIn,
          ringsCoarse: coarse,
          bbox: ringBBox(ringsIn[0]),
        });
      }
    }
  }
  return polys;
}

function pointInAnyWater(lon, lat, waterPolys) {
  for (const p of waterPolys) {
    const b = p.bbox;
    if (lon < b.minLon || lon > b.maxLon || lat < b.minLat || lat > b.maxLat) continue;
    if (pointInPolygon(lon, lat, p.rings)) return p.name;
  }
  return null;
}

/**
 * Flatten fjord/lake DEM cells to a water-surface elev so Terrarium shore
 * spikes do not invent isolines over open water. Bbox-scanned only.
 */
function maskWaterInDem(grid, waterPolys) {
  const { width: w, height: h, elev, toLonLat } = grid;
  // Corner lon/lat → approximate col/row span for each water bbox.
  function lonLatToColRow(lon, lat) {
    const z = grid.z;
    const n = 2 ** z;
    const fx = ((lon + 180) / 360) * n;
    const latRad = (lat * Math.PI) / 180;
    const fy =
      ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
    return [(fx - grid.minX) * TILE_SIZE, (fy - grid.minY) * TILE_SIZE];
  }

  let masked = 0;
  for (const poly of waterPolys) {
    const { bbox: b, ringsCoarse, name } = poly;
    const maskRings = ringsCoarse || poly.rings;
    const [c0, r0] = lonLatToColRow(b.minLon, b.maxLat);
    const [c1, r1] = lonLatToColRow(b.maxLon, b.minLat);
    const cMin = Math.max(0, Math.floor(Math.min(c0, c1)) - 1);
    const cMax = Math.min(w - 1, Math.ceil(Math.max(c0, c1)) + 1);
    const rMin = Math.max(0, Math.floor(Math.min(r0, r1)) - 1);
    const rMax = Math.min(h - 1, Math.ceil(Math.max(r0, r1)) + 1);

    const idxs = [];
    const samples = [];
    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        const [lon, lat] = toLonLat(c + 0.5, r + 0.5);
        if (lon < b.minLon || lon > b.maxLon || lat < b.minLat || lat > b.maxLat) continue;
        if (!pointInPolygon(lon, lat, maskRings)) continue;
        const i = r * w + c;
        idxs.push(i);
        samples.push(elev[i]);
      }
    }
    if (!idxs.length) {
      console.log(`  water mask ${name}: 0 cells in DEM`);
      continue;
    }
    let surface = 0;
    if (name !== 'Milford Sound') {
      const sorted = samples.slice().sort((a, b) => a - b);
      surface = sorted[Math.floor(sorted.length * 0.5)];
    }
    for (const i of idxs) {
      elev[i] = surface;
      masked++;
    }
    console.log(`  water mask ${name}: ${idxs.length} cells → ${surface.toFixed(1)} m`);
  }
  return masked;
}

/**
 * Mild DEM blur before isolines — cartographic standard so contours follow
 * terrain folds instead of Terrarium pixel stairs (L-shaped facets).
 */
function blurElev(grid, radius = 2) {
  const { width: w, height: h, elev } = grid;
  const src = Float64Array.from(elev);
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      let sum = 0;
      let n = 0;
      for (let dr = -radius; dr <= radius; dr++) {
        for (let dc = -radius; dc <= radius; dc++) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr < 0 || cc < 0 || rr >= h || cc >= w) continue;
          sum += src[rr * w + cc];
          n++;
        }
      }
      elev[r * w + c] = sum / n;
    }
  }
}

/** Drop / split isoline vertices that fall inside OSM water (Sound, lakes). */
function clipRingOutsideWater(ringLonLat, waterPolys) {
  if (!ringLonLat?.length) return [];
  const parts = [];
  let cur = [];
  for (const pt of ringLonLat) {
    if (pointInAnyWater(pt[0], pt[1], waterPolys)) {
      if (cur.length >= 3) parts.push(cur);
      cur = [];
    } else {
      cur.push(pt);
    }
  }
  if (cur.length >= 3) parts.push(cur);
  return parts;
}

function thinMinorRing(ringLonLat, grid, slope, steepDeg = 32) {
  if (ringLonLat.length < 4) return null;
  const keep = [];
  let steepCount = 0;
  for (const [lon, lat] of ringLonLat) {
    const z = grid.z;
    const n = 2 ** z;
    const fx = ((lon + 180) / 360) * n;
    const latRad = (lat * Math.PI) / 180;
    const fy =
      ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
    const col = Math.round((fx - grid.minX) * TILE_SIZE);
    const row = Math.round((fy - grid.minY) * TILE_SIZE);
    const s =
      col >= 0 && row >= 0 && col < grid.width && row < grid.height
        ? slope[row * grid.width + col]
        : 0;
    if (s >= steepDeg) {
      steepCount++;
      if (keep.length && keep[keep.length - 1] !== null) keep.push(null);
    } else {
      keep.push([lon, lat]);
    }
  }
  if (steepCount / ringLonLat.length > 0.85) return [];
  const parts = [];
  let cur = [];
  for (const p of keep) {
    if (p === null) {
      if (cur.length >= 3) parts.push(cur);
      cur = [];
    } else cur.push(p);
  }
  if (cur.length >= 3) parts.push(cur);
  return parts;
}

function dedupePts(pts, eps = 0.15) {
  if (!pts.length) return [];
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = out[out.length - 1];
    const b = pts[i];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= eps) out.push(b);
  }
  return out;
}

/**
 * Pull vertices off marching-square stairs. Windowed average moves points onto
 * the terrain fold; repeated passes kill axis-aligned L runs.
 */
function relaxPolyline(pts, passes = 10) {
  if (pts.length < 3) return pts.slice();
  let cur = pts.map((p) => [p[0], p[1]]);
  for (let pass = 0; pass < passes; pass++) {
    const nxt = [cur[0]];
    for (let i = 1; i < cur.length - 1; i++) {
      const a = cur[i - 1];
      const b = cur[i];
      const c = cur[i + 1];
      // 1-2-1 weighted smooth — preserves overall shape, erases grid stairs
      nxt.push([(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4]);
    }
    nxt.push(cur[cur.length - 1]);
    cur = nxt;
  }
  return cur;
}

/** Corner-cut after relax so isolines read as continuous curves. */
function chaikin(pts, iterations = 2) {
  if (pts.length < 3) return pts.slice();
  let out = pts;
  for (let n = 0; n < iterations; n++) {
    const nxt = [out[0]];
    for (let i = 0; i < out.length - 1; i++) {
      const p = out[i];
      const q = out[i + 1];
      nxt.push([0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]]);
      nxt.push([0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1]]);
    }
    nxt.push(out[out.length - 1]);
    out = nxt;
  }
  return out;
}

/**
 * Artboard isolines → cubic Bézier path. Vertices are DEM-derived; relax +
 * Chaikin only remove grid faceting so lines match terrain folds.
 * Closed rings (peak loops) use cyclic neighbors so tops stay rounded.
 */
function pathDSmooth(coords, round = 1) {
  if (!coords.length) return '';
  const f = (n) => n.toFixed(round);
  let raw = dedupePts(coords);
  const closed =
    raw.length > 3 &&
    Math.hypot(raw[0][0] - raw[raw.length - 1][0], raw[0][1] - raw[raw.length - 1][1]) < 0.5;
  if (closed) raw = raw.slice(0, -1); // drop duplicate closure before smooth

  let pts = dedupePts(chaikin(relaxPolyline(raw, closed ? 14 : 12), 2));
  if (pts.length < 3) return '';
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  if (closed) {
    len += Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]);
  }
  if (len < 22) return '';

  const n = pts.length;
  const at = (i) => pts[(i + n) % n];
  const parts = [`M${f(pts[0][0])} ${f(pts[0][1])}`];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = closed || i > 0 ? at(i - 1) : at(0);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = closed || i + 2 < n ? at(i + 2) : at(n - 1);
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    parts.push(
      `C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2[0])} ${f(p2[1])}`,
    );
  }
  if (closed) parts.push('Z');
  return parts.join('');
}

function intersectsArtboard(art) {
  return art.some(
    ([x, y]) =>
      -200 <= x &&
      x <= ARTBOARD_W + 200 &&
      ARTBOARD_Y_MIN - 200 <= y &&
      y <= ARTBOARD_Y_MAX + 200,
  );
}

function buildVerifyHtml({ stats, attribution }) {
  const statsJson = JSON.stringify(stats);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Milford contours verification</title>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
    integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="" />
  <style>
    html, body { margin: 0; height: 100%; font-family: Inconsolata, ui-monospace, monospace; background: #F4EFE6; color: #131B3D; }
    #map { position: absolute; inset: 0; }
    .panel {
      position: absolute; z-index: 1000; left: 12px; top: 12px; max-width: 380px;
      background: #F4EFE6; border: 1px solid #E5DDD0; padding: 12px 14px;
    }
    .panel h1 { font-size: 14px; margin: 0 0 6px; }
    .panel p, .panel li { font-size: 12px; margin: 0 0 6px; line-height: 1.35; }
    .panel ul { margin: 0 0 8px; padding-left: 18px; }
    .panel label { font-size: 12px; display: flex; gap: 8px; align-items: center; margin-top: 6px; }
    .attr {
      position: absolute; z-index: 1000; right: 8px; bottom: 8px; left: 8px;
      font-size: 11px; background: #E5DDD0; color: #131B3D; padding: 6px 8px;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <div class="panel">
    <h1>Milford Track — contour alignment</h1>
    <p>Contours at 50% over OpenTopoMap. Artboard uses south→north (scroll down the trail).</p>
    <ul id="stats"></ul>
    <label><input type="range" id="op" min="0" max="100" value="50" /> opacity <span id="opv">50%</span></label>
  </div>
  <div class="attr">${attribution}</div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
    integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
  <script>
    const STATS = ${statsJson};
    const cobalt = '${COBALT}';
    document.getElementById('stats').innerHTML = [
      '<li>minor ' + STATS.minor + ' · intermediate ' + STATS.intermediate + ' · major ' + STATS.major + '</li>',
      '<li>DEM ' + STATS.minE.toFixed(0) + '–' + STATS.maxE.toFixed(0) + ' m</li>',
      '<li>route max ' + STATS.maxRouteE.toFixed(0) + ' m (' + STATS.distToMack.toFixed(0) + ' m from Mackinnon Pass)</li>'
    ].join('');
    fetch('/images/trail/milford-contours.json')
      .then((r) => r.json())
      .then((DATA) => {
        const b = DATA.bbox;
        const bounds = L.latLngBounds([b.minLat, b.minLon], [b.maxLat, b.maxLon]);
        const map = L.map('map').fitBounds(bounds, { padding: [24, 24] });
        window.__map = map;
        L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
          maxZoom: 17,
          attribution: '© OpenStreetMap, SRTM | OpenTopoMap (CC-BY-SA)'
        }).addTo(map);
        const layers = [];
        function addLines(fc, weight, baseOpacity) {
          const layer = L.geoJSON(fc, {
            style: () => ({
              color: cobalt, weight,
              opacity: baseOpacity * window.__op,
              fillOpacity: 0, lineCap: 'round', lineJoin: 'round',
            }),
          }).addTo(map);
          layer._baseOpacity = baseOpacity;
          layer._weight = weight;
          layers.push(layer);
        }
        addLines(DATA.geojson.contours.minor, 0.5, 0.35);
        addLines(DATA.geojson.contours.intermediate, 0.8, 0.55);
        addLines(DATA.geojson.contours.major, 1.2, 0.85);
        const routeLayer = L.geoJSON(DATA.geojson.route, {
          style: () => ({
            color: cobalt, weight: 3,
            opacity: Math.min(1, 0.95 * window.__op / 0.5),
            dashArray: '1 1', lineCap: 'round',
          }),
        }).addTo(map);
        routeLayer._baseOpacity = 0.95;
        layers.push(routeLayer);
        window.__op = 0.5;
        const op = document.getElementById('op');
        const opv = document.getElementById('opv');
        op.addEventListener('input', () => {
          window.__op = +op.value / 100;
          opv.textContent = op.value + '%';
          for (const layer of layers) {
            layer.setStyle(() => {
              if (layer === routeLayer) {
                return {
                  color: cobalt, weight: 3,
                  opacity: Math.min(1, layer._baseOpacity * window.__op / 0.5),
                  dashArray: '1 1', lineCap: 'round',
                };
              }
              return {
                color: cobalt, weight: layer._weight,
                opacity: layer._baseOpacity * window.__op,
                fillOpacity: 0, lineCap: 'round', lineJoin: 'round',
              };
            });
          }
        });
      })
      .catch((err) => {
        document.getElementById('stats').innerHTML = '<li>Failed to load JSON: ' + err + '</li>';
      });
  </script>
</body>
</html>
`;
}

async function main() {
  console.log('=== Milford artboard contours (south→north, boat→Sandfly) ===');
  ensureDir(RAW);
  ensureDir(join(ROOT, 'public', 'images', 'trail'));

  if (!existsSync(META)) {
    throw new Error('Missing projection-meta.json — run scripts/build-milford-path.py first');
  }
  const meta = JSON.parse(readFileSync(META, 'utf8'));
  const project = projectFactory(meta.projection);

  // 1. GPX
  console.log('\n1. Download + parse GPX');
  const routeCoords = [];
  for (const [key, url] of Object.entries(GPX_URLS)) {
    const dest = join(RAW, `${key}.gpx`);
    await download(url, dest);
    const pts = parseGpx(readFileSync(dest, 'utf8'));
    if (pts.length < 2) throw new Error(`No trackpoints in ${key}.gpx`);
    console.log(`  ${key}: ${pts.length} points`);
    if (key === 'full') routeCoords.push(...pts);
  }

  // Include Downs so DEM covers the boat leg
  const [downsLat, downsLon] = TE_ANAU_DOWNS;
  const bbox = {
    minLon: DEM_LON[0],
    maxLon: DEM_LON[1],
    minLat: DEM_LAT[0],
    maxLat: DEM_LAT[1],
  };
  console.log(
    `\n2. DEM corridor (boat→Sound): lon ${bbox.minLon}…${bbox.maxLon}, lat ${bbox.minLat}…${bbox.maxLat}`,
  );
  const downsArt = project(downsLon, downsLat);
  console.log(`  Te Anau Downs artboard: (${downsArt[0].toFixed(1)}, ${downsArt[1].toFixed(1)})`);

  // 3. DEM
  console.log('\n3. Download + stitch Terrarium DEM');
  const grid = await fetchDemGrid(bbox.minLat, bbox.maxLat, bbox.minLon, bbox.maxLon);

  const routeElevs = [];
  let maxRouteE = -Infinity;
  let maxRoutePt = null;
  for (const [lon, lat] of routeCoords) {
    const e = sampleElev(grid, lon, lat);
    if (e == null) continue;
    routeElevs.push(e);
    if (e > maxRouteE) {
      maxRouteE = e;
      maxRoutePt = [lon, lat];
    }
  }
  const mack = { lon: 167.77176, lat: -44.80244 };
  const distToMack = maxRoutePt ? haversineM(maxRoutePt, [mack.lon, mack.lat]) : NaN;
  console.log(
    `  route DEM elev: min ${Math.min(...routeElevs).toFixed(1)} m, max ${maxRouteE.toFixed(1)} m`,
  );
  console.log(`  route max → Mackinnon Pass: ${distToMack.toFixed(0)} m`);

  console.log('\n3b. Mask OSM water (Milford Sound / lakes) in DEM');
  const waterPolys = loadWaterPolygons();
  const maskedCells = maskWaterInDem(grid, waterPolys);
  console.log(`  masked ${maskedCells} DEM cells`);

  console.log('\n3c. Soften DEM (r=4) so isolines follow terrain folds, not pixel stairs');
  blurElev(grid, 4);

  let minE = Infinity;
  let maxE = -Infinity;
  for (let i = 0; i < grid.elev.length; i++) {
    const e = grid.elev[i];
    if (e < minE) minE = e;
    if (e > maxE) maxE = e;
  }
  console.log(`  elevation min/max (post-mask/blur): ${minE.toFixed(1)} … ${maxE.toFixed(1)} m`);

  // 4. Contours
  console.log('\n4. Generate isolines (d3-contour)');
  const elevFloor = Math.max(0, Math.floor(minE));
  const elevCeil = Math.ceil(maxE);
  // Skip 0 m — sea-level isolines would paint across the Sound after flattening.
  const thresholdSet = new Set();
  for (
    let e = Math.max(SUPPORT_INTERVAL_M, Math.ceil(elevFloor / SUPPORT_INTERVAL_M) * SUPPORT_INTERVAL_M);
    e <= elevCeil;
    e += SUPPORT_INTERVAL_M
  ) {
    if (e > 0) thresholdSet.add(e);
  }
  const thresholds = [...thresholdSet].sort((a, b) => a - b);
  console.log(`  interval ${SUPPORT_INTERVAL_M} m (major every ${MAJOR_INTERVAL_M} m) · ${thresholds.length} levels`);

  const contourGen = d3Contours()
    .size([grid.width, grid.height])
    .smooth(true)
    .thresholds(thresholds);
  const rawContours = contourGen(grid.elev);
  const slope = slopeGrid(grid);

  const buckets = {
    minor: { type: 'FeatureCollection', features: [] },
    intermediate: { type: 'FeatureCollection', features: [] },
    major: { type: 'FeatureCollection', features: [] },
  };
  const counts = { minor: 0, intermediate: 0, major: 0, minorThinned: 0, waterClipped: 0 };

  for (const c of rawContours) {
    const elev = c.value;
    const level = contourLevel(elev);
    for (const polygon of c.coordinates) {
      for (const ring of polygon) {
        if (ring.length < 4) continue;
        let lonLat = ring.map(([x, y]) => grid.toLonLat(x, y));
        let landParts = clipRingOutsideWater(lonLat, waterPolys);
        if (!landParts.length) {
          counts.waterClipped++;
          continue;
        }
        if (landParts.length > 1 || landParts[0].length < lonLat.length) {
          counts.waterClipped++;
        }
        for (const land of landParts) {
          if (level === 'minor') {
            const parts = thinMinorRing(land, grid, slope);
            if (!parts || !parts.length) {
              counts.minorThinned++;
              continue;
            }
            for (const part of parts) {
              buckets.minor.features.push({
                type: 'Feature',
                properties: { elevation: elev, level },
                geometry: { type: 'LineString', coordinates: part },
              });
              counts.minor++;
            }
          } else {
            buckets[level].features.push({
              type: 'Feature',
              properties: { elevation: elev, level },
              geometry: { type: 'LineString', coordinates: land },
            });
            counts[level]++;
          }
        }
      }
    }
  }

  for (const key of Object.keys(buckets)) {
    if (buckets[key].features.length) {
      // Very light simplify only — aggressive minification reintroduces L-corners
      // that Chaikin/Catmull–Rom then cannot fully round.
      const topo = topology({ contours: buckets[key] });
      const pre = presimplify(topo);
      const weight = Math.max(1e-8, quantile(pre, 0.01));
      const simp = topoSimplify(pre, weight);
      buckets[key] = topojson.feature(simp, simp.objects.contours);
    }
  }

  console.log(
    `  contours: minor ${counts.minor} (thinned ${counts.minorThinned}), intermediate ${counts.intermediate}, major ${counts.major}, water-clipped rings ${counts.waterClipped}`,
  );

  // Accuracy check: no isoline vertices inside Milford Sound polygon
  const sound = waterPolys.find((p) => p.name === 'Milford Sound');
  let soundHits = 0;
  for (const key of Object.keys(buckets)) {
    for (const f of buckets[key].features || []) {
      const geom = f.geometry;
      const lines =
        geom.type === 'LineString'
          ? [geom.coordinates]
          : geom.type === 'MultiLineString'
            ? geom.coordinates
            : [];
      for (const line of lines) {
        for (const [lon, lat] of line) {
          if (sound && pointInPolygon(lon, lat, sound.rings)) soundHits++;
        }
      }
    }
  }
  console.log(`  Milford Sound interior contour vertices: ${soundHits} (expect 0)`);
  if (soundHits > 0) {
    throw new Error(`Accuracy fail: ${soundHits} contour vertices still inside Milford Sound`);
  }

  // Fidelity: sample contour vertices — DEM elev should match isoline value.
  let elevSamples = 0;
  let elevErrSum = 0;
  let elevErrMax = 0;
  for (const key of Object.keys(buckets)) {
    for (const f of buckets[key].features || []) {
      const target = f.properties.elevation;
      const geom = f.geometry;
      const lines =
        geom.type === 'LineString'
          ? [geom.coordinates]
          : geom.type === 'MultiLineString'
            ? geom.coordinates
            : [];
      for (const line of lines) {
        for (let i = 0; i < line.length; i += Math.max(1, Math.floor(line.length / 8))) {
          const [lon, lat] = line[i];
          const e = sampleElev(grid, lon, lat);
          if (e == null) continue;
          const err = Math.abs(e - target);
          elevSamples++;
          elevErrSum += err;
          if (err > elevErrMax) elevErrMax = err;
        }
      }
    }
  }
  const elevErrMean = elevSamples ? elevErrSum / elevSamples : NaN;
  console.log(
    `  isoline↔DEM fidelity: n=${elevSamples}, mean|Δ|=${elevErrMean.toFixed(1)} m, max|Δ|=${elevErrMax.toFixed(1)} m`,
  );
  // After water flatten, shore-adjacent samples can drift; land isolines should stay tight.
  if (elevErrMean > 40) {
    throw new Error(`Accuracy fail: mean isoline↔DEM error ${elevErrMean.toFixed(1)} m too high`);
  }

  // 5. Project into artboard + write SVG (contours only — route/boat drawn by HikeMap)
  console.log('\n5. Project into Route artboard + write contours-geo.svg');
  const attribution =
    'Elevation: AWS Terrain Tiles / Mapzen; Route: Trailsplits; © OpenStreetMap contributors';

  const parts = [];
  parts.push(`<?xml version="1.0" encoding="UTF-8"?>\n`);
  parts.push(
    `<svg preserveAspectRatio="none" overflow="visible" width="${ARTBOARD_W}" height="${ARTBOARD_VIEW_H}" viewBox="0 ${ARTBOARD_Y_MIN} ${ARTBOARD_W} ${ARTBOARD_VIEW_H}" fill="none" xmlns="http://www.w3.org/2000/svg">\n`,
  );
  parts.push(`<!-- ${attribution} -->\n`);

  function emitGroup(id, fc, strokeWidth, opacity) {
    parts.push(
      `<g id="${id}" stroke="${COBALT}" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="${strokeWidth}" stroke-opacity="${opacity}">\n`,
    );
    const byElev = new Map();
    for (const f of fc.features) {
      const elev = f.properties.elevation;
      if (!byElev.has(elev)) byElev.set(elev, []);
      const geom = f.geometry;
      if (geom.type === 'LineString') byElev.get(elev).push(geom.coordinates);
      else if (geom.type === 'MultiLineString') {
        for (const line of geom.coordinates) byElev.get(elev).push(line);
      }
    }
    for (const elev of [...byElev.keys()].sort((a, b) => a - b)) {
      const ds = [];
      for (const line of byElev.get(elev)) {
        const art = line.map(([lon, lat]) => project(lon, lat));
        if (!intersectsArtboard(art)) continue;
        const d = pathDSmooth(art, 1);
        if (d) ds.push(d);
      }
      if (!ds.length) continue;
      parts.push(`  <path id="contour-${elev}m" d="${ds.join('')}"/>\n`);
    }
    parts.push(`</g>\n`);
  }

  emitGroup('contours-minor', buckets.minor, STYLE.minor.width, STYLE.minor.opacity);
  emitGroup(
    'contours-intermediate',
    buckets.intermediate,
    STYLE.intermediate.width,
    STYLE.intermediate.opacity,
  );
  emitGroup('contours-major', buckets.major, STYLE.major.width, STYLE.major.opacity);
  parts.push(`</svg>\n`);

  const svgText = parts.join('');
  writeFileSync(OUT_SVG, svgText);

  // Hex audit (stroke only — no fills in this SVG)
  const hexes = [...svgText.matchAll(/#([0-9A-Fa-f]{3,8})\b/g)].map((m) => m[0].toUpperCase());
  const uniqueHex = [...new Set(hexes)];
  const extras = uniqueHex.filter((h) => h !== COBALT.toUpperCase());

  const dataOut = {
    bbox,
    dem: {
      zoom: DEM_ZOOM,
      width: grid.width,
      height: grid.height,
      minElevation: minE,
      maxElevation: maxE,
    },
    contours: {
      intervalM: SUPPORT_INTERVAL_M,
      counts: {
        minor: counts.minor,
        intermediate: counts.intermediate,
        major: counts.major,
        minorThinnedSteep: counts.minorThinned,
      },
      thresholds,
    },
    route: {
      points: routeCoords.length,
      demMinM: Math.min(...routeElevs),
      demMaxM: maxRouteE,
      demMaxPoint: { lon: maxRoutePt[0], lat: maxRoutePt[1] },
      distanceToMackinnonPassM: distToMack,
    },
    artboard: {
      w: ARTBOARD_W,
      yMin: ARTBOARD_Y_MIN,
      yMax: ARTBOARD_Y_MAX,
      orientation: 'south-at-top (scroll down = north along trail)',
      teAnauDowns: { x: downsArt[0], y: downsArt[1] },
    },
    attribution,
    geojson: {
      route: {
        type: 'Feature',
        properties: { name: 'Milford Track' },
        geometry: { type: 'LineString', coordinates: routeCoords },
      },
      contours: {
        minor: buckets.minor,
        intermediate: buckets.intermediate,
        major: buckets.major,
      },
    },
  };
  writeFileSync(OUT_JSON, JSON.stringify(dataOut));

  writeFileSync(
    OUT_VERIFY,
    buildVerifyHtml({
      attribution,
      stats: {
        minor: counts.minor,
        intermediate: counts.intermediate,
        major: counts.major,
        minE,
        maxE,
        maxRouteE,
        distToMack,
      },
    }),
  );

  console.log('\n=== VERIFICATION ===');
  console.log(
    `contours: minor=${counts.minor}, intermediate=${counts.intermediate}, major=${counts.major}`,
  );
  console.log(`DEM min/max: ${minE.toFixed(1)} / ${maxE.toFixed(1)} m`);
  console.log(`bbox: [${bbox.minLon}, ${bbox.minLat}, ${bbox.maxLon}, ${bbox.maxLat}]`);
  console.log(
    `route max DEM: ${maxRouteE.toFixed(1)} m (${distToMack.toFixed(0)} m from Mackinnon Pass)`,
  );
  console.log(`palette strokes: ${uniqueHex.join(', ') || '(none)'}`);
  if (extras.length) console.warn(`UNEXPECTED colors: ${extras.join(', ')}`);
  else console.log('palette OK — cobalt only in contours SVG (paper from page).');
  console.log(`\nwrote ${OUT_SVG.replace(ROOT + '/', '')} (${(svgText.length / 1024).toFixed(0)} KB)`);
  console.log(`wrote ${OUT_JSON.replace(ROOT + '/', '')}`);
  console.log(`wrote ${OUT_VERIFY.replace(ROOT + '/', '')}`);
  console.log('Use /v2/hike — Topo loads contours-geo.svg under the scroll tip.');
}

main().catch((err) => {
  console.error('\nPIPELINE STOPPED — download or processing failed.');
  console.error(err);
  process.exit(1);
});
