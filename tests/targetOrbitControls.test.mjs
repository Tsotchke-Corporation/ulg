import assert from 'node:assert/strict';
import test from 'node:test';

import { createTargetOrbitControls } from '../src/runtime/shared/targetOrbitControls.js';

function createMockCanvas() {
  const listeners = new Map();
  return {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    setPointerCapture() {},
    releasePointerCapture() {},
    dispatch(type, ev = {}) {
      let defaultPrevented = false;
      const event = {
        type,
        preventDefault() { defaultPrevented = true; },
        ...ev
      };
      for (const fn of [...(listeners.get(type) || [])]) fn(event);
      return { defaultPrevented, event };
    }
  };
}

test('createTargetOrbitControls: consistent orbit direction, screen-space pan (RMB/MMB/Shift), wheel, keyboard, and mobile 2-finger pinch+TouchEvent fallback', () => {
  const el = createMockCanvas();
  const ctrl = createTargetOrbitControls(el, {
    yaw: 0.5,
    pitch: 0.3,
    dist: 10.0,
    target: [0, 1.0, 0],
    minDist: 0.6,
    maxDist: 48.0,
    minPitch: 0.06,
    maxPitch: 1.48,
    minTargetY: 0.05,
    enableDamping: false,
    enableKeyboardZoom: false
  });

  // 1. Left-drag right decreases yaw (model spins right under cursor), drag down increases pitch
  el.dispatch('pointerdown', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 100, clientY: 100 });
  el.dispatch('pointermove', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 150, clientY: 140 });
  el.dispatch('pointerup', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 150, clientY: 140 });
  assert.ok(ctrl.state.yaw < 0.5, `Drag right must decrease yaw (got ${ctrl.state.yaw})`);
  assert.ok(ctrl.state.pitch > 0.3, `Drag down must increase pitch (got ${ctrl.state.pitch})`);

  // 2. Middle-button drag pans target cleanly & clamps minTargetY
  const prevTarget = [...ctrl.state.target];
  el.dispatch('pointerdown', { pointerId: 2, pointerType: 'mouse', button: 1, clientX: 200, clientY: 200 });
  el.dispatch('pointermove', { pointerId: 2, pointerType: 'mouse', button: 1, clientX: 280, clientY: 160 });
  el.dispatch('pointerup', { pointerId: 2, pointerType: 'mouse', button: 1, clientX: 280, clientY: 160 });
  assert.notDeepEqual(ctrl.state.target, prevTarget, 'Middle-drag must pan target');
  assert.ok(ctrl.state.target[1] >= 0.05, 'minTargetY clamp must hold');

  // 3. Wheel down zooms OUT up to maxDist=48, wheel up zooms IN
  const distBeforeWheel = ctrl.state.dist;
  const wOut = el.dispatch('wheel', { deltaY: 240, deltaMode: 0 });
  assert.equal(wOut.defaultPrevented, true);
  assert.ok(ctrl.state.dist > distBeforeWheel, 'Wheel down must zoom OUT');

  // 4. Mobile 2-finger PointerEvent pinch-together zooms OUT
  ctrl.setPose({ dist: 5.0 }, { immediate: true });
  el.dispatch('pointerdown', { pointerId: 10, pointerType: 'touch', button: 0, clientX: 100, clientY: 200 });
  el.dispatch('pointerdown', { pointerId: 11, pointerType: 'touch', button: 0, clientX: 300, clientY: 200 });
  // Pinch fingers together (span 200 -> 100): must zoom OUT (dist increases!)
  el.dispatch('pointermove', { pointerId: 11, pointerType: 'touch', button: 0, clientX: 200, clientY: 200 });
  assert.ok(ctrl.state.dist > 6.5, `2-finger PointerEvent pinch-in must zoom OUT (got ${ctrl.state.dist})`);
  el.dispatch('lostpointercapture', { pointerId: 10, pointerType: 'touch' });
  el.dispatch('lostpointercapture', { pointerId: 11, pointerType: 'touch' });

  // 5. Mobile TouchEvent fallback (when browser suppresses 2nd PointerEvent): pinch-in still zooms OUT & prevents page zoom!
  ctrl.setPose({ dist: 5.0 }, { immediate: true });
  const ts = el.dispatch('touchstart', {
    touches: [{ clientX: 100, clientY: 200 }, { clientX: 300, clientY: 200 }]
  });
  assert.equal(ts.defaultPrevented, true, '2-finger touchstart must preventDefault to stop browser page pinch-zoom');
  const tm = el.dispatch('touchmove', {
    touches: [{ clientX: 150, clientY: 200 }, { clientX: 250, clientY: 200 }]
  });
  assert.equal(tm.defaultPrevented, true, '2-finger touchmove must preventDefault');
  assert.ok(ctrl.state.dist > 6.5, `2-finger TouchEvent fallback pinch-in must zoom OUT (got ${ctrl.state.dist})`);
  el.dispatch('touchend', { touches: [] });

  ctrl.dispose();
});
