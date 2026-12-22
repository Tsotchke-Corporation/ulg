// PeerCompute Multiplayer Workbench & Compute Resource Pool UI Modal
// (`src/demos/workshopMultiplayerUi.js`).
//
// Strict DOM createElement + textContent only (zero innerHTML).
// Allows peers to:
//   1. Join/leave a PeerCompute room (instant same-origin BroadcastChannel + WebRTC P2P + optional WS relay)
//      and copy an invite link (`?room=...&relay=...`).
//   2. Choose collaboration mode:
//      - Shared Main Workbench (`bench:shared-main`) for real-time collaborative editing & synced GPU sim.
//      - Personal Workbench Zone (`bench:peer-<id>`) in the shared 3D space (with optional Solo Lock or
//        Allow Others to Edit toggle, live 3D neighbor wireframes, warp camera to peer, copy peer bench).
//   3. Pool GPU/CPU compute resources across connected peers (`ComputeManager` + `ReservationLedger` +
//      `SpatialTileLeaseBroker`): toggle sharing local GPU/CPU, delegate simulation ownership to the
//      strongest peer, launch pooled Eshkol closure distillation sweeps, and monitor live pool metrics
//      (Workers, Cores, Active Leases, Remote/Local Jobs, Failovers, RTT).
//
// Theme-aware (Dark Section 9 + Paper Light) and mobile 390x844 clean.

import { WORKSHOP_SHARED_BENCH_ID } from '../runtime/unified/workshopPeerComputeMultiplayer.js';

export const WORKSHOP_MULTIPLAYER_UI_SCHEMA = 'ulg.workshop.multiplayer-ui.v1';

const COLOR_SWATCHES = Object.freeze([
  Object.freeze({ name: 'Emerald', hex: '#38f0b2', rgb: [0.22, 0.94, 0.70] }),
  Object.freeze({ name: 'Cyan', hex: '#3dccfa', rgb: [0.24, 0.80, 0.98] }),
  Object.freeze({ name: 'Amber', hex: '#fab82e', rgb: [0.98, 0.72, 0.18] }),
  Object.freeze({ name: 'Rose', hex: '#fa6194', rgb: [0.98, 0.38, 0.58] }),
  Object.freeze({ name: 'Violet', hex: '#bd85fa', rgb: [0.74, 0.52, 0.98] }),
  Object.freeze({ name: 'Lime', hex: '#70f55c', rgb: [0.44, 0.96, 0.36] })
]);

function el(tag, attrs = {}, text = null) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'className') node.className = v;
    else if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  if (text !== null && text !== undefined) node.textContent = String(text);
  return node;
}

function rgbToHex(rgb) {
  if (!Array.isArray(rgb) || rgb.length < 3) return '#38f0b2';
  const to2 = (v) => Math.max(0, Math.min(255, Math.round(Number(v) * 255))).toString(16).padStart(2, '0');
  return `#${to2(rgb[0])}${to2(rgb[1])}${to2(rgb[2])}`;
}

export function createWorkshopMultiplayerUi({
  mp,
  getCurrentAssembly,
  onJoinRoom,
  onLeaveRoom,
  onSwitchSharedBench,
  onClaimPersonalBench,
  onSwitchToBench,
  onCopyBenchToLocal,
  onWarpToOrigin,
  onTogglePersonalCollab,
  onToggleComputePool,
  onDelegateStrongestPeer,
  onDistillEshkolPooled,
  onCopyInviteUrl,
  onOpenChange = null,
  signal = null
}) {
  let open = false;
  const sigOpt = signal ? { signal } : undefined;

  const backdrop = el('div', {
    id: 'ws-mp-modal-backdrop',
    className: 'ws-mp-modal-backdrop hidden',
    'aria-hidden': 'true'
  });

  const modal = el('div', {
    id: 'ws-mp-modal',
    className: 'ws-mp-modal hidden',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'ws-mp-modal-title'
  });

  // Header
  const head = el('div', { className: 'ws-mp-modal-head' });
  const titleWrap = el('div', { className: 'ws-mp-title-wrap' });
  titleWrap.append(
    el('h2', { id: 'ws-mp-modal-title', className: 'ws-mp-modal-title' }, 'PEERCOMPUTE MULTIPLAYER WORKBENCH & COMPUTE POOL'),
    el('div', { id: 'ws-mp-status-sub', className: 'ws-mp-status-sub' }, 'Offline · Ready to join a PeerCompute room')
  );
  const closeBtn = el('button', {
    id: 'ws-mp-close',
    className: 'btn danger',
    type: 'button',
    'aria-label': 'Close Multiplayer Window'
  }, '✕ Close');
  head.append(titleWrap, closeBtn);

  // Body (2-column responsive layout)
  const body = el('div', { className: 'ws-mp-modal-body' });

  // Left Column: Room Connection + Work Mode + Compute Resource Pool
  const leftCol = el('div', { className: 'ws-mp-col' });

  // Card 1: Room & Peer Identity
  const connCard = el('section', { className: 'ws-mp-card' });
  connCard.appendChild(el('h3', {}, '1. Room Connection & Identity'));
  const connGrid = el('div', { className: 'grid-2' });
  const roomRow = el('div', { className: 'field-row' });
  roomRow.append(
    el('label', { for: 'inp-mp-room' }, 'Room ID'),
    el('input', { id: 'inp-mp-room', type: 'text', value: 'ulg-workshop-lab', placeholder: 'room-name', 'aria-label': 'Multiplayer Room ID' })
  );
  const callRow = el('div', { className: 'field-row' });
  callRow.append(
    el('label', { for: 'inp-mp-callsign' }, 'Callsign'),
    el('input', { id: 'inp-mp-callsign', type: 'text', value: mp.getStatus().callsign, placeholder: 'Maker-1', 'aria-label': 'Peer Callsign' })
  );
  connGrid.append(roomRow, callRow);
  const relayRow = el('div', { className: 'field-row' });
  relayRow.append(
    el('label', { for: 'inp-mp-relay' }, 'Optional WS Relay URL (blank = Local Tabs + PeerCompute P2P)'),
    el('input', { id: 'inp-mp-relay', type: 'text', value: '', placeholder: 'wss://relay.example/ws (optional)', 'aria-label': 'Optional WebSocket Relay URL' })
  );

  // Color swatches
  const swatchRow = el('div', { className: 'ws-mp-swatches', role: 'group', 'aria-label': 'Peer Color' });
  swatchRow.appendChild(el('span', { className: 'note-muted' }, 'Color:'));
  const swatchBtns = [];
  for (const sw of COLOR_SWATCHES) {
    const b = el('button', {
      type: 'button',
      className: 'ws-mp-swatch',
      title: sw.name,
      'aria-label': `Peer color ${sw.name}`,
      style: `background:${sw.hex};`
    });
    b.addEventListener('click', () => {
      mp.setIdentity({ colorRgb: sw.rgb });
      refresh();
    }, sigOpt);
    swatchBtns.push({ btn: b, rgb: sw.rgb });
    swatchRow.appendChild(b);
  }

  const connBtns = el('div', { className: 'grid-3' });
  const btnJoin = el('button', { id: 'btn-mp-join', className: 'btn primary', type: 'button' }, 'Join Room');
  const btnLeave = el('button', { id: 'btn-mp-leave', className: 'btn danger', type: 'button', disabled: 'true' }, 'Leave');
  const btnCopyInvite = el('button', { id: 'btn-mp-copy-invite', className: 'btn cyan', type: 'button' }, 'Copy Invite');
  connBtns.append(btnJoin, btnLeave, btnCopyInvite);
  const transportBadge = el('div', { id: 'ws-mp-transport', className: 'ws-mp-mono-note' }, 'Transport: Idle (PeerCompute Core ready)');
  connCard.append(connGrid, relayRow, swatchRow, connBtns, transportBadge);

  // Card 2: Shared Space Work Mode (Collaborate vs Personal Bench)
  const modeCard = el('section', { className: 'ws-mp-card' });
  modeCard.appendChild(el('h3', {}, '2. Workbench Space Mode'));
  const modeDesc = el('div', { className: 'note-muted' }, 'Collaborate live on the shared main assembly OR claim your own non-overlapping spatial workbench zone in the shared 3D space.');
  const modeBtns = el('div', { className: 'grid-2' });
  const btnModeShared = el('button', { id: 'btn-mp-mode-shared', className: 'btn primary active', type: 'button', 'aria-pressed': 'true' }, '🤝 Shared Main Bench');
  const btnModePersonal = el('button', { id: 'btn-mp-mode-personal', className: 'btn cyan', type: 'button', 'aria-pressed': 'false' }, '🛠 Claim Personal Bench');
  modeBtns.append(btnModeShared, btnModePersonal);
  const collabRow = el('label', { className: 'ws-mp-toggle-row' });
  const chkPersonalCollab = el('input', { id: 'chk-mp-personal-collab', type: 'checkbox' });
  collabRow.append(chkPersonalCollab, el('span', {}, 'Allow other peers to edit my personal bench (unchecked = Solo Lock)'));
  const activeBenchInfo = el('div', { id: 'ws-mp-active-bench', className: 'ws-mp-mono-note' }, 'Active Bench: bench:shared-main · Origin (0, 0, 0) m');
  modeCard.append(modeDesc, modeBtns, collabRow, activeBenchInfo);

  // Card 3: PeerCompute Resource Pool
  const poolCard = el('section', { className: 'ws-mp-card' });
  poolCard.appendChild(el('h3', {}, '3. PeerCompute Resource Pool (GPU / CPU)'));
  const poolToggleRow = el('label', { className: 'ws-mp-toggle-row' });
  const chkPoolEnable = el('input', { id: 'chk-mp-pool-enable', type: 'checkbox', checked: 'checked' });
  poolToggleRow.append(chkPoolEnable, el('span', {}, 'Share my WebGPU / CPU compute with room peers (CAS-sharded sweeps & simulation offload)'));
  const poolStatsGrid = el('div', { id: 'ws-mp-pool-stats', className: 'ws-mp-stats-grid' });
  const statCells = {};
  for (const [key, label] of [
    ['workers', 'Pool Workers'],
    ['cores', 'Total Cores'],
    ['leases', 'Tile Leases'],
    ['remoteJobs', 'Remote Jobs'],
    ['localJobs', 'Local Jobs'],
    ['peerJobs', 'Served Peers'],
    ['failovers', 'Failovers'],
    ['rtt', 'Mesh RTT']
  ]) {
    const box = el('div', { className: 'tel-box' });
    box.appendChild(el('span', { className: 'tel-k' }, label));
    const v = el('span', { className: 'tel-v', id: `ws-mp-stat-${key}` }, '0');
    box.appendChild(v);
    statCells[key] = v;
    poolStatsGrid.appendChild(box);
  }
  const poolBtns = el('div', { className: 'grid-2' });
  const btnDelegateStrongest = el('button', { id: 'btn-mp-delegate-sim', className: 'btn cyan', type: 'button' }, '⚡ Delegate Sim to Strongest Peer');
  const btnPooledDistill = el('button', { id: 'btn-mp-pooled-distill', className: 'btn primary', type: 'button' }, '⚛ Run Pooled Eshkol Sweep');
  poolBtns.append(btnDelegateStrongest, btnPooledDistill);
  const selfCapsNote = el('div', { id: 'ws-mp-self-caps', className: 'ws-mp-mono-note' }, '');
  poolCard.append(poolToggleRow, poolStatsGrid, poolBtns, selfCapsNote);

  leftCol.append(connCard, modeCard, poolCard);

  // Right Column: Connected Peers & Active 3D Benches Roster
  const rightCol = el('div', { className: 'ws-mp-col' });

  const peersCard = el('section', { className: 'ws-mp-card ws-mp-card-grow' });
  const peersHdr = el('h3', {});
  const peersTitle = el('span', {}, 'Connected Peers');
  const peersBadge = el('span', { id: 'ws-mp-peers-badge', className: 'badge' }, '1 online');
  peersHdr.append(peersTitle, peersBadge);
  const peersList = el('div', { id: 'ws-mp-peers-list', className: 'ws-mp-roster-list' });
  peersCard.append(peersHdr, peersList);

  const benchesCard = el('section', { className: 'ws-mp-card ws-mp-card-grow' });
  const benchesHdr = el('h3', {});
  const benchesTitle = el('span', {}, '3D Spatial Workbenches in Room');
  const benchesBadge = el('span', { id: 'ws-mp-benches-badge', className: 'badge' }, '1 bench');
  benchesHdr.append(benchesTitle, benchesBadge);
  const benchesList = el('div', { id: 'ws-mp-benches-list', className: 'ws-mp-roster-list' });
  benchesCard.append(benchesHdr, benchesList);

  rightCol.append(peersCard, benchesCard);
  body.append(leftCol, rightCol);
  modal.append(head, body);
  document.body.append(backdrop, modal);

  const inpRoom = modal.querySelector('#inp-mp-room');
  const inpCallsign = modal.querySelector('#inp-mp-callsign');
  const inpRelay = modal.querySelector('#inp-mp-relay');
  const statusSub = modal.querySelector('#ws-mp-status-sub');

  // Wire controls
  inpCallsign?.addEventListener('change', () => {
    mp.setIdentity({ callsign: inpCallsign.value });
    refresh();
  }, sigOpt);

  btnJoin.addEventListener('click', async () => {
    mp.setIdentity({ callsign: inpCallsign?.value || undefined });
    const room = String(inpRoom?.value || 'ulg-workshop-lab').trim() || 'ulg-workshop-lab';
    const relay = String(inpRelay?.value || '').trim();
    if (typeof onJoinRoom === 'function') {
      await onJoinRoom({ roomId: room, relayUrl: relay });
    }
    refresh();
  }, sigOpt);

  btnLeave.addEventListener('click', () => {
    if (typeof onLeaveRoom === 'function') onLeaveRoom();
    refresh();
  }, sigOpt);

  btnCopyInvite.addEventListener('click', () => {
    const room = String(inpRoom?.value || mp.getStatus().roomId || 'ulg-workshop-lab').trim();
    const relay = String(inpRelay?.value || mp.getStatus().relayUrl || '').trim();
    if (typeof onCopyInviteUrl === 'function') onCopyInviteUrl({ roomId: room, relayUrl: relay });
  }, sigOpt);

  btnModeShared.addEventListener('click', () => {
    if (typeof onSwitchSharedBench === 'function') onSwitchSharedBench();
    refresh();
  }, sigOpt);

  btnModePersonal.addEventListener('click', () => {
    if (typeof onClaimPersonalBench === 'function') onClaimPersonalBench();
    refresh();
  }, sigOpt);

  chkPersonalCollab.addEventListener('change', () => {
    if (typeof onTogglePersonalCollab === 'function') {
      onTogglePersonalCollab(Boolean(chkPersonalCollab.checked));
    }
    refresh();
  }, sigOpt);

  chkPoolEnable.addEventListener('change', () => {
    if (typeof onToggleComputePool === 'function') {
      onToggleComputePool(Boolean(chkPoolEnable.checked));
    }
    refresh();
  }, sigOpt);

  btnDelegateStrongest.addEventListener('click', () => {
    if (typeof onDelegateStrongestPeer === 'function') onDelegateStrongestPeer();
    refresh();
  }, sigOpt);

  btnPooledDistill.addEventListener('click', () => {
    if (typeof onDistillEshkolPooled === 'function') onDistillEshkolPooled();
  }, sigOpt);

  // Delegated roster actions on benchesList
  benchesList.addEventListener('click', (ev) => {
    const btn = ev.target?.closest?.('[data-bench-act]');
    if (!btn || !benchesList.contains(btn)) return;
    const act = btn.getAttribute('data-bench-act');
    const benchId = btn.getAttribute('data-bench-id');
    const b = mp.getBench(benchId);
    if (!b) return;
    if (act === 'warp' && typeof onWarpToOrigin === 'function') {
      onWarpToOrigin(b.origin, b.benchId);
    } else if (act === 'switch' && typeof onSwitchToBench === 'function') {
      onSwitchToBench(benchId);
      refresh();
    } else if (act === 'copy' && typeof onCopyBenchToLocal === 'function') {
      onCopyBenchToLocal(benchId);
      refresh();
    }
  }, sigOpt);

  function refresh() {
    const st = mp.getStatus();
    if (statusSub) {
      statusSub.textContent = st.connected
        ? `Connected · Room "${st.roomId}" · ${st.peerCount + 1} peers · ${st.poolWorkerCount} compute worker${st.poolWorkerCount === 1 ? '' : 's'}`
        : 'Offline · Join a room to collaborate & pool PeerCompute GPU/CPU resources';
    }
    if (inpRoom && document.activeElement !== inpRoom && st.roomId) inpRoom.value = st.roomId;
    if (inpCallsign && document.activeElement !== inpCallsign) inpCallsign.value = st.callsign;
    if (inpRelay && document.activeElement !== inpRelay && st.relayUrl) inpRelay.value = st.relayUrl;
    btnJoin.textContent = st.connected ? 'Reconnect' : 'Join Room';
    btnLeave.disabled = !st.connected;

    const curHex = rgbToHex(st.colorRgb);
    for (const sw of swatchBtns) {
      sw.btn.classList.toggle('active', rgbToHex(sw.rgb) === curHex);
    }

    transportBadge.textContent = `Transport: ${st.connected ? st.transportKind : 'Offline'} · PeerCompute Core ${st.hasOfficialPeerComputeCore ? 'ACTIVE' : 'N/A'}`;
    const isShared = st.workMode === 'shared' || st.activeBenchId === WORKSHOP_SHARED_BENCH_ID;
    btnModeShared.classList.toggle('active', isShared);
    btnModePersonal.classList.toggle('active', !isShared);
    btnModeShared.setAttribute('aria-pressed', isShared ? 'true' : 'false');
    btnModePersonal.setAttribute('aria-pressed', !isShared ? 'true' : 'false');
    chkPersonalCollab.checked = Boolean(st.personalBenchEditableByAll);
    chkPoolEnable.checked = Boolean(st.computePoolEnabled);

    const activeBench = mp.getActiveBench();
    const orig = activeBench?.origin || [0, 0, 0];
    const ownerTag = activeBench?.computeOwnerPeerId
      ? (activeBench.computeOwnerPeerId === st.selfId ? 'Compute: Local GPU' : `Compute: Peer ${activeBench.computeOwnerPeerId.slice(-6)}`)
      : 'Compute: Local GPU';
    activeBenchInfo.textContent = `Active: ${st.activeBenchId} · Origin (${orig[0].toFixed(1)}, ${orig[1].toFixed(1)}, ${orig[2].toFixed(1)}) m · ${ownerTag}`;

    statCells.workers.textContent = String(st.poolWorkerCount);
    statCells.cores.textContent = String(st.totalPoolCores);
    statCells.leases.textContent = String(st.activeLeaseCount);
    statCells.remoteJobs.textContent = String(st.remoteJobsCompleted);
    statCells.localJobs.textContent = String(st.localJobsCompleted);
    statCells.peerJobs.textContent = String(st.jobsExecutedForPeers);
    statCells.failovers.textContent = String(st.failovers);
    statCells.rtt.textContent = st.avgRttMs > 0 ? `${st.avgRttMs.toFixed(1)} ms` : '—';

    selfCapsNote.textContent = `Local Node (${st.selfId}): ${st.selfCaps.hasWebGpu ? 'WebGPU' : 'CPU'} · ${st.selfCaps.cores} cores · tier=${st.selfCaps.tier} · maxStorage=${st.selfCaps.maxStorageMB} MB`;

    // Peers roster
    peersBadge.textContent = `${st.peerCount + 1} online`;
    peersList.replaceChildren();
    const addPeerRow = (p, isSelf) => {
      const row = el('div', { className: `ws-mp-roster-item${isSelf ? ' self' : ''}` });
      const top = el('div', { className: 'ws-mp-roster-top' });
      const left = el('div', { className: 'ws-mp-roster-name' });
      left.append(
        el('span', { className: 'ws-mp-dot', style: `background:${rgbToHex(p.colorRgb)};` }),
        el('strong', {}, `${p.callsign}${isSelf ? ' (You)' : ''}`)
      );
      const pill = el('span', { className: 'badge' }, p.computePoolEnabled ? `Pool: ${p.caps?.hasWebGpu ? 'GPU' : 'CPU'} · ${p.caps?.cores || 1}c` : 'Pool Off');
      top.append(left, pill);
      const sub = el('div', { className: 'ws-mp-roster-sub' }, `Bench: ${p.activeBenchId || WORKSHOP_SHARED_BENCH_ID} · Mode: ${p.workMode || 'shared'}${p.simMode ? ' · SIM' : ' · CAD'}`);
      row.append(top, sub);
      peersList.appendChild(row);
    };
    addPeerRow({
      callsign: st.callsign,
      colorRgb: st.colorRgb,
      computePoolEnabled: st.computePoolEnabled,
      caps: st.selfCaps,
      activeBenchId: st.activeBenchId,
      workMode: st.workMode,
      simMode: false
    }, true);
    for (const p of st.peers) addPeerRow(p, false);

    // Spatial Benches roster
    const benches = st.benches || [];
    benchesBadge.textContent = `${benches.length} bench${benches.length === 1 ? '' : 'es'}`;
    benchesList.replaceChildren();
    const localAsmCount = typeof getCurrentAssembly === 'function' ? (getCurrentAssembly()?.parts?.length || 0) : 0;
    for (const b of benches) {
      const isActive = b.benchId === st.activeBenchId;
      const isMine = b.ownerPeerId === st.selfId;
      const canEdit = b.kind === 'shared' || isMine || b.editableByAll;
      const row = el('div', { className: `ws-mp-roster-item${isActive ? ' active-bench' : ''}` });
      const top = el('div', { className: 'ws-mp-roster-top' });
      const left = el('div', { className: 'ws-mp-roster-name' });
      left.append(
        el('span', { className: 'ws-mp-dot', style: `background:${rgbToHex(b.colorRgb)};` }),
        el('strong', {}, b.kind === 'shared' ? 'Shared Main Bench' : `${b.ownerCallsign}'s Bench`)
      );
      const lockLbl = b.kind === 'shared' ? 'SHARED COLLAB' : (b.editableByAll ? 'OPEN COLLAB' : 'SOLO LOCK');
      top.append(left, el('span', { className: 'badge' }, lockLbl));
      const pCount = isActive ? Math.max(b.partCount, localAsmCount) : b.partCount;
      const sub = el('div', { className: 'ws-mp-roster-sub' }, `Origin (${b.origin[0].toFixed(1)}, ${b.origin[2].toFixed(1)}) m · ${pCount} parts · rev ${b.revision}${b.hasLiveSim ? ' · LIVE SIM' : ''}`);
      const acts = el('div', { className: 'ws-mp-roster-acts' });
      acts.appendChild(el('button', {
        className: 'btn',
        type: 'button',
        'data-bench-act': 'warp',
        'data-bench-id': b.benchId
      }, '⌖ Warp'));
      if (!isActive && canEdit) {
        acts.appendChild(el('button', {
          className: 'btn primary',
          type: 'button',
          'data-bench-act': 'switch',
          'data-bench-id': b.benchId
        }, 'Enter Bench'));
      }
      if (!isActive && b.partCount > 0) {
        acts.appendChild(el('button', {
          className: 'btn cyan',
          type: 'button',
          'data-bench-act': 'copy',
          'data-bench-id': b.benchId
        }, 'Copy Here'));
      }
      row.append(top, sub, acts);
      benchesList.appendChild(row);
    }
  }

  function setOpen(nextOpen) {
    open = Boolean(nextOpen);
    modal.classList.toggle('hidden', !open);
    backdrop.classList.toggle('hidden', !open);
    backdrop.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) {
      refresh();
      closeBtn.focus?.({ preventScroll: true });
    }
    if (typeof onOpenChange === 'function') onOpenChange(open);
    return open;
  }

  closeBtn.addEventListener('click', () => setOpen(false), sigOpt);
  backdrop.addEventListener('click', () => setOpen(false), sigOpt);
  window.addEventListener('keydown', (ev) => {
    if (open && ev.key === 'Escape') {
      ev.preventDefault();
      setOpen(false);
    }
  }, sigOpt);

  refresh();

  return Object.freeze({
    schema: WORKSHOP_MULTIPLAYER_UI_SCHEMA,
    isOpen: () => open,
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!open),
    refresh,
    dispose() {
      open = false;
      try { modal.remove(); } catch {}
      try { backdrop.remove(); } catch {}
    }
  });
}
