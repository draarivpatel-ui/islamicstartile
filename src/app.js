(function startIslamicStarTileStudio() {
  'use strict';

  const engine = window.IslamicStarTileEngine;
  if (!engine) {
    document.body.textContent = 'IslamicStarTile engine failed to load.';
    return;
  }

  const STORAGE_KEY = 'islamicstartile.workspace.v1';
  const ids = [
    'presetSelect',
    'presetDescription',
    'familySelect',
    'colsInput',
    'rowsInput',
    'edgeLengthInput',
    'thetaRange',
    'thetaInput',
    'thetaOutput',
    'deltaRange',
    'deltaInput',
    'deltaOutput',
    'widthRange',
    'widthInput',
    'widthOutput',
    'paletteSelect',
    'constructionToggle',
    'themeToggle',
    'printButton',
    'svgExport',
    'csvExport',
    'markdownExport',
    'jsonExport',
    'statusLine',
    'patternCanvas',
    'diagramCanvas',
    'patternMetrics',
    'diagramMetrics',
    'exportPreview'
  ];
  const els = {};
  for (const id of ids) {
    els[id] = document.getElementById(id);
  }

  let config = loadInitialConfig();
  let currentModel = null;
  let renderQueued = false;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function loadInitialConfig() {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return engine.parseWorkspace(stored).config;
      }
    } catch (error) {
      return clone(engine.DEFAULT_CONFIG);
    }
    return clone(engine.DEFAULT_CONFIG);
  }

  function setStatus(message) {
    els.statusLine.textContent = message;
  }

  function populatePresets() {
    els.presetSelect.textContent = '';
    const custom = document.createElement('option');
    custom.value = 'custom';
    custom.textContent = 'Custom studio configuration';
    els.presetSelect.appendChild(custom);
    for (const preset of Object.values(engine.PRESETS)) {
      const option = document.createElement('option');
      option.value = preset.key;
      option.textContent = preset.label;
      els.presetSelect.appendChild(option);
    }
  }

  function matchingPresetKey(cfg) {
    for (const preset of Object.values(engine.PRESETS)) {
      const pc = preset.config;
      const same = pc.tessellation === cfg.tessellation &&
        Math.abs(pc.thetaDeg - cfg.thetaDeg) < 1e-9 &&
        Math.abs(pc.delta - cfg.delta) < 1e-9 &&
        Math.abs(pc.ribbonWidthMm - cfg.ribbonWidthMm) < 1e-9 &&
        pc.cols === cfg.cols &&
        pc.rows === cfg.rows &&
        Math.abs(pc.edgeLengthMm - cfg.edgeLengthMm) < 1e-9 &&
        pc.palette === cfg.palette;
      if (same) return preset.key;
    }
    return 'custom';
  }

  function applyConfigToControls() {
    els.familySelect.value = config.tessellation;
    els.colsInput.value = String(config.cols);
    els.rowsInput.value = String(config.rows);
    els.edgeLengthInput.value = String(config.edgeLengthMm);
    els.thetaRange.value = String(config.thetaDeg);
    els.thetaInput.value = String(config.thetaDeg);
    els.deltaRange.value = String(config.delta);
    els.deltaInput.value = String(config.delta);
    els.widthRange.value = String(config.ribbonWidthMm);
    els.widthInput.value = String(config.ribbonWidthMm);
    els.paletteSelect.value = config.palette;
    els.constructionToggle.checked = config.showConstruction;
    updateOutputs();
    const presetKey = matchingPresetKey(config);
    els.presetSelect.value = presetKey;
    updatePresetDescription();
  }

  function updateOutputs() {
    els.thetaOutput.value = Number(config.thetaDeg).toFixed(1) + ' deg';
    els.deltaOutput.value = Number(config.delta).toFixed(3);
    els.widthOutput.value = Number(config.ribbonWidthMm).toFixed(1) + ' mm';
  }

  function updatePresetDescription() {
    const preset = engine.PRESETS[els.presetSelect.value];
    els.presetDescription.textContent = preset ? preset.description : 'Custom values are autosaved locally in this browser.';
  }

  function numberFromInput(input, fallback) {
    const value = Number.parseFloat(input.value);
    return Number.isFinite(value) ? value : fallback;
  }

  function integerFromInput(input, fallback) {
    const value = Number.parseInt(input.value, 10);
    return Number.isInteger(value) ? value : fallback;
  }

  function collectConfig() {
    return engine.normalizeConfig({
      tessellation: els.familySelect.value,
      thetaDeg: numberFromInput(els.thetaInput, config.thetaDeg),
      delta: numberFromInput(els.deltaInput, config.delta),
      ribbonWidthMm: numberFromInput(els.widthInput, config.ribbonWidthMm),
      cols: integerFromInput(els.colsInput, config.cols),
      rows: integerFromInput(els.rowsInput, config.rows),
      edgeLengthMm: numberFromInput(els.edgeLengthInput, config.edgeLengthMm),
      showConstruction: els.constructionToggle.checked,
      palette: els.paletteSelect.value,
      theme: config.theme,
      title: config.title
    });
  }

  function markCustomAndRender() {
    if (els.presetSelect.value !== 'custom') {
      els.presetSelect.value = 'custom';
      updatePresetDescription();
    }
    scheduleRender();
  }

  function syncPair(rangeInput, numberInput, source) {
    if (source === rangeInput) {
      numberInput.value = rangeInput.value;
    } else {
      rangeInput.value = numberInput.value;
    }
  }

  function bindControls() {
    els.presetSelect.addEventListener('change', () => {
      const preset = engine.PRESETS[els.presetSelect.value];
      if (preset) {
        config = engine.normalizeConfig(Object.assign({}, preset.config, {
          theme: config.theme,
          showConstruction: preset.config.showConstruction
        }));
        applyConfigToControls();
      }
      updatePresetDescription();
      scheduleRender();
    });

    els.thetaRange.addEventListener('input', () => {
      syncPair(els.thetaRange, els.thetaInput, els.thetaRange);
      markCustomAndRender();
    });
    els.thetaInput.addEventListener('input', () => {
      syncPair(els.thetaRange, els.thetaInput, els.thetaInput);
      markCustomAndRender();
    });
    els.deltaRange.addEventListener('input', () => {
      syncPair(els.deltaRange, els.deltaInput, els.deltaRange);
      markCustomAndRender();
    });
    els.deltaInput.addEventListener('input', () => {
      syncPair(els.deltaRange, els.deltaInput, els.deltaInput);
      markCustomAndRender();
    });
    els.widthRange.addEventListener('input', () => {
      syncPair(els.widthRange, els.widthInput, els.widthRange);
      markCustomAndRender();
    });
    els.widthInput.addEventListener('input', () => {
      syncPair(els.widthRange, els.widthInput, els.widthInput);
      markCustomAndRender();
    });

    for (const element of [
      els.familySelect,
      els.colsInput,
      els.rowsInput,
      els.edgeLengthInput,
      els.paletteSelect,
      els.constructionToggle
    ]) {
      element.addEventListener('input', markCustomAndRender);
      element.addEventListener('change', markCustomAndRender);
    }

    els.themeToggle.addEventListener('click', () => {
      config.theme = config.theme === 'dark' ? 'light' : 'dark';
      applyTheme();
      scheduleRender();
    });
    els.printButton.addEventListener('click', () => window.print());
    els.svgExport.addEventListener('click', () => downloadExport('svg'));
    els.csvExport.addEventListener('click', () => downloadExport('csv'));
    els.markdownExport.addEventListener('click', () => downloadExport('md'));
    els.jsonExport.addEventListener('click', () => downloadExport('json'));
    window.addEventListener('resize', scheduleRender);
  }

  function applyTheme() {
    document.documentElement.dataset.theme = config.theme;
  }

  function scheduleRender() {
    if (renderQueued) return;
    renderQueued = true;
    window.requestAnimationFrame(() => {
      renderQueued = false;
      renderStudio();
    });
  }

  function saveWorkspace() {
    try {
      window.localStorage.setItem(STORAGE_KEY, engine.serializeWorkspace(config));
    } catch (error) {
      setStatus('Workspace autosave is unavailable in this browser context.');
    }
  }

  function canvasState(canvas) {
    const rect = canvas.getBoundingClientRect();
    const cssWidth = Math.max(240, rect.width || 600);
    const cssHeight = Math.max(220, rect.height || 360);
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const pixelWidth = Math.round(cssWidth * dpr);
    const pixelHeight = Math.round(cssHeight * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'butt';
    return { ctx, width: cssWidth, height: cssHeight, dpr };
  }

  function boundsFromPoints(points) {
    const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    for (const p of points) {
      box.minX = Math.min(box.minX, p.x);
      box.minY = Math.min(box.minY, p.y);
      box.maxX = Math.max(box.maxX, p.x);
      box.maxY = Math.max(box.maxY, p.y);
    }
    return box;
  }

  function makeMapper(box, width, height, padding) {
    const spanX = Math.max(1e-6, box.maxX - box.minX);
    const spanY = Math.max(1e-6, box.maxY - box.minY);
    const scaleFactor = Math.min((width - padding * 2) / spanX, (height - padding * 2) / spanY);
    const usedWidth = spanX * scaleFactor;
    const usedHeight = spanY * scaleFactor;
    const ox = (width - usedWidth) * 0.5;
    const oy = (height - usedHeight) * 0.5;
    return {
      scale: scaleFactor,
      x(value) {
        return ox + (value - box.minX) * scaleFactor;
      },
      y(value) {
        return oy + (box.maxY - value) * scaleFactor;
      },
      point(p) {
        return { x: this.x(p.x), y: this.y(p.y) };
      }
    };
  }

  function tracePolygon(ctx, points, mapper, close) {
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 1) {
      const p = mapper.point(points[i]);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    if (close) ctx.closePath();
  }

  function setMetrics(element, values) {
    element.textContent = '';
    for (const value of values) {
      const span = document.createElement('span');
      span.textContent = value;
      element.appendChild(span);
    }
  }

  function drawPattern(model) {
    const state = canvasState(els.patternCanvas);
    const ctx = state.ctx;
    const cfg = model.config;
    const palette = engine.PALETTES[cfg.palette];
    ctx.clearRect(0, 0, state.width, state.height);
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, state.width, state.height);

    const box = boundsFromPoints(model.tessellation.vertices);
    const mapper = makeMapper(box, state.width, state.height, 24);

    if (cfg.showConstruction) {
      for (const poly of model.tessellation.polygons) {
        const points = engine.polygonPoints(model.tessellation, poly);
        tracePolygon(ctx, points, mapper, true);
        ctx.fillStyle = palette.constructionFill;
        ctx.globalAlpha = 0.24;
        ctx.fill();
        ctx.globalAlpha = 0.72;
        ctx.strokeStyle = palette.construction;
        ctx.lineWidth = Math.max(0.55, 0.28 * mapper.scale);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    const ribbonScreenWidth = Math.max(1, cfg.ribbonWidthMm * mapper.scale);
    for (let i = 0; i < model.interlace.strands.length; i += 1) {
      const strand = model.interlace.strands[i];
      if (!strand.path || strand.path.length < 2) continue;
      tracePolygon(ctx, strand.path, mapper, false);
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = ribbonScreenWidth + Math.max(1, 0.55 * mapper.scale);
      ctx.stroke();
      tracePolygon(ctx, strand.path, mapper, false);
      ctx.strokeStyle = i % 2 === 0 ? palette.ribbon : palette.ribbonAlt;
      ctx.lineWidth = ribbonScreenWidth;
      ctx.stroke();
    }

    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = palette.laser;
    ctx.lineWidth = Math.max(0.45, 0.14 * mapper.scale);
    ctx.beginPath();
    for (const segment of model.interlace.cutlineSegments) {
      const a = mapper.point(segment.start);
      const b = mapper.point(segment.end);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    for (const crossing of model.interlace.crossings) {
      const c = mapper.point(crossing);
      const radius = Math.max(2, cfg.ribbonWidthMm * 0.78 * mapper.scale);
      ctx.beginPath();
      ctx.arc(c.x, c.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = palette.halo;
      ctx.fill();

      const angle = crossing.overAngleDeg * Math.PI / 180;
      const halfLen = cfg.ribbonWidthMm * 1.05;
      const a = mapper.point({
        x: crossing.x - Math.cos(angle) * halfLen,
        y: crossing.y - Math.sin(angle) * halfLen
      });
      const b = mapper.point({
        x: crossing.x + Math.cos(angle) * halfLen,
        y: crossing.y + Math.sin(angle) * halfLen
      });
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = ribbonScreenWidth + Math.max(1, 0.46 * mapper.scale);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = palette.ribbon;
      ctx.lineWidth = ribbonScreenWidth;
      ctx.stroke();
    }

    setMetrics(els.patternMetrics, [
      model.tessellation.stats.polygonCount + ' tiles',
      model.interlace.stats.segmentCount + ' segments',
      model.interlace.stats.strandCount + ' straps',
      model.interlace.stats.crossingCount + ' crossings',
      model.interlace.stats.deduplicatedLaserCutlineLengthMm.toFixed(1) + ' mm cutline'
    ]);
  }

  function drawArrowLabel(ctx, text, x, y, anchor) {
    ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = anchor || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }

  function drawDiagram(diagram) {
    const state = canvasState(els.diagramCanvas);
    const ctx = state.ctx;
    const cfg = diagram.config;
    const palette = engine.PALETTES[cfg.palette];
    ctx.clearRect(0, 0, state.width, state.height);
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, state.width, state.height);

    const poly = diagram.tessellation.polygons[0];
    const points = engine.polygonPoints(diagram.tessellation, poly);
    const box = boundsFromPoints(points);
    const mapper = makeMapper(box, state.width, state.height, 52);

    tracePolygon(ctx, points, mapper, true);
    ctx.fillStyle = palette.constructionFill;
    ctx.globalAlpha = 0.25;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = palette.construction;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.setLineDash([]);

    const ribbonWidth = Math.max(1.5, cfg.ribbonWidthMm * mapper.scale);
    for (const segment of diagram.hankin.segments) {
      const a = mapper.point(segment.start);
      const b = mapper.point(segment.end);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = ribbonWidth + 1.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = palette.ribbon;
      ctx.lineWidth = ribbonWidth;
      ctx.stroke();
    }

    for (const contact of diagram.hankin.contacts) {
      for (const p of [contact.forward, contact.backward]) {
        const c = mapper.point(p);
        ctx.beginPath();
        ctx.arc(c.x, c.y, Math.max(3, cfg.ribbonWidthMm * mapper.scale * 0.45), 0, Math.PI * 2);
        ctx.fillStyle = palette.laser;
        ctx.fill();
      }
      const m = mapper.point(contact.midpoint);
      ctx.beginPath();
      ctx.arc(m.x, m.y, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = palette.text;
      ctx.fill();
    }

    const highlighted = diagram.hankin.cornerJoins[0];
    if (highlighted) {
      const apex = mapper.point(highlighted.apex);
      const fa = mapper.point(highlighted.forwardOrigin);
      const ba = mapper.point(highlighted.backwardOrigin);
      ctx.beginPath();
      ctx.arc(apex.x, apex.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = palette.text;
      ctx.fill();
      ctx.strokeStyle = palette.laser;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(fa.x, fa.y);
      ctx.lineTo(apex.x, apex.y);
      ctx.lineTo(ba.x, ba.y);
      ctx.stroke();
    }

    ctx.fillStyle = palette.text;
    const left = 18;
    drawArrowLabel(ctx, 'theta = ' + cfg.thetaDeg.toFixed(3) + ' deg', left, 22);
    drawArrowLabel(ctx, 'delta = ' + cfg.delta.toFixed(4) + ' of edge', left, 42);
    drawArrowLabel(ctx, 'apex angle = ' + diagram.apexAngleDeg.toFixed(3) + ' deg', left, 62);
    drawArrowLabel(ctx, 'edge = ' + cfg.edgeLengthMm.toFixed(2) + ' mm', left, 82);
    drawArrowLabel(ctx, diagram.polygonType + ' / ' + diagram.sides + ' sides', left, 102);

    setMetrics(els.diagramMetrics, [
      'theta ' + cfg.thetaDeg.toFixed(1) + ' deg',
      'delta ' + cfg.delta.toFixed(3),
      'apex ' + diagram.apexAngleDeg.toFixed(2) + ' deg',
      'inradius ' + diagram.inradiusMm.toFixed(2) + ' mm'
    ]);
  }

  function renderStudio() {
    try {
      config = collectConfig();
      applyTheme();
      updateOutputs();
      currentModel = engine.buildStudioModel(config);
      drawPattern(currentModel);
      drawDiagram(engine.singlePolygonDiagram(config));
      const brief = engine.exportMarkdown(currentModel);
      els.exportPreview.textContent = brief.slice(0, 1600);
      saveWorkspace();
      setStatus('Rendered ' + currentModel.tessellation.stats.polygonCount + ' base polygons and ' + currentModel.interlace.stats.crossingCount + ' interlace crossings. Autosaved locally.');
    } catch (error) {
      setStatus(error.message);
    }
  }

  function downloadText(filename, mimeType, text) {
    const blob = new Blob([text], { type: mimeType });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 500);
  }

  function safeFileStem() {
    return config.tessellation + '-theta' + String(config.thetaDeg).replace(/\./g, 'p') + '-delta' + String(config.delta).replace(/\./g, 'p');
  }

  function downloadExport(kind) {
    if (!currentModel) return;
    const stem = 'islamicstartile-' + safeFileStem();
    if (kind === 'svg') {
      downloadText(stem + '.svg', 'image/svg+xml;charset=utf-8', engine.exportSVG(currentModel));
    } else if (kind === 'csv') {
      downloadText(stem + '.csv', 'text/csv;charset=utf-8', engine.exportCSV(currentModel));
    } else if (kind === 'md') {
      downloadText(stem + '.md', 'text/markdown;charset=utf-8', engine.exportMarkdown(currentModel));
    } else if (kind === 'json') {
      downloadText(stem + '.json', 'application/json;charset=utf-8', engine.serializeWorkspace(config));
    }
    setStatus(kind.toUpperCase() + ' export generated locally.');
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
      navigator.serviceWorker.register('sw.js').catch(() => {
        setStatus('Offline cache registration was not available, but the studio still runs locally.');
      });
    }
  }

  populatePresets();
  bindControls();
  applyConfigToControls();
  applyTheme();
  registerServiceWorker();
  renderStudio();
})();
