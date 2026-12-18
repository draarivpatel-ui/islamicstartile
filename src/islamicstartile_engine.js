(function attachIslamicStarTileEngine(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.IslamicStarTileEngine = api;
  }
})(typeof self !== 'undefined' ? self : globalThis, function createIslamicStarTileEngine() {
  'use strict';

  const VERSION = '1.0.0';
  const TAU = Math.PI * 2;
  const SQRT2 = Math.sqrt(2);
  const SQRT3 = Math.sqrt(3);
  const VERTEX_KEY_DECIMALS = 8;
  const NODE_KEY_DECIMALS = 7;

  const TESSELLATION_FAMILIES = Object.freeze({
    square_4444: Object.freeze({
      key: 'square_4444',
      label: 'Square grid 4.4.4.4',
      vertexConfig: '4.4.4.4',
      schlafli: '{4.4.4.4}',
      dominantSides: 4,
      interiorAngles: Object.freeze({ 4: 90 })
    }),
    hex_666: Object.freeze({
      key: 'hex_666',
      label: 'Hexagonal grid 6.6.6',
      vertexConfig: '6.6.6',
      schlafli: '{6.6.6}',
      dominantSides: 6,
      interiorAngles: Object.freeze({ 6: 120 })
    }),
    oct_sq_488: Object.freeze({
      key: 'oct_sq_488',
      label: 'Truncated square tiling 4.8.8',
      vertexConfig: '4.8.8',
      schlafli: '{4.8.8}',
      dominantSides: 8,
      interiorAngles: Object.freeze({ 4: 90, 8: 135 })
    }),
    dodec_hex_4612: Object.freeze({
      key: 'dodec_hex_4612',
      label: 'Great rhombitrihexagonal tiling 4.6.12',
      vertexConfig: '4.6.12',
      schlafli: '{4.6.12}',
      dominantSides: 12,
      interiorAngles: Object.freeze({ 4: 90, 6: 120, 12: 150 })
    })
  });

  const PALETTES = Object.freeze({
    alhambra_cobalt_gold: Object.freeze({
      key: 'alhambra_cobalt_gold',
      label: 'Alhambra Cobalt and Gold',
      background: '#102033',
      panel: '#182e46',
      construction: '#6f9ec7',
      constructionFill: '#1a3854',
      ribbon: '#d6a93b',
      ribbonAlt: '#286f9f',
      outline: '#06101c',
      halo: '#102033',
      laser: '#55d6e6',
      text: '#f5e8c8'
    }),
    zellige_terracotta_emerald: Object.freeze({
      key: 'zellige_terracotta_emerald',
      label: 'Zellige Terracotta and Emerald',
      background: '#201714',
      panel: '#30211b',
      construction: '#bd7a58',
      constructionFill: '#3a2921',
      ribbon: '#1d8a68',
      ribbonAlt: '#d07443',
      outline: '#100b09',
      halo: '#201714',
      laser: '#81d9b0',
      text: '#f7e5d0'
    }),
    cedar_marquetry: Object.freeze({
      key: 'cedar_marquetry',
      label: 'Cedar Marquetry',
      background: '#21170f',
      panel: '#332315',
      construction: '#a46d3d',
      constructionFill: '#3c2918',
      ribbon: '#d7b56d',
      ribbonAlt: '#7b4829',
      outline: '#120c07',
      halo: '#21170f',
      laser: '#edc37a',
      text: '#f1dfbc'
    }),
    architectural_blueprint: Object.freeze({
      key: 'architectural_blueprint',
      label: 'Architectural Blueprint',
      background: '#f3f7f7',
      panel: '#ffffff',
      construction: '#527d9d',
      constructionFill: '#dcecf4',
      ribbon: '#245f82',
      ribbonAlt: '#7aa9c4',
      outline: '#102f45',
      halo: '#f3f7f7',
      laser: '#d13f31',
      text: '#102f45'
    })
  });

  const PRESETS = Object.freeze({
    alhambra_8fold_classic: Object.freeze({
      key: 'alhambra_8fold_classic',
      label: 'Alhambra 8-Fold Classic',
      description: 'Octagon and square net with the classic 67.5 degree contact angle.',
      config: Object.freeze({
        tessellation: 'oct_sq_488',
        thetaDeg: 67.5,
        delta: 0,
        ribbonWidthMm: 3.4,
        cols: 3,
        rows: 3,
        edgeLengthMm: 48,
        showConstruction: true,
        palette: 'alhambra_cobalt_gold',
        title: 'Alhambra 8-Fold Classic'
      })
    }),
    isfahan_12fold_grand_rosette: Object.freeze({
      key: 'isfahan_12fold_grand_rosette',
      label: 'Isfahan 12-Fold Grand Rosette',
      description: 'Safavid style twelve-fold rosette net on the 4.6.12 omnitruncated tiling.',
      config: Object.freeze({
        tessellation: 'dodec_hex_4612',
        thetaDeg: 72,
        delta: 0,
        ribbonWidthMm: 2.8,
        cols: 2,
        rows: 2,
        edgeLengthMm: 42,
        showConstruction: true,
        palette: 'zellige_terracotta_emerald',
        title: 'Isfahan 12-Fold Grand Rosette'
      })
    }),
    damascus_6fold_hexagonal_star: Object.freeze({
      key: 'damascus_6fold_hexagonal_star',
      label: 'Damascus 6-Fold Hexagonal Star',
      description: 'Honeycomb polygons in contact with broad six-fold stars.',
      config: Object.freeze({
        tessellation: 'hex_666',
        thetaDeg: 60,
        delta: 0,
        ribbonWidthMm: 4,
        cols: 4,
        rows: 3,
        edgeLengthMm: 44,
        showConstruction: true,
        palette: 'cedar_marquetry',
        title: 'Damascus 6-Fold Hexagonal Star'
      })
    }),
    cairo_khatam_tight_weave: Object.freeze({
      key: 'cairo_khatam_tight_weave',
      label: 'Cairo Khatam Tight Weave',
      description: 'Square net at the exact degenerate 45 degree weave angle.',
      config: Object.freeze({
        tessellation: 'square_4444',
        thetaDeg: 45,
        delta: 0,
        ribbonWidthMm: 3.2,
        cols: 5,
        rows: 4,
        edgeLengthMm: 42,
        showConstruction: true,
        palette: 'alhambra_cobalt_gold',
        title: 'Cairo Khatam Tight Weave'
      })
    }),
    open_hankin_delta_offset_lattice: Object.freeze({
      key: 'open_hankin_delta_offset_lattice',
      label: 'Open Hankin Delta-Offset Lattice',
      description: 'Split contact points open the weave and expose paired strap lanes.',
      config: Object.freeze({
        tessellation: 'oct_sq_488',
        thetaDeg: 52,
        delta: 0.18,
        ribbonWidthMm: 2.7,
        cols: 3,
        rows: 2,
        edgeLengthMm: 50,
        showConstruction: true,
        palette: 'zellige_terracotta_emerald',
        title: 'Open Hankin Delta-Offset Lattice'
      })
    }),
    minimalist_mashrabiya_laser_screen: Object.freeze({
      key: 'minimalist_mashrabiya_laser_screen',
      label: 'Minimalist Mashrabiya Laser Screen',
      description: 'Low angle square lattice tuned for a light laser-cut screen.',
      config: Object.freeze({
        tessellation: 'square_4444',
        thetaDeg: 30,
        delta: 0.08,
        ribbonWidthMm: 2.1,
        cols: 6,
        rows: 5,
        edgeLengthMm: 38,
        showConstruction: false,
        palette: 'architectural_blueprint',
        title: 'Minimalist Mashrabiya Laser Screen'
      })
    })
  });

  const DEFAULT_CONFIG = Object.freeze({
    tessellation: 'oct_sq_488',
    thetaDeg: 67.5,
    delta: 0,
    ribbonWidthMm: 3.2,
    cols: 3,
    rows: 2,
    edgeLengthMm: 48,
    showConstruction: true,
    palette: 'alhambra_cobalt_gold',
    theme: 'dark',
    title: 'IslamicStarTile Studio'
  });

  const CONFIG_KEYS = new Set([
    'tessellation',
    'thetaDeg',
    'delta',
    'ribbonWidthMm',
    'cols',
    'rows',
    'edgeLengthMm',
    'showConstruction',
    'palette',
    'theme',
    'title'
  ]);

  function fail(code, message) {
    const error = new Error('IslamicStarTile ' + code + ': ' + message);
    error.code = code;
    throw error;
  }

  function isPlainObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  function assertFiniteNumber(value, name) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      fail('SCHEMA_NUMBER', name + ' must be a finite number');
    }
    return value;
  }

  function assertRange(value, min, max, name) {
    assertFiniteNumber(value, name);
    if (value < min || value > max) {
      fail('SCHEMA_RANGE', name + ' must be in [' + min + ', ' + max + ']');
    }
    return value;
  }

  function normalizeConfig(input) {
    const source = input === undefined ? {} : input;
    if (!isPlainObject(source)) {
      fail('SCHEMA_OBJECT', 'config must be an object');
    }
    for (const key of Object.keys(source)) {
      if (!CONFIG_KEYS.has(key)) {
        fail('SCHEMA_UNKNOWN_KEY', 'unknown config key ' + key);
      }
    }
    const cfg = Object.assign({}, DEFAULT_CONFIG, source);
    if (!Object.prototype.hasOwnProperty.call(TESSELLATION_FAMILIES, cfg.tessellation)) {
      fail('SCHEMA_ENUM', 'tessellation must be one of ' + Object.keys(TESSELLATION_FAMILIES).join(', '));
    }
    if (!Object.prototype.hasOwnProperty.call(PALETTES, cfg.palette)) {
      fail('SCHEMA_ENUM', 'palette must be one of ' + Object.keys(PALETTES).join(', '));
    }
    if (cfg.theme !== 'dark' && cfg.theme !== 'light') {
      fail('SCHEMA_ENUM', 'theme must be dark or light');
    }
    assertRange(cfg.thetaDeg, 15, 75, 'thetaDeg');
    assertRange(cfg.delta, 0, 0.35, 'delta');
    assertRange(cfg.ribbonWidthMm, 0.2, 20, 'ribbonWidthMm');
    assertRange(cfg.edgeLengthMm, 10, 120, 'edgeLengthMm');
    if (!Number.isInteger(cfg.cols) || cfg.cols < 1 || cfg.cols > 12) {
      fail('SCHEMA_RANGE', 'cols must be an integer from 1 to 12');
    }
    if (!Number.isInteger(cfg.rows) || cfg.rows < 1 || cfg.rows > 12) {
      fail('SCHEMA_RANGE', 'rows must be an integer from 1 to 12');
    }
    if (typeof cfg.showConstruction !== 'boolean') {
      fail('SCHEMA_BOOLEAN', 'showConstruction must be boolean');
    }
    if (typeof cfg.title !== 'string' || cfg.title.trim().length === 0 || cfg.title.length > 90) {
      fail('SCHEMA_STRING', 'title must be a non-empty string of at most 90 characters');
    }
    cfg.title = cfg.title.trim();
    return Object.assign({}, cfg);
  }

  function validateConfig(config) {
    return normalizeConfig(config);
  }

  function point(x, y) {
    return { x, y };
  }

  function add(a, b) {
    return point(a.x + b.x, a.y + b.y);
  }

  function sub(a, b) {
    return point(a.x - b.x, a.y - b.y);
  }

  function scale(a, s) {
    return point(a.x * s, a.y * s);
  }

  function midpoint(a, b) {
    return point((a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
  }

  function dot(a, b) {
    return a.x * b.x + a.y * b.y;
  }

  function cross(a, b) {
    return a.x * b.y - a.y * b.x;
  }

  function length(a) {
    return Math.hypot(a.x, a.y);
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function normalize(a, name) {
    const len = length(a);
    if (!Number.isFinite(len) || len <= 0) {
      fail('GEOMETRY_ZERO_LENGTH', (name || 'vector') + ' has zero length');
    }
    return point(a.x / len, a.y / len);
  }

  function rotateVector(a, radians) {
    const c = Math.cos(radians);
    const s = Math.sin(radians);
    return point(a.x * c - a.y * s, a.x * s + a.y * c);
  }

  function signedArea(points) {
    let area = 0;
    for (let i = 0; i < points.length; i += 1) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      area += a.x * b.y - b.x * a.y;
    }
    return area * 0.5;
  }

  function centroid(points) {
    let x = 0;
    let y = 0;
    for (const p of points) {
      x += p.x;
      y += p.y;
    }
    return point(x / points.length, y / points.length);
  }

  function keyNumber(value, decimals) {
    return value.toFixed(decimals);
  }

  function pointKey(p, decimals) {
    return keyNumber(p.x, decimals) + ':' + keyNumber(p.y, decimals);
  }

  function vertexKey(p) {
    return pointKey(p, VERTEX_KEY_DECIMALS);
  }

  function nodeKey(p) {
    return pointKey(p, NODE_KEY_DECIMALS);
  }

  function assertFinitePoint(p, name) {
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) {
      fail('GEOMETRY_NONFINITE', name + ' must be finite');
    }
    return p;
  }

  function scaledPoint(raw, edgeLengthMm) {
    return point(raw[0] * edgeLengthMm, raw[1] * edgeLengthMm);
  }

  function buildIndexedTessellation(family, cols, rows, edgeLengthMm, unitPolygons) {
    const vertexMap = new Map();
    const vertices = [];
    const polygons = [];

    function internVertex(raw) {
      const p = scaledPoint(raw, edgeLengthMm);
      assertFinitePoint(p, 'tessellation vertex');
      const key = vertexKey(p);
      if (!vertexMap.has(key)) {
        vertexMap.set(key, vertices.length);
        vertices.push({ id: vertices.length, x: p.x, y: p.y });
      }
      return vertexMap.get(key);
    }

    for (const unit of unitPolygons) {
      const ids = unit.points.map(internVertex);
      const coords = ids.map((id) => vertices[id]);
      const area = signedArea(coords);
      if (!Number.isFinite(area) || area <= 0) {
        fail('GEOMETRY_ORIENTATION', 'polygon ' + unit.type + ' must be counterclockwise and nondegenerate');
      }
      const center = centroid(coords);
      polygons.push({
        id: polygons.length,
        family,
        type: unit.type,
        sides: unit.points.length,
        cellX: unit.cellX,
        cellY: unit.cellY,
        vertices: ids,
        center,
        area
      });
    }

    const edgeMap = new Map();
    const edges = [];
    for (const poly of polygons) {
      for (let i = 0; i < poly.vertices.length; i += 1) {
        const a = poly.vertices[i];
        const b = poly.vertices[(i + 1) % poly.vertices.length];
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        const key = lo + ':' + hi;
        if (!edgeMap.has(key)) {
          edgeMap.set(key, edges.length);
          edges.push({ id: edges.length, a: lo, b: hi, polygonIds: [], length: 0 });
        }
        const edge = edges[edgeMap.get(key)];
        if (!edge.polygonIds.includes(poly.id)) {
          edge.polygonIds.push(poly.id);
        }
      }
    }

    let minEdgeLength = Infinity;
    let maxEdgeLength = 0;
    for (const edge of edges) {
      if (edge.polygonIds.length > 2) {
        fail('GEOMETRY_EDGE_SHARING', 'more than two polygons share an edge');
      }
      const pa = vertices[edge.a];
      const pb = vertices[edge.b];
      edge.length = distance(pa, pb);
      edge.boundary = edge.polygonIds.length === 1;
      minEdgeLength = Math.min(minEdgeLength, edge.length);
      maxEdgeLength = Math.max(maxEdgeLength, edge.length);
    }

    const typeCounts = {};
    for (const poly of polygons) {
      typeCounts[poly.type] = (typeCounts[poly.type] || 0) + 1;
    }

    return {
      schema: 'islamicstartile.tessellation',
      version: 1,
      family,
      cols,
      rows,
      edgeLengthMm,
      units: 'mm',
      vertices,
      edges,
      polygons,
      stats: {
        polygonCount: polygons.length,
        vertexCount: vertices.length,
        edgeCount: edges.length,
        sharedEdgeCount: edges.filter((edge) => edge.polygonIds.length === 2).length,
        boundaryEdgeCount: edges.filter((edge) => edge.polygonIds.length === 1).length,
        typeCounts,
        minEdgeLength,
        maxEdgeLength,
        meanEdgeLength: edges.reduce((sum, edge) => sum + edge.length, 0) / Math.max(1, edges.length)
      }
    };
  }

  function square4444UnitPolygons(cols, rows) {
    const out = [];
    for (let cx = 0; cx < cols; cx += 1) {
      for (let cy = 0; cy < rows; cy += 1) {
        out.push({
          type: 'square',
          cellX: cx,
          cellY: cy,
          points: [
            [cx, cy],
            [cx + 1, cy],
            [cx + 1, cy + 1],
            [cx, cy + 1]
          ]
        });
      }
    }
    return out;
  }

  const HEX_DIRECTIONS = Object.freeze([
    Object.freeze([1, 0]),
    Object.freeze([0.5, SQRT3 * 0.5]),
    Object.freeze([-0.5, SQRT3 * 0.5]),
    Object.freeze([-1, 0]),
    Object.freeze([-0.5, -SQRT3 * 0.5]),
    Object.freeze([0.5, -SQRT3 * 0.5])
  ]);

  function hex666UnitPolygons(cols, rows) {
    const out = [];
    for (let q = 0; q < cols; q += 1) {
      for (let r = 0; r < rows; r += 1) {
        const centerX = 1.5 * q;
        const centerY = SQRT3 * (r + q * 0.5);
        out.push({
          type: 'hexagon',
          cellX: q,
          cellY: r,
          points: HEX_DIRECTIONS.map((d) => [centerX + d[0], centerY + d[1]])
        });
      }
    }
    return out;
  }

  function octSq488UnitPolygons(cols, rows) {
    const a = 0.5;
    const b = (1 + SQRT2) * 0.5;
    const spacing = 1 + SQRT2;
    const diagonal = SQRT2 * 0.5;
    const octagon = [
      [-a, -b],
      [a, -b],
      [b, -a],
      [b, a],
      [a, b],
      [-a, b],
      [-b, a],
      [-b, -a]
    ];
    const p = [b, a];
    const q = [a, b];
    const pn = [p[0] + diagonal, p[1] + diagonal];
    const qn = [q[0] + diagonal, q[1] + diagonal];
    const square = [p, pn, qn, q];
    const out = [];
    for (let cx = 0; cx < cols; cx += 1) {
      for (let cy = 0; cy < rows; cy += 1) {
        const dx = cx * spacing;
        const dy = cy * spacing;
        out.push({
          type: 'octagon',
          cellX: cx,
          cellY: cy,
          points: octagon.map((v) => [v[0] + dx, v[1] + dy])
        });
        out.push({
          type: 'square',
          cellX: cx,
          cellY: cy,
          points: square.map((v) => [v[0] + dx, v[1] + dy])
        });
      }
    }
    return out;
  }

  function translateCopy(points, dx, dy) {
    return points.map((p) => [p[0] + dx, p[1] + dy]);
  }

  function dodecHex4612UnitPolygons(cols, rows) {
    const r = SQRT3;
    const half = 0.5;
    const d12 = (2 + r) * 0.5;
    const d11 = (1 + r) * 0.5;
    const dodecagon = [
      [-half, -d12],
      [half, -d12],
      [d11, -d11],
      [d12, -half],
      [d12, half],
      [d11, d11],
      [half, d12],
      [-half, d12],
      [-d11, d11],
      [-d12, half],
      [-d12, -half],
      [-d11, -d11]
    ];
    const hexDirs = [
      [-1, 0],
      [-0.5, -r * 0.5],
      [0.5, -r * 0.5],
      [1, 0],
      [0.5, r * 0.5],
      [-0.5, r * 0.5]
    ];
    const h0c = [(3 + r) * 0.5, (1 + r) * 0.5];
    const h1c = [0, 1 + r];
    const hex0 = hexDirs.map((d) => [h0c[0] + d[0], h0c[1] + d[1]]);
    const hex1 = hexDirs.map((d) => [h1c[0] + d[0], h1c[1] + d[1]]);
    const square0c = [(3 + r) * 0.5, 0];
    const square0 = [
      [square0c[0] - 0.5, -0.5],
      [square0c[0] + 0.5, -0.5],
      [square0c[0] + 0.5, 0.5],
      [square0c[0] - 0.5, 0.5]
    ];
    const square1 = [
      [0.5, (2 + r) * 0.5],
      [(1 + r) * 0.5, (1 + r) * 0.5],
      [(2 + r) * 0.5, 0.5 + r],
      [1, 1 + r]
    ];
    const square2 = [
      [0.5, -(2 + r) * 0.5],
      [1, -(1 + r)],
      [(2 + r) * 0.5, -(0.5 + r)],
      [(1 + r) * 0.5, -(1 + r) * 0.5]
    ];
    const prototypes = [
      { type: 'dodecagon', points: dodecagon },
      { type: 'hexagon', points: hex0 },
      { type: 'hexagon', points: hex1 },
      { type: 'square', points: square0 },
      { type: 'square', points: square1 },
      { type: 'square', points: square2 }
    ];
    const u = [3 + r, 0];
    const v = [(3 + r) * 0.5, (3 + 3 * r) * 0.5];
    const out = [];
    for (let cx = 0; cx < cols; cx += 1) {
      for (let cy = 0; cy < rows; cy += 1) {
        const dx = cx * u[0] + cy * v[0];
        const dy = cx * u[1] + cy * v[1];
        for (const proto of prototypes) {
          out.push({
            type: proto.type,
            cellX: cx,
            cellY: cy,
            points: translateCopy(proto.points, dx, dy)
          });
        }
      }
    }
    return out;
  }

  function unitPolygonsForFamily(family, cols, rows) {
    if (family === 'square_4444') return square4444UnitPolygons(cols, rows);
    if (family === 'hex_666') return hex666UnitPolygons(cols, rows);
    if (family === 'oct_sq_488') return octSq488UnitPolygons(cols, rows);
    if (family === 'dodec_hex_4612') return dodecHex4612UnitPolygons(cols, rows);
    fail('SCHEMA_ENUM', 'unsupported tessellation family ' + family);
  }

  function generateTessellation(configInput) {
    const cfg = normalizeConfig(configInput);
    const units = unitPolygonsForFamily(cfg.tessellation, cfg.cols, cfg.rows);
    return buildIndexedTessellation(cfg.tessellation, cfg.cols, cfg.rows, cfg.edgeLengthMm, units);
  }

  function polygonPoints(tessellation, polygon) {
    return polygon.vertices.map((id) => tessellation.vertices[id]);
  }

  function interiorAngleDeg(points, index) {
    const p = points[index];
    const prev = points[(index - 1 + points.length) % points.length];
    const next = points[(index + 1) % points.length];
    const a = sub(prev, p);
    const b = sub(next, p);
    const angle = Math.atan2(Math.abs(cross(a, b)), dot(a, b));
    return angle * 180 / Math.PI;
  }

  function measurePolygon(points) {
    const lengths = [];
    const angles = [];
    for (let i = 0; i < points.length; i += 1) {
      lengths.push(distance(points[i], points[(i + 1) % points.length]));
      angles.push(interiorAngleDeg(points, i));
    }
    return {
      sides: points.length,
      area: signedArea(points),
      center: centroid(points),
      lengths,
      angles,
      minLength: Math.min.apply(null, lengths),
      maxLength: Math.max.apply(null, lengths),
      minAngleDeg: Math.min.apply(null, angles),
      maxAngleDeg: Math.max.apply(null, angles)
    };
  }

  function symmetricCounterRayPoint(p, u, q, v, distanceMm) {
    const forwardPoint = add(p, scale(u, distanceMm));
    const backwardPoint = add(q, scale(v, distanceMm));
    return scale(add(forwardPoint, backwardPoint), 0.5);
  }

  function solveCounterRays(p, u, q, v, maxDistance, enforceSymmetry = false) {
    const qp = sub(q, p);
    const denominator = cross(u, v);
    const parallelEpsilon = 1e-11;
    if (Math.abs(denominator) > parallelEpsilon) {
      const t = cross(qp, v) / denominator;
      const s = cross(qp, u) / denominator;
      if (Number.isFinite(t) && Number.isFinite(s) && t >= -1e-9 && s >= -1e-9) {
        let forwardDistance = Math.max(0, t);
        let backwardDistance = Math.max(0, s);
        if (enforceSymmetry) {
          forwardDistance = (forwardDistance + backwardDistance) * 0.5;
          backwardDistance = forwardDistance;
        }
        if (forwardDistance <= maxDistance && backwardDistance <= maxDistance) {
          return {
            point: enforceSymmetry ? symmetricCounterRayPoint(p, u, q, v, forwardDistance) : add(p, scale(u, forwardDistance)),
            forwardDistance,
            backwardDistance,
            denominator,
            method: 'closed_form',
            clamped: false
          };
        }
        if (enforceSymmetry) {
          forwardDistance = Math.max(0, Math.min(maxDistance, forwardDistance));
          backwardDistance = forwardDistance;
        } else {
          forwardDistance = Math.max(0, Math.min(maxDistance, forwardDistance));
          backwardDistance = Math.max(0, Math.min(maxDistance, backwardDistance));
        }
        return {
          point: enforceSymmetry ? symmetricCounterRayPoint(p, u, q, v, forwardDistance) : add(p, scale(u, forwardDistance)),
          forwardDistance,
          backwardDistance,
          denominator,
          method: 'finite_distance_clamp',
          clamped: true
        };
      }
    }

    const along = dot(qp, u);
    const sideways = cross(qp, u);
    const directionSign = dot(u, v) >= 0 ? 1 : -1;
    const collinear = Math.abs(sideways) <= 1e-9;
    let t;
    let method;
    if (collinear && directionSign < 0) {
      t = along * 0.5;
      method = 'collinear_counter_ray_join';
    } else if (directionSign < 0) {
      t = along * 0.5;
      method = 'parallel_counter_ray_fallback';
    } else {
      t = Math.max(0, along);
      method = collinear ? 'collinear_parallel_fallback' : 'parallel_fallback';
    }
    if (!Number.isFinite(t) || t < 0) {
      t = 0;
    }
    let clamped = false;
    if (t > maxDistance) {
      t = maxDistance;
      clamped = true;
    }
    return {
      point: symmetricCounterRayPoint(p, u, q, v, t),
      forwardDistance: t,
      backwardDistance: t,
      denominator,
      method,
      clamped
    };
  }

  function angleBetweenDeg(a, b) {
    return Math.atan2(Math.abs(cross(a, b)), dot(a, b)) * 180 / Math.PI;
  }

  function copyPoint(p) {
    return point(p.x, p.y);
  }

  function computeHankin(tessellation, configInput) {
    if (!tessellation || tessellation.schema !== 'islamicstartile.tessellation') {
      fail('SCHEMA_TESSELLATION', 'a generated tessellation is required');
    }
    const cfg = normalizeConfig(configInput);
    const theta = cfg.thetaDeg * Math.PI / 180;
    const motifPolygons = [];
    const segments = [];
    const cornerJoins = [];
    const contacts = [];
    let degenerateJoinCount = 0;
    let clampedJoinCount = 0;
    let maxSymmetryError = 0;

    for (const poly of tessellation.polygons) {
      const pts = polygonPoints(tessellation, poly);
      const n = pts.length;
      const edgeRays = [];
      const polyContacts = [];
      let minCenterEdgeDistance = Infinity;
      for (let i = 0; i < n; i += 1) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        const edgeVector = sub(b, a);
        const edgeLength = length(edgeVector);
        const tangent = normalize(edgeVector, 'polygon edge');
        const mid = midpoint(a, b);
        const offsetDistance = cfg.delta * edgeLength;
        const forwardContact = add(mid, scale(tangent, -offsetDistance));
        const backwardContact = add(mid, scale(tangent, offsetDistance));
        const forwardDirection = normalize(rotateVector(tangent, theta), 'forward Hankin ray');
        const backwardDirection = normalize(rotateVector(tangent, Math.PI - theta), 'backward Hankin ray');
        const centerEdgeDistance = Math.abs(cross(sub(mid, poly.center), tangent));
        minCenterEdgeDistance = Math.min(minCenterEdgeDistance, centerEdgeDistance);
        const contact = {
          id: contacts.length,
          polygonId: poly.id,
          edgeIndex: i,
          midpoint: copyPoint(mid),
          forward: copyPoint(forwardContact),
          backward: copyPoint(backwardContact),
          separationMm: distance(forwardContact, backwardContact)
        };
        contacts.push(contact);
        polyContacts.push(contact);
        edgeRays.push({
          edgeIndex: i,
          a: copyPoint(a),
          b: copyPoint(b),
          midpoint: copyPoint(mid),
          tangent,
          edgeLength,
          forward: {
            polygonId: poly.id,
            edgeIndex: i,
            targetCorner: (i + 1) % n,
            origin: forwardContact,
            direction: forwardDirection
          },
          backward: {
            polygonId: poly.id,
            edgeIndex: i,
            targetCorner: i,
            origin: backwardContact,
            direction: backwardDirection
          }
        });
      }

      const joins = [];
      const maxRayDistance = Math.max(cfg.edgeLengthMm * 8, minCenterEdgeDistance * 16);
      for (let corner = 0; corner < n; corner += 1) {
        const previousEdge = (corner - 1 + n) % n;
        const forwardRay = edgeRays[previousEdge].forward;
        const backwardRay = edgeRays[corner].backward;
        const solved = solveCounterRays(
          forwardRay.origin,
          forwardRay.direction,
          backwardRay.origin,
          backwardRay.direction,
          maxRayDistance,
          true
        );
        assertFinitePoint(solved.point, 'Hankin apex');
        const symmetryError = Math.abs(solved.forwardDistance - solved.backwardDistance);
        maxSymmetryError = Math.max(maxSymmetryError, symmetryError);
        if (solved.method !== 'closed_form') degenerateJoinCount += 1;
        if (solved.clamped) clampedJoinCount += 1;

        const toForwardContact = sub(forwardRay.origin, solved.point);
        const toBackwardContact = sub(backwardRay.origin, solved.point);
        const apexAngleDeg = angleBetweenDeg(toForwardContact, toBackwardContact);
        const join = {
          id: cornerJoins.length,
          polygonId: poly.id,
          polygonType: poly.type,
          sides: n,
          cornerIndex: corner,
          vertex: copyPoint(pts[corner]),
          apex: copyPoint(solved.point),
          forwardOrigin: copyPoint(forwardRay.origin),
          backwardOrigin: copyPoint(backwardRay.origin),
          forwardDirection: copyPoint(forwardRay.direction),
          backwardDirection: copyPoint(backwardRay.direction),
          forwardDistanceMm: solved.forwardDistance,
          backwardDistanceMm: solved.backwardDistance,
          symmetryErrorMm: symmetryError,
          denominator: solved.denominator,
          method: solved.method,
          clamped: solved.clamped,
          apexAngleDeg
        };
        joins.push(join);
        cornerJoins.push(join);

        const forwardSegment = {
          id: segments.length,
          polygonId: poly.id,
          polygonType: poly.type,
          edgeIndex: previousEdge,
          cornerIndex: corner,
          rayKind: 'forward',
          start: copyPoint(forwardRay.origin),
          end: copyPoint(solved.point),
          lengthMm: distance(forwardRay.origin, solved.point),
          thetaDeg: cfg.thetaDeg,
          delta: cfg.delta
        };
        segments.push(forwardSegment);
        const backwardSegment = {
          id: segments.length,
          polygonId: poly.id,
          polygonType: poly.type,
          edgeIndex: corner,
          cornerIndex: corner,
          rayKind: 'backward',
          start: copyPoint(backwardRay.origin),
          end: copyPoint(solved.point),
          lengthMm: distance(backwardRay.origin, solved.point),
          thetaDeg: cfg.thetaDeg,
          delta: cfg.delta
        };
        segments.push(backwardSegment);
      }

      motifPolygons.push({
        polygonId: poly.id,
        polygonType: poly.type,
        sides: n,
        edgeRays,
        contacts: polyContacts,
        joins
      });
    }

    const lengths = segments.map((segment) => segment.lengthMm);
    return {
      schema: 'islamicstartile.hankin',
      version: 1,
      config: Object.assign({}, cfg),
      tessellation,
      polygons: motifPolygons,
      contacts,
      cornerJoins,
      segments,
      stats: {
        polygonCount: tessellation.polygons.length,
        contactCount: contacts.length,
        cornerJoinCount: cornerJoins.length,
        segmentCount: segments.length,
        degenerateJoinCount,
        clampedJoinCount,
        maxSymmetryErrorMm: maxSymmetryError,
        minSegmentLengthMm: lengths.length ? Math.min.apply(null, lengths) : 0,
        maxSegmentLengthMm: lengths.length ? Math.max.apply(null, lengths) : 0,
        totalCenterlineLengthMm: lengths.reduce((sum, value) => sum + value, 0)
      }
    };
  }

  function halfKey(segmentId, end) {
    return segmentId + ':' + end;
  }

  function directionAway(segment, end) {
    const raw = end === 'start' ? sub(segment.end, segment.start) : sub(segment.start, segment.end);
    const len = length(raw);
    if (len <= 0) return point(0, 0);
    return point(raw.x / len, raw.y / len);
  }

  function buildStrandGraph(segments) {
    const nodes = new Map();
    const halfEdges = new Map();

    function addHalf(segment, end, site) {
      const p = end === 'start' ? segment.start : segment.end;
      const key = nodeKey(p);
      if (!nodes.has(key)) {
        nodes.set(key, { key, x: p.x, y: p.y, incidents: [], contact: false, apex: false });
      }
      const node = nodes.get(key);
      if (site === 'contact') node.contact = true;
      if (site === 'apex') node.apex = true;
      const hk = halfKey(segment.id, end);
      const incident = {
        halfKey: hk,
        segmentId: segment.id,
        end,
        nodeKey: key,
        direction: directionAway(segment, end),
        site
      };
      node.incidents.push(incident);
      halfEdges.set(hk, incident);
    }

    for (const segment of segments) {
      addHalf(segment, 'start', 'contact');
      addHalf(segment, 'end', 'apex');
    }

    const pairing = new Map();
    const unpaired = new Set();
    for (const node of nodes.values()) {
      const remaining = node.incidents.slice();
      if (remaining.length === 1) {
        unpaired.add(remaining[0].halfKey);
        continue;
      }
      while (remaining.length >= 2) {
        let bestI = 0;
        let bestJ = 1;
        let bestScore = Infinity;
        for (let i = 0; i < remaining.length; i += 1) {
          for (let j = i + 1; j < remaining.length; j += 1) {
            const score = dot(remaining[i].direction, remaining[j].direction);
            if (score < bestScore) {
              bestScore = score;
              bestI = i;
              bestJ = j;
            }
          }
        }
        const a = remaining[bestI];
        const b = remaining[bestJ];
        pairing.set(a.halfKey, b.halfKey);
        pairing.set(b.halfKey, a.halfKey);
        for (const index of [bestJ, bestI]) {
          remaining.splice(index, 1);
        }
      }
      if (remaining.length === 1) {
        unpaired.add(remaining[0].halfKey);
      }
    }

    return { nodes, halfEdges, pairing, unpaired };
  }

  function traceStrands(segments) {
    const graph = buildStrandGraph(segments);
    const segmentById = new Map(segments.map((segment) => [segment.id, segment]));
    const visited = new Set();
    const strands = [];

    function nodePoint(key) {
      const node = graph.nodes.get(key);
      return point(node.x, node.y);
    }

    function traceFrom(startHalfKey) {
      const strand = {
        id: strands.length,
        segmentIds: [],
        halfKeys: [],
        path: [],
        lengthMm: 0,
        closed: false,
        openEndCount: 0
      };
      let departureKey = startHalfKey;
      const initialKey = startHalfKey;
      let guard = 0;
      const guardLimit = segments.length * 4 + 16;
      while (guard < guardLimit) {
        guard += 1;
        if (visited.has(departureKey)) {
          strand.closed = departureKey === initialKey;
          break;
        }
        const departure = graph.halfEdges.get(departureKey);
        if (!departure) break;
        const segment = segmentById.get(departure.segmentId);
        if (!segment) break;
        visited.add(departureKey);
        strand.halfKeys.push(departureKey);
        if (strand.path.length === 0) {
          strand.path.push(nodePoint(departure.nodeKey));
        }
        const arrivalEnd = departure.end === 'start' ? 'end' : 'start';
        const arrivalKey = halfKey(segment.id, arrivalEnd);
        const arrival = graph.halfEdges.get(arrivalKey);
        if (!arrival) break;
        visited.add(arrivalKey);
        strand.segmentIds.push(segment.id);
        strand.lengthMm += segment.lengthMm;
        strand.path.push(nodePoint(arrival.nodeKey));
        const nextKey = graph.pairing.get(arrivalKey);
        if (!nextKey) {
          strand.openEndCount += 1;
          break;
        }
        departureKey = nextKey;
      }
      if (!graph.pairing.has(initialKey)) {
        strand.openEndCount += 1;
      }
      strands.push(strand);
    }

    const starts = Array.from(graph.unpaired).sort();
    for (const start of starts) {
      if (!visited.has(start)) traceFrom(start);
    }
    const allHalfKeys = Array.from(graph.halfEdges.keys()).sort();
    for (const start of allHalfKeys) {
      if (!visited.has(start)) traceFrom(start);
    }

    return { strands, graph };
  }

  function segmentIntersection(a, b) {
    const p = a.start;
    const r = sub(a.end, a.start);
    const q = b.start;
    const s = sub(b.end, b.start);
    const denominator = cross(r, s);
    if (Math.abs(denominator) <= 1e-11) return null;
    const qp = sub(q, p);
    const t = cross(qp, s) / denominator;
    const u = cross(qp, r) / denominator;
    const eps = 1e-8;
    if (t > eps && t < 1 - eps && u > eps && u < 1 - eps) {
      return add(p, scale(r, t));
    }
    return null;
  }

  function ribbonRectangle(segment, widthMm) {
    const direction = normalize(sub(segment.end, segment.start), 'ribbon segment');
    const normal = point(-direction.y, direction.x);
    const half = widthMm * 0.5;
    const a = add(segment.start, scale(normal, half));
    const b = add(segment.end, scale(normal, half));
    const c = add(segment.end, scale(normal, -half));
    const d = add(segment.start, scale(normal, -half));
    return [a, b, c, d];
  }

  function dedupeCutline(rectangles) {
    const map = new Map();
    let naiveLengthMm = 0;
    for (const item of rectangles) {
      const rect = item.rect;
      for (let i = 0; i < 4; i += 1) {
        const a = rect[i];
        const b = rect[(i + 1) % 4];
        const len = distance(a, b);
        naiveLengthMm += len;
        const ka = nodeKey(a);
        const kb = nodeKey(b);
        const key = ka < kb ? ka + '|' + kb : kb + '|' + ka;
        if (!map.has(key)) {
          map.set(key, { id: map.size, start: copyPoint(a), end: copyPoint(b), lengthMm: len });
        }
      }
    }
    const segments = Array.from(map.values());
    return {
      naiveLengthMm,
      deduplicatedLengthMm: segments.reduce((sum, segment) => sum + segment.lengthMm, 0),
      segments
    };
  }

  function analyzeInterlace(tessellation, hankin, configInput) {
    if (!hankin || hankin.schema !== 'islamicstartile.hankin') {
      fail('SCHEMA_HANKIN', 'a computed Hankin motif is required');
    }
    const cfg = normalizeConfig(configInput || (hankin && hankin.config));
    const segments = hankin.segments;
    const traced = traceStrands(segments);
    const crossings = [];
    const crossingKeys = new Set();

    function addCrossing(x, y, kind, degree, angleRadians) {
      const key = pointKey({ x, y }, NODE_KEY_DECIMALS) + '|' + kind;
      if (crossingKeys.has(key)) return;
      crossingKeys.add(key);
      crossings.push({
        id: crossings.length,
        x,
        y,
        kind,
        degree,
        overAngleDeg: angleRadians * 180 / Math.PI
      });
    }

    for (const node of traced.graph.nodes.values()) {
      if (node.incidents.length >= 4) {
        const angle = Math.atan2(node.incidents[0].direction.y, node.incidents[0].direction.x);
        addCrossing(node.x, node.y, node.contact ? 'contact_interlace' : 'concurrent_interlace', node.incidents.length, angle);
      }
    }

    for (let i = 0; i < segments.length; i += 1) {
      for (let j = i + 1; j < segments.length; j += 1) {
        const hit = segmentIntersection(segments[i], segments[j]);
        if (hit) {
          const dir = normalize(sub(segments[i].end, segments[i].start), 'crossing segment');
          addCrossing(hit.x, hit.y, 'interior_crossing', 4, Math.atan2(dir.y, dir.x));
        }
      }
    }

    crossings.sort((a, b) => (a.y - b.y) || (a.x - b.x) || (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0));
    for (let i = 0; i < crossings.length; i += 1) {
      crossings[i].id = i;
      crossings[i].overpassIndex = i % 2;
    }

    const rectangles = segments.map((segment) => ({ segment, rect: ribbonRectangle(segment, cfg.ribbonWidthMm) }));
    const cutline = dedupeCutline(rectangles);
    const lengths = segments.map((segment) => segment.lengthMm);
    const totalLength = lengths.reduce((sum, value) => sum + value, 0);
    const meanLength = lengths.length ? totalLength / lengths.length : 0;
    const variance = lengths.length ? lengths.reduce((sum, value) => sum + (value - meanLength) * (value - meanLength), 0) / lengths.length : 0;
    const typeCounts = tessellation.stats.typeCounts;
    const bom = Object.keys(typeCounts).sort().map((type) => ({
      key: 'base_' + type,
      label: type + ' closed polygon tile',
      count: typeCounts[type],
      unit: 'tile'
    }));
    bom.push({
      key: 'strapwork_ribbon_segments',
      label: 'strapwork ribbon centerline segments',
      count: segments.length,
      unit: 'segment'
    });
    bom.push({
      key: 'continuous_strapwork_runs',
      label: 'continuous traced strapwork runs',
      count: traced.strands.length,
      unit: 'strand'
    });

    return {
      schema: 'islamicstartile.interlace',
      version: 1,
      config: Object.assign({}, cfg),
      crossings,
      strands: traced.strands,
      graphNodes: Array.from(traced.graph.nodes.values()).map((node) => ({
        key: node.key,
        x: node.x,
        y: node.y,
        degree: node.incidents.length,
        contact: node.contact,
        apex: node.apex
      })),
      ribbonRectangles: rectangles.map((item) => ({
        segmentId: item.segment.id,
        points: item.rect.map(copyPoint)
      })),
      cutlineSegments: cutline.segments,
      bom,
      stats: {
        segmentCount: segments.length,
        positiveSegmentCount: lengths.filter((value) => value > 0).length,
        strandCount: traced.strands.length,
        closedStrandCount: traced.strands.filter((strand) => strand.closed).length,
        crossingCount: crossings.length,
        contactCrossingCount: crossings.filter((crossing) => crossing.kind === 'contact_interlace').length,
        interiorCrossingCount: crossings.filter((crossing) => crossing.kind === 'interior_crossing').length,
        ribbonWidthMm: cfg.ribbonWidthMm,
        totalCenterlineLengthMm: totalLength,
        meanSegmentLengthMm: meanLength,
        segmentLengthStdDevMm: Math.sqrt(variance),
        minSegmentLengthMm: lengths.length ? Math.min.apply(null, lengths) : 0,
        maxSegmentLengthMm: lengths.length ? Math.max.apply(null, lengths) : 0,
        approximateRibbonAreaMm2: totalLength * cfg.ribbonWidthMm,
        naiveLaserCutlineLengthMm: cutline.naiveLengthMm,
        deduplicatedLaserCutlineLengthMm: cutline.deduplicatedLengthMm,
        closedPolygonTileCount: tessellation.polygons.length
      }
    };
  }

  function buildStudioModel(configInput) {
    const config = normalizeConfig(configInput);
    const tessellation = generateTessellation(config);
    const hankin = computeHankin(tessellation, config);
    const interlace = analyzeInterlace(tessellation, hankin, config);
    return {
      schema: 'islamicstartile.model',
      version: 1,
      config,
      tessellation,
      hankin,
      interlace
    };
  }

  function regularFlatBottomPolygon(sides, edgeLengthMm) {
    const radius = edgeLengthMm / (2 * Math.sin(Math.PI / sides));
    const points = [];
    const start = -Math.PI * 0.5 - Math.PI / sides;
    for (let i = 0; i < sides; i += 1) {
      const angle = start + TAU * i / sides;
      points.push([radius * Math.cos(angle), radius * Math.sin(angle)]);
    }
    return points;
  }

  function singlePolygonDiagram(configInput) {
    const cfg = normalizeConfig(configInput);
    const sides = TESSELLATION_FAMILIES[cfg.tessellation].dominantSides;
    const unitPoints = regularFlatBottomPolygon(sides, 1);
    const type = sides === 4 ? 'square' : sides === 6 ? 'hexagon' : sides === 8 ? 'octagon' : 'dodecagon';
    const tessellation = buildIndexedTessellation('single_polygon_diagram', 1, 1, cfg.edgeLengthMm, [
      { type, cellX: 0, cellY: 0, points: unitPoints }
    ]);
    const hankin = computeHankin(tessellation, cfg);
    const firstJoin = hankin.cornerJoins[0];
    return {
      schema: 'islamicstartile.diagram',
      version: 1,
      config: Object.assign({}, cfg),
      sides,
      polygonType: type,
      tessellation,
      hankin,
      thetaDeg: cfg.thetaDeg,
      delta: cfg.delta,
      apexAngleDeg: firstJoin ? firstJoin.apexAngleDeg : 0,
      inradiusMm: cfg.edgeLengthMm / (2 * Math.tan(Math.PI / sides)),
      circumradiusMm: cfg.edgeLengthMm / (2 * Math.sin(Math.PI / sides))
    };
  }

  function escapeXml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function fmt(value) {
    const rounded = Math.round(value * 10000) / 10000;
    return Object.is(rounded, -0) ? '0' : String(rounded);
  }

  function boundsForModel(model) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    function include(p) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    for (const vertex of model.tessellation.vertices) include(vertex);
    for (const segment of model.hankin.segments) {
      include(segment.start);
      include(segment.end);
    }
    const margin = Math.max(2, model.config.ribbonWidthMm * 1.5);
    minX -= margin;
    minY -= margin;
    maxX += margin;
    maxY += margin;
    return {
      minX,
      minY,
      maxX,
      maxY,
      widthMm: Math.max(1, maxX - minX),
      heightMm: Math.max(1, maxY - minY)
    };
  }

  function svgPointMapper(bounds) {
    return function map(p) {
      return point(p.x - bounds.minX, bounds.maxY - p.y);
    };
  }

  function pathFromPoints(points, close) {
    const parts = [];
    for (let i = 0; i < points.length; i += 1) {
      parts.push((i === 0 ? 'M' : 'L') + fmt(points[i].x) + ' ' + fmt(points[i].y));
    }
    if (close) parts.push('Z');
    return parts.join(' ');
  }

  function exportSVG(model, optionsInput) {
    if (!model || model.schema !== 'islamicstartile.model') {
      fail('SCHEMA_MODEL', 'a studio model is required for SVG export');
    }
    const options = isPlainObject(optionsInput) ? optionsInput : {};
    const cfg = model.config;
    const palette = PALETTES[cfg.palette];
    const bounds = boundsForModel(model);
    const map = svgPointMapper(bounds);
    const showConstruction = typeof options.showConstruction === 'boolean' ? options.showConstruction : cfg.showConstruction;
    const widthMm = bounds.widthMm;
    const heightMm = bounds.heightMm;
    const out = [];
    out.push('<?xml version="1.0" encoding="UTF-8"?>');
    out.push('<svg width="' + fmt(widthMm) + 'mm" height="' + fmt(heightMm) + 'mm" viewBox="0 0 ' + fmt(widthMm) + ' ' + fmt(heightMm) + '" version="1.1" role="img" aria-label="' + escapeXml(cfg.title) + '">');
    out.push('<title>' + escapeXml(cfg.title) + '</title>');
    out.push('<desc>Hankin polygons-in-contact star rosette and interlace strapwork. Dimensions are millimeters.</desc>');
    out.push('<rect id="background" x="0" y="0" width="' + fmt(widthMm) + '" height="' + fmt(heightMm) + '" fill="' + palette.background + '"/>');

    if (showConstruction) {
      out.push('<g id="construction-polygons" fill="' + palette.constructionFill + '" fill-opacity="0.18" stroke="' + palette.construction + '" stroke-width="0.28" stroke-linejoin="miter" opacity="0.72">');
      for (const poly of model.tessellation.polygons) {
        const pts = polygonPoints(model.tessellation, poly).map(map);
        out.push('<path data-type="' + poly.type + '" data-sides="' + poly.sides + '" d="' + pathFromPoints(pts, true) + '"/>');
      }
      out.push('</g>');
    }

    out.push('<g id="strapwork-ribbons" fill="' + palette.ribbon + '" fill-opacity="0.94" stroke="' + palette.outline + '" stroke-width="0.22" stroke-linejoin="miter">');
    for (const ribbon of model.interlace.ribbonRectangles) {
      const pts = ribbon.points.map(map);
      out.push('<path data-segment="' + ribbon.segmentId + '" d="' + pathFromPoints(pts, true) + '"/>');
    }
    out.push('</g>');

    out.push('<g id="interlace-over-under-gap-halos">');
    const ribbonWidth = cfg.ribbonWidthMm;
    for (const crossing of model.interlace.crossings) {
      const c = map(crossing);
      const radius = ribbonWidth * 0.78;
      out.push('<circle cx="' + fmt(c.x) + '" cy="' + fmt(c.y) + '" r="' + fmt(radius) + '" fill="' + palette.halo + '" stroke="none"/>');
      const angle = crossing.overAngleDeg * Math.PI / 180;
      const halfLen = ribbonWidth * 1.05;
      const a = map(point(crossing.x - Math.cos(angle) * halfLen, crossing.y - Math.sin(angle) * halfLen));
      const b = map(point(crossing.x + Math.cos(angle) * halfLen, crossing.y + Math.sin(angle) * halfLen));
      out.push('<line x1="' + fmt(a.x) + '" y1="' + fmt(a.y) + '" x2="' + fmt(b.x) + '" y2="' + fmt(b.y) + '" stroke="' + palette.outline + '" stroke-width="' + fmt(ribbonWidth + 0.46) + '" stroke-linecap="butt"/>');
      out.push('<line x1="' + fmt(a.x) + '" y1="' + fmt(a.y) + '" x2="' + fmt(b.x) + '" y2="' + fmt(b.y) + '" stroke="' + palette.ribbon + '" stroke-width="' + fmt(ribbonWidth) + '" stroke-linecap="butt"/>');
    }
    out.push('</g>');

    out.push('<g id="deduplicated-laser-cutlines" fill="none" stroke="' + palette.laser + '" stroke-width="0.16" stroke-linecap="square" stroke-linejoin="miter">');
    const cutParts = [];
    for (const segment of model.interlace.cutlineSegments) {
      const a = map(segment.start);
      const b = map(segment.end);
      cutParts.push('M' + fmt(a.x) + ' ' + fmt(a.y) + ' L' + fmt(b.x) + ' ' + fmt(b.y));
    }
    out.push('<path id="laser-cutline-deduplicated" d="' + cutParts.join(' ') + '"/>');
    out.push('</g>');

    out.push('<g id="studio-metadata" font-family="monospace" font-size="3" fill="' + palette.text + '">');
    out.push('<text x="3" y="' + fmt(heightMm - 4) + '">theta ' + fmt(cfg.thetaDeg) + ' deg, delta ' + fmt(cfg.delta) + ', crossings ' + model.interlace.stats.crossingCount + ', cutline ' + fmt(model.interlace.stats.deduplicatedLaserCutlineLengthMm) + ' mm</text>');
    out.push('</g>');
    out.push('</svg>');
    return out.join('\n') + '\n';
  }

  function csvEscape(value) {
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) return '';
      return String(Math.round(value * 1000000) / 1000000);
    }
    let text = value === null || value === undefined ? '' : String(value);
    if (/^\s*[=+\-@]/.test(text)) {
      text = "'" + text;
    }
    if (/[",\n\r]/.test(text)) {
      text = '"' + text.replace(/"/g, '""') + '"';
    }
    return text;
  }

  function csvRow(values) {
    return values.map(csvEscape).join(',');
  }

  function sweepTheta(configInput, thetaValues) {
    const cfg = normalizeConfig(configInput);
    const values = Array.isArray(thetaValues) && thetaValues.length ? thetaValues : [15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75];
    const tessellation = generateTessellation(cfg);
    const rows = [];
    for (const thetaDeg of values) {
      assertRange(thetaDeg, 15, 75, 'sweep thetaDeg');
      const local = normalizeConfig(Object.assign({}, cfg, { thetaDeg }));
      const hankin = computeHankin(tessellation, local);
      const apexAngles = hankin.cornerJoins.map((join) => join.apexAngleDeg);
      const meanApex = apexAngles.reduce((sum, value) => sum + value, 0) / Math.max(1, apexAngles.length);
      rows.push({
        thetaDeg,
        meanApexAngleDeg: meanApex,
        sharpnessIndex: Math.max(0, 180 - meanApex),
        minSegmentLengthMm: hankin.stats.minSegmentLengthMm,
        maxSegmentLengthMm: hankin.stats.maxSegmentLengthMm,
        degenerateJoinCount: hankin.stats.degenerateJoinCount,
        clampedJoinCount: hankin.stats.clampedJoinCount
      });
    }
    return rows;
  }

  function exportCSV(model) {
    if (!model || model.schema !== 'islamicstartile.model') {
      fail('SCHEMA_MODEL', 'a studio model is required for CSV export');
    }
    const cfg = model.config;
    const rows = [];
    rows.push(csvRow(['section', 'item', 'value', 'unit', 'x_mm', 'y_mm', 'extra']));
    rows.push(csvRow(['meta', 'title', cfg.title, 'text', '', '', 'IslamicStarTile']));
    rows.push(csvRow(['meta', 'tessellation', cfg.tessellation, 'family', '', '', TESSELLATION_FAMILIES[cfg.tessellation].vertexConfig]));
    rows.push(csvRow(['meta', 'theta', cfg.thetaDeg, 'deg', '', '', 'Hankin contact angle']));
    rows.push(csvRow(['meta', 'delta', cfg.delta, 'ratio', '', '', 'midpoint split']));
    rows.push(csvRow(['meta', 'ribbon_width', cfg.ribbonWidthMm, 'mm', '', '', 'strapwork ribbon width']));
    rows.push(csvRow(['summary', 'polygon_count', model.tessellation.stats.polygonCount, 'count', '', '', 'base polygons']));
    rows.push(csvRow(['summary', 'vertex_count', model.tessellation.stats.vertexCount, 'count', '', '', 'deduplicated vertices']));
    rows.push(csvRow(['summary', 'edge_count', model.tessellation.stats.edgeCount, 'count', '', '', 'deduplicated edges']));
    rows.push(csvRow(['summary', 'segment_count', model.interlace.stats.segmentCount, 'count', '', '', 'strap centerline segments']));
    rows.push(csvRow(['summary', 'strand_count', model.interlace.stats.strandCount, 'count', '', '', 'continuous traced straps']));
    rows.push(csvRow(['summary', 'crossing_count', model.interlace.stats.crossingCount, 'count', '', '', 'interlace crossings']));
    rows.push(csvRow(['summary', 'ribbon_area_approx', model.interlace.stats.approximateRibbonAreaMm2, 'mm2', '', '', 'centerline times width']));
    rows.push(csvRow(['summary', 'laser_cutline_naive', model.interlace.stats.naiveLaserCutlineLengthMm, 'mm', '', '', 'before deduplication']));
    rows.push(csvRow(['summary', 'laser_cutline_deduplicated', model.interlace.stats.deduplicatedLaserCutlineLengthMm, 'mm', '', '', 'deduplicated cut perimeter']));

    for (const item of model.interlace.bom) {
      rows.push(csvRow(['bom', item.key, item.count, item.unit, '', '', item.label]));
    }
    for (const crossing of model.interlace.crossings) {
      rows.push(csvRow(['crossing', crossing.id, crossing.kind, 'count', crossing.x, crossing.y, 'degree ' + crossing.degree]));
    }
    const sweepRows = sweepTheta(cfg, [15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75]);
    for (const row of sweepRows) {
      rows.push(csvRow(['theta_sweep', row.thetaDeg, row.sharpnessIndex, 'sharpness', '', '', 'mean apex ' + row.meanApexAngleDeg.toFixed(4) + ' deg']));
    }
    return rows.join('\n') + '\n';
  }

  function markdownEscape(value) {
    return String(value).replace(/\|/g, '\\|');
  }

  function exportMarkdown(model) {
    if (!model || model.schema !== 'islamicstartile.model') {
      fail('SCHEMA_MODEL', 'a studio model is required for Markdown export');
    }
    const cfg = model.config;
    const family = TESSELLATION_FAMILIES[cfg.tessellation];
    const stats = model.interlace.stats;
    const lines = [];
    lines.push('# ' + markdownEscape(cfg.title));
    lines.push('');
    lines.push('## Studio brief');
    lines.push('');
    lines.push('- Engine: IslamicStarTile ' + VERSION);
    lines.push('- Base tessellation: ' + family.label + ' with vertex configuration ' + family.vertexConfig);
    lines.push('- Hankin contact angle theta: ' + fmt(cfg.thetaDeg) + ' deg');
    lines.push('- Hankin midpoint split delta: ' + fmt(cfg.delta));
    lines.push('- Patch size: ' + cfg.cols + ' x ' + cfg.rows + ' unit cells');
    lines.push('- Base edge length: ' + fmt(cfg.edgeLengthMm) + ' mm');
    lines.push('- Strapwork ribbon width: ' + fmt(cfg.ribbonWidthMm) + ' mm');
    lines.push('');
    lines.push('## Physical fabrication summary');
    lines.push('');
    lines.push('| Metric | Value | Unit |');
    lines.push('| --- | ---: | --- |');
    lines.push('| Closed base polygon tiles | ' + stats.closedPolygonTileCount + ' | count |');
    lines.push('| Strap centerline segments | ' + stats.segmentCount + ' | count |');
    lines.push('| Continuous strap runs | ' + stats.strandCount + ' | count |');
    lines.push('| Interlace crossings | ' + stats.crossingCount + ' | count |');
    lines.push('| Total centerline length | ' + fmt(stats.totalCenterlineLengthMm) + ' | mm |');
    lines.push('| Approximate ribbon area | ' + fmt(stats.approximateRibbonAreaMm2) + ' | mm2 |');
    lines.push('| Naive laser outline | ' + fmt(stats.naiveLaserCutlineLengthMm) + ' | mm |');
    lines.push('| Deduplicated laser cutline | ' + fmt(stats.deduplicatedLaserCutlineLengthMm) + ' | mm |');
    lines.push('');
    lines.push('## Bill of materials');
    lines.push('');
    lines.push('| Item | Count | Unit |');
    lines.push('| --- | ---: | --- |');
    for (const item of model.interlace.bom) {
      lines.push('| ' + markdownEscape(item.label) + ' | ' + item.count + ' | ' + item.unit + ' |');
    }
    lines.push('');
    lines.push('## Construction notes');
    lines.push('');
    lines.push('The base net is generated edge to edge with deduplicated vertices. Two Hankin rays enter each polygon from every edge contact zone. Adjacent counter-rays are paired at every polygon corner using a closed-form ray intersection, a canonical collinear join at exact degenerate angles, and a finite clamp for numerical safety. Straps are traced across shared polygon edges by pairing the straightest continuations at each graph node.');
    lines.push('');
    lines.push('The SVG contains separate construction, ribbon, interlace halo, laser cutline, and metadata layers. The laser layer is deduplicated by coincident endpoint geometry and is dimensioned in millimeters.');
    return lines.join('\n') + '\n';
  }

  function createWorkspace(configInput) {
    const config = normalizeConfig(configInput);
    return {
      schema: 'islamicstartile.workspace',
      version: 1,
      application: 'IslamicStarTile',
      config
    };
  }

  function stableSerialize(value) {
    if (Array.isArray(value)) {
      return '[' + value.map(stableSerialize).join(',') + ']';
    }
    if (isPlainObject(value)) {
      return '{' + Object.keys(value).sort().map((key) => JSON.stringify(key) + ':' + stableSerialize(value[key])).join(',') + '}';
    }
    return JSON.stringify(value);
  }

  function serializeWorkspace(configInput) {
    return JSON.stringify(createWorkspace(configInput), null, 2) + '\n';
  }

  function parseWorkspace(payload) {
    let data;
    try {
      data = typeof payload === 'string' ? JSON.parse(payload) : payload;
    } catch (error) {
      fail('WORKSPACE_JSON', 'workspace is not valid JSON');
    }
    if (!isPlainObject(data)) {
      fail('WORKSPACE_SCHEMA', 'workspace must be an object');
    }
    if (data.schema !== 'islamicstartile.workspace') {
      fail('WORKSPACE_SCHEMA', 'workspace schema marker is missing');
    }
    if (data.version !== 1) {
      fail('WORKSPACE_VERSION', 'workspace version must be 1');
    }
    if (data.application !== 'IslamicStarTile') {
      fail('WORKSPACE_SCHEMA', 'workspace application marker is invalid');
    }
    const config = normalizeConfig(data.config);
    return {
      schema: 'islamicstartile.workspace',
      version: 1,
      application: 'IslamicStarTile',
      config
    };
  }

  function workspaceChecksum(configInput) {
    const text = stableSerialize(createWorkspace(configInput).config);
    let hash = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
  }

  return Object.freeze({
    VERSION,
    TESSELLATION_FAMILIES,
    PALETTES,
    PRESETS,
    DEFAULT_CONFIG,
    normalizeConfig,
    validateConfig,
    generateTessellation,
    computeHankin,
    analyzeInterlace,
    buildStudioModel,
    singlePolygonDiagram,
    sweepTheta,
    exportSVG,
    exportCSV,
    exportMarkdown,
    createWorkspace,
    serializeWorkspace,
    parseWorkspace,
    workspaceChecksum,
    measurePolygon,
    polygonPoints,
    interiorAngleDeg,
    solveCounterRays,
    ribbonRectangle,
    traceStrands,
    _internals: Object.freeze({
      point,
      add,
      sub,
      scale,
      midpoint,
      dot,
      cross,
      length,
      distance,
      normalize,
      rotateVector,
      signedArea,
      centroid,
      pointKey,
      nodeKey
    })
  });
});
