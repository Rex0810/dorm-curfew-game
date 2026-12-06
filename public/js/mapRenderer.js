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
  wish: 'rgba(129, 140, 248, 0.65)',
  office: 'rgba(245, 158, 11, 0.75)',
  key_alcove: 'rgba(250, 204, 21, 0.6)',
  yard: 'rgba(52, 211, 153, 0.55)',
  cover: 'rgba(192, 132, 252, 0.85)'
};

const STUDENT_HAIR_COLORS = ['#1e293b', '#451a03', '#312e81', '#831843', '#14532d', '#7c2d12'];

/**
 * 繪製精緻可愛的學生角色圓形 SVG 頭像（6 種區分造型與配色）
 */
function buildStudentAvatarGroup(cx, cy, r, color, avatarIndex = 0, isCaught = false) {
  const g = el('g');
  const hair = STUDENT_HAIR_COLORS[avatarIndex % STUDENT_HAIR_COLORS.length];

  // Backdrop circle
  g.appendChild(
    el('circle', {
      cx,
      cy,
      r,
      fill: '#0f172a',
      stroke: isCaught ? '#f43f5e' : color,
      'stroke-width': 3.5
    })
  );

  // Hoodie shoulders
  g.appendChild(
    el('path', {
      d: `M ${cx - r * 0.68} ${cy + r * 0.66} Q ${cx} ${cy + r * 0.12} ${cx + r * 0.68} ${cy + r * 0.66} A ${r} ${r} 0 0 1 ${cx - r * 0.68} ${cy + r * 0.66} Z`,
      fill: color
    })
  );

  // Face
  g.appendChild(
    el('circle', {
      cx,
      cy: cy - r * 0.08,
      r: r * 0.45,
      fill: '#fde6c4'
    })
  );

  // Hair cap
  g.appendChild(
    el('path', {
      d: `M ${cx - r * 0.47} ${cy - r * 0.12} A ${r * 0.48} ${r * 0.48} 0 0 1 ${cx + r * 0.47} ${cy - r * 0.12} Q ${cx + r * 0.2} ${cy - r * 0.34} ${cx} ${cy - r * 0.24} Q ${cx - r * 0.25} ${cy - r * 0.36} ${cx - r * 0.47} ${cy - r * 0.12} Z`,
      fill: hair
    })
  );

  // Eyes (X_X nervous if caught, bright sneaky dots otherwise)
  if (isCaught) {
    g.appendChild(el('text', { x: cx, y: cy + 2, 'text-anchor': 'middle', fill: '#be123c', 'font-size': 11, 'font-weight': 900 }, '> <'));
  } else {
    g.appendChild(el('circle', { cx: cx - r * 0.17, cy: cy - r * 0.05, r: 2.3, fill: '#0f172a' }));
    g.appendChild(el('circle', { cx: cx + r * 0.17, cy: cy - r * 0.05, r: 2.3, fill: '#0f172a' }));
    // Smile
    g.appendChild(
      el('path', {
        d: `M ${cx - 4} ${cy + 4} Q ${cx} ${cy + 7.5} ${cx + 4} ${cy + 4}`,
        fill: 'none',
        stroke: '#9a3412',
        'stroke-width': 1.6,
        'stroke-linecap': 'round'
      })
    );
  }

  return g;
}

/**
 * 繪製高辨識度彩色鑰匙圖示
 */
function buildColoredKeyIcon(cx, cy, color, bg, collected = false) {
  const g = el('g');
  g.appendChild(
    el('circle', {
      cx,
      cy,
      r: 14,
      fill: collected ? '#064e3b' : bg,
      stroke: collected ? '#34d399' : color,
      'stroke-width': 2.5
    })
  );
  if (collected) {
    g.appendChild(
      el('text', { x: cx, y: cy + 5, 'text-anchor': 'middle', fill: '#6ee7b7', 'font-size': 15, 'font-weight': 900 }, '✓')
    );
    return g;
  }
  // Key bow + shaft
  g.appendChild(el('circle', { cx: cx - 4, cy, r: 4.5, fill: 'none', stroke: '#ffffff', 'stroke-width': 2.2 }));
  g.appendChild(el('line', { x1: cx + 0.5, y1: cy, x2: cx + 8.5, y2: cy, stroke: '#ffffff', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
  g.appendChild(el('line', { x1: cx + 5.5, y1: cy, x2: cx + 5.5, y2: cy + 3.5, stroke: '#ffffff', 'stroke-width': 2 }));
  g.appendChild(el('line', { x1: cx + 8, y1: cy, x2: cx + 8, y2: cy + 3.5, stroke: '#ffffff', 'stroke-width': 2 }));
  return g;
}

export class MapRenderer {
  constructor(containerEl, { onNodeClick }) {
    this.container = containerEl;
    this.onNodeClick = onNodeClick;

    this.vb = { x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT };
    this.minW = 340;
    this.maxW = MAP_WIDTH * 1.08;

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

  focusOnNode(nodeId, targetWidth = 540) {
    const nd = NODE_BY_ID[nodeId];
    if (!nd) return this.resetZoom();
    const newW = Math.max(this.minW, Math.min(this.maxW, targetWidth));
    const newH = (newW * MAP_HEIGHT) / MAP_WIDTH;
    this.vb.w = newW;
    this.vb.h = newH;
    this.vb.x = nd.x - newW / 2;
    this.vb.y = nd.y - newH / 2;
    this._clampViewBox();
    this._updateViewBox();
  }

  resetZoom() {
    this.vb = { x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT };
    this._updateViewBox();
  }

  _clampViewBox() {
    const pad = 40;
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

  render(state, interaction) {
    this.svg.innerHTML = '';

    const visibleZoneSet = new Set(state.visibleZones || []);
    const {
      plannedPath = [],
      reachablePrimary = {},
      reachableSecondary = {},
      fakeNoiseTargets = new Set(),
      selectedFakeNoiseNodeId = null,
      activeGuardId = null
    } = interaction || {};

    const selfStudent = state.students?.find((s) => s.id === state.selfId) || null;
    const studentHasKey = selfStudent ? Boolean(selfStudent.hasKey) : true;

    // 0. SVG <defs> (patterns, clipPaths, flashlight radial gradient)
    const defs = el('defs');

    // Subtle stone floor tile pattern for corridors
    const pat = el('pattern', { id: 'hallTilePattern', width: 28, height: 28, patternUnits: 'userSpaceOnUse' });
    pat.appendChild(el('rect', { width: 28, height: 28, fill: '#121d33' }));
    pat.appendChild(el('path', { d: 'M 28 0 L 0 0 0 28', fill: 'none', stroke: 'rgba(148,163,184,0.12)', 'stroke-width': 1 }));
    defs.appendChild(pat);

    // Flashlight cone gradient
    const beamGrad = el('linearGradient', { id: 'flashlightGrad', x1: '0%', y1: '50%', x2: '100%', y2: '50%' });
    beamGrad.appendChild(el('stop', { offset: '0%', 'stop-color': '#fbbf24', 'stop-opacity': '0.55' }));
    beamGrad.appendChild(el('stop', { offset: '100%', 'stop-color': '#fbbf24', 'stop-opacity': '0' }));
    defs.appendChild(beamGrad);

    // Clip paths for every zone with an image
    for (const z of Object.values(ZONES)) {
      if (!z.image) continue;
      const cp = el('clipPath', { id: `clip_${z.id}` });
      cp.appendChild(el('rect', { x: z.rect.x, y: z.rect.y, width: z.rect.w, height: z.rect.h, rx: 12 }));
      defs.appendChild(cp);
    }

    // Clip paths for Guard portrait tokens
    for (const g of state.guards || []) {
      const cp = el('clipPath', { id: `clip_guard_${g.id}`, clipPathUnits: 'objectBoundingBox' });
      cp.appendChild(el('circle', { cx: 0.5, cy: 0.5, r: 0.5 }));
      defs.appendChild(cp);
    }

    this.svg.appendChild(defs);

    // 1. Building Outer Frame
    const bgLayer = el('g');
    bgLayer.appendChild(
      el('rect', {
        x: 8,
        y: 8,
        width: MAP_WIDTH - 16,
        height: MAP_HEIGHT - 16,
        rx: 20,
        fill: '#070d1a',
        stroke: 'rgba(148,163,184,0.3)',
        'stroke-width': 3
      })
    );
    this.svg.appendChild(bgLayer);

    // 2. Zones with Actual Top-Down Scene Backgrounds
    const zoneLayer = el('g');
    const orderedZones = Object.values(ZONES).sort((a, b) => (a.kind === 'cover' ? 1 : b.kind === 'cover' ? -1 : 0));

    for (const z of orderedZones) {
      const isLit = visibleZoneSet.has(z.id);

      // Base container fill
      zoneLayer.appendChild(
        el('rect', {
          x: z.rect.x,
          y: z.rect.y,
          width: z.rect.w,
          height: z.rect.h,
          rx: 12,
          fill: ZONE_FILLS[z.kind] || '#111c33'
        })
      );

      // Actual Room Scene Art (clipped inside zone)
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
            opacity: isLit ? 0.92 : 0.72
          })
        );
        // Subtle dark readability veil (turns warm amber if Guard is inside!)
        zoneLayer.appendChild(
          el('rect', {
            x: z.rect.x,
            y: z.rect.y,
            width: z.rect.w,
            height: z.rect.h,
            rx: 12,
            fill: isLit ? 'rgba(245, 158, 11, 0.24)' : 'rgba(7, 12, 24, 0.34)'
          })
        );
      } else if (isLit) {
        zoneLayer.appendChild(
          el('rect', {
            x: z.rect.x,
            y: z.rect.y,
            width: z.rect.w,
            height: z.rect.h,
            rx: 12,
            fill: 'rgba(245, 158, 11, 0.24)'
          })
        );
      }

      // Crisp Zone Wall Border
      zoneLayer.appendChild(
        el('rect', {
          x: z.rect.x,
          y: z.rect.y,
          width: z.rect.w,
          height: z.rect.h,
          rx: 12,
          fill: 'none',
          stroke: isLit ? '#fbbf24' : ZONE_STROKES[z.kind] || 'rgba(148,163,184,0.35)',
          'stroke-width': isLit ? 3.2 : 2
        })
      );

      // High-Contrast Room Title Pill
      const labelText = isLit ? `🔦 ${z.name}` : z.name;
      const pillW = Math.min(z.rect.w - 10, labelText.length * 11.5 + 16);
      zoneLayer.appendChild(
        el('rect', {
          x: z.rect.x + 6,
          y: z.rect.y + 5,
          width: pillW,
          height: 20,
          rx: 6,
          fill: isLit ? 'rgba(120, 53, 15, 0.88)' : 'rgba(7, 12, 24, 0.78)',
          stroke: isLit ? 'rgba(251,191,36,0.75)' : 'rgba(148,163,184,0.28)',
          'stroke-width': 1
        })
      );
      zoneLayer.appendChild(
        el(
          'text',
          {
            x: z.rect.x + 12,
            y: z.rect.y + 19,
            fill: isLit ? '#fef08a' : '#f1f5f9',
            'font-size': 12,
            'font-weight': 800
          },
          labelText
        )
      );
    }
    this.svg.appendChild(zoneLayer);

    // 3. Edges (Bold Paths, Doors, Locked Doors, Curtains)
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
            : 'rgba(203, 213, 225, 0.55)';

      edgeLayer.appendChild(
        el('line', {
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
          stroke: strokeColor,
          'stroke-width': isLocked || isDoor ? 5 : isCurtain ? 4.5 : 4,
          'stroke-dasharray': isCurtain ? '7 5' : lockedForMe ? '5 4' : 'none',
          'stroke-linecap': 'round'
        })
      );

      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;

      if (isCurtain) {
        edgeLayer.appendChild(
          el('rect', {
            x: mx - 12,
            y: my - 10,
            width: 24,
            height: 20,
            rx: 6,
            fill: '#3b0764',
            stroke: '#d8b4fe',
            'stroke-width': 1.8
          })
        );
        edgeLayer.appendChild(
          el('text', { x: mx, y: my + 4, 'text-anchor': 'middle', fill: '#f3e8ff', 'font-size': 11, 'font-weight': 900 }, '簾')
        );
      } else if (isLocked) {
        edgeLayer.appendChild(
          el('rect', {
            x: mx - 13,
            y: my - 11,
            width: 26,
            height: 22,
            rx: 6,
            fill: lockedForMe ? '#881337' : '#064e3b',
            stroke: lockedForMe ? '#fb7185' : '#34d399',
            'stroke-width': 2
          })
        );
        edgeLayer.appendChild(
          el('text', { x: mx, y: my + 4.5, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 12 }, lockedForMe ? '🔒' : '🔓')
        );
      } else if (isDoor) {
        edgeLayer.appendChild(
          el('rect', {
            x: mx - 12,
            y: my - 10,
            width: 24,
            height: 20,
            rx: 6,
            fill: '#7c2d12',
            stroke: '#fdba74',
            'stroke-width': 1.8
          })
        );
        edgeLayer.appendChild(
          el('text', { x: mx, y: my + 4, 'text-anchor': 'middle', fill: '#ffedd5', 'font-size': 11, 'font-weight': 900 }, '門')
        );
      }
    }
    this.svg.appendChild(edgeLayer);

    // 4. Planned Student Path Preview
    if (plannedPath.length >= 2) {
      const pathLayer = el('g');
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
          'stroke-width': 7,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'stroke-dasharray': '10 6'
        })
      );
      this.svg.appendChild(pathLayer);
    }

    // 5. Enlarged Interactive Nodes (r = 18–22, ultra clear on mobile!)
    const nodeLayer = el('g');
    const plannedSet = new Set(plannedPath);
    const plannedEnd = plannedPath[plannedPath.length - 1];

    for (const node of NODES) {
      const isPrimaryReach = reachablePrimary[node.id] !== undefined && reachablePrimary[node.id] > 0;
      const isSecondaryReach = !isPrimaryReach && reachableSecondary[node.id] !== undefined && reachableSecondary[node.id] > 0;
      const isFakeTarget = fakeNoiseTargets.has(node.id);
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

      const g = el('g', { class: 'node-group' });

      // Animated target halo for student's CURRENT objective!
      if (isCurrentObjective) {
        g.appendChild(
          el('circle', {
            cx: node.x,
            cy: node.y,
            r: 30,
            fill: 'rgba(52, 211, 153, 0.22)',
            stroke: '#34d399',
            'stroke-width': 3.5,
            'stroke-dasharray': '7 4',
            class: 'node-reachable'
          })
        );
      }

      // Reachable / Fake Noise halo
      if (isFakeTarget) {
        g.appendChild(
          el('circle', {
            cx: node.x,
            cy: node.y,
            r: 28,
            fill: isSelectedFake ? 'rgba(250,204,21,0.42)' : 'rgba(250,204,21,0.18)',
            stroke: '#facc15',
            'stroke-width': isSelectedFake ? 3.5 : 2.2
          })
        );
      } else if (isPrimaryReach) {
        g.appendChild(
          el('circle', {
            cx: node.x,
            cy: node.y,
            r: 26,
            fill: 'rgba(56, 189, 248, 0.24)',
            stroke: '#38bdf8',
            'stroke-width': 2.8,
            class: 'node-reachable'
          })
        );
      } else if (isSecondaryReach) {
        g.appendChild(
          el('circle', {
            cx: node.x,
            cy: node.y,
            r: 26,
            fill: 'rgba(244, 63, 94, 0.2)',
            stroke: '#fb7185',
            'stroke-width': 2.5,
            'stroke-dasharray': '5 4'
          })
        );
      }

      // Node Circle
      const nodeR = node.role === 'wish' || node.role === 'dorm' || keyObj ? 20 : 17;
      let fill = 'rgba(15, 23, 42, 0.92)';
      let stroke = '#94a3b8';
      if (node.role === 'wish') {
        fill = 'rgba(49, 46, 129, 0.92)';
        stroke = '#a5b4fc';
      } else if (node.role === 'office') {
        fill = 'rgba(69, 26, 3, 0.92)';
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
          stroke: isCurrentObjective ? '#34d399' : stroke,
          'stroke-width': plannedEnd === node.id || isCurrentObjective ? 3.5 : 2.2
        })
      );

      // Node Center Symbol
      const stepIdx = plannedPath.lastIndexOf(node.id);
      if (stepIdx > 0) {
        g.appendChild(
          el('text', { x: node.x, y: node.y + 6, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 17, 'font-weight': 900 }, String(stepIdx))
        );
      } else if (keyObj) {
        const showCollected = isMyKey && selfStudent.hasKey;
        const dimOtherKey = selfStudent && !isMyKey;
        const kIcon = buildColoredKeyIcon(node.x, node.y, keyObj.color, keyObj.bg, showCollected);
        if (dimOtherKey) kIcon.setAttribute('opacity', '0.52');
        g.appendChild(kIcon);
      } else if (node.role === 'wish') {
        const w = WISHES.find((x) => x.id === node.wishId);
        const iconTxt = isMyWish && selfStudent.hasWish ? '✅' : w?.icon || '★';
        g.appendChild(
          el('text', { x: node.x, y: node.y + 6, 'text-anchor': 'middle', 'font-size': 18 }, iconTxt)
        );
      } else if (isMyDorm) {
        g.appendChild(el('text', { x: node.x, y: node.y + 6, 'text-anchor': 'middle', 'font-size': 17 }, '🏠'));
      } else if (node.role === 'cover') {
        g.appendChild(el('text', { x: node.x, y: node.y + 6, 'text-anchor': 'middle', 'font-size': 16 }, '🌿'));
      } else {
        g.appendChild(
          el('text', { x: node.x, y: node.y + 5, 'text-anchor': 'middle', fill: '#e2e8f0', 'font-size': 13, 'font-weight': 800 }, String(node.num))
        );
      }

      // High-contrast label pill under key/objective/dorm nodes
      const badgeLabel = isCurrentObjective
        ? !selfStudent.hasKey
          ? `★ ${keyObj?.name || '目標鑰匙'}`
          : !selfStudent.hasWish
            ? '★ 你的違禁品'
            : '★ 回寢室獲勝'
        : keyObj
          ? keyObj.name
          : node.label;

      const labelBgW = Math.max(44, badgeLabel.length * 10.5 + 10);
      g.appendChild(
        el('rect', {
          x: node.x - labelBgW / 2,
          y: node.y + nodeR + 3,
          width: labelBgW,
          height: 17,
          rx: 5,
          fill: isCurrentObjective ? '#065f46' : 'rgba(7, 12, 24, 0.85)',
          stroke: isCurrentObjective ? '#34d399' : keyObj ? keyObj.color : 'rgba(148,163,184,0.25)',
          'stroke-width': isCurrentObjective || keyObj ? 1.4 : 0.8
        })
      );
      g.appendChild(
        el(
          'text',
          {
            x: node.x,
            y: node.y + nodeR + 15,
            'text-anchor': 'middle',
            fill: isCurrentObjective ? '#ecfdf5' : '#f1f5f9',
            'font-size': 10.5,
            'font-weight': 800
          },
          badgeLabel
        )
      );

      g.addEventListener('click', (e) => {
        if (this._lastWasDrag) return;
        e.stopPropagation();
        this.onNodeClick?.(node.id);
      });

      nodeLayer.appendChild(g);
    }
    this.svg.appendChild(nodeLayer);

    // 6. Vanished & Noise Tokens (Large & Unmistakable)
    const tokenLayer = el('g');
    for (const v of state.vanishedTokens || []) {
      const from = NODE_BY_ID[v.nodeId];
      const to = NODE_BY_ID[v.nextNodeId];
      if (!from) continue;
      if (to) {
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const len = Math.hypot(dx, dy) || 1;
        const tx = from.x + (dx / len) * 44;
        const ty = from.y + (dy / len) * 44;
        tokenLayer.appendChild(
          el('line', {
            x1: from.x,
            y1: from.y,
            x2: tx,
            y2: ty,
            stroke: '#facc15',
            'stroke-width': 6,
            'stroke-linecap': 'round'
          })
        );
      }
      tokenLayer.appendChild(
        el('circle', {
          cx: from.x,
          cy: from.y,
          r: 23,
          fill: 'rgba(250, 204, 21, 0.25)',
          stroke: '#facc15',
          'stroke-width': 3,
          'stroke-dasharray': '5 3'
        })
      );
      tokenLayer.appendChild(
        el('text', { x: from.x, y: from.y - 28, 'text-anchor': 'middle', fill: '#fef08a', 'font-size': 13, 'font-weight': 900 }, `💨 ${v.studentName}消失`)
      );
    }

    for (const n of state.noiseTokens || []) {
      const nd = NODE_BY_ID[n.nodeId];
      if (!nd) continue;
      tokenLayer.appendChild(
        el('circle', {
          cx: nd.x,
          cy: nd.y,
          r: 26,
          fill: 'none',
          stroke: '#f43f5e',
          'stroke-width': 3.5,
          class: 'noise-ripple'
        })
      );
      tokenLayer.appendChild(
        el('circle', {
          cx: nd.x,
          cy: nd.y,
          r: 21,
          fill: 'rgba(244, 63, 94, 0.38)',
          stroke: '#fda4af',
          'stroke-width': 2.5
        })
      );
      tokenLayer.appendChild(
        el('text', { x: nd.x, y: nd.y + 6, 'text-anchor': 'middle', 'font-size': 18 }, '🔊')
      );
    }
    this.svg.appendChild(tokenLayer);

    // 7. Enlarged Character Portraits (Students + Guards with Facing Flashlight Beam!)
    const pieceLayer = el('g');

    // Students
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
        const offsetX = list.length > 1 ? (idx - (list.length - 1) / 2) * 26 : 0;
        const cx = nd.x + offsetX;
        const cy = nd.y - 6;
        const isSelf = s.id === state.selfId;
        const r = isSelf ? 22 : 19;

        if (s.visible || s.caught) {
          pieceLayer.appendChild(
            el('circle', {
              cx,
              cy,
              r: r + 6,
              fill: 'rgba(244, 63, 94, 0.25)',
              stroke: '#f43f5e',
              'stroke-width': 2.8
            })
          );
        }

        pieceLayer.appendChild(buildStudentAvatarGroup(cx, cy, r, s.color || '#38bdf8', s.avatarIndex || 0, s.caught));

        const tagText = `${s.name}${s.caught ? '🚨回房' : s.visible ? '❗' : isSelf ? '(你)' : ''}`;
        const tagW = Math.max(46, tagText.length * 10 + 12);
        pieceLayer.appendChild(
          el('rect', {
            x: cx - tagW / 2,
            y: cy - r - 21,
            width: tagW,
            height: 18,
            rx: 6,
            fill: s.caught || s.visible ? '#9f1239' : 'rgba(7,12,24,0.9)',
            stroke: isSelf ? '#ffffff' : s.color,
            'stroke-width': 1.4
          })
        );
        pieceLayer.appendChild(
          el('text', { x: cx, y: cy - r - 8, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 11, 'font-weight': 900 }, tagText)
        );
      });
    }

    // Guards (Portrait Image + Rotating Directional Flashlight Cone & Arrow!)
    const guardsByNode = new Map();
    for (const g of state.guards || []) {
      if (!guardsByNode.has(g.nodeId)) guardsByNode.set(g.nodeId, []);
      guardsByNode.get(g.nodeId).push(g);
    }

    for (const [nid, list] of guardsByNode.entries()) {
      const nd = NODE_BY_ID[nid];
      if (!nd) continue;
      list.forEach((g, idx) => {
        const offsetX = list.length > 1 ? (idx === 0 ? -20 : 20) : 0;
        const cx = nd.x + offsetX;
        const cy = nd.y - 4;
        const isActive = g.id === activeGuardId && state.phase === 'guard_turn';
        const r = 25;
        const angle = typeof g.facingAngle === 'number' ? g.facingAngle : 90;

        const guardGroup = el('g');

        // Rotating Directional Flashlight Cone + Crisp Facing Arrowhead
        const dirGroup = el('g', { transform: `translate(${cx}, ${cy}) rotate(${angle})` });
        dirGroup.appendChild(
          el('path', {
            d: 'M 0 0 L 72 -30 A 76 76 0 0 1 72 30 Z',
            fill: 'url(#flashlightGrad)',
            'pointer-events': 'none'
          })
        );
        dirGroup.appendChild(
          el('polygon', {
            points: `${r + 14},0 ${r + 2},-9 ${r + 2},9`,
            fill: g.color,
            stroke: '#ffffff',
            'stroke-width': 1.6
          })
        );
        guardGroup.appendChild(dirGroup);

        // Active Turn Highlight Ring
        if (isActive) {
          guardGroup.appendChild(
            el('circle', {
              cx,
              cy,
              r: r + 7,
              fill: 'rgba(251, 191, 36, 0.22)',
              stroke: '#fde047',
              'stroke-width': 3.2,
              class: 'node-reachable'
            })
          );
        }

        // Guard Circular Portrait
        guardGroup.appendChild(
          el('circle', {
            cx,
            cy,
            r: r + 2,
            fill: '#0f172a',
            stroke: isActive ? '#fde047' : g.color,
            'stroke-width': 3.5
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
            el('text', { x: cx, y: cy + 6, 'text-anchor': 'middle', fill: '#fff', 'font-size': 16, 'font-weight': 900 }, g.badge)
          );
        }

        // Guard Nameplate
        const gText = `${g.name}${g.ranThisTurn ? '🏃' : '👂'}`;
        const gW = Math.max(58, gText.length * 11 + 12);
        guardGroup.appendChild(
          el('rect', {
            x: cx - gW / 2,
            y: cy - r - 22,
            width: gW,
            height: 19,
            rx: 6,
            fill: 'rgba(69, 26, 3, 0.94)',
            stroke: g.color,
            'stroke-width': 1.6
          })
        );
        guardGroup.appendChild(
          el('text', { x: cx, y: cy - r - 9, 'text-anchor': 'middle', fill: '#fef08a', 'font-size': 11.5, 'font-weight': 900 }, gText)
        );

        pieceLayer.appendChild(guardGroup);
      });
    }

    this.svg.appendChild(pieceLayer);
  }
}
