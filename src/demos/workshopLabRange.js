// Lab controls share the same range, step and formatter for direct entry,
// keyboard nudges and dragging. Some values rebuild an entire lab, so wait
// until release before committing those, keeping the thumb under the pointer.
let nextId = 0;

export function createWorkshopLabRange({
  label, min, max, step, value, formatVal = String, onInput, commitOnRelease = false, signal
}) {
  const row = document.createElement('div');
  row.className = 'field-row';
  const header = document.createElement('div');
  header.className = 'dt-header';
  const caption = document.createElement('label');
  const badge = document.createElement('output');
  badge.className = 'badge';
  const fields = document.createElement('div');
  fields.className = 'lab-range-fields';
  const range = document.createElement('input');
  const numeric = document.createElement('input');
  range.type = 'range';
  numeric.type = 'number';
  range.id = 'ws-lab-range-' + (++nextId);
  numeric.id = range.id + '-value';
  numeric.required = true;
  numeric.setAttribute('aria-label', label + ' value');
  caption.textContent = label;
  caption.htmlFor = range.id;
  badge.htmlFor.add(range.id, numeric.id);
  for (const input of [range, numeric]) {
    input.min = String(min);
    input.max = String(max);
    input.value = String(value);
    input.disabled = min === max;
  }
  range.step = String(step);
  numeric.step = step === 1 ? '1' : 'any';
  header.append(caption, badge);
  fields.append(range, numeric);
  row.append(header, fields);

  function preview(n) {
    const display = formatVal(n);
    badge.textContent = display;
    range.setAttribute('aria-valuetext', display);
  }
  let committed = Number(value);
  function commit(n) {
    if (committed === n) return;
    committed = n;
    onInput(n);
  }
  preview(committed);
  range.addEventListener('input', () => {
    numeric.value = range.value;
    preview(range.valueAsNumber);
    if (!commitOnRelease) commit(range.valueAsNumber);
  }, { signal });
  range.addEventListener('change', () => {
    numeric.value = range.value;
    preview(range.valueAsNumber);
    commit(range.valueAsNumber);
  }, { signal });
  numeric.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      numeric.value = String(committed);
      numeric.blur();
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (numeric.reportValidity()) numeric.blur();
    }
  }, { signal });
  numeric.addEventListener('change', () => {
    if (!numeric.reportValidity()) {
      numeric.value = String(committed);
      return;
    }
    range.value = numeric.value;
    preview(range.valueAsNumber);
    commit(range.valueAsNumber);
  }, { signal });
  return row;
}
