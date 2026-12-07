import {
  EDGES,
  KEY_BY_NODE,
  MAP_HEIGHT,
  MAP_WIDTH,
  NODE_BY_ID,
  NODES,
  WISHES,
  ZONES
} from '/shared/mapData.js';
import { computeAllGuardsVision } from '/shared/rules.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  if (text !== null) node.textContent = text;
  return node;
}

const ZONE_FILLS = {
  dorm: '#1e293b',
  hall: 'url(#hallTilePattern)',
  wish: '#1e1b4b',
  office: '#451a03',
  key_alcove: '#3f2e10',
  yard: '#064e3b',
  cover: 'rgba(59, 7, 100, 0.72)'
};

const ZONE_STROKES = {
  dorm: 'rgba(148, 163, 184, 0.5)',
  hall: 'rgba(100, 116, 139, 0.42)',
  wish: 'rgba(129, 140, 248, 0.68)',
  office: 'rgba(245, 158, 11, 0.78)',
  key_alcove: 'rgba(250, 204, 21, 0.65)',
  yard: 'rgba(52, 211, 153, 0.58)',
  cover: 'rgba(192, 132, 252, 0.85)'
};

const STUDENT_HAIR_COLORS = ['#1e293b', '#451a03', '#312e81', '#831843', '#14532d', '#7c2d12'];

function buildStudentAvatarGroup(cx, cy, r, color, avatarIndex = 0, isCaught = false) {
  const g = el('g');
  const hair = STUDENT_HAIR_COLORS[avatarIndex % STUDENT_HAIR_COLORS.length];

  g.appendChild(
    el('circle', {
      cx,
      cy,
      r,
      fill: '#0f172a',
      stroke: isCaught ? '#f43f5e' : color,
      'stroke-width': 4
    })
  );

  g.appendChild(
    el('path', {
      d: `M ${cx - r * 0.68} ${cy + r * 0.66} Q ${cx} ${cy + r * 0.12} ${cx + r * 0.68} ${cy + r * 0.66} A ${r} ${r} 0 0 1 ${cx - r * 0.68} ${cy + r * 0.66} Z`,
      fill: color
    })
  );

  g.appendChild(el('circle', { cx, cy: cy - r * 0.08, r: r * 0.45, fill: '#fde6c4' }));

  g.appendChild(
    el('path', {
      d: `M ${cx - r * 0.47} ${cy - r * 0.12} A ${r * 0.48} ${r * 0.48} 0 0 1 ${cx + r * 0.47} ${cy - r * 0.12} Q ${cx + r * 0.2} ${cy - r * 0.34} ${cx} ${cy - r * 0.24} Q ${cx - r * 0.25} ${cy - r * 0.36} ${cx - r * 0.47} ${cy - r * 0.12} Z`,
      fill: hair
    })
  );

  if (isCaught) {
    g.appendChild(el('text', { x: cx, y: cy + 3, 'text-anchor': 'middle', fill: '#be123c', 'font-size': 14, 'font-weight': 900 }, '> <'));
  } else {
    g.appendChild(el('circle', { cx: cx - r * 0.17, cy: cy - r * 0.05, r: 3, fill: '#0f172a' }));
    g.appendChild(el('circle', { cx: cx + r * 0.17, cy: cy - r * 0.05, r: 3, fill: '#0f172a' }));
    g.appendChild(
      el('path', {
        d: `M ${cx - 5} ${cy + 5} Q ${cx} ${cy + 9} ${cx + 5} ${cy + 5}`,
        fill: 'none',
        stroke: '#9a3412',
        'stroke-width': 2,
        'stroke-linecap': 'round'
      })
    );
  }

  return g;
}

function buildColoredKeyIcon(cx, cy, color, bg, collected = false) {
  const g = el('g');
  g.appendChild(
    el('circle', {
      cx,
      cy,
      r: 18,
      fill: collected ? '#064e3b' : bg,
      stroke: collected ? '#34d399' : color,
      'stroke-width': 3.2
    })
  );
  if (collected) {
    g.appendChild(
      el('text', { x: cx, y: cy + 6.5, 'text-anchor': 'middle', fill: '#6ee7b7', 'font-size': 20, 'font-weight': 900 }, '✓')
    );
    return g;
  }
  g.appendChild(el('circle', { cx: cx - 5, cy, r: 5.5, fill: 'none', stroke: '#ffffff', 'stroke-width': 2.8 }));
  g.appendChild(el('line', { x1: cx + 1, y1: cy, x2: cx + 11, y2: cy, stroke: '#ffffff', 'stroke-width': 2.8, 'stroke-linecap': 'round' }));
  g.appendChild(el('line', { x1: cx + 7, y1: cy, x2: cx + 7, y2: cy + 4.5, stroke: '#ffffff', 'stroke-width': 2.5 }));
  g.appendChild(el('line', { x1: cx + 10.5, y1: cy, x2: cx + 10.5, y2: cy + 4.5, stroke: '#ffffff', 'stroke-width': 2.5 }));
  return g;
}

export class MapRenderer {
  constructor(containerEl, { onNodeClick }) {
    this.container = containerEl;
    this.onNodeClick = onNodeClick;

    this.vb = { x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT };
    this.minW = 580;
    this.maxW = MAP_WIDTH * 1.05;

    this.svg = el('svg', {
      viewBox: `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`,
      preserveAspectRatio: 'xMidYMid meet'
    });
    this.container.innerHTML = '';
    this.container.appendChild(this.svg);

    this._bindGestures();
  }

  _updateViewBox() {
    this.svg.setAttribute('viewBox', `${this.vb.x} ${this.vb.y} ${this.vb.w} ${this.vb.h}`);
  }

  zoom(factor, centerClientX = null, centerClientY = null) {
    const rect = this.svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const newW = Math.max(this.minW, Math.min(this.maxW, this.vb.w * factor));
    const ratio = newW / this.vb.w;
    const newH = this.vb.h * ratio;

    const relX = centerClientX !== null ? (centerClientX - rect.left) / rect.width : 0.5;
    const relY = centerClientY !== null ? (centerClientY - rect.top) / rect.height : 0.5;

    this.vb.x += (this.vb.w - newW) * relX;
    this.vb.y += (this.vb.h - newH) * relY;
    this.vb.w = newW;
    this.vb.h = newH;
    this._clampViewBox();
    this._updateViewBox();
  }

  focusOnPoint(x, y, targetWidth = 860) {
    const newW = Math.max(this.minW, Math.min(this.maxW, targetWidth));
    const newH = (newW * MAP_HEIGHT) / MAP_WIDTH;
    this.vb.w = newW;
    this.vb.h = newH;
    this.vb.x = x - newW / 2;
    this.vb.y = y - newH / 2;
    this._clampViewBox();
    this._updateViewBox();
  }

  focusOnNode(nodeId, targetWidth = 860) {
    const nd = NODE_BY_ID[nodeId];
    if (!nd) return this.resetZoom();
    this.focusOnPoint(nd.x, nd.y, targetWidth);
  }

  resetZoom() {
    this.vb = { x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT };
    this._updateViewBox();
  }

  _clampViewBox() {
    const pad = 60;
    this.vb.x = Math.max(-pad, Math.min(MAP_WIDTH - this.vb.w + pad, this.vb.x));
    this.vb.y = Math.max(-pad, Math.min(MAP_HEIGHT - this.vb.h + pad, this.vb.y));
  }

  _bindGestures() {
    const pointers = new Map();
    let isDragging = false;
    let movedDist = 0;
    let lastPan = null;
    let lastPinchDist = null;

    this.svg.addEventListener('pointerdown', (e) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        isDragging = true;
        movedDist = 0;
        lastPan = { x: e.clientX, y: e.clientY };
      } else if (pointers.size === 2) {
        const pts = [...pointers.values()];
        lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 1 && isDragging && lastPan) {
        const dx = e.clientX - lastPan.x;
        const dy = e.clientY - lastPan.y;
        movedDist += Math.hypot(dx, dy);
        lastPan = { x: e.clientX, y: e.clientY };

        if (movedDist > 5) {
          const rect = this.svg.getBoundingClientRect();
          const scaleX = this.vb.w / rect.width;
          const scaleY = this.vb.h / rect.height;
          this.vb.x -= dx * scaleX;
          this.vb.y -= dy * scaleY;
          this._clampViewBox();
          this._updateViewBox();
        }
      } else if (pointers.size === 2) {
        const pts = [...pointers.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinchDist && dist > 10) {
          const factor = lastPinchDist / dist;
          const cx = (pts[0].x + pts[1].x) / 2;
          const cy = (pts[0].y + pts[1].y) / 2;
          this.zoom(factor, cx, cy);
        }
        lastPinchDist = dist;
      }
    });

    const endPtr = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) lastPinchDist = null;
      if (pointers.size === 0) {
        this._lastWasDrag = movedDist > 10;
        isDragging = false;
        lastPan = null;
      }
    };
    window.addEventListener('pointerup', endPtr);
    window.addEventListener('pointercancel', endPtr);

    this.svg.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const factor = e.deltaY > 0 ? 1.12 : 0.89;
        this.zoom(factor, e.clientX, e.clientY);
      },
      { passive: false }
    );
  }

  /**
   * @param {object} state
   * @param {object} interaction
   * @param {object|null} replayOverlay - Animated guard movement & hearing wave overlay
   */
  render(state, interaction, replayOverlay = null) {
    this.svg.innerHTML = '';

    // During animated replay, compute vision dynamically from animated guard nodeIds!
    let visibleZoneSet = new Set(state.visibleZones || []);
    let visibleNodeSet = new Set(state.visibleNodes || []);
    if (replayOverlay?.guardPos) {
      const virtualGuards = (state.guards || []).map((g) => ({
        nodeId: replayOverlay.guardPos[g.id]?.nodeId || g.nodeId
      }));
      const dynVision = computeAllGuardsVision(virtualGuards);
      visibleZoneSet = dynVision.visibleZones;
      visibleNodeSet = dynVision.visibleNodes;
    }

    // Group nodes by zone to detect partial-zone illumination (rooms split by interior curtains!)
    const nodesByZone = new Map();
    for (const nd of NODES) {
      if (!nodesByZone.has(nd.zone)) nodesByZone.set(nd.zone, []);
      nodesByZone.get(nd.zone).push(nd);
    }
    const partialLitZones = new Set();

    const {
      plannedPath = [],
      reachablePrimary = {},
      reachableSecondary = {},
      fakeNoiseTargets = new Set(),
      selectedFakeNoiseNodeId = null,
      activeGuardId = null,
      studentNoiseAura = null,
      guardListenAuras = []
    } = interaction || {};

    const selfStudent = state.students?.find((s) => s.id === state.selfId) || null;
    const studentHasKey = selfStudent ? Boolean(selfStudent.hasKey) : true;

    // 0. SVG <defs>
    const defs = el('defs');

    const pat = el('pattern', { id: 'hallTilePattern', width: 38, height: 38, patternUnits: 'userSpaceOnUse' });
    pat.appendChild(el('rect', { width: 38, height: 38, fill: '#121d33' }));
    pat.appendChild(el('path', { d: 'M 38 0 L 0 0 0 38', fill: 'none', stroke: 'rgba(148,163,184,0.13)', 'stroke-width': 1.4 }));
    defs.appendChild(pat);

    const beamGrad = el('linearGradient', { id: 'flashlightGrad', x1: '0%', y1: '50%', x2: '100%', y2: '50%' });
    beamGrad.appendChild(el('stop', { offset: '0%', 'stop-color': '#fbbf24', 'stop-opacity': '0.62' }));
    beamGrad.appendChild(el('stop', { offset: '100%', 'stop-color': '#fbbf24', 'stop-opacity': '0' }));
    defs.appendChild(beamGrad);

    const sNoiseGrad = el('radialGradient', { id: 'studentNoiseGrad', cx: '50%', cy: '50%', r: '50%' });
    sNoiseGrad.appendChild(el('stop', { offset: '0%', 'stop-color': '#38bdf8', 'stop-opacity': '0.28' }));
    sNoiseGrad.appendChild(el('stop', { offset: '70%', 'stop-color': '#38bdf8', 'stop-opacity': '0.12' }));
    sNoiseGrad.appendChild(el('stop', { offset: '100%', 'stop-color': '#38bdf8', 'stop-opacity': '0.02' }));
    defs.appendChild(sNoiseGrad);

    const gListenGrad = el('radialGradient', { id: 'guardListenGrad', cx: '50%', cy: '50%', r: '50%' });
    gListenGrad.appendChild(el('stop', { offset: '0%', 'stop-color': '#fb7185', 'stop-opacity': '0.26' }));
    gListenGrad.appendChild(el('stop', { offset: '72%', 'stop-color': '#f59e0b', 'stop-opacity': '0.13' }));
    gListenGrad.appendChild(el('stop', { offset: '100%', 'stop-color': '#fb7185', 'stop-opacity': '0.02' }));
    defs.appendChild(gListenGrad);

    for (const z of Object.values(ZONES)) {
      if (!z.image) continue;
      const cp = el('clipPath', { id: `clip_${z.id}` });
      cp.appendChild(el('rect', { x: z.rect.x, y: z.rect.y, width: z.rect.w, height: z.rect.h, rx: 16 }));
      defs.appendChild(cp);
    }

    for (const g of state.guards || []) {
      const cp = el('clipPath', { id: `clip_guard_${g.id}`, clipPathUnits: 'objectBoundingBox' });
      cp.appendChild(el('circle', { cx: 0.5, cy: 0.5, r: 0.5 }));
      defs.appendChild(cp);
    }

    this.svg.appendChild(defs);

    // 1. Building Outer Shell
    const bgLayer = el('g');
    bgLayer.appendChild(
      el('rect', {
        x: 10,
        y: 10,
        width: MAP_WIDTH - 20,
        height: MAP_HEIGHT - 20,
        rx: 26,
        fill: '#070d1a',
        stroke: 'rgba(148,163,184,0.34)',
        'stroke-width': 4
      })
    );
    this.svg.appendChild(bgLayer);

    // 2. Zones with Actual Top-Down Scene Backgrounds
    const zoneLayer = el('g');
    const orderedZones = Object.values(ZONES).sort((a, b) => (a.kind === 'cover' ? 1 : b.kind === 'cover' ? -1 : 0));

    for (const z of orderedZones) {
      const zNodes = nodesByZone.get(z.id) || [];
      const litCount = zNodes.filter((n) => visibleNodeSet.has(n.id)).length;
      const isFullyLit = visibleZoneSet.has(z.id) && (zNodes.length === 0 || litCount === zNodes.length);
      const isPartiallyLit = litCount > 0 && litCount < zNodes.length;
      if (isPartiallyLit) partialLitZones.add(z.id);
      const isLit = isFullyLit;

      zoneLayer.appendChild(
        el('rect', {
          x: z.rect.x,
          y: z.rect.y,
          width: z.rect.w,
          height: z.rect.h,
          rx: 16,
          fill: ZONE_FILLS[z.kind] || '#111c33'
        })
      );

      if (z.image) {
        zoneLayer.appendChild(
          el('image', {
            href: z.image,
            x: z.rect.x,
            y: z.rect.y,
            width: z.rect.w,
            height: z.rect.h,
            preserveAspectRatio: 'xMidYMid slice',
            'clip-path': `url(#clip_${z.id})`,
            opacity: isLit ? 0.94 : isPartiallyLit ? 0.84 : 0.74
          })
        );
        zoneLayer.appendChild(
          el('rect', {
            x: z.rect.x,
            y: z.rect.y,
            width: z.rect.w,
            height: z.rect.h,
            rx: 16,
            fill: isLit ? 'rgba(245, 158, 11, 0.26)' : 'rgba(7, 12, 24, 0.34)'
          })
        );
      } else if (isLit) {
        zoneLayer.appendChild(
          el('rect', {
            x: z.rect.x,
            y: z.rect.y,
            width: z.rect.w,
            height: z.rect.h,
            rx: 16,
            fill: 'rgba(245, 158, 11, 0.25)'
          })
        );
      }

      // For partially lit rooms (divided by an interior curtain), illuminate ONLY the visible half!
      if (isPartiallyLit) {
        for (const nd of zNodes) {
          if (!visibleNodeSet.has(nd.id)) continue;
          zoneLayer.appendChild(
            el('circle', {
              cx: nd.x,
              cy: nd.y,
              r: 68,
              fill: 'rgba(245, 158, 11, 0.26)',
              stroke: 'rgba(251, 191, 36, 0.55)',
              'stroke-width': 2.5,
              'stroke-dasharray': '8 6'
            })
          );
        }
      }

      zoneLayer.appendChild(
        el('rect', {
          x: z.rect.x,
          y: z.rect.y,
          width: z.rect.w,
          height: z.rect.h,
          rx: 16,
          fill: 'none',
          stroke: isLit ? '#fbbf24' : isPartiallyLit ? '#f59e0b' : ZONE_STROKES[z.kind] || 'rgba(148,163,184,0.38)',
          'stroke-width': isLit ? 4.5 : isPartiallyLit ? 3.5 : 2.6,
          'stroke-dasharray': isPartiallyLit ? '12 7' : 'none'
        })
      );

      // Large High-Contrast Room Title Pill
      const labelText = isLit ? `🔦 ${z.name}` : isPartiallyLit ? `🔦半區 ${z.name}` : z.name;
      const pillW = Math.min(z.rect.w - 14, labelText.length * 17 + 26);
      zoneLayer.appendChild(
        el('rect', {
          x: z.rect.x + 8,
          y: z.rect.y + 8,
          width: pillW,
          height: 30,
          rx: 9,
          fill: isLit || isPartiallyLit ? 'rgba(120, 53, 15, 0.92)' : 'rgba(7, 12, 24, 0.84)',
          stroke: isLit || isPartiallyLit ? 'rgba(251,191,36,0.85)' : 'rgba(148,163,184,0.34)',
          'stroke-width': 1.6
        })
      );
      zoneLayer.appendChild(
        el(
          'text',
          {
            x: z.rect.x + 18,
            y: z.rect.y + 29,
            fill: isLit || isPartiallyLit ? '#fef08a' : '#f1f5f9',
            'font-size': 17.5,
            'font-weight': 800
          },
          labelText
        )
      );
    }
    this.svg.appendChild(zoneLayer);

    // 2.5 Sound & Listening Auras (Student Noise Aura + Guard Listening Aura)
    const auraLayer = el('g', { 'pointer-events': 'none' });
    const auraOverlayPins = el('g', { 'pointer-events': 'none' });

    const computeAuraRadius = (centerNd, nodesMap) => {
      if (!centerNd || !nodesMap) return 0;
      const dists = [];
      for (const [nid, stepD] of Object.entries(nodesMap)) {
        if (stepD <= 0) continue;
        const nd = NODE_BY_ID[nid];
        if (nd) dists.push(Math.hypot(nd.x - centerNd.x, nd.y - centerNd.y));
      }
      if (dists.length === 0) return 80;
      dists.sort((a, b) => a - b);
      // Use 85th percentile distance so the circular visual aura matches the real graph envelope cleanly
      const idx = Math.min(dists.length - 1, Math.floor(dists.length * 0.85));
      return Math.max(95, Math.min(680, Math.round(dists[idx] + 24)));
    };

    if (!replayOverlay && state.phase !== 'finished') {
      // (A) Guard Listening Auras (Visible to Students!)
      for (const ga of guardListenAuras || []) {
        const gNd = NODE_BY_ID[ga.nodeId];
        if (!gNd) continue;
        if (ga.disabledByRun) continue;
        const radius = computeAuraRadius(gNd, ga.nodes);
        if (ga.maxDist <= 0 || radius <= 0) continue;

        auraLayer.appendChild(
          el('circle', {
            cx: gNd.x,
            cy: gNd.y,
            r: radius,
            fill: 'url(#guardListenGrad)',
            stroke: ga.hitsStudent ? '#f43f5e' : '#fb923c',
            'stroke-width': ga.hitsStudent ? 4 : 2.8,
            'stroke-dasharray': '14 9',
            opacity: ga.hitsStudent ? 0.92 : 0.7
          })
        );
        if (radius > 160) {
          auraLayer.appendChild(
            el('circle', {
              cx: gNd.x,
              cy: gNd.y,
              r: Math.round(radius * 0.56),
              fill: 'none',
              stroke: 'rgba(251, 146, 60, 0.35)',
              'stroke-width': 2,
              'stroke-dasharray': '7 7'
            })
          );
        }

        // Subtle node-level listening danger rings so exact graph steps are crystal clear!
        for (const [nid, stepD] of Object.entries(ga.nodes || {})) {
          if (stepD <= 0) continue;
          const nd = NODE_BY_ID[nid];
          if (!nd) continue;
          auraLayer.appendChild(
            el('circle', {
              cx: nd.x,
              cy: nd.y,
              r: 31,
              fill: 'rgba(251, 113, 133, 0.11)',
              stroke: 'rgba(251, 113, 133, 0.42)',
              'stroke-width': 1.8
            })
          );
        }

        const gTag = `👂 ${ga.guardName}監聽 ${ga.maxDist}格`;
        const gTagW = Math.max(122, gTag.length * 14 + 18);
        const tagY = Math.min(MAP_HEIGHT - 36, gNd.y + radius - 14);
        auraOverlayPins.appendChild(
          el('rect', {
            x: gNd.x - gTagW / 2,
            y: tagY,
            width: gTagW,
            height: 24,
            rx: 8,
            fill: ga.hitsStudent ? 'rgba(159, 18, 57, 0.92)' : 'rgba(124, 45, 18, 0.86)',
            stroke: ga.hitsStudent ? '#fda4af' : '#fdba74',
            'stroke-width': 1.8
          })
        );
        auraOverlayPins.appendChild(
          el(
            'text',
            {
              x: gNd.x,
              y: tagY + 17,
              'text-anchor': 'middle',
              fill: '#fff7ed',
              'font-size': 13.5,
              'font-weight': 800
            },
            gTag
          )
        );
      }

      // (B) Student's Own Noise Propagation Aura
      if (studentNoiseAura && studentNoiseAura.maxDist > 0) {
        const sNd = NODE_BY_ID[studentNoiseAura.originNodeId];
        if (sNd) {
          const radius = computeAuraRadius(sNd, studentNoiseAura.nodes);
          const hasRisk = (studentNoiseAura.guardRisks || []).length > 0;
          auraLayer.appendChild(
            el('circle', {
              cx: sNd.x,
              cy: sNd.y,
              r: radius,
              fill: 'url(#studentNoiseGrad)',
              stroke: hasRisk ? '#38bdf8' : '#7dd3fc',
              'stroke-width': 3.2,
              'stroke-dasharray': '10 6',
              opacity: 0.88
            })
          );
          if (radius > 150) {
            auraLayer.appendChild(
              el('circle', {
                cx: sNd.x,
                cy: sNd.y,
                r: Math.round(radius * 0.55),
                fill: 'none',
                stroke: 'rgba(56, 189, 248, 0.36)',
                'stroke-width': 2,
                'stroke-dasharray': '6 6'
              })
            );
          }

          // Exact graph-step noise reach rings on nodes
          for (const [nid, stepD] of Object.entries(studentNoiseAura.nodes || {})) {
            if (stepD <= 0) continue;
            const nd = NODE_BY_ID[nid];
            if (!nd) continue;
            const guaranteed = stepD <= studentNoiseAura.minDist;
            auraLayer.appendChild(
              el('circle', {
                cx: nd.x,
                cy: nd.y,
                r: 28,
                fill: guaranteed ? 'rgba(244, 63, 94, 0.16)' : 'rgba(56, 189, 248, 0.14)',
                stroke: guaranteed ? 'rgba(251, 113, 133, 0.65)' : 'rgba(56, 189, 248, 0.5)',
                'stroke-width': guaranteed ? 2.4 : 1.8
              })
            );
          }

          const sTag = `🔊 你的噪音最遠 ${studentNoiseAura.maxDist}格`;
          const sTagW = Math.max(132, sTag.length * 14 + 18);
          const sTagY = Math.max(18, sNd.y - radius - 10);
          auraOverlayPins.appendChild(
            el('rect', {
              x: sNd.x - sTagW / 2,
              y: sTagY,
              width: sTagW,
              height: 25,
              rx: 8,
              fill: 'rgba(12, 74, 110, 0.9)',
              stroke: '#7dd3fc',
              'stroke-width': 1.8
            })
          );
          auraOverlayPins.appendChild(
            el(
              'text',
              {
                x: sNd.x,
                y: sTagY + 17,
                'text-anchor': 'middle',
                fill: '#e0f2fe',
                'font-size': 13.5,
                'font-weight': 800
              },
              sTag
            )
          );

          // Warning arcs to any guard currently inside student's noise range!
          for (const risk of studentNoiseAura.guardRisks || []) {
            const gNd = NODE_BY_ID[risk.guardNodeId];
            if (!gNd) continue;
            auraOverlayPins.appendChild(
              el('line', {
                x1: sNd.x,
                y1: sNd.y,
                x2: gNd.x,
                y2: gNd.y,
                stroke: risk.chancePct >= 100 ? '#f43f5e' : '#fbbf24',
                'stroke-width': 4,
                'stroke-dasharray': '10 7',
                opacity: 0.85
              })
            );
            const mx = (sNd.x + gNd.x) / 2;
            const my = (sNd.y + gNd.y) / 2;
            const rText =
              risk.chancePct >= 100
                ? `🚨 距${risk.guardName}${risk.dist}格・必被聽見！`
                : `⚠️ 距${risk.guardName}${risk.dist}格・${risk.chancePct}%被聽見`;
            const rw = Math.max(150, rText.length * 14.5 + 20);
            auraOverlayPins.appendChild(
              el('rect', {
                x: mx - rw / 2,
                y: my - 15,
                width: rw,
                height: 28,
                rx: 9,
                fill: risk.chancePct >= 100 ? '#9f1239' : '#78350f',
                stroke: risk.chancePct >= 100 ? '#fda4af' : '#fde047',
                'stroke-width': 2.2
              })
            );
            auraOverlayPins.appendChild(
              el(
                'text',
                {
                  x: mx,
                  y: my + 4,
                  'text-anchor': 'middle',
                  fill: '#ffffff',
                  'font-size': 14,
                  'font-weight': 900
                },
                rText
              )
            );
          }
        }
      }
    }
    this.svg.appendChild(auraLayer);

    // 3. Edges (Corridor Lines, Doors, Locked Doors, Curtains)
    const edgeLayer = el('g');
    for (const edge of EDGES) {
      const a = NODE_BY_ID[edge.from];
      const b = NODE_BY_ID[edge.to];
      if (!a || !b) continue;

      const isLocked = edge.type === 'locked_door';
      const isDoor = edge.type === 'door';
      const isCurtain = edge.type === 'curtain';
      const lockedForMe = isLocked && selfStudent && !studentHasKey;

      const strokeColor = isLocked
        ? lockedForMe
          ? '#f43f5e'
          : '#34d399'
        : isDoor
          ? '#fb923c'
          : isCurtain
            ? '#c084fc'
            : 'rgba(203, 213, 225, 0.56)';

      edgeLayer.appendChild(
        el('line', {
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
          stroke: strokeColor,
          'stroke-width': isLocked || isDoor ? 7 : isCurtain ? 6 : 5.5,
          'stroke-dasharray': isCurtain ? '10 7' : lockedForMe ? '7 5' : 'none',
          'stroke-linecap': 'round'
        })
      );

      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const isInteriorCurtain = isCurtain && a.zone === b.zone;

      if (isCurtain) {
        if (isInteriorCurtain) {
          // Draw a perpendicular dashed curtain partition line across the room divider!
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          const px = (-dy / len) * 46;
          const py = (dx / len) * 46;
          edgeLayer.appendChild(
            el('line', {
              x1: mx - px,
              y1: my - py,
              x2: mx + px,
              y2: my + py,
              stroke: '#d8b4fe',
              'stroke-width': 5.5,
              'stroke-dasharray': '9 6',
              'stroke-linecap': 'round',
              opacity: 0.92
            })
          );
        }
        edgeLayer.appendChild(
          el('rect', { x: mx - 16, y: my - 13, width: 32, height: 26, rx: 7, fill: '#3b0764', stroke: '#d8b4fe', 'stroke-width': 2.2 })
        );
        edgeLayer.appendChild(
          el('text', { x: mx, y: my + 5, 'text-anchor': 'middle', fill: '#f3e8ff', 'font-size': 15, 'font-weight': 900 }, '簾')
        );
      } else if (isLocked) {
        edgeLayer.appendChild(
          el('rect', {
            x: mx - 18,
            y: my - 14,
            width: 36,
            height: 28,
            rx: 8,
            fill: lockedForMe ? '#881337' : '#064e3b',
            stroke: lockedForMe ? '#fb7185' : '#34d399',
            'stroke-width': 2.5
          })
        );
        edgeLayer.appendChild(
          el('text', { x: mx, y: my + 6, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 16 }, lockedForMe ? '🔒' : '🔓')
        );
      } else if (isDoor) {
        edgeLayer.appendChild(
          el('rect', { x: mx - 16, y: my - 13, width: 32, height: 26, rx: 7, fill: '#7c2d12', stroke: '#fdba74', 'stroke-width': 2.2 })
        );
        edgeLayer.appendChild(
          el('text', { x: mx, y: my + 5, 'text-anchor': 'middle', fill: '#ffedd5', 'font-size': 15, 'font-weight': 900 }, '門')
        );
      }
    }
    this.svg.appendChild(edgeLayer);

    // 4. Active Guard Patrol Route Rails (Official Path Cards Mode) + Preview Route + Planned Student Path + Replay Trail
    const pathLayer = el('g');

    if (state.guardPatrolMode === 'path_cards' && !replayOverlay) {
      // Optional preview route when guard is hovering/inspecting a path card
      if (interaction?.previewRoute && interaction.previewRoute.nodes?.length >= 2) {
        const pr = interaction.previewRoute;
        const pts = pr.nodes
          .map((nid) => NODE_BY_ID[nid])
          .filter(Boolean)
          .map((n) => `${n.x},${n.y}`)
          .join(' ');
        pathLayer.appendChild(
          el('polyline', {
            points: pts,
            fill: 'none',
            stroke: pr.color || '#fbbf24',
            'stroke-width': 13,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            opacity: 0.9
          })
        );
        for (let i = 0; i < pr.nodes.length - 1; i++) {
          const a = NODE_BY_ID[pr.nodes[i]];
          const b = NODE_BY_ID[pr.nodes[i + 1]];
          if (!a || !b) continue;
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
          pathLayer.appendChild(
            el('polygon', {
              points: '10,0 -7,-7 -7,7',
              fill: '#ffffff',
              stroke: pr.color || '#fbbf24',
              'stroke-width': 1.8,
              transform: `translate(${mx},${my}) rotate(${ang})`
            })
          );
        }
      }

      for (const g of state.guards || []) {
        if (!g.activeRouteNodes || g.activeRouteNodes.length < 2) continue;
        const routeColor = g.activeRouteColor || g.color;
        const isFocusedGuard = g.id === activeGuardId || state.selfTeam !== 'guard';
        const currIdx = g.activeRouteNodes.indexOf(g.nodeId);

        // Visited portion (faded)
        if (currIdx > 0) {
          const visitedPts = g.activeRouteNodes
            .slice(0, currIdx + 1)
            .map((nid) => NODE_BY_ID[nid])
            .filter(Boolean)
            .map((n) => `${n.x},${n.y}`)
            .join(' ');
          pathLayer.appendChild(
            el('polyline', {
              points: visitedPts,
              fill: 'none',
              stroke: routeColor,
              'stroke-width': 6,
              'stroke-dasharray': '8 8',
              opacity: 0.35
            })
          );
        }

        // Remaining route ahead (bright glowing rail + directional chevrons!)
        const remainStart = currIdx >= 0 ? currIdx : 0;
        const remainNodes = g.activeRouteNodes.slice(remainStart);
        if (remainNodes.length >= 2) {
          const remainPts = remainNodes
            .map((nid) => NODE_BY_ID[nid])
            .filter(Boolean)
            .map((n) => `${n.x},${n.y}`)
            .join(' ');

          // Outer glow
          pathLayer.appendChild(
            el('polyline', {
              points: remainPts,
              fill: 'none',
              stroke: routeColor,
              'stroke-width': isFocusedGuard ? 16 : 10,
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
              opacity: g.chaseUnlocked ? 0.16 : isFocusedGuard ? 0.32 : 0.18
            })
          );
          // Core dashed rail
          pathLayer.appendChild(
            el('polyline', {
              points: remainPts,
              fill: 'none',
              stroke: routeColor,
              'stroke-width': isFocusedGuard ? 9 : 6,
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
              'stroke-dasharray': '16 9',
              opacity: g.chaseUnlocked ? 0.45 : isFocusedGuard ? 0.95 : 0.65
            })
          );

          // Directional arrows along each remaining segment
          if (!g.chaseUnlocked) {
            for (let i = 0; i < remainNodes.length - 1; i++) {
              const a = NODE_BY_ID[remainNodes[i]];
              const b = NODE_BY_ID[remainNodes[i + 1]];
              if (!a || !b) continue;
              const mx = (a.x + b.x) / 2;
              const my = (a.y + b.y) / 2;
              const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
              pathLayer.appendChild(
                el('polygon', {
                  points: '10,0 -7,-7 -7,7',
                  fill: '#ffffff',
                  stroke: routeColor,
                  'stroke-width': 2,
                  transform: `translate(${mx},${my}) rotate(${ang})`,
                  opacity: isFocusedGuard ? 0.96 : 0.65
                })
              );
            }
          }
        }

        // Hexagon Destination Marker (⬡ 終點) at the end of the route!
        const endNd = NODE_BY_ID[g.activeRouteNodes[g.activeRouteNodes.length - 1]];
        if (endNd) {
          const rHex = 38;
          const hexPts = [];
          for (let k = 0; k < 6; k++) {
            const ang = (Math.PI / 3) * k - Math.PI / 6;
            hexPts.push(`${(endNd.x + rHex * Math.cos(ang)).toFixed(1)},${(endNd.y + rHex * Math.sin(ang)).toFixed(1)}`);
          }
          pathLayer.appendChild(
            el('polygon', {
              points: hexPts.join(' '),
              fill: 'rgba(15, 23, 42, 0.55)',
              stroke: routeColor,
              'stroke-width': 4.5
            })
          );
          pathLayer.appendChild(
            el(
              'text',
              {
                x: endNd.x,
                y: endNd.y - rHex - 8,
                'text-anchor': 'middle',
                fill: '#fef08a',
                'font-size': 15,
                'font-weight': 900
              },
              `⬡ ${g.name}終點`
            )
          );
        }
      }
    }

    if (plannedPath.length >= 2) {
      const pts = plannedPath
        .map((nid) => NODE_BY_ID[nid])
        .filter(Boolean)
        .map((n) => `${n.x},${n.y}`)
        .join(' ');
      pathLayer.appendChild(
        el('polyline', {
          points: pts,
          fill: 'none',
          stroke: '#38bdf8',
          'stroke-width': 9,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'stroke-dasharray': '14 8'
        })
      );
    }

    if (replayOverlay?.trails) {
      for (const tr of replayOverlay.trails) {
        if (!tr.points || tr.points.length < 2) continue;
        const pts = tr.points.map((p) => `${p.x},${p.y}`).join(' ');
        pathLayer.appendChild(
          el('polyline', {
            points: pts,
            fill: 'none',
            stroke: tr.color || '#f59e0b',
            'stroke-width': tr.width ?? 10,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            'stroke-dasharray': tr.dashed ? '12 8' : 'none',
            opacity: tr.opacity ?? 0.85
          })
        );
      }
    }
    this.svg.appendChild(pathLayer);

    // 5. Large High-Readability Interactive Nodes
    const nodeLayer = el('g');
    const objectivePinLayer = el('g', { 'pointer-events': 'none' });
    const plannedSet = new Set(plannedPath);
    const plannedEnd = plannedPath[plannedPath.length - 1];

    for (const node of NODES) {
      const isPrimaryReach = !replayOverlay && reachablePrimary[node.id] !== undefined && reachablePrimary[node.id] > 0;
      const isSecondaryReach = !replayOverlay && !isPrimaryReach && reachableSecondary[node.id] !== undefined && reachableSecondary[node.id] > 0;
      const isFakeTarget = !replayOverlay && fakeNoiseTargets.has(node.id);
      const isSelectedFake = selectedFakeNoiseNodeId === node.id;

      const keyObj = KEY_BY_NODE[node.id] || null;
      const isMyKey = selfStudent && selfStudent.keyNodeId === node.id;
      const isMyWish = selfStudent && selfStudent.wishNodeId === node.id;
      const isMyDorm = selfStudent && selfStudent.dormNodeId === node.id;

      const isCurrentObjective =
        selfStudent &&
        ((!selfStudent.hasKey && isMyKey) ||
          (selfStudent.hasKey && !selfStudent.hasWish && isMyWish) ||
          (selfStudent.hasKey && selfStudent.hasWish && isMyDorm));

      // Also clearly highlight the student's upcoming Contraband Wish while they're still fetching their Key!
      const isUpcomingWish = selfStudent && !selfStudent.hasKey && !selfStudent.hasWish && isMyWish;
      const isIrrelevantSpecial =
        selfStudent && ((keyObj && !isMyKey) || (node.role === 'wish' && !isMyWish));

      const g = el('g', { class: 'node-group' });

      if (isCurrentObjective) {
        g.appendChild(
          el('circle', {
            cx: node.x,
            cy: node.y,
            r: 58,
            fill: 'rgba(52, 211, 153, 0.16)',
            stroke: '#fde047',
            'stroke-width': 4,
            class: 'noise-ripple'
          })
        );
        g.appendChild(
          el('circle', {
            cx: node.x,
            cy: node.y,
            r: 46,
            fill: 'rgba(16, 185, 129, 0.3)',
            stroke: '#34d399',
            'stroke-width': 5,
            'stroke-dasharray': '11 5',
            class: 'node-reachable'
          })
        );
      } else if (isUpcomingWish) {
        g.appendChild(
          el('circle', {
            cx: node.x,
            cy: node.y,
            r: 44,
            fill: 'rgba(139, 92, 246, 0.24)',
            stroke: '#c4b5fd',
            'stroke-width': 4,
            'stroke-dasharray': '9 5'
          })
        );
      }

      if (isFakeTarget) {
        g.appendChild(
          el('circle', {
            cx: node.x,
            cy: node.y,
            r: 36,
            fill: isSelectedFake ? 'rgba(250,204,21,0.45)' : 'rgba(250,204,21,0.2)',
            stroke: '#facc15',
            'stroke-width': isSelectedFake ? 4.5 : 3
          })
        );
      } else if (isPrimaryReach) {
        g.appendChild(
          el('circle', {
            cx: node.x,
            cy: node.y,
            r: isCurrentObjective ? 42 : 33,
            fill: 'rgba(56, 189, 248, 0.26)',
            stroke: '#38bdf8',
            'stroke-width': 3.5,
            class: 'node-reachable'
          })
        );
      } else if (isSecondaryReach) {
        g.appendChild(
          el('circle', {
            cx: node.x,
            cy: node.y,
            r: isCurrentObjective ? 42 : 33,
            fill: 'rgba(244, 63, 94, 0.22)',
            stroke: '#fb7185',
            'stroke-width': 3.2,
            'stroke-dasharray': '7 5'
          })
        );
      }

      const nodeR = isCurrentObjective
        ? 36
        : isUpcomingWish
          ? 32
          : node.role === 'wish' || node.role === 'dorm' || keyObj
            ? 25
            : 22;
      let fill = 'rgba(15, 23, 42, 0.94)';
      let stroke = '#94a3b8';
      if (isCurrentObjective) {
        fill = keyObj ? keyObj.bg : node.role === 'wish' ? '#312e81' : '#064e3b';
        stroke = '#fde047';
      } else if (isUpcomingWish) {
        fill = '#312e81';
        stroke = '#c4b5fd';
      } else if (node.role === 'wish') {
        fill = 'rgba(49, 46, 129, 0.94)';
        stroke = '#a5b4fc';
      } else if (node.role === 'office') {
        fill = 'rgba(69, 26, 3, 0.94)';
        stroke = '#f59e0b';
      } else if (plannedEnd === node.id) {
        fill = '#0284c7';
        stroke = '#bae6fd';
      } else if (plannedSet.has(node.id)) {
        fill = '#0369a1';
        stroke = '#38bdf8';
      }

      g.appendChild(
        el('circle', {
          cx: node.x,
          cy: node.y,
          r: nodeR,
          fill,
          stroke: isCurrentObjective ? '#fde047' : stroke,
          'stroke-width': isCurrentObjective ? 5.5 : isUpcomingWish || plannedEnd === node.id ? 4.5 : 2.8,
          opacity: isIrrelevantSpecial ? 0.52 : 1
        })
      );

      const stepIdx = plannedPath.lastIndexOf(node.id);
      if (stepIdx > 0) {
        g.appendChild(
          el('text', { x: node.x, y: node.y + 8, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 22, 'font-weight': 900 }, String(stepIdx))
        );
      } else if (keyObj) {
        const showCollected = isMyKey && selfStudent.hasKey;
        const dimOtherKey = selfStudent && !isMyKey;
        const kIcon = buildColoredKeyIcon(node.x, node.y, keyObj.color, keyObj.bg, showCollected);
        if (isCurrentObjective) {
          kIcon.setAttribute('transform', `translate(${node.x},${node.y}) scale(1.48) translate(${-node.x},${-node.y})`);
        } else if (dimOtherKey) {
          kIcon.setAttribute('opacity', '0.38');
        }
        g.appendChild(kIcon);
      } else if (node.role === 'wish') {
        const w = WISHES.find((x) => x.id === node.wishId);
        const iconTxt = isMyWish && selfStudent.hasWish ? '✅' : w?.icon || '★';
        const fontSize = isCurrentObjective ? 36 : isUpcomingWish ? 31 : 22;
        g.appendChild(
          el(
            'text',
            {
              x: node.x,
              y: node.y + Math.round(fontSize * 0.35),
              'text-anchor': 'middle',
              'font-size': fontSize,
              opacity: isIrrelevantSpecial ? 0.42 : 1
            },
            iconTxt
          )
        );
      } else if (isMyDorm) {
        const fontSize = isCurrentObjective ? 34 : 22;
        g.appendChild(el('text', { x: node.x, y: node.y + Math.round(fontSize * 0.35), 'text-anchor': 'middle', 'font-size': fontSize }, '🏠'));
      } else if (node.role === 'cover') {
        g.appendChild(el('text', { x: node.x, y: node.y + 8, 'text-anchor': 'middle', 'font-size': 20 }, '🌿'));
      } else {
        g.appendChild(
          el('text', { x: node.x, y: node.y + 6, 'text-anchor': 'middle', fill: '#e2e8f0', 'font-size': 16, 'font-weight': 800 }, String(node.num))
        );
      }

      // Prominent Floating Beacon Pin ABOVE the student's active target & upcoming contraband!
      if (!replayOverlay && (isCurrentObjective || isUpcomingWish)) {
        const w = node.role === 'wish' ? WISHES.find((x) => x.id === node.wishId) : null;
        const pinText = isCurrentObjective
          ? !selfStudent.hasKey
            ? `🎯 ① 目標：${keyObj?.name || '專屬鑰匙'}`
            : !selfStudent.hasWish
              ? `🎯 ② 目標：${w?.itemName || '違禁品'}`
              : '🏆 ③ 回寢室獲勝！'
          : `② 違禁品：${w?.itemName || '目標'}`;
        const pinW = Math.max(138, pinText.length * 16.5 + 24);
        const pinY = node.y - nodeR - 46;
        objectivePinLayer.appendChild(
          el('rect', {
            x: node.x - pinW / 2,
            y: pinY,
            width: pinW,
            height: 32,
            rx: 10,
            fill: isCurrentObjective ? '#065f46' : '#312e81',
            stroke: isCurrentObjective ? '#fde047' : '#c4b5fd',
            'stroke-width': isCurrentObjective ? 3 : 2.2
          })
        );
        objectivePinLayer.appendChild(
          el('polygon', {
            points: `${node.x - 8},${pinY + 32} ${node.x + 8},${pinY + 32} ${node.x},${pinY + 42}`,
            fill: isCurrentObjective ? '#fde047' : '#c4b5fd'
          })
        );
        objectivePinLayer.appendChild(
          el(
            'text',
            {
              x: node.x,
              y: pinY + 22,
              'text-anchor': 'middle',
              fill: '#ffffff',
              'font-size': isCurrentObjective ? 16.5 : 15,
              'font-weight': 900
            },
            pinText
          )
        );
      }

      // Label Pill below key/wish/dorm/special nodes (hide redundant bottom pill if big top beacon already shown)
      const showLabel =
        !isCurrentObjective &&
        !isUpcomingWish &&
        (keyObj || node.role === 'wish' || node.role === 'dorm' || node.role === 'guard_start');
      if (showLabel) {
        const badgeLabel = keyObj ? keyObj.name : node.label;
        const labelBgW = Math.max(58, badgeLabel.length * 13.5 + 14);
        g.appendChild(
          el('rect', {
            x: node.x - labelBgW / 2,
            y: node.y + nodeR + 4,
            width: labelBgW,
            height: 22,
            rx: 6,
            fill: 'rgba(7, 12, 24, 0.9)',
            stroke: keyObj ? keyObj.color : 'rgba(148,163,184,0.3)',
            'stroke-width': keyObj ? 2 : 1,
            opacity: isIrrelevantSpecial ? 0.5 : 1
          })
        );
        g.appendChild(
          el(
            'text',
            {
              x: node.x,
              y: node.y + nodeR + 19,
              'text-anchor': 'middle',
              fill: '#f1f5f9',
              'font-size': 13.5,
              'font-weight': 800,
              opacity: isIrrelevantSpecial ? 0.55 : 1
            },
            badgeLabel
          )
        );
      }

      g.addEventListener('click', (e) => {
        if (this._lastWasDrag) return;
        e.stopPropagation();
        this.onNodeClick?.(node.id);
      });

      nodeLayer.appendChild(g);
    }
    this.svg.appendChild(nodeLayer);
    this.svg.appendChild(auraOverlayPins);
    this.svg.appendChild(objectivePinLayer);

    // 6. Vanished Tokens, Noise Tokens & Animated Hearing Sonar Wave
    const tokenLayer = el('g');

    // During replay, only show noise tokens already revealed by the animation; otherwise show all live state.noiseTokens
    const activeNoiseList = replayOverlay ? replayOverlay.revealedNoiseTokens || [] : state.noiseTokens || [];

    if (!replayOverlay) {
      for (const v of state.vanishedTokens || []) {
        const from = NODE_BY_ID[v.nodeId];
        const to = NODE_BY_ID[v.nextNodeId];
        if (!from) continue;
        if (to) {
          const dx = to.x - from.x;
          const dy = to.y - from.y;
          const len = Math.hypot(dx, dy) || 1;
          tokenLayer.appendChild(
            el('line', {
              x1: from.x,
              y1: from.y,
              x2: from.x + (dx / len) * 60,
              y2: from.y + (dy / len) * 60,
              stroke: '#facc15',
              'stroke-width': 8,
              'stroke-linecap': 'round'
            })
          );
        }
        tokenLayer.appendChild(
          el('circle', { cx: from.x, cy: from.y, r: 30, fill: 'rgba(250, 204, 21, 0.28)', stroke: '#facc15', 'stroke-width': 3.5, 'stroke-dasharray': '7 4' })
        );
        tokenLayer.appendChild(
          el('text', { x: from.x, y: from.y - 36, 'text-anchor': 'middle', fill: '#fef08a', 'font-size': 16, 'font-weight': 900 }, `💨 ${v.studentName}消失`)
        );
      }
    }

    // Expanding Hearing Sonar Wave during Guard Replay!
    if (replayOverlay?.hearingPulse) {
      const hp = replayOverlay.hearingPulse;
      tokenLayer.appendChild(
        el('circle', {
          cx: hp.x,
          cy: hp.y,
          r: hp.radius,
          fill: 'rgba(56, 189, 248, 0.14)',
          stroke: hp.heardCount > 0 ? '#f43f5e' : '#38bdf8',
          'stroke-width': 5,
          opacity: Math.max(0.15, 1 - hp.progress * 0.75)
        })
      );
      if (hp.radius > 70) {
        tokenLayer.appendChild(
          el('circle', {
            cx: hp.x,
            cy: hp.y,
            r: hp.radius * 0.65,
            fill: 'none',
            stroke: hp.heardCount > 0 ? '#fb7185' : '#7dd3fc',
            'stroke-width': 3,
            'stroke-dasharray': '10 6',
            opacity: Math.max(0.1, 0.85 - hp.progress * 0.7)
          })
        );
      }

      // Sonar callout badge above listening guard
      const badgeW = Math.max(150, hp.label.length * 16 + 24);
      tokenLayer.appendChild(
        el('rect', {
          x: hp.x - badgeW / 2,
          y: hp.y - 84,
          width: badgeW,
          height: 32,
          rx: 10,
          fill: hp.heardCount > 0 ? '#9f1239' : '#0c4a6e',
          stroke: hp.heardCount > 0 ? '#fda4af' : '#7dd3fc',
          'stroke-width': 2.5
        })
      );
      tokenLayer.appendChild(
        el('text', { x: hp.x, y: hp.y - 63, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 16, 'font-weight': 900 }, hp.label)
      );
    }

    for (const n of activeNoiseList) {
      const nd = NODE_BY_ID[n.nodeId];
      if (!nd) continue;
      tokenLayer.appendChild(
        el('circle', { cx: nd.x, cy: nd.y, r: 34, fill: 'none', stroke: '#f43f5e', 'stroke-width': 4.5, class: 'noise-ripple' })
      );
      tokenLayer.appendChild(
        el('circle', { cx: nd.x, cy: nd.y, r: 27, fill: 'rgba(244, 63, 94, 0.42)', stroke: '#fda4af', 'stroke-width': 3 })
      );
      tokenLayer.appendChild(el('text', { x: nd.x, y: nd.y + 8, 'text-anchor': 'middle', 'font-size': 24 }, '🔊'));
    }
    this.svg.appendChild(tokenLayer);

    // 7. Character Pieces (Students + Guards with Portraits & Facing Flashlight!)
    const pieceLayer = el('g');

    // Students (supports smooth animated positions & live milestones during full-match replay!)
    if (replayOverlay?.studentPos) {
      const studentsList = state.students || [];
      // Group overlapping exact positions slightly so multiple students on the same node stay readable
      const posGroups = new Map();
      for (const s of studentsList) {
        const ov = replayOverlay.studentPos[s.id];
        if (!ov) continue;
        const key = `${Math.round(ov.x / 10)},${Math.round(ov.y / 10)}`;
        if (!posGroups.has(key)) posGroups.set(key, []);
        posGroups.get(key).push({ s, ov });
      }
      for (const list of posGroups.values()) {
        list.forEach(({ s, ov }, idx) => {
          const offsetX = list.length > 1 ? (idx - (list.length - 1) / 2) * 34 : 0;
          const cx = ov.x + offsetX;
          const cy = ov.y - 8;
          const r = ov.escaped ? 30 : 25;

          if (ov.escaped) {
            pieceLayer.appendChild(
              el('circle', { cx, cy, r: r + 10, fill: 'rgba(16, 185, 129, 0.34)', stroke: '#34d399', 'stroke-width': 4.5 })
            );
          } else if (ov.visible || ov.caught) {
            pieceLayer.appendChild(
              el('circle', { cx, cy, r: r + 8, fill: 'rgba(244, 63, 94, 0.26)', stroke: '#f43f5e', 'stroke-width': 3.5 })
            );
          }

          pieceLayer.appendChild(buildStudentAvatarGroup(cx, cy, r, s.color || '#38bdf8', s.avatarIndex || 0, ov.caught));

          const badges = `${ov.hasKey ? '🔑' : ''}${ov.hasWish ? '★' : ''}${ov.escaped ? '🏆' : ov.caught ? '🚨' : ''}`;
          const tagText = `${s.name}${badges ? ' ' + badges : ''}`;
          const tagW = Math.max(66, tagText.length * 13 + 18);
          pieceLayer.appendChild(
            el('rect', {
              x: cx - tagW / 2,
              y: cy - r - 28,
              width: tagW,
              height: 23,
              rx: 7,
              fill: ov.escaped ? '#065f46' : ov.caught || ov.visible ? '#9f1239' : 'rgba(7,12,24,0.92)',
              stroke: ov.escaped ? '#34d399' : s.color,
              'stroke-width': ov.escaped ? 2.5 : 1.8
            })
          );
          pieceLayer.appendChild(
            el('text', { x: cx, y: cy - r - 11, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 14, 'font-weight': 900 }, tagText)
          );
        });
      }
    } else {
      const studentsByNode = new Map();
      for (const s of state.students || []) {
        if (!s.nodeId) continue;
        if (!studentsByNode.has(s.nodeId)) studentsByNode.set(s.nodeId, []);
        studentsByNode.get(s.nodeId).push(s);
      }

      for (const [nid, list] of studentsByNode.entries()) {
        const nd = NODE_BY_ID[nid];
        if (!nd) continue;
        list.forEach((s, idx) => {
          const offsetX = list.length > 1 ? (idx - (list.length - 1) / 2) * 34 : 0;
          const cx = nd.x + offsetX;
          const cy = nd.y - 8;
          const isSelf = s.id === state.selfId;
          const r = isSelf ? 28 : 24;

          if (s.visible || s.caught) {
            pieceLayer.appendChild(
              el('circle', { cx, cy, r: r + 8, fill: 'rgba(244, 63, 94, 0.26)', stroke: '#f43f5e', 'stroke-width': 3.5 })
            );
          }

          pieceLayer.appendChild(buildStudentAvatarGroup(cx, cy, r, s.color || '#38bdf8', s.avatarIndex || 0, s.caught));

          const tagText = `${s.name}${s.caught ? '🚨回房' : s.visible ? '❗' : isSelf ? '(你)' : ''}`;
          const tagW = Math.max(60, tagText.length * 13 + 16);
          pieceLayer.appendChild(
            el('rect', {
              x: cx - tagW / 2,
              y: cy - r - 28,
              width: tagW,
              height: 23,
              rx: 7,
              fill: s.caught || s.visible ? '#9f1239' : 'rgba(7,12,24,0.92)',
              stroke: isSelf ? '#ffffff' : s.color,
              'stroke-width': 1.8
            })
          );
          pieceLayer.appendChild(
            el('text', { x: cx, y: cy - r - 11, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 14, 'font-weight': 900 }, tagText)
          );
        });
      }
    }

    // Guards (supports exact interpolated (x, y, angle) during animated replay!)
    const guardsList = state.guards || [];
    guardsList.forEach((g, gIdx) => {
      const ov = replayOverlay?.guardPos?.[g.id];
      const baseNode = NODE_BY_ID[ov?.nodeId || g.nodeId];
      if (!baseNode && !ov) return;

      // Offset slightly only if both guards share the exact same static node
      const shareSameNode =
        !ov &&
        guardsList.length > 1 &&
        guardsList[0].nodeId === guardsList[1].nodeId;
      const cx = ov ? ov.x : baseNode.x + (shareSameNode ? (gIdx === 0 ? -28 : 28) : 0);
      const cy = ov ? ov.y : baseNode.y - 6;
      const angle = ov ? ov.angle : typeof g.facingAngle === 'number' ? g.facingAngle : 90;
      const isActive =
        (replayOverlay && replayOverlay.activeGuardId === g.id) ||
        (!replayOverlay && g.id === activeGuardId && state.phase === 'guard_turn');
      const r = 32;

      const guardGroup = el('g');

      // Flashlight Cone + Facing Arrow
      const dirGroup = el('g', { transform: `translate(${cx}, ${cy}) rotate(${angle})` });
      dirGroup.appendChild(
        el('path', {
          d: 'M 0 0 L 106 -44 A 112 112 0 0 1 106 44 Z',
          fill: 'url(#flashlightGrad)',
          'pointer-events': 'none'
        })
      );
      dirGroup.appendChild(
        el('polygon', {
          points: `${r + 20},0 ${r + 3},-12 ${r + 3},12`,
          fill: g.color,
          stroke: '#ffffff',
          'stroke-width': 2
        })
      );
      guardGroup.appendChild(dirGroup);

      if (isActive) {
        guardGroup.appendChild(
          el('circle', {
            cx,
            cy,
            r: r + 10,
            fill: 'rgba(251, 191, 36, 0.24)',
            stroke: '#fde047',
            'stroke-width': 4,
            class: 'node-reachable'
          })
        );
      }

      guardGroup.appendChild(
        el('circle', {
          cx,
          cy,
          r: r + 3,
          fill: '#0f172a',
          stroke: isActive ? '#fde047' : g.color,
          'stroke-width': 4.2
        })
      );

      if (g.avatar) {
        guardGroup.appendChild(
          el('image', {
            href: g.avatar,
            x: cx - r,
            y: cy - r,
            width: r * 2,
            height: r * 2,
            preserveAspectRatio: 'xMidYMid slice',
            'clip-path': `url(#clip_guard_${g.id})`
          })
        );
      } else {
        guardGroup.appendChild(
          el('text', { x: cx, y: cy + 8, 'text-anchor': 'middle', fill: '#fff', 'font-size': 20, 'font-weight': 900 }, g.badge)
        );
      }

      const gText = `${g.name}${g.ranThisTurn ? '🏃' : '👂'}`;
      const gW = Math.max(76, gText.length * 14 + 18);
      guardGroup.appendChild(
        el('rect', {
          x: cx - gW / 2,
          y: cy - r - 29,
          width: gW,
          height: 24,
          rx: 7,
          fill: 'rgba(69, 26, 3, 0.95)',
          stroke: g.color,
          'stroke-width': 2
        })
      );
      guardGroup.appendChild(
        el('text', { x: cx, y: cy - r - 12, 'text-anchor': 'middle', fill: '#fef08a', 'font-size': 14.5, 'font-weight': 900 }, gText)
      );

      pieceLayer.appendChild(guardGroup);
    });

    // Floating Replay Event Banners on Map (supports single or multiple simultaneous events!)
    const banners = replayOverlay?.eventBanners?.length
      ? replayOverlay.eventBanners
      : replayOverlay?.eventBanner
        ? [replayOverlay.eventBanner]
        : [];
    for (const eb of banners) {
      const bw = Math.max(160, eb.text.length * 16.5 + 28);
      const fillBg =
        eb.type === 'win'
          ? '#065f46'
          : eb.type === 'key' || eb.type === 'wish'
            ? '#312e81'
            : eb.type === 'captured'
              ? '#9f1239'
              : '#92400e';
      const strokeCol = eb.type === 'win' ? '#6ee7b7' : eb.type === 'key' || eb.type === 'wish' ? '#a5b4fc' : '#fef08a';
      pieceLayer.appendChild(
        el('rect', {
          x: eb.x - bw / 2,
          y: eb.y + 42,
          width: bw,
          height: 34,
          rx: 10,
          fill: fillBg,
          stroke: strokeCol,
          'stroke-width': 2.5
        })
      );
      pieceLayer.appendChild(
        el('text', { x: eb.x, y: eb.y + 64, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 16.5, 'font-weight': 900 }, eb.text)
      );
    }

    this.svg.appendChild(pieceLayer);
  }
}

/**
 * 產生一張「迷你巡邏路線卡 SVG」（類似實體桌遊路徑卡的小地圖）
 * 可用於：① 地圖左上角常駐「宿管目前路線參考卡」 ② 抽卡選擇器中每張路線卡的視覺縮圖
 */
export function buildRouteMiniMapSvg({
  routeNodes = [],
  currentNodeId = null,
  color = '#f59e0b',
  width = 160,
  height = 120
}) {
  const zoneRects = Object.values(ZONES)
    .map((z) => {
      let fill = 'rgba(30, 41, 59, 0.72)';
      if (z.kind === 'yard') fill = 'rgba(6, 78, 59, 0.65)';
      else if (z.kind === 'office') fill = 'rgba(120, 53, 15, 0.75)';
      else if (z.kind === 'wish') fill = 'rgba(49, 46, 129, 0.65)';
      else if (z.kind === 'hall') fill = 'rgba(15, 23, 42, 0.9)';
      return `<rect x="${z.rect.x}" y="${z.rect.y}" width="${z.rect.w}" height="${z.rect.h}" rx="18" fill="${fill}" stroke="rgba(148,163,184,0.28)" stroke-width="8" />`;
    })
    .join('');

  let routeMarkup = '';
  if (routeNodes.length >= 2) {
    const currIdx = currentNodeId ? routeNodes.indexOf(currentNodeId) : 0;
    const splitIdx = currIdx >= 0 ? currIdx : 0;

    // Visited portion (dimmed)
    if (splitIdx > 0) {
      const vPts = routeNodes
        .slice(0, splitIdx + 1)
        .map((id) => NODE_BY_ID[id])
        .filter(Boolean)
        .map((n) => `${n.x},${n.y}`)
        .join(' ');
      routeMarkup += `<polyline points="${vPts}" fill="none" stroke="${color}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round" opacity="0.32" />`;
    }

    // Remaining route ahead (bright)
    const remNodes = routeNodes.slice(splitIdx);
    const rPts = remNodes
      .map((id) => NODE_BY_ID[id])
      .filter(Boolean)
      .map((n) => `${n.x},${n.y}`)
      .join(' ');
    routeMarkup += `<polyline points="${rPts}" fill="none" stroke="${color}" stroke-width="40" stroke-linecap="round" stroke-linejoin="round" opacity="0.35" />`;
    routeMarkup += `<polyline points="${rPts}" fill="none" stroke="${color}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round" />`;

    // Direction arrows along remaining route
    for (let i = 0; i < remNodes.length - 1; i++) {
      const a = NODE_BY_ID[remNodes[i]];
      const b = NODE_BY_ID[remNodes[i + 1]];
      if (!a || !b) continue;
      if (i % 2 === 0 || i === remNodes.length - 2) {
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const ang = Math.round((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI);
        routeMarkup += `<polygon points="28,0 -20,-20 -20,20" fill="#ffffff" transform="translate(${mx},${my}) rotate(${ang})" />`;
      }
    }

    // Start marker (small white circle)
    const startNd = NODE_BY_ID[routeNodes[0]];
    if (startNd) {
      routeMarkup += `<circle cx="${startNd.x}" cy="${startNd.y}" r="28" fill="#0f172a" stroke="#ffffff" stroke-width="14" />`;
    }

    // End Hexagon marker (⬡)
    const endNd = NODE_BY_ID[routeNodes[routeNodes.length - 1]];
    if (endNd) {
      const rHex = 56;
      const pts = [];
      for (let k = 0; k < 6; k++) {
        const ang = (Math.PI / 3) * k - Math.PI / 6;
        pts.push(`${(endNd.x + rHex * Math.cos(ang)).toFixed(0)},${(endNd.y + rHex * Math.sin(ang)).toFixed(0)}`);
      }
      routeMarkup += `<polygon points="${pts.join(' ')}" fill="${color}" stroke="#ffffff" stroke-width="14" />`;
    }
  }

  // Current Guard Position Dot (always drawn even if off-route chasing!)
  let curMarkup = '';
  const curNd = currentNodeId ? NODE_BY_ID[currentNodeId] : null;
  if (curNd) {
    curMarkup = `
      <circle cx="${curNd.x}" cy="${curNd.y}" r="54" fill="rgba(254, 240, 138, 0.35)" />
      <circle cx="${curNd.x}" cy="${curNd.y}" r="36" fill="#fde047" stroke="#0b1120" stroke-width="14" />
    `;
  }

  return `<svg class="mini-route-svg" width="${width}" height="${height}" viewBox="0 0 ${MAP_WIDTH} ${MAP_HEIGHT}" preserveAspectRatio="xMidYMid meet">
    <rect x="0" y="0" width="${MAP_WIDTH}" height="${MAP_HEIGHT}" rx="36" fill="#070d1a" />
    ${zoneRects}
    ${routeMarkup}
    ${curMarkup}
  </svg>`;
}
