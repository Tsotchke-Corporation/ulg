// One keyboard/touch picker for tools and the existing Workshop catalogs.
// Choices stay backed by the real <select> and its change handler. Looking up
// a command reveals its control without triggering a destructive edit.
export function filterWorkshopEntries(entries, query) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const key = terms.join(' ');
  const matches = [];
  const prefixes = [];
  const exact = [];
  for (const entry of entries) {
    const { label, group = '', value = '', keywords = '' } = entry;
    const haystack = [label, group, value, keywords].join(' ').toLowerCase();
    if (!terms.every(term => haystack.includes(term))) continue;
    if (key && (value.toLowerCase() === key || label.toLowerCase() === key)) exact.push(entry);
    else if (key && label.toLowerCase().startsWith(key)) prefixes.push(entry);
    else matches.push(entry);
  }
  return [...exact, ...prefixes, ...matches];
}

export function createWorkshopFinder({ layout, showProperties, signal }) {
  const byId = id => document.getElementById(id);
  const dialog = byId('workshop-finder');
  const query = byId('find-query');
  const results = byId('find-results');
  const catalogs = [...document.querySelectorAll('[data-catalog]')];
  let entries = [];
  let matches = [];
  let index = -1;

  function syncCatalogs() {
    for (const trigger of catalogs) {
      const select = byId(trigger.dataset.catalog);
      const label = select.selectedOptions[0]?.label || 'Choose…';
      const span = trigger.querySelector('span');
      if (span.textContent !== label) span.textContent = label;
      trigger.disabled = select.disabled || !select.options.length;
      trigger.setAttribute('aria-label', trigger.labels[0].textContent + ', ' + label);
    }
  }

  function highlight(next, scroll = true) {
    const rows = results.children;
    rows[index]?.setAttribute('aria-selected', 'false');
    index = Math.min(rows.length - 1, Math.max(0, next));
    if (index < 0) {
      query.removeAttribute('aria-activedescendant');
      return;
    }
    const row = rows[index];
    row.setAttribute('aria-selected', 'true');
    query.setAttribute('aria-activedescendant', row.id);
    if (scroll) row.scrollIntoView({ block: 'nearest' });
  }

  function render() {
    matches = filterWorkshopEntries(entries, query.value);
    const fragment = document.createDocumentFragment();
    for (const [i, item] of matches.entries()) {
      const row = document.createElement('div');
      row.id = 'find-option-' + i;
      row.dataset.index = i;
      if (item.value != null) row.dataset.value = item.value;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', 'false');
      row.textContent = item.label;
      if (item.group || item.current) {
        const caption = document.createElement('small');
        caption.textContent = [item.group, item.current && 'Selected'].filter(Boolean).join(' · ');
        row.appendChild(caption);
      }
      fragment.appendChild(row);
    }
    results.replaceChildren(fragment);
    byId('find-empty').hidden = Boolean(matches.length);
    results.scrollTop = 0;
    highlight(query.value ? 0 : matches.findIndex(item => item.current));
  }

  function open(title, options, placeholder) {
    byId('find-title').textContent = title;
    query.placeholder = placeholder;
    query.value = '';
    entries = options;
    if (!dialog.open) dialog.showModal();
    query.focus();
    render();
  }

  function choose(i) {
    const entry = matches[i];
    if (!entry) return;
    dialog.close();
    entry.run();
  }

  for (const trigger of catalogs) {
    const select = byId(trigger.dataset.catalog);
    trigger.addEventListener('click', () => {
      const choices = Array.from(select.options).filter(option => !option.matches(':disabled,[hidden]')).map(option => ({
        group: option.parentElement.label,
        label: option.label,
        value: option.value,
        current: option.selected,
        run() {
          if (select.disabled || !select.contains(option) || option.disabled) return;
          select.value = option.value;
          select.dispatchEvent(new Event('change', { bubbles: true }));
          syncCatalogs();
        }
      }));
      open(trigger.labels[0].textContent, choices, 'Type to filter…');
    }, { signal });
  }

  const tasks = [...document.querySelectorAll('[data-task]')];
  function reveal(task, target) {
    if (!task && target.closest('.viewport')) layout.closeMobileDrawers({ restoreFocus: false });
    if (task) {
      if (task.getAttribute('aria-controls') === 'panel-left') layout.setLeftSection(task.dataset.task);
      else layout.setRightDockTab(task.dataset.task);
    }
    const group = target.closest('[data-properties]')?.dataset.properties;
    if (group) showProperties(group);
    const details = target.closest('details');
    if (details) details.open = true;
    if (target.matches('h2')) target.closest('aside').querySelector('.dock-scroll-body').scrollTop = 0;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'nearest' });
  }

  function findTools() {
    const commands = tasks.map(task => ({
      label: task.dataset.title,
      keywords: task.textContent,
      group: 'Workspace',
      run: () => reveal(task, byId(task.getAttribute('aria-controls')).querySelector('h2'))
    }));
    for (const control of document.querySelectorAll('[data-pane] :is(input, button, select, textarea, summary, a), [data-find], .viewport :is(button,summary), #btn-open-law-graph')) {
      if (control.disabled || control.closest('.hidden, [hidden]:not(aside,[data-pane],[data-properties])')) continue;
      if (control.closest('[data-tpl-act], [data-inspect]')) continue;
      const task = tasks.find(t => t.dataset.task === control.closest('[data-pane]')?.dataset.pane);
      const label = control.dataset.find || (control.dataset.catalog && control.labels?.[0]?.textContent)
        || control.getAttribute('aria-label') || control.labels?.[0]?.textContent
        || (control.matches('button,summary,a') ? control.textContent.trim() || control.title : '');
      if (!label.trim()) continue;
      const parentTask = control.id === 'btn-open-law-graph' ? tasks.find(t => t.dataset.task === 'laws') : task;
      commands.push({
        label: label.trim(),
        group: [parentTask?.dataset.title || 'Canvas', control.closest('[data-properties]')?.dataset.properties].filter(Boolean).join(' · '),
        keywords: [control.title, control.dataset.catalog, control.id, control.placeholder].filter(Boolean).join(' '),
        run: () => reveal(parentTask, control)
      });
    }
    open('Find tools', commands, 'Search by name, property or control…');
  }

  function saveAs() {
    layout.setLeftSection('library');
    const name = byId('inp-tpl-name');
    name.focus();
    name.select();
  }

  byId('btn-project').addEventListener('click', () => layout.setLeftSection('library'), { signal });
  byId('btn-project-save').addEventListener('click', saveAs, { signal });
  byId('btn-find').addEventListener('click', findTools, { signal });
  byId('find-close').addEventListener('click', () => dialog.close(), { signal });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  }, { signal });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    entries = [];
    matches = [];
    results.replaceChildren();
  }, { signal });
  results.addEventListener('click', event => {
    const row = event.target.closest('[data-index]');
    if (row) choose(Number(row.dataset.index));
  }, { signal });
  query.addEventListener('input', render, { signal });
  query.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose(index);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      highlight(index + (event.key === 'ArrowDown' ? 1 : -1));
    }
  }, { signal });
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || !(event.ctrlKey || event.metaKey)) return;
    if ([...document.querySelectorAll('dialog[open], [role="dialog"]')].some(el => el.getClientRects().length)) return;
    const key = event.key.toLowerCase();
    if (key !== 'k' && key !== 's') return;
    event.preventDefault();
    if (key === 'k') findTools();
    else saveAs();
  }, { signal });
  return { syncCatalogs };
}
