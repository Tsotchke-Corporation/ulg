import assert from 'node:assert/strict';

// Exercise the same controls a person uses. The rail is outside the two
// inspectors, and observer choices move into the Physics sheet on phones.
export async function showWorkshopTask(page, task) {
  const pane = page.locator(`[data-pane="${task}"]`);
  if (await pane.isVisible()) return;
  const key = page.locator(`[data-task="${task}"]`);
  if (!await key.isVisible()) {
    await page.click('#btn-mobile-insp');
  }
  if (!await pane.isVisible()) await key.click();
  await pane.waitFor({ state: 'visible' });
}

export async function chooseWorkshopOption(page, select, value) {
  const task = await page.locator(select).evaluate(el => el.closest('[data-pane]').dataset.pane);
  await showWorkshopTask(page, task);
  if (task === 'parts') await page.click('[data-inspect="material"]');
  await page.click(`[data-catalog="${select.slice(1)}"]`);
  await page.fill('#find-query', value);
  const rows = page.locator('#find-results [role="option"]');
  const index = await rows.evaluateAll((items, v) => items.findIndex(item => item.dataset.value === v), value);
  assert.ok(index >= 0, `${value} was missing in ${select}`);
  await rows.nth(index).click();
  await page.locator('#workshop-finder').waitFor({ state: 'hidden' });
  assert.equal(await page.locator(select).inputValue(), value);
}
