import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
await mkdir('.qa/v2-targets',{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
try {
 for(const width of [1440,390,320]) {
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.addInitScript(()=>localStorage.setItem('rebalance-advisor.uiVersion','v2'));
  await page.route('**/api/**',route=>route.fulfill(route.request().url().endsWith('/auth/session')?{json:{user:{email:'qa@example.com'},portfolio:null}}:route.request().url().endsWith('/portfolio')?{json:{ok:true}}:{status:503,json:{error:'offline'}}));
  await page.goto(process.env.QA_URL??'http://localhost:4173');
  await page.getByLabel('포트폴리오 계좌 선택').selectOption('pension-future');
  await page.getByRole('tab',{name:'목표 설정',exact:true}).click();
  const row=page.locator('.v2-target-row').first();
  const name=await row.locator('.asset-link').innerText();
  await row.getByRole('button',{name:/목표 비중 수정/}).click();
  await page.getByRole('spinbutton',{name:/목표비율/}).fill('17.5');
  await page.screenshot({path:`.qa/v2-targets/editor-${width}.png`});
  await page.getByRole('button',{name:'저장',exact:true}).click();
  const updated=page.locator('.v2-target-row').filter({has:page.getByRole('button',{name,exact:true})});
  assert.match(await updated.locator('.v2-target-weight').innerText(),/17.5/);
  await page.screenshot({path:`.qa/v2-targets/list-${width}.png`});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const settings=page.getByRole('button',{name:'사용자 설정',exact:true});
  if(!await settings.isVisible())await page.getByRole('button',{name:'탐색 메뉴',exact:true}).click();
  await settings.click();
  await page.getByRole('radio',{name:'v1 · 기존 UI'}).check();
  await page.getByRole('button',{name:'적용',exact:true}).click();
  assert.equal(await page.locator('.v2-target-list').count(),0);
  const oldRow=page.locator('.table-panel:not(.holdings-panel) tbody tr').filter({has:page.getByRole('button',{name,exact:true})});
  assert.match(await oldRow.innerText(),/17.5%/);
  assert.equal(await oldRow.isVisible(),true);
  await page.close();
 }
 console.log('PASS: v2 edit/save, v1 shared values and table, mobile overflow at 1440/390/320');
} finally { await browser.close(); }
