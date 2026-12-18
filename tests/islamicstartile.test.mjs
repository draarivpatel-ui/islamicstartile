import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(import.meta.url);
const engine = require('../src/islamicstartile_engine.js');

let assertionCount = 0;

function ok(value, message) {
  assertionCount += 1;
  assert.ok(value, message);
}

function equal(actual, expected, message) {
  assertionCount += 1;
  assert.equal(actual, expected, message);
}

function notEqual(actual, expected, message) {
  assertionCount += 1;
  assert.notEqual(actual, expected, message);
}

function deepEqual(actual, expected, message) {
  assertionCount += 1;
  assert.deepEqual(actual, expected, message);
}

function throwsChecked(fn, pattern, message) {
  assertionCount += 1;
  assert.throws(fn, pattern, message);
}

function matchChecked(value, pattern, message) {
  assertionCount += 1;
  assert.match(value, pattern, message);
}

function closeTo(actual, expected, tolerance, message) {
  assertionCount += 1;
  const delta = Number.isFinite(actual) ? Math.abs(actual - expected) : Infinity;
  assert.ok(delta <= tolerance, (message || 'value') + ' expected ' + actual + ' to be within ' + tolerance + ' of ' + expected);
}

function finite(value, message) {
  assertionCount += 1;
  assert.ok(Number.isFinite(value), message);
}

function finitePoint(p, label) {
  finite(p && p.x, label + '.x must be finite');
  finite(p && p.y, label + '.y must be finite');
}

function configFor(tessellation, overrides = {}) {
  return engine.normalizeConfig(Object.assign({
    tessellation,
    thetaDeg: 45,
    delta: 0,
    ribbonWidthMm: 3,
    cols: 1,
    rows: 1,
    edgeLengthMm: 40,
    showConstruction: true,
    palette: 'alhambra_cobalt_gold',
    theme: 'dark',
    title: 'Deterministic test fixture'
  }, overrides));
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function pointKey(p) {
  return p.x.toFixed(8) + ':' + p.y.toFixed(8);
}

function regularArea(sides, edgeLengthMm) {
  return sides * edgeLengthMm * edgeLengthMm / (4 * Math.tan(Math.PI / sides));
}

function expectedInteriorAngle(sides) {
  return (sides - 2) * 180 / sides;
}

function totalSidesForCell(family) {
  if (family === 'square_4444') return 4;
  if (family === 'hex_666') return 6;
  if (family === 'oct_sq_488') return 12;
  if (family === 'dodec_hex_4612') return 36;
  throw new Error('unexpected family ' + family);
}

function computeSmallHankin(family, thetaDeg, delta = 0, edgeLengthMm = 40) {
  const cfg = configFor(family, { thetaDeg, delta, edgeLengthMm, cols: 1, rows: 1 });
  const tessellation = engine.generateTessellation(cfg);
  const hankin = engine.computeHankin(tessellation, cfg);
  return { cfg, tessellation, hankin };
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function assertXmlWellFormed(xml) {
  const stack = [];
  let tagCount = 0;
  for (const match of xml.matchAll(/<[^>]+>/g)) {
    const token = match[0];
    tagCount += 1;
    if (token.startsWith('<?') || token.startsWith('<!')) continue;
    if (token.startsWith('</')) {
      const closing = token.slice(2, -1).trim();
      ok(stack.length > 0, 'closing tag ' + closing + ' has an open tag');
      const expected = stack.pop();
      equal(closing, expected, 'closing tag order must be nested correctly');
    } else {
      const nameMatch = token.match(/^<([A-Za-z_][A-Za-z0-9_.:-]*)/);
      ok(Boolean(nameMatch), 'tag token has a valid name');
      if (!token.endsWith('/>') && nameMatch) stack.push(nameMatch[1]);
    }
  }
  ok(tagCount > 0, 'XML document contains tags');
  equal(stack.length, 0, 'all XML tags must be closed');
}

function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let z = state;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}

function rounded(value, places) {
  const scale = 10 ** places;
  return Math.round(value * scale) / scale;
}

test('engine API, constants, presets, and configuration schema are complete', () => {
  const functionNames = [
    'normalizeConfig',
    'validateConfig',
    'generateTessellation',
    'computeHankin',
    'analyzeInterlace',
    'buildStudioModel',
    'singlePolygonDiagram',
    'sweepTheta',
    'exportSVG',
    'exportCSV',
    'exportMarkdown',
    'createWorkspace',
    'serializeWorkspace',
    'parseWorkspace',
    'workspaceChecksum',
    'measurePolygon',
    'polygonPoints',
    'interiorAngleDeg',
    'solveCounterRays',
    'ribbonRectangle',
    'traceStrands'
  ];
  for (const name of functionNames) {
    equal(typeof engine[name], 'function', name + ' must be exported as a function');
  }
  matchChecked(engine.VERSION, /^\d+\.\d+\.\d+$/, 'engine version must be semantic');
  deepEqual(Object.keys(engine.TESSELLATION_FAMILIES).sort(), [
    'dodec_hex_4612',
    'hex_666',
    'oct_sq_488',
    'square_4444'
  ], 'exactly four documented tessellation families must be present');
  ok(Object.keys(engine.PALETTES).length >= 4, 'at least four palettes are available');
  ok(Object.keys(engine.PRESETS).length >= 6, 'at least six architectural presets are available');

  for (const [key, preset] of Object.entries(engine.PRESETS)) {
    equal(preset.key, key, 'preset key must match its registry key');
    ok(typeof preset.label === 'string' && preset.label.length > 4, key + ' has a human label');
    ok(typeof preset.description === 'string' && preset.description.length > 12, key + ' has a useful description');
    const normalized = engine.normalizeConfig(preset.config);
    deepEqual(normalized, Object.assign({}, engine.DEFAULT_CONFIG, preset.config), key + ' normalizes exactly against defaults');
    ok(engine.TESSELLATION_FAMILIES[normalized.tessellation], key + ' uses a known tessellation');
    ok(engine.PALETTES[normalized.palette], key + ' uses a known palette');
  }

  const boundary = engine.normalizeConfig({
    tessellation: 'square_4444',
    thetaDeg: 15,
    delta: 0,
    ribbonWidthMm: 0.2,
    cols: 1,
    rows: 1,
    edgeLengthMm: 10,
    showConstruction: false,
    palette: 'architectural_blueprint',
    theme: 'light',
    title: '  Boundary fixture  '
  });
  equal(boundary.thetaDeg, 15, 'theta lower boundary is accepted');
  equal(boundary.delta, 0, 'delta lower boundary is accepted');
  equal(boundary.ribbonWidthMm, 0.2, 'ribbon width lower boundary is accepted');
  equal(boundary.edgeLengthMm, 10, 'edge length lower boundary is accepted');
  equal(boundary.title, 'Boundary fixture', 'titles are trimmed');
  const upper = engine.normalizeConfig({ thetaDeg: 75, delta: 0.35, ribbonWidthMm: 20, edgeLengthMm: 120, cols: 12, rows: 12 });
  equal(upper.thetaDeg, 75, 'theta upper boundary is accepted');
  equal(upper.delta, 0.35, 'delta upper boundary is accepted');
  equal(upper.ribbonWidthMm, 20, 'ribbon width upper boundary is accepted');
  equal(upper.edgeLengthMm, 120, 'edge length upper boundary is accepted');
  equal(upper.cols, 12, 'cols upper boundary is accepted');
  equal(upper.rows, 12, 'rows upper boundary is accepted');

  const badConfigs = [
    [{ unknownKey: 1 }, /unknown config key/],
    [{ tessellation: 'triangle_333' }, /tessellation/],
    [{ palette: 'neon' }, /palette/],
    [{ theme: 'sepia' }, /theme/],
    [{ thetaDeg: 14.999 }, /thetaDeg/],
    [{ thetaDeg: 75.001 }, /thetaDeg/],
    [{ thetaDeg: NaN }, /thetaDeg/],
    [{ delta: -0.001 }, /delta/],
    [{ delta: 0.351 }, /delta/],
    [{ ribbonWidthMm: 0.199 }, /ribbonWidthMm/],
    [{ ribbonWidthMm: 20.001 }, /ribbonWidthMm/],
    [{ edgeLengthMm: 9.999 }, /edgeLengthMm/],
    [{ edgeLengthMm: 120.001 }, /edgeLengthMm/],
    [{ cols: 0 }, /cols/],
    [{ cols: 1.5 }, /cols/],
    [{ rows: 13 }, /rows/],
    [{ rows: 1.5 }, /rows/],
    [{ showConstruction: 1 }, /showConstruction/],
    [{ title: '' }, /title/],
    [{ title: 'x'.repeat(91) }, /title/]
  ];
  for (const [bad, pattern] of badConfigs) {
    throwsChecked(() => engine.normalizeConfig(bad), pattern, 'invalid config must be rejected: ' + JSON.stringify(bad).slice(0, 48));
  }

  const source = { thetaDeg: 40, title: 'Immutable check' };
  const snapshot = JSON.stringify(source);
  engine.normalizeConfig(source);
  equal(JSON.stringify(source), snapshot, 'normalization must not mutate its input');
});

test('all four tessellations have exact regular polygon angles and uniform edge lengths', () => {
  const fixtures = [
    ['square_4444', 2, 3, 36],
    ['hex_666', 2, 2, 40],
    ['oct_sq_488', 2, 2, 48],
    ['dodec_hex_4612', 2, 1, 32]
  ];
  const angleBySides = new Map([[4, 90], [6, 120], [8, 135], [12, 150]]);

  for (const [family, cols, rows, edgeLengthMm] of fixtures) {
    const cfg = configFor(family, { cols, rows, edgeLengthMm });
    const tessellation = engine.generateTessellation(cfg);
    equal(tessellation.schema, 'islamicstartile.tessellation', family + ' schema marker');
    equal(tessellation.version, 1, family + ' tessellation version');
    equal(tessellation.units, 'mm', family + ' uses millimeter units');
    equal(tessellation.family, family, family + ' family marker');
    equal(tessellation.cols, cols, family + ' column count');
    equal(tessellation.rows, rows, family + ' row count');
    equal(tessellation.edgeLengthMm, edgeLengthMm, family + ' configured edge length');
    ok(tessellation.polygons.length > 0, family + ' produces polygons');
    ok(tessellation.vertices.length > 0, family + ' produces vertices');
    ok(tessellation.edges.length > 0, family + ' produces edges');
    equal(tessellation.stats.polygonCount, tessellation.polygons.length, family + ' polygon count statistic');
    equal(tessellation.stats.vertexCount, tessellation.vertices.length, family + ' vertex count statistic');
    equal(tessellation.stats.edgeCount, tessellation.edges.length, family + ' edge count statistic');
    equal(tessellation.stats.sharedEdgeCount + tessellation.stats.boundaryEdgeCount, tessellation.edges.length, family + ' edge sharing counts partition all edges');
    closeTo(tessellation.stats.minEdgeLength, edgeLengthMm, 1e-9, family + ' minimum edge length');
    closeTo(tessellation.stats.maxEdgeLength, edgeLengthMm, 1e-9, family + ' maximum edge length');
    closeTo(tessellation.stats.meanEdgeLength, edgeLengthMm, 1e-9, family + ' mean edge length');

    const uniqueVertices = new Set(tessellation.vertices.map(pointKey));
    equal(uniqueVertices.size, tessellation.vertices.length, family + ' deduplicates coincident vertex coordinates');
    const ids = new Set(tessellation.vertices.map((vertex) => vertex.id));
    equal(ids.size, tessellation.vertices.length, family + ' vertex ids are unique');
    for (const vertex of tessellation.vertices) {
      finitePoint(vertex, family + ' vertex ' + vertex.id);
    }

    const edgeByKey = new Map();
    for (const edge of tessellation.edges) {
      equal(edgeByKey.has(edge.a + ':' + edge.b), false, family + ' edge key is unique');
      edgeByKey.set(edge.a + ':' + edge.b, edge);
      ok(edge.a >= 0 && edge.a < tessellation.vertices.length, family + ' edge start id is valid');
      ok(edge.b >= 0 && edge.b < tessellation.vertices.length, family + ' edge end id is valid');
      notEqual(edge.a, edge.b, family + ' edge endpoints are distinct');
      finite(edge.length, family + ' edge length is finite');
      closeTo(edge.length, edgeLengthMm, 1e-9, family + ' deduplicated edge length is uniform');
      ok(edge.polygonIds.length === 1 || edge.polygonIds.length === 2, family + ' edge is shared by one or two polygons');
      equal(edge.boundary, edge.polygonIds.length === 1, family + ' boundary flag matches sharing count');
    }

    let totalSides = 0;
    for (const polygon of tessellation.polygons) {
      totalSides += polygon.sides;
      ok(angleBySides.has(polygon.sides), family + ' polygon type has a documented regular angle');
      const points = engine.polygonPoints(tessellation, polygon);
      equal(points.length, polygon.sides, family + ' polygon point count matches side count');
      const measured = engine.measurePolygon(points);
      equal(measured.sides, polygon.sides, family + ' measured side count');
      ok(measured.area > 0, family + ' polygon orientation is counterclockwise');
      closeTo(measured.area, regularArea(polygon.sides, edgeLengthMm), Math.max(1e-7, measured.area * 1e-10), family + ' regular polygon area');
      closeTo(measured.minLength, edgeLengthMm, 1e-9, family + ' polygon minimum edge length');
      closeTo(measured.maxLength, edgeLengthMm, 1e-9, family + ' polygon maximum edge length');
      closeTo(measured.minAngleDeg, angleBySides.get(polygon.sides), 1e-8, family + ' polygon minimum interior angle');
      closeTo(measured.maxAngleDeg, angleBySides.get(polygon.sides), 1e-8, family + ' polygon maximum interior angle');
      closeTo(polygon.area, measured.area, Math.max(1e-8, measured.area * 1e-10), family + ' stored polygon area');
      finitePoint(polygon.center, family + ' polygon center');
      let angleSum = 0;
      for (let i = 0; i < points.length; i += 1) {
        finitePoint(points[i], family + ' polygon vertex');
        const next = points[(i + 1) % points.length];
        closeTo(distance(points[i], next), edgeLengthMm, 1e-9, family + ' exact edge length uniformity');
        const angle = engine.interiorAngleDeg(points, i);
        closeTo(angle, expectedInteriorAngle(points.length), 1e-8, family + ' exact polygon interior angle');
        angleSum += angle;
      }
      closeTo(angleSum, (points.length - 2) * 180, 1e-7, family + ' interior angle sum');
      for (let i = 0; i < polygon.vertices.length; i += 1) {
        const a = polygon.vertices[i];
        const b = polygon.vertices[(i + 1) % polygon.vertices.length];
        const key = Math.min(a, b) + ':' + Math.max(a, b);
        const edge = edgeByKey.get(key);
        ok(Boolean(edge), family + ' every polygon edge exists in the indexed edge map');
        if (edge) ok(edge.polygonIds.includes(polygon.id), family + ' indexed edge references its polygon');
      }
    }
    equal(totalSides, tessellation.polygons.reduce((sum, polygon) => sum + polygon.sides, 0), family + ' total side count is consistent');

    if (family === 'square_4444') {
      deepEqual(tessellation.stats.typeCounts, { square: cols * rows }, 'square grid type count');
    } else if (family === 'hex_666') {
      deepEqual(tessellation.stats.typeCounts, { hexagon: cols * rows }, 'hexagonal grid type count');
    } else if (family === 'oct_sq_488') {
      deepEqual(tessellation.stats.typeCounts, { octagon: cols * rows, square: cols * rows }, '4.8.8 type counts');
    } else {
      deepEqual(tessellation.stats.typeCounts, { dodecagon: cols * rows, hexagon: cols * rows * 2, square: cols * rows * 3 }, '4.6.12 type counts');
    }

    const repeated = engine.generateTessellation(cfg);
    equal(JSON.stringify(repeated), JSON.stringify(tessellation), family + ' tessellation generation is deterministic');
  }
});

test('Hankin intersections are finite and symmetric across the full theta range', () => {
  const families = Object.keys(engine.TESSELLATION_FAMILIES);
  const thetaValues = [];
  for (let theta = 15; theta <= 75; theta += 1) thetaValues.push(theta);
  thetaValues.push(22.5, 67.5);
  thetaValues.sort((a, b) => a - b);
  const allowedMethods = new Set([
    'closed_form',
    'finite_distance_clamp',
    'collinear_counter_ray_join',
    'parallel_counter_ray_fallback',
    'collinear_parallel_fallback',
    'parallel_fallback'
  ]);

  for (const family of families) {
    const expectedJoinCount = totalSidesForCell(family);
    for (const thetaDeg of thetaValues) {
      const { hankin } = computeSmallHankin(family, thetaDeg);
      equal(hankin.schema, 'islamicstartile.hankin', family + ' Hankin schema at theta ' + thetaDeg);
      equal(hankin.cornerJoins.length, expectedJoinCount, family + ' corner join count at theta ' + thetaDeg);
      equal(hankin.segments.length, expectedJoinCount * 2, family + ' segment count at theta ' + thetaDeg);
      equal(hankin.stats.cornerJoinCount, hankin.cornerJoins.length, family + ' join statistic at theta ' + thetaDeg);
      equal(hankin.stats.segmentCount, hankin.segments.length, family + ' segment statistic at theta ' + thetaDeg);
      ok(hankin.stats.maxSymmetryErrorMm === 0, family + ' exact aggregate symmetry at theta ' + thetaDeg);
      for (const join of hankin.cornerJoins) {
        finitePoint(join.apex, family + ' apex at theta ' + thetaDeg);
        finitePoint(join.forwardOrigin, family + ' forward origin at theta ' + thetaDeg);
        finitePoint(join.backwardOrigin, family + ' backward origin at theta ' + thetaDeg);
        ok(Number.isFinite(join.forwardDistanceMm) && join.forwardDistanceMm > 0, family + ' forward ray distance finite and positive');
        ok(Number.isFinite(join.backwardDistanceMm) && join.backwardDistanceMm > 0, family + ' backward ray distance finite and positive');
        equal(join.forwardDistanceMm, join.backwardDistanceMm, family + ' exact paired ray-distance symmetry at theta ' + thetaDeg);
        equal(join.symmetryErrorMm, 0, family + ' exact recorded symmetry error at theta ' + thetaDeg);
        ok(Number.isFinite(join.apexAngleDeg) && join.apexAngleDeg >= 0 && join.apexAngleDeg <= 180 + 1e-9, family + ' apex angle finite and bounded');
        ok(allowedMethods.has(join.method), family + ' solver method is canonical');
      }
      for (const segment of hankin.segments) {
        finitePoint(segment.start, family + ' segment start');
        finitePoint(segment.end, family + ' segment end');
        finite(segment.lengthMm, family + ' segment length finite');
        ok(segment.lengthMm > 0, family + ' segment length positive');
        closeTo(segment.lengthMm, distance(segment.start, segment.end), 1e-9, family + ' recorded segment length matches endpoints');
        equal(segment.thetaDeg, thetaDeg, family + ' segment theta is recorded');
        equal(segment.delta, 0, family + ' segment delta is recorded');
      }
      finite(hankin.stats.minSegmentLengthMm, family + ' minimum segment statistic');
      finite(hankin.stats.maxSegmentLengthMm, family + ' maximum segment statistic');
      ok(hankin.stats.minSegmentLengthMm > 0, family + ' all Hankin segments have positive length');
      ok(hankin.stats.totalCenterlineLengthMm > 0, family + ' total centerline length positive');
    }
  }
});

test('exact degenerate and near-degenerate ray intersections remain canonical and finite', () => {
  const degenerateCases = [
    ['square_4444', 45, 'square'],
    ['hex_666', 30, 'hexagon'],
    ['oct_sq_488', 22.5, 'octagon'],
    ['dodec_hex_4612', 15, 'dodecagon']
  ];
  for (const [family, thetaDeg, type] of degenerateCases) {
    const { hankin } = computeSmallHankin(family, thetaDeg);
    for (const join of hankin.cornerJoins.filter((item) => item.polygonType === type)) {
      equal(join.method, 'collinear_counter_ray_join', family + ' exact collinear method at theta ' + thetaDeg);
      equal(join.forwardDistanceMm, join.backwardDistanceMm, family + ' exact collinear symmetry');
      equal(join.symmetryErrorMm, 0, family + ' exact collinear symmetry error');
      finitePoint(join.apex, family + ' finite canonical collinear apex');
      ok(join.forwardDistanceMm > 0, family + ' canonical collinear distance is positive');
    }
  }

  const generic = engine.solveCounterRays({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 3, y: 2 }, { x: 0, y: -1 }, 100);
  equal(generic.forwardDistance, 3, 'generic solver preserves asymmetric forward distance');
  equal(generic.backwardDistance, 2, 'generic solver preserves asymmetric backward distance');
  equal(generic.point.x, 3, 'generic solver intersection x');
  equal(generic.point.y, 0, 'generic solver intersection y');
  const symmetrized = engine.solveCounterRays({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 3, y: 2 }, { x: 0, y: -1 }, 100, true);
  equal(symmetrized.forwardDistance, 2.5, 'opt-in symmetric forward distance');
  equal(symmetrized.backwardDistance, 2.5, 'opt-in symmetric backward distance');

  const epsilons = [-1e-4, -1e-7, -1e-9, 1e-9, 1e-7, 1e-4];
  for (const [family, center] of [['square_4444', 45], ['hex_666', 30], ['oct_sq_488', 22.5], ['dodec_hex_4612', 15]]) {
    for (const epsilon of epsilons) {
      const thetaDeg = center + epsilon;
      if (thetaDeg < 15 || thetaDeg > 75) continue;
      const { hankin } = computeSmallHankin(family, thetaDeg);
      for (const join of hankin.cornerJoins) {
        finitePoint(join.apex, family + ' near-degenerate finite apex');
        ok(Number.isFinite(join.forwardDistanceMm) && join.forwardDistanceMm > 0, family + ' near-degenerate forward distance');
        ok(Number.isFinite(join.backwardDistanceMm) && join.backwardDistanceMm > 0, family + ' near-degenerate backward distance');
        equal(join.forwardDistanceMm, join.backwardDistanceMm, family + ' near-degenerate exact symmetry');
        equal(join.symmetryErrorMm, 0, family + ' near-degenerate zero symmetry error');
      }
      equal(hankin.stats.clampedJoinCount, 0, family + ' near-degenerate joins do not require clamping at epsilon ' + epsilon);
    }
  }
});

test('delta zero contacts exactly coincide with edge midpoints and nonzero delta stays mirror symmetric', () => {
  for (const family of Object.keys(engine.TESSELLATION_FAMILIES)) {
    for (const delta of [0, 0.125, 0.35]) {
      const edgeLengthMm = 44;
      const { hankin } = computeSmallHankin(family, 52.5, delta, edgeLengthMm);
      ok(hankin.contacts.length > 0, family + ' contacts exist for delta ' + delta);
      for (const contact of hankin.contacts) {
        finitePoint(contact.midpoint, family + ' contact midpoint');
        finitePoint(contact.forward, family + ' forward contact');
        finitePoint(contact.backward, family + ' backward contact');
        closeTo((contact.forward.x + contact.backward.x) * 0.5, contact.midpoint.x, 1e-9, family + ' x midpoint symmetry');
        closeTo((contact.forward.y + contact.backward.y) * 0.5, contact.midpoint.y, 1e-9, family + ' y midpoint symmetry');
        closeTo(distance(contact.forward, contact.midpoint), delta * edgeLengthMm, 1e-9, family + ' forward offset distance');
        closeTo(distance(contact.backward, contact.midpoint), delta * edgeLengthMm, 1e-9, family + ' backward offset distance');
        closeTo(contact.separationMm, 2 * delta * edgeLengthMm, 1e-9, family + ' contact separation distance');
        if (delta === 0) {
          equal(contact.forward.x, contact.midpoint.x, family + ' exact delta-zero forward x');
          equal(contact.forward.y, contact.midpoint.y, family + ' exact delta-zero forward y');
          equal(contact.backward.x, contact.midpoint.x, family + ' exact delta-zero backward x');
          equal(contact.backward.y, contact.midpoint.y, family + ' exact delta-zero backward y');
          equal(contact.separationMm, 0, family + ' exact delta-zero separation');
        }
      }
      for (const join of hankin.cornerJoins) {
        equal(join.forwardDistanceMm, join.backwardDistanceMm, family + ' delta corner join symmetry');
        equal(join.symmetryErrorMm, 0, family + ' delta corner join zero symmetry error');
      }
    }
  }
});

test('interlace analysis has positive segments, coherent strands, and deduplicated cutlines for every preset', () => {
  for (const [key, preset] of Object.entries(engine.PRESETS)) {
    const model = engine.buildStudioModel(preset.config);
    equal(model.schema, 'islamicstartile.model', key + ' model schema');
    equal(model.interlace.schema, 'islamicstartile.interlace', key + ' interlace schema');
    equal(model.interlace.stats.segmentCount, model.hankin.segments.length, key + ' segment count statistic');
    equal(model.interlace.stats.positiveSegmentCount, model.interlace.stats.segmentCount, key + ' every centerline segment is positive');
    ok(model.interlace.stats.strandCount > 0, key + ' traces at least one strap');
    ok(model.interlace.stats.closedStrandCount >= 0, key + ' closed strand count is nonnegative');
    ok(model.interlace.stats.closedStrandCount <= model.interlace.stats.strandCount, key + ' closed strand count is bounded');
    ok(Number.isInteger(model.interlace.stats.crossingCount) && model.interlace.stats.crossingCount >= 0, key + ' crossing count valid');
    ok(model.interlace.stats.totalCenterlineLengthMm > 0, key + ' centerline total positive');
    ok(model.interlace.stats.approximateRibbonAreaMm2 > 0, key + ' ribbon area positive');
    ok(model.interlace.stats.naiveLaserCutlineLengthMm > 0, key + ' naive cutline positive');
    ok(model.interlace.stats.deduplicatedLaserCutlineLengthMm > 0, key + ' deduplicated cutline positive');
    ok(model.interlace.stats.deduplicatedLaserCutlineLengthMm <= model.interlace.stats.naiveLaserCutlineLengthMm + 1e-7, key + ' deduplicated cutline never exceeds naive sum');
    equal(model.interlace.stats.closedPolygonTileCount, model.tessellation.polygons.length, key + ' tile count statistic');

    for (const segment of model.hankin.segments) {
      finitePoint(segment.start, key + ' interlace segment start');
      finitePoint(segment.end, key + ' interlace segment end');
      ok(segment.lengthMm > 0, key + ' interlace segment positive');
    }
    for (const strand of model.interlace.strands) {
      ok(strand.segmentIds.length > 0, key + ' strand contains segments');
      finite(strand.lengthMm, key + ' strand length finite');
      ok(strand.lengthMm > 0, key + ' strand length positive');
      ok(strand.path.length >= 2, key + ' strand path has endpoints');
      for (const p of strand.path) finitePoint(p, key + ' strand path point');
    }
    for (const crossing of model.interlace.crossings) {
      finite(crossing.x, key + ' crossing x finite');
      finite(crossing.y, key + ' crossing y finite');
      finite(crossing.overAngleDeg, key + ' crossing over angle finite');
      ok(Number.isInteger(crossing.degree) && crossing.degree >= 2, key + ' crossing degree valid');
    }
    for (const cutline of model.interlace.cutlineSegments) {
      finitePoint(cutline.start, key + ' cutline start');
      finitePoint(cutline.end, key + ' cutline end');
      finite(cutline.lengthMm, key + ' cutline length finite');
      ok(cutline.lengthMm > 0, key + ' cutline segment positive');
    }
    closeTo(model.interlace.cutlineSegments.reduce((sum, segment) => sum + segment.lengthMm, 0), model.interlace.stats.deduplicatedLaserCutlineLengthMm, 1e-7, key + ' deduplicated cutline total matches segments');

    let naivePerimeter = 0;
    for (const ribbon of model.interlace.ribbonRectangles) {
      equal(ribbon.points.length, 4, key + ' ribbon rectangle has four corners');
      for (let i = 0; i < 4; i += 1) {
        finitePoint(ribbon.points[i], key + ' ribbon corner');
        naivePerimeter += distance(ribbon.points[i], ribbon.points[(i + 1) % 4]);
      }
    }
    closeTo(naivePerimeter, model.interlace.stats.naiveLaserCutlineLengthMm, 1e-7, key + ' naive cutline total matches ribbon perimeters');

    const bomKeys = model.interlace.bom.map((item) => item.key);
    ok(bomKeys.includes('strapwork_ribbon_segments'), key + ' BOM includes ribbon segments');
    ok(bomKeys.includes('continuous_strapwork_runs'), key + ' BOM includes strap runs');
    for (const item of model.interlace.bom) {
      ok(Number.isInteger(item.count) && item.count > 0, key + ' BOM count positive for ' + item.key);
      ok(typeof item.label === 'string' && item.label.length > 0, key + ' BOM label present for ' + item.key);
      ok(typeof item.unit === 'string' && item.unit.length > 0, key + ' BOM unit present for ' + item.key);
    }
  }
});

test('SVG export is well formed, layered, escaped, and dimensioned in millimeters', () => {
  const cfg = configFor('oct_sq_488', {
    cols: 2,
    rows: 1,
    thetaDeg: 67.5,
    edgeLengthMm: 42,
    title: 'Escaped <tile> & "rosette" \'unit\''
  });
  const model = engine.buildStudioModel(cfg);
  const svg = engine.exportSVG(model);
  matchChecked(svg, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<svg /, 'SVG starts with an XML declaration and root element');
  assertXmlWellFormed(svg);

  const widthMatch = svg.match(/<svg[^>]*\swidth="([0-9]+(?:\.[0-9]+)?)mm"/);
  const heightMatch = svg.match(/<svg[^>]*\sheight="([0-9]+(?:\.[0-9]+)?)mm"/);
  ok(Boolean(widthMatch), 'SVG width uses explicit mm units');
  ok(Boolean(heightMatch), 'SVG height uses explicit mm units');
  const widthMm = widthMatch ? Number(widthMatch[1]) : NaN;
  const heightMm = heightMatch ? Number(heightMatch[1]) : NaN;
  finite(widthMm, 'SVG width numeric');
  finite(heightMm, 'SVG height numeric');
  ok(widthMm > 0, 'SVG width positive');
  ok(heightMm > 0, 'SVG height positive');
  const viewBoxMatch = svg.match(/viewBox="0 0 ([0-9]+(?:\.[0-9]+)?) ([0-9]+(?:\.[0-9]+)?)"/);
  ok(Boolean(viewBoxMatch), 'SVG viewBox starts at the origin');
  if (viewBoxMatch) {
    closeTo(Number(viewBoxMatch[1]), widthMm, 0.0002, 'SVG viewBox width matches mm width');
    closeTo(Number(viewBoxMatch[2]), heightMm, 0.0002, 'SVG viewBox height matches mm height');
  }

  for (const layer of ['construction-polygons', 'strapwork-ribbons', 'interlace-over-under-gap-halos', 'deduplicated-laser-cutlines', 'studio-metadata']) {
    ok(svg.includes('id="' + layer + '"'), 'SVG contains layer ' + layer);
  }
  ok(svg.indexOf('construction-polygons') < svg.indexOf('strapwork-ribbons'), 'construction layer is below ribbons');
  ok(svg.indexOf('strapwork-ribbons') < svg.indexOf('interlace-over-under-gap-halos'), 'ribbon layer is below interlace halos');
  ok(svg.indexOf('interlace-over-under-gap-halos') < svg.indexOf('deduplicated-laser-cutlines'), 'halo layer is below laser cutlines');
  equal((svg.match(/<path data-type=/g) || []).length, model.tessellation.polygons.length, 'SVG construction path count matches polygons');
  equal((svg.match(/<path data-segment=/g) || []).length, model.hankin.segments.length, 'SVG ribbon path count matches centerline segments');
  ok(svg.includes('id="laser-cutline-deduplicated"'), 'SVG identifies the deduplicated laser cutline');
  ok(!svg.includes('NaN'), 'SVG contains no NaN values');
  ok(!svg.includes('Infinity'), 'SVG contains no infinite values');
  ok(!svg.includes('undefined'), 'SVG contains no undefined values');
  ok(svg.includes('Escaped &lt;tile&gt; &amp; &quot;rosette&quot; &apos;unit&apos;'), 'SVG title text is XML escaped');
  ok(!svg.includes('<tile>'), 'SVG title cannot inject markup');

  const numericTokens = svg.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/gi) || [];
  ok(numericTokens.length > 100, 'SVG contains dense geometric numeric output');
  ok(numericTokens.every((token) => Number.isFinite(Number(token))), 'every SVG numeric token parses as finite');

  const hiddenConstruction = engine.exportSVG(engine.buildStudioModel(configFor('square_4444', { showConstruction: false })));
  ok(!hiddenConstruction.includes('id="construction-polygons"'), 'construction layer is omitted when disabled');
  assertXmlWellFormed(hiddenConstruction);
});

test('CSV export is parseable and formula-injection safe for dangerous text cells', () => {
  const cfg = configFor('square_4444', { cols: 1, rows: 1, thetaDeg: 45, title: 'CSV safety baseline' });
  const baseline = engine.exportCSV(engine.buildStudioModel(cfg));
  const rows = parseCsv(baseline);
  deepEqual(rows[0], ['section', 'item', 'value', 'unit', 'x_mm', 'y_mm', 'extra'], 'CSV header is stable');
  ok(rows.length > 20, 'CSV contains summary, BOM, crossings, and theta sweep rows');
  ok(rows.every((row) => row.length === 7), 'every CSV row has exactly seven columns');
  const titleRow = rows.find((row) => row[0] === 'meta' && row[1] === 'title');
  ok(Boolean(titleRow), 'CSV title row exists');
  if (titleRow) equal(titleRow[2], 'CSV safety baseline', 'safe CSV title round trips');
  const summaryNames = rows.filter((row) => row[0] === 'summary').map((row) => row[1]);
  for (const name of ['polygon_count', 'vertex_count', 'edge_count', 'segment_count', 'strand_count', 'crossing_count', 'laser_cutline_naive', 'laser_cutline_deduplicated']) {
    ok(summaryNames.includes(name), 'CSV summary includes ' + name);
  }
  const sweepRows = rows.filter((row) => row[0] === 'theta_sweep');
  equal(sweepRows.length, 13, 'CSV includes a deterministic thirteen-point theta sweep');
  for (const row of sweepRows) {
    finite(Number(row[1]), 'CSV sweep theta numeric');
    finite(Number(row[2]), 'CSV sweep sharpness numeric');
    ok(Number(row[1]) >= 15 && Number(row[1]) <= 75, 'CSV sweep theta within range');
  }

  const payloads = [
    '=2+5',
    '+SUM(1,2)',
    '-10+20',
    '@command',
    ' =leading-space',
    '\t=leading-tab',
    '\n=leading-newline',
    '\r@leading-return',
    '\v=leading-vertical-tab',
    '\f=leading-form-feed',
    '\u00a0=leading-nonbreaking-space'
  ];
  for (const payload of payloads) {
    const dangerousModel = engine.buildStudioModel(configFor('square_4444', { title: 'CSV mutation fixture', cols: 1, rows: 1 }));
    dangerousModel.config.title = payload;
    const parsed = parseCsv(engine.exportCSV(dangerousModel));
    const row = parsed.find((item) => item[0] === 'meta' && item[1] === 'title');
    ok(Boolean(row), 'dangerous CSV row exists');
    if (row) {
      ok(row[2].startsWith("'"), 'dangerous CSV text is prefixed for spreadsheet safety');
      equal(row[2].slice(1), payload, 'dangerous CSV payload is preserved after the safety prefix');
    }
  }
});

test('Markdown export contains physical fabrication metrics and escaped table cells', () => {
  const model = engine.buildStudioModel(configFor('hex_666', { title: 'Markdown | fixture', cols: 1, rows: 1 }));
  const markdown = engine.exportMarkdown(model);
  matchChecked(markdown, /^# Markdown \\\| fixture\n/, 'Markdown title escapes table separators');
  for (const phrase of [
    'Studio brief',
    'Physical fabrication summary',
    'Bill of materials',
    'Construction notes',
    'Hankin contact angle theta',
    'Deduplicated laser cutline',
    'mm'
  ]) {
    ok(markdown.includes(phrase), 'Markdown includes ' + phrase);
  }
  ok(!markdown.includes('NaN'), 'Markdown contains no NaN values');
  ok(!markdown.includes('Infinity'), 'Markdown contains no infinite values');
});

test('workspace files validate, round trip, and produce deterministic checksums', () => {
  const fixtures = [
    configFor('square_4444', { thetaDeg: 30, delta: 0.08, title: 'Workspace square' }),
    configFor('hex_666', { thetaDeg: 60, cols: 2, rows: 1, title: 'Workspace hexagon' }),
    engine.PRESETS.alhambra_8fold_classic.config,
    engine.PRESETS.isfahan_12fold_grand_rosette.config
  ];
  for (const fixture of fixtures) {
    const serialized = engine.serializeWorkspace(fixture);
    ok(serialized.endsWith('\n'), 'workspace serialization ends with a newline');
    const reparsed = engine.parseWorkspace(serialized);
    deepEqual(reparsed.config, engine.normalizeConfig(fixture), 'workspace JSON round trip preserves normalized config');
    deepEqual(engine.parseWorkspace(JSON.parse(serialized)), reparsed, 'workspace object input round trip matches string input');
    equal(engine.workspaceChecksum(fixture), engine.workspaceChecksum(reparsed.config), 'workspace checksum survives round trip');
    matchChecked(engine.workspaceChecksum(fixture), /^[0-9a-f]{8}$/, 'workspace checksum has stable hexadecimal form');
    equal(engine.serializeWorkspace(fixture), engine.serializeWorkspace(reparsed.config), 'workspace serialization is canonical');
  }

  const invalidPayloads = [
    ['not json', /not valid JSON/],
    ['null', /must be an object/],
    ['[]', /must be an object/],
    ['{}', /schema marker/],
    [JSON.stringify({ schema: 'wrong', version: 1, application: 'IslamicStarTile', config: {} }), /schema marker/],
    [JSON.stringify({ schema: 'islamicstartile.workspace', version: 2, application: 'IslamicStarTile', config: {} }), /version/],
    [JSON.stringify({ schema: 'islamicstartile.workspace', version: 1, application: 'Other', config: {} }), /application/],
    [JSON.stringify({ schema: 'islamicstartile.workspace', version: 1, application: 'IslamicStarTile', config: { thetaDeg: 99 } }), /thetaDeg/]
  ];
  for (const [payload, pattern] of invalidPayloads) {
    throwsChecked(() => engine.parseWorkspace(payload), pattern, 'invalid workspace rejected');
  }
});

test('deterministic fuzzed configurations produce finite geometry and repeatable models', () => {
  const random = mulberry32(0x51a7e11e);
  const families = Object.keys(engine.TESSELLATION_FAMILIES);
  const palettes = Object.keys(engine.PALETTES);
  for (let index = 0; index < 40; index += 1) {
    const family = families[Math.floor(random() * families.length)];
    const cfg = configFor(family, {
      thetaDeg: rounded(15 + random() * 60, 4),
      delta: rounded(random() * 0.35, 4),
      ribbonWidthMm: rounded(0.2 + random() * 8, 3),
      cols: 1 + Math.floor(random() * 2),
      rows: 1 + Math.floor(random() * 2),
      edgeLengthMm: rounded(24 + random() * 48, 3),
      showConstruction: random() < 0.5,
      palette: palettes[Math.floor(random() * palettes.length)],
      theme: random() < 0.5 ? 'dark' : 'light',
      title: 'Fuzz fixture ' + index
    });
    const first = engine.buildStudioModel(cfg);
    const second = engine.buildStudioModel(cfg);
    equal(JSON.stringify(first), JSON.stringify(second), 'fuzz model deterministic at index ' + index);
    finite(first.hankin.stats.minSegmentLengthMm, 'fuzz min segment finite');
    finite(first.hankin.stats.maxSegmentLengthMm, 'fuzz max segment finite');
    ok(first.hankin.stats.minSegmentLengthMm > 0, 'fuzz segments positive');
    equal(first.interlace.stats.positiveSegmentCount, first.interlace.stats.segmentCount, 'fuzz all segments positive');
    ok(first.interlace.stats.deduplicatedLaserCutlineLengthMm <= first.interlace.stats.naiveLaserCutlineLengthMm + 1e-7, 'fuzz cutline ordering');
    ok(first.interlace.stats.strandCount > 0, 'fuzz strand count positive');
    ok(Number.isFinite(first.interlace.stats.crossingCount) && first.interlace.stats.crossingCount >= 0, 'fuzz crossing count finite');
    equal(first.hankin.stats.maxSymmetryErrorMm, 0, 'fuzz exact Hankin symmetry');
    for (const crossing of first.interlace.crossings) {
      finite(crossing.x, 'fuzz crossing x finite');
      finite(crossing.y, 'fuzz crossing y finite');
    }
    const diagram = engine.singlePolygonDiagram(cfg);
    equal(diagram.sides, engine.TESSELLATION_FAMILIES[family].dominantSides, 'fuzz diagram uses dominant polygon');
    finite(diagram.apexAngleDeg, 'fuzz apex angle finite');
    finite(diagram.inradiusMm, 'fuzz inradius finite');
    finite(diagram.circumradiusMm, 'fuzz circumradius finite');
    ok(diagram.inradiusMm > 0, 'fuzz inradius positive');
    ok(diagram.circumradiusMm > diagram.inradiusMm, 'fuzz circumradius exceeds inradius');
  }
});

test('theta sweeps are ordered, finite, and degeneracy aware', () => {
  for (const family of Object.keys(engine.TESSELLATION_FAMILIES)) {
    const rows = engine.sweepTheta(configFor(family), [15, 22.5, 30, 37.5, 45, 60, 67.5, 75]);
    equal(rows.length, 8, family + ' sweep row count');
    for (let i = 0; i < rows.length; i += 1) {
      finite(rows[i].meanApexAngleDeg, family + ' sweep apex finite');
      finite(rows[i].sharpnessIndex, family + ' sweep sharpness finite');
      finite(rows[i].minSegmentLengthMm, family + ' sweep min segment finite');
      finite(rows[i].maxSegmentLengthMm, family + ' sweep max segment finite');
      ok(rows[i].minSegmentLengthMm > 0, family + ' sweep min segment positive');
      ok(rows[i].maxSegmentLengthMm >= rows[i].minSegmentLengthMm, family + ' sweep length ordering');
      ok(Number.isInteger(rows[i].degenerateJoinCount) && rows[i].degenerateJoinCount >= 0, family + ' sweep degenerate count valid');
      ok(Number.isInteger(rows[i].clampedJoinCount) && rows[i].clampedJoinCount >= 0, family + ' sweep clamped count valid');
      if (i > 0) ok(rows[i].thetaDeg > rows[i - 1].thetaDeg, family + ' sweep theta ordering');
    }
    equal(rows[0].thetaDeg, 15, family + ' sweep lower endpoint');
    equal(rows[rows.length - 1].thetaDeg, 75, family + ' sweep upper endpoint');
  }
  throwsChecked(() => engine.sweepTheta(configFor('square_4444'), [14.999]), /sweep thetaDeg/, 'sweep rejects theta below range');
  throwsChecked(() => engine.sweepTheta(configFor('square_4444'), [75.001]), /sweep thetaDeg/, 'sweep rejects theta above range');
});

test('project files have zero remote-protocol strings, zero dash bytes, and zero external dependencies', () => {
  const excluded = new Set(['.git', 'node_modules', 'coverage']);
  function walk(directory) {
    const files = [];
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (excluded.has(entry.name)) continue;
      const path = join(directory, entry.name);
      if (entry.isDirectory()) files.push(...walk(path));
      else if (entry.isFile()) files.push(path);
    }
    return files;
  }
  const files = walk(projectRoot).sort();
  ok(files.length >= 12, 'hygiene scan covers the complete project file set');
  const remoteHttp = Buffer.from([104, 116, 116, 112, 58, 47, 47]);
  const remoteHttps = Buffer.from([104, 116, 116, 112, 115, 58, 47, 47]);
  const enDashBytes = Buffer.from([0xe2, 0x80, 0x93]);
  const emDashBytes = Buffer.from([0xe2, 0x80, 0x94]);
  for (const file of files) {
    const bytes = readFileSync(file);
    const label = relative(projectRoot, file) || file;
    ok(!bytes.includes(remoteHttp), label + ' contains no insecure remote protocol string');
    ok(!bytes.includes(remoteHttps), label + ' contains no secure remote protocol string');
    ok(!bytes.includes(enDashBytes), label + ' contains no en dash UTF-8 byte sequence');
    ok(!bytes.includes(emDashBytes), label + ' contains no em dash UTF-8 byte sequence');
  }

  const pkg = JSON.parse(readFileSync(join(projectRoot, 'package.json'), 'utf8'));
  deepEqual(pkg.dependencies, {}, 'runtime dependency object is empty');
  deepEqual(pkg.devDependencies, {}, 'development dependency object is empty');
  equal(typeof pkg.scripts.test, 'string', 'package exposes a test script');
  equal(typeof pkg.scripts.check, 'string', 'package exposes a syntax check script');

  const jsFiles = files.filter((file) => /\.(?:js|mjs)$/.test(file));
  ok(jsFiles.length >= 4, 'hygiene scan finds all JavaScript sources');
  const importPattern = /(?:import\s+(?:[^'";]+?\s+from\s+)?|require\()\s*['"]([^'"]+)['"]/g;
  for (const file of jsFiles) {
    const text = readFileSync(file, 'utf8');
    const label = relative(projectRoot, file) || file;
    for (const match of text.matchAll(importPattern)) {
      const specifier = match[1];
      ok(specifier.startsWith('node:') || specifier.startsWith('./') || specifier.startsWith('../'), label + ' uses only builtin or local import: ' + specifier);
    }
  }

  const manifest = JSON.parse(readFileSync(join(projectRoot, 'manifest.webmanifest'), 'utf8'));
  equal(manifest.display, 'standalone', 'manifest is standalone');
  ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2, 'manifest declares generated local icons');
  for (const icon of manifest.icons) {
    ok(!icon.src.includes('://'), 'manifest icon is a local relative path');
    ok(files.some((file) => file.endsWith(icon.src)), 'manifest icon exists: ' + icon.src);
  }
});

test('exact assertion count report', () => {
  ok(assertionCount >= 1800, 'suite contains at least 1800 deterministic assertions');
  console.log('EXACT_ASSERTION_COUNT ' + assertionCount);
});
