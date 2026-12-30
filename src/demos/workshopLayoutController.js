// Responsive layout & drawer controller for ULG 3D Material Workshop
// (`src/demos/workshopLayoutController.js`).
//
// Single source of truth for the mobile breakpoint (980 px), mutually exclusive
// mobile drawers (`#panel-left`, `#panel-right`), mobile sub-section switching
// inside `#panel-left` (`parts` | `create` | `library`), and independent desktop
// dock collapse toggles (`[data-left-collapsed]`, `[data-right-collapsed]`).
//
// Strict DOM APIs only (zero innerHTML / outerHTML / insertAdjacentHTML).

export const WORKSHOP_MOBILE_BREAKPOINT_PX = 980;
export const WORKSHOP_LEFT_SECTIONS = Object.freeze(['parts', 'create', 'library']);

// Dock visibility and task choice are independent. Keep the desktop arrangement
// when a resize enters sheet mode and keep both inspectors mounted while hidden.
export const INITIAL_WORKSHOP_LAYOUT = Object.freeze({
  leftSection: 'parts', rightTab: 'inspector', desktop: 'left', mobileDrawer: null, expanded: false
});

export function resolveWorkshopLayout(state, action) {
  const { side, mobile } = action;
  const current = mobile ? state.mobileDrawer : state.desktop;
  const visible = current === 'split' || current === side;
  switch (action.type) {
    case 'visit': {
      const key = side === 'left' ? 'leftSection' : 'rightTab';
      const task = action.task || state[key];
      const close = action.toggle && visible && task === state[key];
      if (mobile) {
        return { ...state, [key]: task, mobileDrawer: close ? null : side, expanded: !close && state.expanded };
      }
      const other = side === 'left' ? 'right' : 'left';
      const desktop = close ? (current === 'split' ? other : null) : (current === 'split' ? 'split' : side);
      return { ...state, [key]: task, desktop };
    }
    case 'collapse': {
      // The bracket shortcuts and public API still operate independently.
      if (mobile) return { ...state, mobileDrawer: action.collapsed ? null : side, expanded: false };
      const other = side === 'left' ? 'right' : 'left';
      const keepOther = current === other || current === 'split';
      const desktop = action.collapsed ? (keepOther ? other : null) : (keepOther ? 'split' : side);
      return { ...state, desktop };
    }
    case 'split':
      return { ...state, desktop: current === 'split' ? side : 'split' };
    case 'mode': {
      // Follow the main workflow without taking over a sensor, lab, split or full canvas.
      let desktop = state.desktop;
      let rightTab = state.rightTab;
      if (action.mode === 'simulate' && desktop === 'left') {
        desktop = 'right';
        rightTab = 'inspector';
      } else if (action.mode === 'build' && desktop === 'right' && rightTab === 'inspector') {
        desktop = 'left';
      }
      return { ...state, desktop, rightTab, mobileDrawer: null, expanded: false };
    }
    case 'expand':
      return { ...state, expanded: Boolean(state.mobileDrawer && !state.expanded) };
    case 'dismiss':
      return { ...state, mobileDrawer: null, expanded: false };
    default:
      return state;
  }
}

function normalizeLeftSection(sectionId) {
  const raw = String(sectionId || '').toLowerCase();
  if (raw === 'create' || raw === 'add') return 'create';
  if (raw === 'library' || raw === 'presets' || raw === 'templates') return 'library';
  return 'parts';
}

export function createWorkshopLayoutController({
  workspaceBody = null,
  panelLeft = null,
  panelRight = null,
  mobileBackdrop = null,
  btnMobileParts = null,
  btnMobileInsp = null,
  btnCloseLeft = null,
  btnCloseRight = null,
  btnToggleLeftDock = null,
  btnToggleRightDock = null,
  btnReopenLeftDock = null,
  btnReopenRightDock = null,
  leftSectionNav = null,
  leftSections = {},
  onLayoutChange = null,
  signal = null
} = {}) {
  const mediaQuery = (typeof window !== 'undefined' && typeof window.matchMedia === 'function')
    ? window.matchMedia(`(max-width: ${WORKSHOP_MOBILE_BREAKPOINT_PX}px)`)
    : null;

  let leftSection = 'parts';
  let leftCollapsed = false;
  let rightCollapsed = false;

  const sigOpt = signal ? { signal } : undefined;

  function isMobileLayout() {
    if (mediaQuery) return Boolean(mediaQuery.matches);
    return typeof window !== 'undefined' ? window.innerWidth <= WORKSHOP_MOBILE_BREAKPOINT_PX : false;
  }

  function getMobileDrawer() {
    if (panelLeft?.classList?.contains('mobile-open')) return 'left';
    if (panelRight?.classList?.contains('mobile-open')) return 'right';
    return null;
  }

  function syncMobileBackdrop() {
    const leftOpen = Boolean(panelLeft?.classList?.contains('mobile-open'));
    const rightOpen = Boolean(panelRight?.classList?.contains('mobile-open'));
    mobileBackdrop?.classList?.toggle('hidden', !leftOpen && !rightOpen);
    btnMobileParts?.setAttribute('aria-expanded', leftOpen ? 'true' : 'false');
    btnMobileInsp?.setAttribute('aria-expanded', rightOpen ? 'true' : 'false');
  }

  function syncDockCollapseDom() {
    if (workspaceBody) {
      if (leftCollapsed) workspaceBody.setAttribute('data-left-collapsed', '1');
      else workspaceBody.removeAttribute('data-left-collapsed');
      if (rightCollapsed) workspaceBody.setAttribute('data-right-collapsed', '1');
      else workspaceBody.removeAttribute('data-right-collapsed');
    }
    if (btnToggleLeftDock) {
      const open = !leftCollapsed;
      btnToggleLeftDock.setAttribute('aria-pressed', open ? 'true' : 'false');
      btnToggleLeftDock.setAttribute('aria-expanded', open ? 'true' : 'false');
      btnToggleLeftDock.classList.toggle('active', open);
      btnToggleLeftDock.title = leftCollapsed
        ? 'Show Assembly & Materials Pane ([)'
        : 'Hide Assembly & Materials Pane ([)';
    }
    if (btnToggleRightDock) {
      const open = !rightCollapsed;
      btnToggleRightDock.setAttribute('aria-pressed', open ? 'true' : 'false');
      btnToggleRightDock.setAttribute('aria-expanded', open ? 'true' : 'false');
      btnToggleRightDock.classList.toggle('active', open);
      btnToggleRightDock.title = rightCollapsed
        ? 'Show Physics, Scale & Observers Pane (])'
        : 'Hide Physics, Scale & Observers Pane (])';
    }
    btnReopenLeftDock?.setAttribute('aria-hidden', leftCollapsed ? 'false' : 'true');
    btnReopenRightDock?.setAttribute('aria-hidden', rightCollapsed ? 'false' : 'true');
  }

  function syncLeftSectionNavDom() {
    if (panelLeft) {
      panelLeft.setAttribute('data-mobile-section', leftSection);
    }
    if (leftSectionNav) {
      for (const btn of leftSectionNav.querySelectorAll('button[data-left-nav]')) {
        const key = normalizeLeftSection(btn.getAttribute('data-left-nav'));
        const active = key === leftSection;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
    }
  }

  function setLeftSection(sectionId, { scroll = true, openDetails = true } = {}) {
    leftSection = normalizeLeftSection(sectionId);
    syncLeftSectionNavDom();
    const targetEl = leftSections?.[leftSection] || null;
    if (targetEl) {
      if (openDetails && targetEl.tagName === 'DETAILS' && !targetEl.open) {
        targetEl.open = true;
      }
      if (scroll && typeof targetEl.scrollIntoView === 'function') {
        if (isMobileLayout()) {
          if (panelLeft) panelLeft.scrollTop = 0;
        } else {
          targetEl.scrollIntoView({ block: 'start', behavior: 'smooth' });
        }
      }
    }
    return leftSection;
  }

  function closeMobileDrawers({ restoreFocus = true } = {}) {
    const wasLeftOpen = Boolean(panelLeft?.classList?.contains('mobile-open'));
    const wasRightOpen = Boolean(panelRight?.classList?.contains('mobile-open'));
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    const leftHadFocus = Boolean(panelLeft && activeEl && panelLeft.contains(activeEl));
    const rightHadFocus = Boolean(panelRight && activeEl && panelRight.contains(activeEl));
    const activeIsBody = !activeEl || activeEl === document.body || activeEl === document.documentElement;
    panelLeft?.classList?.remove('mobile-open');
    panelRight?.classList?.remove('mobile-open');
    syncMobileBackdrop();
    if (restoreFocus && isMobileLayout() && (wasLeftOpen || wasRightOpen) && (leftHadFocus || rightHadFocus || activeIsBody)) {
      if ((leftHadFocus || wasLeftOpen) && !rightHadFocus) {
        btnMobileParts?.focus?.();
      } else if (rightHadFocus || wasRightOpen) {
        btnMobileInsp?.focus?.();
      }
    }
  }

  function setMobileDrawer(side, { focusClose = true, section = null } = {}) {
    if (side === null || side === undefined || side === 'none' || side === '') {
      closeMobileDrawers({ restoreFocus: focusClose });
      return null;
    }
    if (side === 'left') {
      if (section) setLeftSection(section, { scroll: false, openDetails: true });
      if (!isMobileLayout()) {
        if (leftCollapsed) setDockCollapsed('left', false);
        return 'left';
      }
      panelRight?.classList?.remove('mobile-open');
      panelLeft?.classList?.add('mobile-open');
      syncMobileBackdrop();
      if (focusClose) btnCloseLeft?.focus?.();
      return 'left';
    }
    if (side === 'right') {
      if (!isMobileLayout()) {
        if (rightCollapsed) setDockCollapsed('right', false);
        return 'right';
      }
      panelLeft?.classList?.remove('mobile-open');
      panelRight?.classList?.add('mobile-open');
      syncMobileBackdrop();
      if (focusClose) btnCloseRight?.focus?.();
      return 'right';
    }
    return getMobileDrawer();
  }

  function setDockCollapsed(side, collapsed, { restoreFocus = false } = {}) {
    const next = Boolean(collapsed);
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    const hadFocusInPanel = side === 'left'
      ? Boolean(panelLeft && activeEl && panelLeft.contains(activeEl))
      : Boolean(panelRight && activeEl && panelRight.contains(activeEl));
    if (side === 'left') leftCollapsed = next;
    else if (side === 'right') rightCollapsed = next;
    else return;
    syncDockCollapseDom();
    if (restoreFocus && next && hadFocusInPanel && !isMobileLayout()) {
      if (side === 'left') (btnReopenLeftDock || btnToggleLeftDock)?.focus?.();
      else (btnReopenRightDock || btnToggleRightDock)?.focus?.();
    }
    if (typeof onLayoutChange === 'function') {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => onLayoutChange(getLayoutState()));
      } else {
        onLayoutChange(getLayoutState());
      }
    }
  }

  function toggleDockCollapsed(side) {
    if (side === 'left') {
      if (isMobileLayout()) {
        if (getMobileDrawer() === 'left') closeMobileDrawers({ restoreFocus: true });
        else setMobileDrawer('left');
        return;
      }
      setDockCollapsed('left', !leftCollapsed);
      return;
    }
    if (side === 'right') {
      if (isMobileLayout()) {
        if (getMobileDrawer() === 'right') closeMobileDrawers({ restoreFocus: true });
        else setMobileDrawer('right');
        return;
      }
      setDockCollapsed('right', !rightCollapsed);
    }
  }

  function getLayoutState() {
    return {
      isMobile: isMobileLayout(),
      mobileDrawer: getMobileDrawer(),
      leftSection,
      leftCollapsed,
      rightCollapsed
    };
  }

  // Wire buttons
  btnMobileParts?.addEventListener('click', () => {
    if (getMobileDrawer() === 'left') closeMobileDrawers({ restoreFocus: true });
    else setMobileDrawer('left', { focusClose: true });
  }, sigOpt);
  btnMobileInsp?.addEventListener('click', () => {
    if (getMobileDrawer() === 'right') closeMobileDrawers({ restoreFocus: true });
    else setMobileDrawer('right', { focusClose: true });
  }, sigOpt);
  btnCloseLeft?.addEventListener('click', () => {
    if (isMobileLayout()) closeMobileDrawers({ restoreFocus: true });
    else setDockCollapsed('left', true, { restoreFocus: true });
  }, sigOpt);
  btnCloseRight?.addEventListener('click', () => {
    if (isMobileLayout()) closeMobileDrawers({ restoreFocus: true });
    else setDockCollapsed('right', true, { restoreFocus: true });
  }, sigOpt);
  mobileBackdrop?.addEventListener('click', () => closeMobileDrawers({ restoreFocus: true }), sigOpt);
  btnToggleLeftDock?.addEventListener('click', () => toggleDockCollapsed('left'), sigOpt);
  btnToggleRightDock?.addEventListener('click', () => toggleDockCollapsed('right'), sigOpt);
  btnReopenLeftDock?.addEventListener('click', () => {
    const hadFocus = typeof document !== 'undefined' && document.activeElement === btnReopenLeftDock;
    setDockCollapsed('left', false);
    if (hadFocus) (btnCloseLeft || btnToggleLeftDock)?.focus?.();
  }, sigOpt);
  btnReopenRightDock?.addEventListener('click', () => {
    const hadFocus = typeof document !== 'undefined' && document.activeElement === btnReopenRightDock;
    setDockCollapsed('right', false);
    if (hadFocus) (btnCloseRight || btnToggleRightDock)?.focus?.();
  }, sigOpt);

  leftSectionNav?.addEventListener('click', (ev) => {
    const btn = ev.target?.closest?.('button[data-left-nav]');
    if (!btn) return;
    setLeftSection(btn.getAttribute('data-left-nav'), { scroll: true, openDetails: true });
  }, sigOpt);

  const onBreakpointChange = () => {
    if (!isMobileLayout()) closeMobileDrawers({ restoreFocus: false });
    syncDockCollapseDom();
    onLayoutChange?.(getLayoutState());
  };
  if (mediaQuery && typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', onBreakpointChange, sigOpt);
  }

  syncLeftSectionNavDom();
  syncDockCollapseDom();
  syncMobileBackdrop();

  return {
    isMobileLayout,
    getMobileDrawer,
    setMobileDrawer,
    closeMobileDrawers,
    syncMobileBackdrop,
    setLeftSection,
    getLeftSection: () => leftSection,
    setDockCollapsed,
    toggleDockCollapsed,
    getLayoutState
  };
}
