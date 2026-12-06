import {
  EDGES,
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
  dorm: 'rgba(30, 41, 59, 0.85)',
  hall: 'rgba(15, 23, 42, 0.92)',
  wish: 'rgba(49, 46, 129, 0.42)',
  office: 'rgba(120, 53, 15, 0.45)',
  key_alcove: 'rgba(133, 77, 14, 0.34)',
  yard: 'rgba(6, 78, 59, 0.36)',
  cover: 'rgba(88, 28, 135, 0.48)'
};

const ZONE_STROKES = {
  dorm: 'rgba(148, 163, 184, 0.34)',
  hall: 'rgba(100, 116, 139, 0.28)',
  wish: 'rgba(129, 140, 248, 0.5)',
  office: 'rgba(245, 158, 11, 0.55)',
  key_alcove: 'rgba(250, 204, 21, 0.45)',
  yard: 'rgba(52, 211, 153, 0.42)',
  cover: 'rgba(192, 132, 252, 0.65)'
};

export class MapRenderer {
  constructor(containerEl, { onNodeClick, onDoorClick }) {
    this.container = containerEl;
    this.onNodeClick = onNodeClick;
    this.onDoorClick = onDoorClick;

    // Pan & Zoom state in SVG viewBox coordinates
    this.vb = { x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT };
    this.minW = 360;
    this.maxW = MAP_WIDTH * 1.15;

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

  resetZoom() {
    this.vb = { x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT };
    this._updateViewBox();
  }

  _clampViewBox() {
    const pad = 80;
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
        // Store whether this interaction was a drag so click handlers can ignore drags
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
      reachablePatrol = {},
      reachableSprint = {},
      toggleableDoorIds = new Set(),
      queuedToggleDoorId = null,
      fakeCoinTargets = new Set(),
      selectedFakeCoinNodeId = null,
      activeGuardId = null
    } = interaction || {};

    const selfStudent = state.students?.find((s) => s.id === state.selfId) || null;

    // 1. Background Grid & Building Shell
    const bgLayer = el('g');
    bgLayer.appendChild(
      el('rect', {
        x: 20,
        y: 18,
        width: MAP_WIDTH - 40,
        height: MAP_HEIGHT - 36,
        rx: 20,
        fill: '#0a1222',
        stroke: 'rgba(148,163,184,0.22)',
        'stroke-width': 2
      })
    );
    this.svg.appendChild(bgLayer);

    // 2. Zones (Rooms & Corridors) — render yard first, cover zones on top
    const zoneLayer = el('g');
    const orderedZones = Object.values(ZONES).sort((a, b) => (a.kind === 'cover' ? 1 : b.kind === 'cover' ? -1 : 0));
    for (const z of orderedZones) {
      const isLit = visibleZoneSet.has(z.id);
      const rect = el('rect', {
        x: z.rect.x,
        y: z.rect.y,
        width: z.rect.w,
        height: z.rect.h,
        rx: 10,
        fill: ZONE_FILLS[z.kind] || 'rgba(15,23,42,0.8)',
        stroke: ZONE_STROKES[z.kind] || 'rgba(148,163,184,0.3)',
        'stroke-width': 1.5,
        class: `zone-rect ${isLit ? 'zone-visible' : ''}`
      });
      zoneLayer.appendChild(rect);

      // Room title label
      const labelY = z.kind === 'cover' ? z.rect.y + 15 : z.rect.y + 16;
      zoneLayer.appendChild(
        el(
          'text',
          {
            x: z.rect.x + 8,
            y: labelY,
            fill: isLit ? '#fde68a' : 'rgba(148,163,184,0.72)',
            'font-size': z.kind === 'hall' ? 11 : 12,
            'font-weight': 700
          },
          z.name
        )
      );
    }
    this.svg.appendChild(zoneLayer);

    // 3. Edges (Corridor Paths, Doors, Curtains)
    const edgeLayer = el('g');
    const traversedDoorIds = new Set();
    for (let i = 0; i < plannedPath.length - 1; i++) {
      const a = plannedPath[i];
      const b = plannedPath[i + 1];
      const hit = EDGES.find((ed) => (ed.from === a && ed.to === b) || (ed.from === b && ed.to === a));
      if (hit && hit.type === 'door') traversedDoorIds.add(hit.id);
    }

    for (const edge of EDGES) {
      const a = NODE_BY_ID[edge.from];
      const b = NODE_BY_ID[edge.to];
      if (!a || !b) continue;

      const isDoor = edge.type === 'door';
      const isCurtain = edge.type === 'curtain';
      const baseOpen = isDoor ? (Boolean(state.doors?.[edge.id]) || traversedDoorIds.has(edge.id)) : true;
      const isQueuedToggle = queuedToggleDoorId === edge.id;
      const effectiveOpen = isQueuedToggle ? !baseOpen : baseOpen;

      const strokeColor = isDoor
        ? effectiveOpen
          ? 'rgba(52, 211, 153, 0.65)'
          : 'rgba(251, 146, 60, 0.72)'
        : isCurtain
          ? 'rgba(167, 139, 250, 0.6)'
          : 'rgba(100, 116, 139, 0.45)';

      edgeLayer.appendChild(
        el('line', {
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
          stroke: strokeColor,
          'stroke-width': isDoor ? 3.5 : isCurtain ? 3 : 2.5,
          'stroke-dasharray': isCurtain ? '6 4' : isDoor && !effectiveOpen ? 'none' : 'none'
        })
      );

      // Door / Curtain midpoint symbol
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;

      if (isCurtain) {
        edgeLayer.appendChild(
          el('circle', {
            cx: mx,
            cy: my,
            r: 8,
            fill: '#1e1b4b',
            stroke: '#a78bfa',
            'stroke-width': 1.5
          })
        );
        edgeLayer.appendChild(
          el(
            'text',
            {
              x: mx,
              y: my + 3.5,
              'text-anchor': 'middle',
              fill: '#ddd6fe',
              'font-size': 10,
              'font-weight': 800
            },
            '簾'
          )
        );
      } else if (isDoor) {
        const canToggle = toggleableDoorIds.has(edge.id);
        const doorG = el('g', { style: canToggle ? 'cursor:pointer' : '' });
        if (canToggle) {
          doorG.appendChild(
            el('circle', {
              cx: mx,
              cy: my,
              r: 15,
              fill: isQueuedToggle ? 'rgba(56,189,248,0.28)' : 'rgba(251,191,36,0.18)',
              stroke: isQueuedToggle ? '#38bdf8' : '#fbbf24',
              'stroke-width': 1.8,
              'stroke-dasharray': '3 2'
            })
          );
        }
        doorG.appendChild(
          el('rect', {
            x: mx - 10,
            y: my - 9,
            width: 20,
            height: 18,
            rx: 5,
            fill: effectiveOpen ? '#064e3b' : '#7c2d12',
            stroke: effectiveOpen ? '#34d399' : '#fb923c',
            'stroke-width': 1.6
          })
        );
        doorG.appendChild(
          el(
            'text',
            {
              x: mx,
              y: my + 3.5,
              'text-anchor': 'middle',
              fill: effectiveOpen ? '#a7f3d0' : '#fed7aa',
              'font-size': 10,
              'font-weight': 800
            },
            effectiveOpen ? '開' : '關'
          )
        );
        if (canToggle) {
          doorG.addEventListener('click', (e) => {
            if (this._lastWasDrag) return;
            e.stopPropagation();
            this.onDoorClick?.(edge.id);
          });
        }
        edgeLayer.appendChild(doorG);
      }
    }
    this.svg.appendChild(edgeLayer);

    // 4. Planned Path Preview Line (Student)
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
          'stroke-width': 5,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'stroke-dasharray': '8 5'
        })
      );
      this.svg.appendChild(pathLayer);
    }

    // 5. Vanished Direction Tokens
    const tokenLayer = el('g');
    for (const v of state.vanishedTokens || []) {
      const from = NODE_BY_ID[v.nodeId];
      const to = NODE_BY_ID[v.nextNodeId];
      if (!from) continue;
      if (to) {
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const len = Math.hypot(dx, dy) || 1;
        const tx = from.x + (dx / len) * 34;
        const ty = from.y + (dy / len) * 34;
        tokenLayer.appendChild(
          el('line', {
            x1: from.x,
            y1: from.y,
            x2: tx,
            y2: ty,
            stroke: '#fbbf24',
            'stroke-width': 4,
            'stroke-linecap': 'round'
          })
        );
      }
      tokenLayer.appendChild(
        el('circle', {
          cx: from.x,
          cy: from.y,
          r: 18,
          fill: 'rgba(251,191,36,0.2)',
          stroke: '#fbbf24',
          'stroke-width': 2,
          'stroke-dasharray': '4 3'
        })
      );
      tokenLayer.appendChild(
        el(
          'text',
          {
            x: from.x,
            y: from.y - 22,
            'text-anchor': 'middle',
            fill: '#fde68a',
            'font-size': 11,
            'font-weight': 800
          },
          `💨 ${v.studentName}消失`
        )
      );
    }

    // 6. Noise Ripple Tokens
    for (const n of state.noiseTokens || []) {
      const nd = NODE_BY_ID[n.nodeId];
      if (!nd) continue;
      tokenLayer.appendChild(
        el('circle', {
          cx: nd.x,
          cy: nd.y,
          r: 20,
          fill: 'none',
          stroke: '#f43f5e',
          'stroke-width': 3,
          class: 'noise-ripple'
        })
      );
      tokenLayer.appendChild(
        el('circle', {
          cx: nd.x,
          cy: nd.y,
          r: 16,
          fill: 'rgba(244, 63, 94, 0.28)',
          stroke: '#fb7185',
          'stroke-width': 2
        })
      );
      tokenLayer.appendChild(
        el(
          'text',
          {
            x: nd.x,
            y: nd.y + 29,
            'text-anchor': 'middle',
            fill: '#fda4af',
            'font-size': 11,
            'font-weight': 800
          },
          `🔊 ${n.intensity}`
        )
      );
    }
    this.svg.appendChild(tokenLayer);

    // 7. Interactive Nodes
    const nodeLayer = el('g');
    const plannedSet = new Set(plannedPath);
    const plannedEnd = plannedPath[plannedPath.length - 1];

    for (const node of NODES) {
      const isPatrolReach = reachablePatrol[node.id] !== undefined && reachablePatrol[node.id] > 0;
      const isSprintReach = !isPatrolReach && reachableSprint[node.id] !== undefined && reachableSprint[node.id] > 0;
      const isFakeCoinTarget = fakeCoinTargets.has(node.id);
      const isSelectedFakeCoin = selectedFakeCoinNodeId === node.id;

      const isMyKey = selfStudent && selfStudent.keyNodeId === node.id;
      const isMyWish = selfStudent && selfStudent.wishNodeId === node.id;
      const isMyDorm = selfStudent && selfStudent.dormNodeId === node.id;

      const g = el('g', { class: 'node-group' });

      // Highlight halo for reachable / mission / fake coin
      if (isFakeCoinTarget) {
        g.appendChild(
          el('circle', {
            cx: node.x,
            cy: node.y,
            r: 22,
            fill: isSelectedFakeCoin ? 'rgba(250,204,21,0.35)' : 'rgba(250,204,21,0.14)',
            stroke: '#facc15',
            'stroke-width': isSelectedFakeCoin ? 3 : 1.6,
            'stroke-dasharray': isSelectedFakeCoin ? 'none' : '4 3'
          })
        );
      } else if (isPatrolReach) {
        g.appendChild(
          el('circle', {
            cx: node.x,
            cy: node.y,
            r: 20,
            fill: 'rgba(56, 189, 248, 0.16)',
            stroke: '#38bdf8',
            'stroke-width': 2,
            class: 'node-reachable'
          })
        );
      } else if (isSprintReach) {
        g.appendChild(
          el('circle', {
            cx: node.x,
            cy: node.y,
            r: 20,
            fill: 'rgba(244, 63, 94, 0.13)',
            stroke: '#fb7185',
            'stroke-width': 1.8,
            'stroke-dasharray': '4 3'
          })
        );
      }

      // Base node circle
      let baseFill = '#1e293b';
      let baseStroke = '#64748b';
      if (node.role === 'key') {
        baseFill = '#422006';
        baseStroke = '#eab308';
      } else if (node.role === 'wish') {
        baseFill = '#312e81';
        baseStroke = '#818cf8';
      } else if (node.role === 'office') {
        baseFill = '#451a03';
        baseStroke = '#f59e0b';
      } else if (plannedEnd === node.id) {
        baseFill = '#0284c7';
        baseStroke = '#7dd3fc';
      } else if (plannedSet.has(node.id)) {
        baseFill = '#0369a1';
        baseStroke = '#38bdf8';
      }

      g.appendChild(
        el('circle', {
          cx: node.x,
          cy: node.y,
          r: 13,
          fill: baseFill,
          stroke: baseStroke,
          'stroke-width': plannedEnd === node.id ? 3 : 2
        })
      );

      // Node Icon / Step Number
      const stepIdx = plannedPath.lastIndexOf(node.id);
      let centerText = '';
      if (stepIdx > 0) {
        centerText = String(stepIdx);
      } else if (isMyKey) {
        centerText = selfStudent.hasKey ? '✓' : '🔑';
      } else if (isMyWish) {
        const w = WISHES.find((x) => x.id === selfStudent.wishId);
        centerText = selfStudent.hasWish ? '✓' : w?.icon || '★';
      } else if (isMyDorm) {
        centerText = '🏠';
      } else if (node.role === 'key') {
        centerText = '🔑';
      } else if (node.role === 'wish') {
        const w = WISHES.find((x) => x.id === node.wishId);
        centerText = w?.icon || '★';
      } else if (node.role === 'cover') {
        centerText = '🌿';
      }

      if (centerText) {
        g.appendChild(
          el(
            'text',
            {
              x: node.x,
              y: node.y + 4.5,
              'text-anchor': 'middle',
              fill: '#f8fafc',
              'font-size': stepIdx > 0 ? 12 : 12,
              'font-weight': 800
            },
            centerText
          )
        );
      }

      // Personal Mission Ring (Golden/Pink/Emerald indicator for self student)
      if (selfStudent) {
        const isCurrentTarget =
          (!selfStudent.hasKey && isMyKey) ||
          (selfStudent.hasKey && !selfStudent.hasWish && isMyWish) ||
          (selfStudent.hasKey && selfStudent.hasWish && isMyDorm);
        if (isCurrentTarget) {
          g.appendChild(
            el('circle', {
              cx: node.x,
              cy: node.y,
              r: 18,
              fill: 'none',
              stroke: '#34d399',
              'stroke-width': 2.5,
              'stroke-dasharray': '5 3'
            })
          );
        }
      }

      // Small Node Caption
      g.appendChild(
        el(
          'text',
          {
            x: node.x,
            y: node.y + 24,
            'text-anchor': 'middle',
            fill: 'rgba(203, 213, 225, 0.82)',
            'font-size': 10,
            'font-weight': 600
          },
          node.label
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

    // 8. Pieces (Students & Guards)
    const pieceLayer = el('g');

    // Students (only those whose nodeId is visible to viewer!)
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
        const offsetX = list.length > 1 ? (idx - (list.length - 1) / 2) * 16 : 0;
        const cx = nd.x + offsetX;
        const cy = nd.y - 4;
        const isSelf = s.id === state.selfId;

        if (s.visible) {
          pieceLayer.appendChild(
            el('circle', {
              cx,
              cy,
              r: 17,
              fill: 'rgba(244, 63, 94, 0.28)',
              stroke: '#f43f5e',
              'stroke-width': 2.2
            })
          );
        }
        pieceLayer.appendChild(
          el('circle', {
            cx,
            cy,
            r: isSelf ? 12 : 10,
            fill: s.color || '#38bdf8',
            stroke: isSelf ? '#ffffff' : '#0f172a',
            'stroke-width': isSelf ? 2.5 : 1.8
          })
        );
        pieceLayer.appendChild(
          el(
            'text',
            {
              x: cx,
              y: cy + 3.5,
              'text-anchor': 'middle',
              fill: '#070c18',
              'font-size': 10,
              'font-weight': 900
            },
            s.name.slice(0, 1)
          )
        );
        pieceLayer.appendChild(
          el(
            'text',
            {
              x: cx,
              y: cy - 15,
              'text-anchor': 'middle',
              fill: s.visible ? '#fda4af' : '#e2e8f0',
              'font-size': 10.5,
              'font-weight': 800
            },
            `${s.name}${s.visible ? '❗' : isSelf ? '(你)' : ''}`
          )
        );
      });
    }

    // Guards
    const guardsByNode = new Map();
    for (const g of state.guards || []) {
      if (!guardsByNode.has(g.nodeId)) guardsByNode.set(g.nodeId, []);
      guardsByNode.get(g.nodeId).push(g);
    }

    for (const [nid, list] of guardsByNode.entries()) {
      const nd = NODE_BY_ID[nid];
      if (!nd) continue;
      list.forEach((g, idx) => {
        const offsetX = list.length > 1 ? (idx === 0 ? -12 : 12) : 0;
        const cx = nd.x + offsetX;
        const cy = nd.y - 2;
        const isActive = g.id === activeGuardId && state.phase === 'guard_turn';

        if (isActive) {
          pieceLayer.appendChild(
            el('circle', {
              cx,
              cy,
              r: 19,
              fill: 'rgba(245,158,11,0.22)',
              stroke: '#fbbf24',
              'stroke-width': 2.4
            })
          );
        }
        pieceLayer.appendChild(
          el('rect', {
            x: cx - 12,
            y: cy - 12,
            width: 24,
            height: 24,
            rx: 7,
            fill: g.color,
            stroke: '#ffffff',
            'stroke-width': isActive ? 2.5 : 1.8
          })
        );
        pieceLayer.appendChild(
          el(
            'text',
            {
              x: cx,
              y: cy + 4.5,
              'text-anchor': 'middle',
              fill: '#0b1120',
              'font-size': 12,
              'font-weight': 900
            },
            g.badge
          )
        );
        pieceLayer.appendChild(
          el(
            'text',
            {
              x: cx,
              y: cy - 16,
              'text-anchor': 'middle',
              fill: '#fde68a',
              'font-size': 10.5,
              'font-weight': 800
            },
            `${g.name}${g.listening ? '👂' : '🏃'}`
          )
        );
      });
    }

    this.svg.appendChild(pieceLayer);
  }
}
