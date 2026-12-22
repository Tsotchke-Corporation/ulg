// Dedicated Expandable Full Universal Law Graph Window for ULG Workshop
// (`src/demos/workshopLawGraphModal.js`).
//
// Displays ALL 19 ULG physical law families simultaneously across 5 architectural
// tiers (Foundations/SS/PeerCompute -> Continuum/Fluids/Chem -> EM/MHD/Nuclear/ICF
// -> Astrophysics/Cosmology -> Optics/Eshkol Closures) with live active, dynamic-wake,
// armed, scene, and dormant diagnostics, interactive entity scoping, status filtering,
// governing equations, operator IDs, and coupled-law navigation.
//
// Strict DOM createElement / createElementNS / textContent only (zero innerHTML).
// Theme-aware (Dark Section 9 + Paper Light) and mobile 390x844 clean.

export const WORKSHOP_LAW_GRAPH_MODAL_SCHEMA = 'ulg.workshop.full-law-graph-modal.v1';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, text = null) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'className') node.className = v;
    else if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  if (text !== null && text !== undefined) node.textContent = String(text);
  return node;
}

function svgEl(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  if (text !== null && text !== undefined) node.textContent = String(text);
  return node;
}

export function createWorkshopLawGraphModal({
  getFullLawGraph,
  getAssemblyParts,
  onOpenChange = null,
  signal = null
}) {
  let open = false;
  let selectedNodeId = 'em-mhd';
  let scopePartIdx = -1; // -1 = whole assembly, >= 0 = specific part index
  let statusFilter = 'all'; // 'all' | 'active' | 'scene' | 'dormant'
  let lastGraph = null;
  let lastRenderMs = 0;

  const backdrop = el('div', {
    id: 'ws-law-modal-backdrop',
    className: 'ws-law-modal-backdrop hidden',
    'aria-hidden': 'true'
  });

  const modal = el('div', {
    id: 'ws-law-modal',
    className: 'ws-law-modal hidden',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'ws-law-modal-title'
  });

  // Top Header Bar
  const head = el('div', { className: 'ws-law-modal-head' });
  const titleWrap = el('div', { className: 'ws-law-modal-title-wrap' });
  const titleEl = el('h2', { id: 'ws-law-modal-title', className: 'ws-law-modal-title' }, 'ULG UNIVERSAL LAW GRAPH — ALL 19 LAW FAMILIES');
  const subtitleEl = el('div', { id: 'ws-law-modal-sub', className: 'ws-law-modal-sub' }, 'Whole Assembly · 0/19 Active');
  titleWrap.append(titleEl, subtitleEl);

  const controls = el('div', { className: 'ws-law-modal-controls' });

  const scopeWrap = el('label', { className: 'ws-law-scope-wrap' });
  scopeWrap.appendChild(el('span', { className: 'ws-law-ctrl-lbl' }, 'Scope'));
  const selScope = el('select', { id: 'ws-law-scope-sel', 'aria-label': 'Law Graph Entity Scope' });
  scopeWrap.appendChild(selScope);

  const filterGroup = el('div', { className: 'ws-law-filter-group', role: 'group', 'aria-label': 'Filter Law Families' });
  const filterDefs = [
    { id: 'all', label: 'All 19' },
    { id: 'active', label: 'Active' },
    { id: 'scene', label: 'Scene' },
    { id: 'dormant', label: 'Dormant' }
  ];
  const filterBtns = new Map();
  for (const fd of filterDefs) {
    const b = el('button', {
      type: 'button',
      className: `btn ws-law-filter-btn${fd.id === 'all' ? ' active' : ''}`,
      'data-law-filter': fd.id,
      'aria-pressed': fd.id === 'all' ? 'true' : 'false'
    }, fd.label);
    b.addEventListener('click', () => {
      statusFilter = fd.id;
      for (const [k, btn] of filterBtns.entries()) {
        const on = k === statusFilter;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      refresh({ force: true });
    }, signal ? { signal } : undefined);
    filterBtns.set(fd.id, b);
    filterGroup.appendChild(b);
  }

  const closeBtn = el('button', {
    id: 'ws-law-modal-close',
    className: 'btn danger',
    type: 'button',
    'aria-label': 'Close Universal Law Graph Window'
  }, '✕ Close');
  controls.append(scopeWrap, filterGroup, closeBtn);
  head.append(titleWrap, controls);

  // Legend Strip
  const legendBar = el('div', { className: 'ws-law-modal-legend' });
  const addLegend = (dotCls, txt) => {
    const item = el('span', { className: 'ws-law-legend-item' });
    item.append(el('i', { className: `lg-dot ${dotCls}` }), document.createTextNode(txt));
    legendBar.appendChild(item);
  };
  addLegend('active', 'Active (Executing on GPU)');
  addLegend('wake', 'Dynamic Wake (Runtime Triggered)');
  addLegend('scene', 'Scene Active (Coupled Elsewhere)');
  addLegend('armed', 'Armed (0 Passes Until Trigger)');
  addLegend('dormant', 'Dormant (0 GPU Passes)');
  const scaleRegimeChip = el('span', { id: 'ws-law-scale-note', className: 'ws-law-scale-note' }, '');
  legendBar.appendChild(scaleRegimeChip);

  // Split Body: Left Interactive Wide SVG Canvas + Right Law Detail Inspector
  const body = el('div', { className: 'ws-law-modal-body' });

  const canvasPane = el('div', { className: 'ws-law-canvas-pane' });
  const svg = svgEl('svg', {
    id: 'ws-full-law-graph-svg',
    class: 'ws-full-law-graph-svg',
    viewBox: '0 0 1160 620',
    role: 'img',
    'aria-label': 'Full 19-Family ULG Universal Law Graph DAG'
  });
  canvasPane.appendChild(svg);

  const detailPane = el('aside', { className: 'ws-law-detail-pane', 'aria-label': 'Selected Law Family Details' });
  body.append(canvasPane, detailPane);

  modal.append(head, legendBar, body);
  document.body.append(backdrop, modal);

  let lastPartsSig = '';
  function syncScopeOptions() {
    const parts = typeof getAssemblyParts === 'function' ? (getAssemblyParts() || []) : [];
    const sig = parts.map((p, idx) => `${idx}:${p?.id || ''}:${p?.name || ''}:${p?.material || ''}`).join('|');
    if (sig === lastPartsSig && selScope.options.length > 0) {
      selScope.value = String(scopePartIdx);
      return;
    }
    lastPartsSig = sig;
    if (scopePartIdx >= parts.length) scopePartIdx = -1;
    selScope.replaceChildren();
    selScope.appendChild(el('option', { value: '-1' }, `Whole Assembly (${parts.length} parts)`));
    parts.forEach((p, idx) => {
      const matTag = p.isotope || p.material || '';
      selScope.appendChild(el('option', { value: String(idx) }, `#${idx + 1} ${p.name || p.shape} (${matTag})`));
    });
    selScope.value = String(scopePartIdx);
  }

  selScope.addEventListener('change', () => {
    const parsed = Math.trunc(Number(selScope.value));
    scopePartIdx = Number.isInteger(parsed) && parsed >= 0 ? parsed : -1;
    refresh({ force: true });
  }, signal ? { signal } : undefined);

  function renderDetail(graph) {
    detailPane.replaceChildren();
    if (!graph?.nodes?.length) return;
    let node = graph.nodes.find((n) => n.id === selectedNodeId) || null;
    if (!node) {
      node = graph.nodes.find((n) => n.dynamicWake)
        || graph.nodes.find((n) => n.activeForEntity && n.tier >= 1)
        || graph.nodes[0];
      selectedNodeId = node.id;
    }

    const hdr = el('div', { className: 'ws-law-detail-hdr' });
    hdr.appendChild(el('div', { className: 'ws-law-detail-title' }, node.label));
    const pillRow = el('div', { className: 'ws-law-detail-pills' });
    const pillLabel = node.status === 'active'
      ? 'ACTIVE'
      : (node.status === 'scene' ? 'SCENE' : (node.armed ? 'ARMED' : 'DORMANT'));
    const pillCls = node.armed ? 'armed' : node.status;
    pillRow.appendChild(el('span', { className: `law-status-pill ${pillCls}` }, pillLabel));
    if (node.dynamicWake) {
      pillRow.appendChild(el('span', { className: 'law-status-pill wake' }, '⚡ DYNAMIC WAKE'));
    }
    hdr.appendChild(pillRow);
    detailPane.appendChild(hdr);

    detailPane.appendChild(el('div', { className: 'ws-law-detail-tier' }, node.tierLabel || `Tier ${node.tier}`));
    if (node.operatorId) {
      const opRow = el('div', { className: 'ws-law-op-row' });
      opRow.append(el('span', { className: 'tel-k' }, 'Canonical GPU Operator'), el('code', { className: 'ws-law-code' }, node.operatorId));
      detailPane.appendChild(opRow);
    }
    if (node.equation) {
      const eqBox = el('div', { className: 'ws-law-eq-box' });
      eqBox.append(el('span', { className: 'tel-k' }, 'Governing Physical Law'), el('div', { className: 'ws-law-eq' }, node.equation));
      detailPane.appendChild(eqBox);
    }

    detailPane.appendChild(el('div', { className: 'ws-law-detail-reason' }, node.reason || ''));

    if (Array.isArray(node.metrics) && node.metrics.length > 0) {
      const mg = el('div', { className: 'law-metrics-grid' });
      for (const m of node.metrics) {
        const cell = el('div', { className: 'law-metric-cell' });
        cell.append(el('span', { className: 'tel-k' }, m.k), el('span', { className: 'tel-v', style: 'font-size:10.5px;' }, m.v));
        mg.appendChild(cell);
      }
      detailPane.appendChild(mg);
    }

    // Upstream & Downstream coupled law links
    const byId = new Map(graph.nodes.map((n) => [n.id, n]));
    const upstream = (graph.edges || []).filter((e) => e.to === node.id).map((e) => byId.get(e.from)).filter(Boolean);
    const downstream = (graph.edges || []).filter((e) => e.from === node.id).map((e) => byId.get(e.to)).filter(Boolean);

    const addLinkSection = (heading, list) => {
      if (list.length === 0) return;
      const sec = el('div', { className: 'ws-law-links-sec' });
      sec.appendChild(el('div', { className: 'tel-k' }, heading));
      const wrap = el('div', { className: 'ws-law-links-wrap' });
      for (const target of list) {
        const btn = el('button', {
          type: 'button',
          className: `btn ws-law-link-chip ${target.status}`
        }, target.shortLabel || target.label);
        btn.addEventListener('click', () => {
          selectedNodeId = target.id;
          refresh({ force: true });
        });
        wrap.appendChild(btn);
      }
      sec.appendChild(wrap);
      detailPane.appendChild(sec);
    };
    addLinkSection('Upstream Physical Drivers', upstream);
    addLinkSection('Downstream Coupled Laws', downstream);
  }

  function matchesFilter(node) {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'active') return node.status === 'active';
    if (statusFilter === 'scene') return node.status === 'active' || node.status === 'scene';
    if (statusFilter === 'dormant') return node.status === 'dormant';
    return true;
  }

  function renderSvg(graph) {
    svg.replaceChildren();
    const byId = new Map(graph.nodes.map((n) => [n.id, n]));
    const NODE_W = 198;
    const NODE_H = 62;

    // SVG Arrowhead markers
    const defs = svgEl('defs');
    const addMarker = (id, cls) => {
      const m = svgEl('marker', {
        id,
        viewBox: '0 0 10 10',
        refX: '8.5',
        refY: '5',
        markerWidth: '6',
        markerHeight: '6',
        orient: 'auto-start-reverse'
      });
      m.appendChild(svgEl('path', { d: 'M 0 1 L 10 5 L 0 9 z', class: cls }));
      defs.appendChild(m);
    };
    addMarker('ws-lg-arr-active', 'ws-lg-arr active');
    addMarker('ws-lg-arr-scene', 'ws-lg-arr scene');
    addMarker('ws-lg-arr-dormant', 'ws-lg-arr dormant');
    svg.appendChild(defs);

    // Tier background bands & labels
    const tierLayer = svgEl('g', { class: 'ws-lg-tiers' });
    const tiers = Array.isArray(graph.tiers) ? graph.tiers : [];
    for (const t of tiers) {
      const bandY = t.y - 48;
      const bandH = t.tier === 4 ? 92 : 108;
      tierLayer.appendChild(svgEl('rect', {
        class: `ws-lg-tier-band tier-${t.tier}`,
        x: '10',
        y: String(bandY),
        width: '1140',
        height: String(bandH),
        rx: '8'
      }));
      tierLayer.appendChild(svgEl('text', {
        class: 'ws-lg-tier-lbl',
        x: '20',
        y: String(bandY + 14)
      }, t.label));
    }
    svg.appendChild(tierLayer);

    // Directed Coupling Edges
    const edgeLayer = svgEl('g', { class: 'ws-lg-edges' });
    for (const edge of graph.edges || []) {
      const src = byId.get(edge.from);
      const dst = byId.get(edge.to);
      if (!src || !dst) continue;
      const isRelToSel = edge.from === selectedNodeId || edge.to === selectedNodeId;
      const sameRow = Math.abs(src.y - dst.y) < 1;
      let d = '';
      if (sameRow) {
        const dir = dst.x >= src.x ? 1 : -1;
        const x1 = src.x + dir * (NODE_W * 0.5);
        const x2 = dst.x - dir * (NODE_W * 0.5);
        const arcY = src.y - 14;
        d = `M ${x1} ${src.y} Q ${(x1 + x2) * 0.5} ${arcY}, ${x2} ${dst.y}`;
      } else {
        const down = dst.y > src.y;
        const sx = src.x;
        const sy = src.y + (down ? NODE_H * 0.5 : -NODE_H * 0.5);
        const tx = dst.x;
        const ty = dst.y + (down ? -NODE_H * 0.5 : NODE_H * 0.5);
        const cy = sy + (ty - sy) * 0.5;
        d = `M ${sx} ${sy} C ${sx} ${cy}, ${tx} ${cy}, ${tx} ${ty}`;
      }
      const cls = `ws-lg-edge${edge.active ? ' active' : (edge.sceneActive ? ' scene' : '')}${isRelToSel ? ' focused' : ''}`;
      const markerUrl = edge.active ? 'url(#ws-lg-arr-active)' : (edge.sceneActive ? 'url(#ws-lg-arr-scene)' : 'url(#ws-lg-arr-dormant)');
      edgeLayer.appendChild(svgEl('path', { class: cls, d, 'marker-end': markerUrl }));
    }
    svg.appendChild(edgeLayer);

    // All 19 Law Family Nodes
    const nodeLayer = svgEl('g', { class: 'ws-lg-nodes' });
    for (const n of graph.nodes) {
      const dimmed = !matchesFilter(n);
      const cls = [
        'ws-lg-node',
        n.status,
        n.armed ? 'armed' : '',
        n.dynamicWake ? 'wake' : '',
        n.id === selectedNodeId ? 'selected' : '',
        dimmed ? 'dimmed' : ''
      ].filter(Boolean).join(' ');

      const g = svgEl('g', {
        class: cls,
        'data-full-law-node-id': n.id,
        'data-law-status': n.status,
        'data-law-wake': n.dynamicWake ? '1' : '0',
        tabindex: '0',
        role: 'button',
        'aria-label': `${n.label}: ${n.status}${n.dynamicWake ? ' (dynamic wake)' : ''}`
      });

      g.appendChild(svgEl('rect', {
        class: 'ws-lg-node-box',
        x: n.x - NODE_W * 0.5,
        y: n.y - NODE_H * 0.5,
        width: NODE_W,
        height: NODE_H,
        rx: '8'
      }));

      // Status corner dot / badge
      const dotCls = n.dynamicWake ? 'wake' : (n.armed ? 'armed' : n.status);
      g.appendChild(svgEl('circle', {
        class: `ws-lg-node-dot ${dotCls}`,
        cx: n.x - NODE_W * 0.5 + 12,
        cy: n.y - NODE_H * 0.5 + 14,
        r: '4'
      }));

      if (n.dynamicWake) {
        g.appendChild(svgEl('rect', {
          class: 'ws-lg-wake-pill',
          x: n.x + NODE_W * 0.5 - 48,
          y: n.y - NODE_H * 0.5 + 5,
          width: '42',
          height: '14',
          rx: '4'
        }));
        g.appendChild(svgEl('text', {
          class: 'ws-lg-wake-txt',
          x: n.x + NODE_W * 0.5 - 27,
          y: n.y - NODE_H * 0.5 + 15
        }, 'WAKE'));
      } else if (n.armed) {
        g.appendChild(svgEl('text', {
          class: 'ws-lg-armed-txt',
          x: n.x + NODE_W * 0.5 - 8,
          y: n.y - NODE_H * 0.5 + 15
        }, 'ARMED'));
      }

      g.appendChild(svgEl('text', {
        class: 'ws-lg-node-title',
        x: n.x - NODE_W * 0.5 + 22,
        y: n.y - NODE_H * 0.5 + 18
      }, String(n.shortLabel || n.label).slice(0, 18)));

      g.appendChild(svgEl('text', {
        class: 'ws-lg-node-sub',
        x: n.x - NODE_W * 0.5 + 10,
        y: n.y + 4
      }, String(n.summary || 'Dormant').slice(0, 26)));

      g.appendChild(svgEl('text', {
        class: 'ws-lg-node-op',
        x: n.x - NODE_W * 0.5 + 10,
        y: n.y + 20
      }, String(n.operatorId || '').slice(0, 28)));

      g.addEventListener('click', () => {
        selectedNodeId = n.id;
        refresh({ force: true });
      });
      g.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          selectedNodeId = n.id;
          refresh({ force: true });
        }
      });
      nodeLayer.appendChild(g);
    }
    svg.appendChild(nodeLayer);
  }

  function refresh({ force = false, tel = null } = {}) {
    if (!open && !force) return lastGraph;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!force && (now - lastRenderMs) < 180) return lastGraph;
    lastRenderMs = now;
    syncScopeOptions();
    const graph = typeof getFullLawGraph === 'function' ? getFullLawGraph(scopePartIdx, tel) : null;
    if (!graph) return null;
    lastGraph = graph;
    const wakeNote = graph.dynamicWakeCount > 0 ? ` · ⚡ ${graph.dynamicWakeCount} Dynamic Wake` : '';
    subtitleEl.textContent = `${graph.entityLabel || 'Whole Assembly'} · ${graph.activeCount}/${graph.totalCount} Active (${graph.sceneActiveCount} Scene)${wakeNote}`;
    scaleRegimeChip.textContent = graph.scaleRegimeNote || '';
    const activeCnt = graph.nodes.filter((n) => n.status === 'active').length;
    const sceneCnt = graph.nodes.filter((n) => n.status === 'active' || n.status === 'scene').length;
    const dormCnt = graph.nodes.filter((n) => n.status === 'dormant').length;
    if (filterBtns.has('all')) filterBtns.get('all').textContent = `All (${graph.totalCount})`;
    if (filterBtns.has('active')) filterBtns.get('active').textContent = `Active (${activeCnt})`;
    if (filterBtns.has('scene')) filterBtns.get('scene').textContent = `Scene (${sceneCnt})`;
    if (filterBtns.has('dormant')) filterBtns.get('dormant').textContent = `Dormant (${dormCnt})`;
    renderSvg(graph);
    renderDetail(graph);
    return graph;
  }

  function setOpen(nextOpen, { focusNodeId = null, partIdx = undefined } = {}) {
    open = Boolean(nextOpen);
    if (partIdx !== undefined) {
      scopePartIdx = Number.isInteger(partIdx) && partIdx >= 0 ? partIdx : -1;
    }
    if (focusNodeId) selectedNodeId = String(focusNodeId);
    modal.classList.toggle('hidden', !open);
    backdrop.classList.toggle('hidden', !open);
    backdrop.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) {
      refresh({ force: true });
      closeBtn.focus?.({ preventScroll: true });
    }
    if (typeof onOpenChange === 'function') onOpenChange(open);
    return open;
  }

  closeBtn.addEventListener('click', () => setOpen(false), signal ? { signal } : undefined);
  backdrop.addEventListener('click', () => setOpen(false), signal ? { signal } : undefined);
  window.addEventListener('keydown', (ev) => {
    if (open && ev.key === 'Escape') {
      ev.preventDefault();
      setOpen(false);
    }
  }, signal ? { signal } : undefined);

  return Object.freeze({
    schema: WORKSHOP_LAW_GRAPH_MODAL_SCHEMA,
    isOpen: () => open,
    open: (opts = {}) => setOpen(true, opts),
    close: () => setOpen(false),
    toggle: (opts = {}) => setOpen(!open, opts),
    selectNode: (nodeId) => { selectedNodeId = String(nodeId); if (open) refresh({ force: true }); },
    setScopePartIdx: (idx) => { scopePartIdx = Number.isInteger(idx) && idx >= 0 ? idx : -1; if (open) refresh({ force: true }); },
    refresh,
    getLastGraph: () => lastGraph,
    dispose() {
      open = false;
      try { modal.remove(); } catch {}
      try { backdrop.remove(); } catch {}
    }
  });
}
