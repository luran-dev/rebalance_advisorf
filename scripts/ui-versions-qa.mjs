import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const output = '.qa/ui-versions';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const errors = [];
const results = [];
let saves = 0;
page.on('pageerror', error => errors.push(error.message));
await context.route('**/api/**', async route => {
  const url = route.request().url();
  if (url.endsWith('/auth/session')) return route.fulfill({ json: { user: { email: 'ui-qa@example.com' }, portfolio: null } });
  if (url.endsWith('/portfolio')) {
    saves++;
    return route.fulfill({ json: { ok: true } });
  }
  return route.fulfill({ status: 503, json: { error: 'QA offline' } });
});
const version = () => page.locator('html').getAttribute('data-ui-version');
const appearance = () => page.evaluate(() => ({
  background: getComputedStyle(document.body).backgroundColor,
  tableHeader: getComputedStyle(document.querySelector('.holdings-panel thead')).backgroundColor,
  panelShadow: getComputedStyle(document.querySelector('.holdings-panel')).boxShadow,
}));
const openSettings = async () => {
  const settings = page.getByRole('button', { name: '사용자 설정', exact: true });
  if (!await settings.isVisible()) await page.getByRole('button', { name: '탐색 메뉴', exact: true }).click();
  await settings.click();
};
async function choose(next) {
  await openSettings();
  await page.getByRole('radio', { name: next === 'v2' ? 'v2 · 개선 UI' : 'v1 · 기존 UI' }).check();
  await page.getByRole('button', { name: '적용', exact: true }).click();
  assert.equal(await version(), next);
}
try {
  await page.goto(process.env.QA_URL ?? 'http://localhost:5174');
  await page.locator('.holdings-panel').waitFor({ state: 'attached' });
  await page.getByText('DB 저장 완료', { exact: true }).waitFor();
  assert.equal(await version(), 'v1');
  await openSettings();
  await page.getByRole('radio', { name: 'v2 · 개선 UI' }).check();
  await page.getByRole('button', { name: '취소', exact: true }).click();
  assert.equal(await version(), 'v1');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), '사용자 설정');
  await openSettings();
  await page.getByRole('radio', { name: 'v2 · 개선 UI' }).check();
  await page.keyboard.press('Escape');
  assert.equal(await version(), 'v1');
  await openSettings();
  await page.getByRole('radio', { name: 'v2 · 개선 UI' }).check();
  await page.getByRole('button', { name: '사용자 설정 닫기' }).click();
  assert.equal(await version(), 'v1');
  results.push('default v1; cancel, close and Escape discard draft; focus returns');

  await page.getByRole('button', { name: '연금 저축 펀드', exact: true }).click();
  const table = page.locator('.holdings-panel table');
  await page.locator('.holdings-panel .sort-header-button').first().click();
  await page.locator('.frozen-column-control select').selectOption('2');
  await page.getByRole('slider').fill('35');
  const v1Appearance = await appearance();
  const before = await table.textContent();
  const metrics = await page.locator('.metric-grid').textContent();
  const sort = await table.locator('th[aria-sort]').evaluateAll(nodes => nodes.map(n => n.getAttribute('aria-sort')));
  const node = await table.elementHandle();
  const initialSaves = saves;
  await choose('v2');
  assert.deepEqual(await appearance(), {
    background: 'rgb(247, 248, 250)',
    tableHeader: 'rgb(242, 244, 247)',
    panelShadow: 'none',
  });
  assert.notDeepEqual(await appearance(), v1Appearance);
  assert.equal(await table.textContent(), before);
  assert.equal(await page.locator('.metric-grid').textContent(), metrics);
  assert.equal(await node.evaluate(n => n === document.querySelector('.holdings-panel table')), true);
  assert.equal(await page.locator('.frozen-column-control select').inputValue(), '2');
  assert.equal(await page.locator('.panel-size-control input').inputValue(), '35');
  assert.deepEqual(await table.locator('th[aria-sort]').evaluateAll(nodes => nodes.map(n => n.getAttribute('aria-sort'))), sort);
  assert.equal(await table.locator('thead th').count(), 16);
  await page.waitForTimeout(350);
  assert.equal(saves, initialSaves);
  await choose('v1');
  assert.deepEqual(await appearance(), v1Appearance);
  assert.equal(await table.textContent(), before);
  results.push('apply immediately changes rendered background, table header and panel shadow; v1 restores original styles');
  results.push('v1↔v2 preserves table instance, all 16 columns, metrics, account, sorting, frozen columns and panel width; no portfolio save');

  await choose('v2');
  await page.reload();
  await page.locator('.holdings-panel').waitFor({ state: 'attached' });
  assert.equal(await version(), 'v2');
  results.push('v2 restored after reload');

  for (const width of [320, 360, 390, 430, 600, 768, 820, 1024, 1366, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot({ path: `${output}/v2-${width}.png`, fullPage: true });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `overflow ${width}`);
    await openSettings();
    await page.screenshot({ path: `${output}/settings-${width}.png` });
    await page.keyboard.press('Escape');
  }
  results.push('11 viewport widths 320–1920: no document overflow; settings reachable');
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const label of ['계좌 관리', '종목 관리', '데이터 관리']) {
    await page.getByRole('button', { name: label, exact: true }).click();
    await page.getByRole('heading', { name: label, exact: true }).waitFor();
    await page.screenshot({ path: `${output}/${label}-v2.png`, fullPage: true });
  }
  results.push('all three management views reachable in v2');

  for (const ui of ['v1', 'v2']) {
    await choose(ui);
    await page.getByRole('button', { name: '연금 저축 펀드', exact: true }).click();
    if (ui === 'v2') await page.getByRole('tab', { name: '보유 상세', exact: true }).click();
    await page.locator('.holdings-panel .table-actions button').first().click();
    const quantity = page.getByRole('spinbutton', { name: '보유 수량', exact: true });
    const originalQuantity = await quantity.inputValue();
    await quantity.fill(String(Number(originalQuantity) + 1));
    await page.evaluate(() => document.querySelector('[aria-label="사용자 설정"]').click());
    assert.equal(await page.locator('.ui-settings-dialog').count(), 0);
    assert.equal(await quantity.inputValue(), String(Number(originalQuantity) + 1));
    await quantity.fill(originalQuantity);
    await page.getByRole('button', { name: '저장', exact: true }).click();
    if (ui === 'v2') await page.getByRole('tab', { name: '목표 설정', exact: true }).click();
    await page.locator('.table-panel:not(.holdings-panel) .table-actions button').first().click();
    await page.getByRole('button', { name: '목표 비중 팝업 닫기' }).click();
    if (ui === 'v2') await page.getByRole('tab', { name: '보유 상세', exact: true }).click();
    await page.locator('.holdings-panel .asset-link').first().click();
    await page.getByRole('button', { name: '종목 상세 닫기' }).waitFor();
    assert.equal(await page.locator('.period-control button').count(), 5);
    assert.equal(await page.locator('.news-link-row a').count(), 2);
    await page.locator('.period-control button').last().click();
    await page.screenshot({ path: `${output}/detail-${ui}.png` });
    await page.getByRole('button', { name: '종목 상세 닫기' }).click();
    await page.getByRole('button', { name: '현재가 갱신', exact: true }).click();
    await page.getByRole('button', { name: '현재가 갱신', exact: true }).waitFor({ state: 'visible' });
    await page.getByRole('button', { name: '환율 갱신', exact: true }).click();
    await page.getByRole('button', { name: '데이터 관리', exact: true }).click();
    await page.evaluate(() => { window.showSaveFilePicker = undefined; });
    const downloaded = page.waitForEvent('download');
    await page.getByRole('button', { name: '백업 내보내기' }).click();
    const download = await downloaded;
    const backupPath = `${output}/backup-${ui}.json`;
    await download.saveAs(backupPath);
    await page.getByLabel('백업 파일 선택').setInputFiles(backupPath);
    await page.getByText(/파일에서 데이터를 복구했습니다/).waitFor();
    results.push(`${ui}: holding edit/save, edit guard preserves draft, target dialog, detail/period/news, refresh and backup roundtrip`);
  }
  await openSettings();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => !!document.activeElement?.closest('dialog')), true);
  }
  await page.keyboard.press('Escape');
  results.push('settings keyboard focus stays in modal; Escape exits');

  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === 'rebalance-advisor.uiVersion') throw new DOMException('QA blocked', 'QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  await choose('v1');
  assert.match(await page.locator('.ui-preference-status').innerText(), /설정을 저장할 수 없어/);
  results.push('storage write failure keeps selected UI and displays persistence warning');
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('QA blocked storage', 'SecurityError'); }
    });
  });
  await page.reload();
  await page.locator('.holdings-panel').waitFor({ state: 'attached' });
  assert.equal(await version(), 'v1');
  await choose('v2');
  assert.match(await page.locator('.ui-preference-status').innerText(), /설정을 저장할 수 없어/);
  await page.getByRole('tab', { name: '보유 상세', exact: true }).click();
  await page.getByRole('button', { name: '환율 갱신', exact: true }).click();
  await page.getByText(/환율 상태:.*실패/).waitFor();
  results.push('globally blocked localStorage: dashboard loads v1, v2 applies with warning, refresh completes');
  await context.route('**/api/auth/logout', route => route.fulfill({ json: { ok: true } }));
  await page.locator('.logout-button').click();
  await page.locator('.auth-page').waitFor();
  assert.equal(await version(), null);
  results.push('logout removes version styling from authentication screen');
  assert.deepEqual(errors, []);
  await writeFile(`${output}/results.json`, JSON.stringify({ results, errors }, null, 2));
  console.log(results.join('\n'));
} finally {
  await browser.close();
}
