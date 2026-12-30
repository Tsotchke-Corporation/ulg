// Responsive presentation only. Both inspector domains stay mounted so editing,
// selection and simulation state survive navigation and breakpoint changes.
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

function normalizeRightTab(tab) {
  switch (String(tab || '').toLowerCase()) {
    case 'em': case 'view': return 'em';
    case 'law-graph': case 'laws': return 'laws';
    case 'labs': case 'scale-lab': return 'scale-lab';
    case 'scale': return 'scale';
    default: return 'inspector';
  }
}

export function createWorkshopLayoutController({ workspaceBody, onLayoutChange, onShowLaws, signal }) {
  const byId = id => document.getElementById(id);
  const mediaQuery = window.matchMedia(`(max-width: ${WORKSHOP_MOBILE_BREAKPOINT_PX}px)`);
  const isMobileLayout = () => mediaQuery.matches;
  const panelLeft = byId('panel-left');
  const panelRight = byId('panel-right');
  const backdrop = byId('mobile-backdrop');
  const splitButton = byId('btn-workshop-split');
  const observerTabs = byId('right-dock-tabs');
  const mobilePhysics = byId('btn-mobile-insp');
  const tasks = [...workspaceBody.querySelectorAll('[data-task]')];
  const expandButtons = workspaceBody.querySelectorAll('[data-expand-sheet]');
  const titles = new Map(tasks.map(button => [button.dataset.task, button.dataset.title]));
  const panes = workspaceBody.querySelectorAll('[data-pane]');
  const leftScroll = byId('left-dock-scroll');
  const rightScroll = byId('right-dock-scroll');
  const scrollPositions = new Map();
  let state = INITIAL_WORKSHOP_LAYOUT;

  function getLayoutState() {
    return {
      ...state,
      isMobile: isMobileLayout(),
      leftCollapsed: state.desktop !== 'left' && state.desktop !== 'split',
      rightCollapsed: state.desktop !== 'right' && state.desktop !== 'split'
    };
  }

  function taskTrigger(side) {
    const key = side === 'left' ? state.leftSection : state.rightTab;
    if (side === 'right' && isMobileLayout() && key !== 'scale-lab') return mobilePhysics;
    return tasks.find(button => button.dataset.task === key);
  }

  function syncLayout(prev) {
    const mobile = isMobileLayout();
    const view = mobile ? state.mobileDrawer : state.desktop;
    const left = view === 'left' || view === 'split';
    const right = view === 'right' || view === 'split';
    const leftTask = state.leftSection;
    const rightTask = state.rightTab;
    workspaceBody.dataset.layout = view || 'canvas';
    workspaceBody.toggleAttribute('data-expanded', mobile && state.expanded);
    panelLeft.hidden = !left;
    panelRight.hidden = !right;
    panelLeft.classList.toggle('mobile-open', mobile && left);
    panelRight.classList.toggle('mobile-open', mobile && right);
    backdrop.hidden = !mobile || !view;
    workspaceBody.querySelector('.viewport').inert = mobile && Boolean(view);
    byId('mobile-observers').hidden = rightTask === 'scale-lab';
    byId('left-title').textContent = titles.get(leftTask);
    byId('right-title').textContent = titles.get(rightTask);
    for (const pane of panes) {
      pane.hidden = pane.dataset.pane !== leftTask && pane.dataset.pane !== rightTask;
    }
    for (const button of tasks) {
      const key = button.dataset.task;
      const active = (left && key === leftTask) || (right && key === rightTask);
      button.setAttribute('aria-expanded', String(active));
    }
    mobilePhysics.setAttribute('aria-expanded', String(right && rightTask !== 'scale-lab'));
    splitButton.setAttribute('aria-pressed', String(view === 'split'));
    splitButton.title = view === 'split' ? 'Return to one inspector' : 'Show both inspectors ([ and ] toggle each)';
    for (const button of expandButtons) {
      button.setAttribute('aria-label', state.expanded ? 'Reduce sheet' : 'Expand sheet');
      button.setAttribute('aria-expanded', String(state.expanded));
    }
    if (left && (prev.leftSection !== leftTask || !prev.leftVisible)) {
      leftScroll.scrollTop = scrollPositions.get(leftTask) || 0;
    }
    if (right && (prev.rightTab !== rightTask || !prev.rightVisible)) {
      rightScroll.scrollTop = scrollPositions.get(rightTask) || 0;
      if (rightTask === 'laws') onShowLaws();
    }
  }

  function dispatch(action) {
    const prev = { ...state, leftVisible: !panelLeft.hidden, rightVisible: !panelRight.hidden };
    if (prev.leftVisible) scrollPositions.set(state.leftSection, leftScroll.scrollTop);
    if (prev.rightVisible) scrollPositions.set(state.rightTab, rightScroll.scrollTop);
    state = resolveWorkshopLayout(state, { ...action, mobile: isMobileLayout() });
    syncLayout(prev);
    if (prev.desktop !== state.desktop) onLayoutChange?.();
  }

  function visit(side, task, { toggle = false, focusClose = false } = {}) {
    dispatch({ type: 'visit', side, task, toggle });
    if (focusClose && state.mobileDrawer) byId('btn-close-' + side).focus({ preventScroll: true });
  }

  function setLeftSection(section, options) {
    const task = normalizeLeftSection(section);
    visit('left', task, options);
    return task;
  }

  function setRightDockTab(tab, options) {
    const task = normalizeRightTab(tab);
    visit('right', task, options);
    return task;
  }

  function closeMobileDrawers({ restoreFocus = true } = {}) {
    const side = state.mobileDrawer;
    if (!side) return;
    dispatch({ type: 'dismiss' });
    if (restoreFocus) taskTrigger(side)?.focus({ preventScroll: true });
  }

  function setMobileDrawer(side, { section, focusClose = true } = {}) {
    if (side === 'left') visit(side, section ? normalizeLeftSection(section) : state.leftSection, { focusClose });
    else if (side === 'right') visit(side, state.rightTab, { focusClose });
    else closeMobileDrawers({ restoreFocus: focusClose });
    return side === 'left' || side === 'right' ? side : null;
  }

  function setDockCollapsed(side, collapsed, { restoreFocus = false } = {}) {
    if (side !== 'left' && side !== 'right') return;
    dispatch({ type: 'collapse', side, collapsed });
    if (restoreFocus && collapsed) taskTrigger(side)?.focus({ preventScroll: true });
  }

  function toggleDockCollapsed(side) {
    const open = isMobileLayout() ? state.mobileDrawer === side : state.desktop === side || state.desktop === 'split';
    const panel = side === 'left' ? panelLeft : panelRight;
    const hadFocus = Boolean(open && panel?.contains(document.activeElement));
    return setDockCollapsed(side, open, { restoreFocus: hadFocus });
  }

  function onBreakpointChange() {
    // Use the actual observer buttons in the sheet, keeping shortcuts and badges in sync.
    const holder = byId(isMobileLayout() ? 'mobile-observers' : 'rail-observers');
    holder.append(observerTabs);
    dispatch({ type: 'dismiss' });
  }

  workspaceBody.addEventListener('click', event => {
    const button = event.target.closest('[data-task]');
    if (!button) return;
    const task = button.dataset.task;
    const toggle = !isMobileLayout() || !observerTabs.contains(button);
    const side = WORKSHOP_LEFT_SECTIONS.includes(task) ? 'left' : 'right';
    visit(side, task, { toggle, focusClose: isMobileLayout() && toggle });
  }, { signal });
  byId('btn-close-left').addEventListener('click', () => setDockCollapsed('left', true, { restoreFocus: true }), { signal });
  byId('btn-close-right').addEventListener('click', () => setDockCollapsed('right', true, { restoreFocus: true }), { signal });
  for (const button of expandButtons) {
    button.addEventListener('click', () => dispatch({ type: 'expand' }), { signal });
  }
  mobilePhysics.addEventListener('click', () => {
    if (state.mobileDrawer === 'right' && state.rightTab !== 'scale-lab') closeMobileDrawers();
    else setRightDockTab(state.rightTab === 'scale-lab' ? 'inspector' : state.rightTab, { focusClose: true });
  }, { signal });
  splitButton.addEventListener('click', () => {
    dispatch({ type: 'split', side: panelRight.dataset.mode === 'simulate' ? 'right' : 'left' });
  }, { signal });
  backdrop.addEventListener('click', () => closeMobileDrawers(), { signal });
  mediaQuery.addEventListener('change', onBreakpointChange, { signal });
  onBreakpointChange();

  return {
    isMobileLayout,
    getMobileDrawer: () => state.mobileDrawer,
    setMobileDrawer,
    closeMobileDrawers,
    setLeftSection,
    getLeftSection: () => state.leftSection,
    setRightDockTab,
    getRightDockTab: () => state.rightTab,
    setMode: mode => dispatch({ type: 'mode', mode }),
    setDockCollapsed,
    toggleDockCollapsed,
    getLayoutState
  };
}
