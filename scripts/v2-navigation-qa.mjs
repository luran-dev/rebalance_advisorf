import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const dir = '.qa/v2-navigation';
await mkdir(dir, {recursive:true});
const browser = await chromium.launch({channel:'chrome'});
const checks=[];
try {
 for (const width of [1440,390,320]) {
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.addInitScript(()=>localStorage.setItem('rebalance-advisor.uiVersion','v2'));
  await page.route('**/api/**',route=>route.fulfill(route.request().url().endsWith('/auth/session')?{json:{user:{email:'qa@example.com'},portfolio:null}}:route.request().url().endsWith('/portfolio')?{json:{ok:true}}:{status:503,json:{error:'offline'}}));
  await page.goto(process.env.QA_URL??'http://localhost:5174');
  await page.locator('.v2-review-panel').waitFor();
  await page.getByLabel('포트폴리오 계좌 선택').selectOption('pension-future');
  await page.getByRole('tab',{name:'보유 상세',exact:true}).click();
  const table=await page.locator('.holdings-panel table').elementHandle();
  await page.locator('.frozen-column-control select').selectOption('2');
  await page.getByRole('button',{name:'목표 비중 편집',exact:true}).click();
  await page.getByLabel('포트폴리오 계좌 선택').selectOption('irp-future');
  assert.equal(await page.getByRole('tab',{name:'목표 설정',exact:true}).getAttribute('aria-selected'),'true');
  const back=page.getByRole('button',{name:'계좌 상세로 돌아가기',exact:true});
  assert.equal(await back.count(),1,'target setup needs an explicit return action');
  await page.evaluate(async()=>{
    await new Promise(requestAnimationFrame);
    const main=document.querySelector('.main-content');
    main.scrollTop=main.scrollHeight;
    window.scrollTo(0,document.documentElement.scrollHeight);
    await new Promise(requestAnimationFrame);
  });
  assert.ok(await page.evaluate(()=>Math.max(document.querySelector('.main-content').scrollTop,window.scrollY))>400,'test must scroll past the header');
  const bounds=await page.getByRole('tablist',{name:'포트폴리오 보기'}).boundingBox();
  assert.ok(bounds && bounds.y>=-1 && bounds.y+bounds.height<=900,'tabs must stay in viewport while scrolled');
  const backBounds=await back.boundingBox();
  assert.ok(backBounds && backBounds.y>=-1 && backBounds.y+backBounds.height<=900,'return must stay visible while scrolled');
  await page.screenshot({path:`${dir}/targets-scrolled-${width}.png`});
  await back.click();
  assert.equal(await page.getByRole('tab',{name:'보유 상세',exact:true}).getAttribute('aria-selected'),'true');
  assert.equal(await page.getByLabel('포트폴리오 계좌 선택').inputValue(),'irp-future');
  assert.equal(await table.evaluate(el=>el===document.querySelector('.holdings-panel table')),true);
  assert.equal(await page.locator('.frozen-column-control select').inputValue(),'2');
  await page.waitForFunction(()=>document.activeElement?.id==='v2-tab-holdings');
  await page.getByRole('tab',{name:/리밸런싱 점검/}).click();
  await page.getByRole('tab',{name:'목표 설정',exact:true}).click();
  await page.getByRole('button',{name:'목표 비중 편집',exact:true}).click();
  await page.getByLabel('포트폴리오 계좌 선택').selectOption('all');
  await back.click();
  assert.equal(await page.getByRole('tab',{name:/리밸런싱 점검/}).getAttribute('aria-selected'),'true');
  assert.equal(await page.getByLabel('포트폴리오 계좌 선택').inputValue(),'all');
  await page.screenshot({path:`${dir}/returned-${width}.png`});
  checks.push(`${width}px: holdings→targets→different account→back restores holdings, same table/frozen state; review→targets→repeat entry→back restores review; sticky tabs/return remain visible`);
  await page.close();
 }
 await writeFile(`${dir}/results.json`,JSON.stringify(checks,null,2));console.log(checks.join('\n'));
} finally {await browser.close();}
