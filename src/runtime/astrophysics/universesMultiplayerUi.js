// PeerCompute Astrophysics Multiplayer Room Lobby & Live Peer Roster UI
// (`src/runtime/astrophysics/universesMultiplayerUi.js`).
//
// Strict DOM createElement + textContent API only (zero HTML string injection).
// Theme-aware (Dark Space + Paper Light) and mobile 390x844 clean.

const COLOR_SWATCHES = Object.freeze([
  { label: 'Emerald', rgb: [0.20, 0.94, 0.68], hex: '#34d399' },
  { label: 'Cyan', rgb: [0.22, 0.80, 0.98], hex: '#38bdf8' },
  { label: 'Amber', rgb: [0.98, 0.72, 0.16], hex: '#fbbf24' },
  { label: 'Rose', rgb: [0.98, 0.36, 0.56], hex: '#fb7185' },
  { label: 'Violet', rgb: [0.74, 0.52, 0.98], hex: '#c084fc' }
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

export function createUniversesMultiplayerUi({
  multiplayer,
  getShareUrl,
  onWarpToPeer,
  onOpenWorkshop,
  getDeployedMachines,
  onEditMachine,
  onRemoveMachine,
  onClaimMachine,
  showStatusToast = null,
  signal = null
}) {
  let selectedSwatchIdx = 0;

  // Build floating Room Lobby & Peer Roster modal via pure DOM API
  const modal = el('div', {
    id: 'uv-mp-modal',
    className: 'uv-mp-modal hidden',
    role: 'dialog',
    'aria-modal': 'false',
    'aria-label': 'PeerCompute Multiplayer Lobby & Machines'
  });

  const head = el('div', { className: 'uv-mp-head' });
  const titleEl = el('div', { className: 'uv-mp-title' }, '🌐 PEERCOMPUTE MULTIPLAYER');
  const closeBtn = el('button', { id: 'uv-mp-close', className: 'uv-btn', type: 'button', 'aria-label': 'Close Multiplayer Lobby' }, '✕');
  head.append(titleEl, closeBtn);

  const statusLine = el('div', { id: 'uv-mp-status-line', className: 'uv-mp-status' }, 'Offline — Solo Cosmos');

  // Room & Identity Form
  const form = el('div', { className: 'uv-mp-form' });
  const roomRow = el('label', { className: 'uv-mp-field' });
  roomRow.append(el('span', {}, 'Room ID'));
  const inpRoom = el('input', { id: 'uv-mp-room', type: 'text', value: 'ulg-cosmos-public', placeholder: 'Room name...' });
  roomRow.appendChild(inpRoom);

  const callsignRow = el('label', { className: 'uv-mp-field' });
  callsignRow.append(el('span', {}, 'Callsign'));
  const inpCallsign = el('input', { id: 'uv-mp-callsign', type: 'text', value: multiplayer.getStatus().callsign || 'Pilot-1', maxlength: '24' });
  callsignRow.appendChild(inpCallsign);

  const relayRow = el('label', { className: 'uv-mp-field' });
  relayRow.append(el('span', {}, 'Relay URL (optional)'));
  const inpRelay = el('input', { id: 'uv-mp-relay', type: 'text', value: '', placeholder: 'Default PeerCompute Relay or wss://...' });
  relayRow.appendChild(inpRelay);

  const colorRow = el('div', { className: 'uv-mp-swatches', role: 'group', 'aria-label': 'Pilot Color' });
  const swatchBtns = COLOR_SWATCHES.map((sw, idx) => {
    const b = el('button', {
      className: `uv-mp-swatch${idx === 0 ? ' active' : ''}`,
      type: 'button',
      title: sw.label,
      'aria-label': `Pilot color ${sw.label}`
    });
    b.style.background = sw.hex;
    b.addEventListener('click', () => {
      selectedSwatchIdx = idx;
      swatchBtns.forEach((sb, i) => sb.classList.toggle('active', i === idx));
      multiplayer.setIdentity({ colorRgb: sw.rgb });
    }, signal ? { signal } : undefined);
    colorRow.appendChild(b);
    return b;
  });

  const btnRow = el('div', { className: 'uv-mp-actions' });
  const btnJoin = el('button', { id: 'uv-mp-join-btn', className: 'uv-btn primary', type: 'button' }, 'Join Room');
  const btnCopyInvite = el('button', { id: 'uv-mp-copy-invite', className: 'uv-btn', type: 'button' }, 'Copy Invite URL');
  const btnOpenWs = el('button', { id: 'uv-mp-open-workshop', className: 'uv-btn', type: 'button' }, '🔧 Build Machine');
  btnRow.append(btnJoin, btnCopyInvite, btnOpenWs);

  form.append(roomRow, callsignRow, relayRow, colorRow, btnRow);

  // Live Peer Roster
  const rosterHdr = el('div', { className: 'uv-mp-subhdr' }, 'Connected Pilots');
  const rosterList = el('div', { id: 'uv-mp-roster', className: 'uv-mp-list' });

  // Live Deployed Workshop Machines List
  const machHdr = el('div', { className: 'uv-mp-subhdr' }, 'Deployed Workshop Machines');
  const machList = el('div', { id: 'uv-mp-machines', className: 'uv-mp-list' });

  modal.append(head, statusLine, form, rosterHdr, rosterList, machHdr, machList);
  document.body.appendChild(modal);

  let lastRosterSig = '';
  let lastMachSig = '';

  function refresh(force = false) {
    if (!force && modal.classList.contains('hidden')) return;
    const st = multiplayer.getStatus();
    const peers = multiplayer.getInterpolatedPeers();
    const machines = typeof getDeployedMachines === 'function' ? getDeployedMachines() : [];

    if (st.connected) {
      statusLine.textContent = `LIVE · Room "${st.roomId}" · ${st.transportKind} · ${peers.length} remote pilot${peers.length === 1 ? '' : 's'} · 1.0x Synced Clock`;
      btnJoin.textContent = 'Leave Room';
    } else {
      statusLine.textContent = 'Offline — Join a room for P2P / BroadcastChannel multiplayer';
      btnJoin.textContent = 'Join Room';
    }

    const rosterSig = !st.connected
      ? 'offline'
      : (peers.length === 0
        ? `empty:${st.roomId}`
        : peers.map((p) => `${p.peerId}|${p.callsign || ''}|${p.surfaceActive ? 1 : 0}|${p.bodyId || ''}|${p.level ?? ''}|${p.vehicleMode || ''}`).join(';'));

    if (force || rosterSig !== lastRosterSig) {
      lastRosterSig = rosterSig;
      rosterList.replaceChildren();
      if (!st.connected) {
        rosterList.appendChild(el('div', { className: 'uv-mp-empty' }, 'Not connected to a multiplayer room.'));
      } else if (peers.length === 0) {
        rosterList.appendChild(el('div', { className: 'uv-mp-empty' }, `Waiting for pilots in "${st.roomId}" (open a 2nd tab or share Invite URL).`));
      } else {
        for (const peer of peers) {
          const row = el('div', { className: 'uv-mp-item' });
          const info = el('div', { className: 'uv-mp-item-info' });
          const dot = el('span', { className: 'uv-mp-dot' });
          const c = peer.colorRgb || [0.3, 0.85, 1.0];
          dot.style.background = `rgb(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)})`;
          const loc = peer.surfaceActive
            ? `${peer.bodyId || 'planet'} (${peer.vehicleMode || 'ufo'})`
            : `Space L${peer.level ?? 2} (${peer.vehicleMode || 'ufo'})`;
          info.append(dot, el('span', { className: 'uv-mp-name' }, peer.callsign || peer.peerId), el('span', { className: 'uv-mp-loc' }, loc));

          const targetPeerId = peer.peerId;
          const warpBtn = el('button', { className: 'uv-btn uv-mp-mini', type: 'button', 'data-warp-peer': targetPeerId }, 'Warp');
          warpBtn.addEventListener('click', () => {
            const latest = multiplayer.getInterpolatedPeers().find((p) => p.peerId === targetPeerId) || peer;
            onWarpToPeer?.(latest);
            close();
          });
          row.append(info, warpBtn);
          rosterList.appendChild(row);
        }
      }
    }

    const machSig = machines.length === 0
      ? 'empty'
      : machines.map((m) => `${m.id}|${m.name || ''}|${m.bodyId || ''}|${m.bodyCount || 0}|${m.ownerPeerId || ''}|${st.connected ? 1 : 0}`).join(';');

    if (force || machSig !== lastMachSig) {
      lastMachSig = machSig;
      machList.replaceChildren();
      if (machines.length === 0) {
        machList.appendChild(el('div', { className: 'uv-mp-empty' }, 'No machines deployed yet. Open Workshop to build & deploy!'));
      } else {
        for (const m of machines) {
          const row = el('div', { className: 'uv-mp-item' });
          const owned = m.ownerPeerId === st.selfId || !st.connected;
          const info = el('div', { className: 'uv-mp-item-info' });
          info.append(
            el('span', { className: 'uv-mp-name' }, m.name || 'Machine'),
            el('span', { className: 'uv-mp-loc' }, `${m.bodyId || 'surface'} · ${m.bodyCount || 0}B · ${owned ? 'Local GPU' : `Peer ${String(m.ownerPeerId).slice(-4)}`}`)
          );
          const acts = el('div', { className: 'uv-mp-item-acts' });
          if (!owned && st.connected) {
            const claimBtn = el('button', { className: 'uv-btn uv-mp-mini', type: 'button' }, 'Take Control');
            claimBtn.addEventListener('click', () => { onClaimMachine?.(m.id); refresh(true); });
            acts.appendChild(claimBtn);
          }
          const editBtn = el('button', { className: 'uv-btn uv-mp-mini', type: 'button' }, 'Edit');
          editBtn.addEventListener('click', () => { close(); onEditMachine?.(m.id); });
          const delBtn = el('button', { className: 'uv-btn uv-mp-mini', type: 'button' }, '×');
          delBtn.addEventListener('click', () => { onRemoveMachine?.(m.id); refresh(true); });
          acts.append(editBtn, delBtn);
          row.append(info, acts);
          machList.appendChild(row);
        }
      }
    }
  }

  function open() {
    modal.classList.remove('hidden');
    refresh(true);
  }
  function close() {
    modal.classList.add('hidden');
  }
  function toggle() {
    if (modal.classList.contains('hidden')) open();
    else close();
  }

  closeBtn.addEventListener('click', () => close(), signal ? { signal } : undefined);
  inpCallsign.addEventListener('change', () => {
    multiplayer.setIdentity({ callsign: inpCallsign.value });
  }, signal ? { signal } : undefined);

  btnJoin.addEventListener('click', () => {
    const st = multiplayer.getStatus();
    if (st.connected) {
      multiplayer.disconnect();
      showStatusToast?.('Disconnected from PeerCompute room');
    } else {
      multiplayer.setIdentity({
        callsign: inpCallsign.value,
        colorRgb: COLOR_SWATCHES[selectedSwatchIdx].rgb
      });
      const room = inpRoom.value.trim() || 'ulg-cosmos-public';
      const relay = inpRelay.value.trim();
      multiplayer.connect({ room, relay });
      showStatusToast?.(`Joined PeerCompute room "${room}"`);
    }
    refresh();
  }, signal ? { signal } : undefined);

  btnCopyInvite.addEventListener('click', async () => {
    const url = typeof getShareUrl === 'function' ? getShareUrl() : window.location.href;
    try {
      await navigator.clipboard?.writeText?.(url);
      showStatusToast?.('Copied multiplayer invite URL!');
    } catch {
      showStatusToast?.(`Invite URL: ${url}`);
    }
  }, signal ? { signal } : undefined);

  btnOpenWs.addEventListener('click', () => {
    close();
    onOpenWorkshop?.();
  }, signal ? { signal } : undefined);

  return {
    open,
    close,
    toggle,
    refresh,
    isOpen: () => !modal.classList.contains('hidden'),
    setRoomValue: (r) => { if (r) inpRoom.value = String(r); },
    dispose: () => { modal.remove(); }
  };
}
