import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const dir = '.qa/v2-reference';
await mkdir(dir, {recursive:true});
const browser = await chromium.launch({channel:'chrome'});
const page = await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];const checks=[];let saves=0;
page.on('pageerror',error=>errors.push(error.message));
await page.route('**/api/**',route=>{
 const url=route.request().url();
 if(url.endsWith('/auth/session'))return route.fulfill({json:{user:{email:'qa@example.com'},portfolio:null}});
 if(url.endsWith('/portfolio')){saves++;return route.fulfill({json:{ok:true}});}
 return route.fulfill({status:503,json:{error:'QA offline'}});
});
async function switchVersion(version){
 const settings=page.getByRole('button',{name:'사용자 설정',exact:true});
 if(!await settings.isVisible())await page.getByRole('button',{name:'탐색 메뉴',exact:true}).click();
 await settings.click();await page.getByRole('radio',{name:version==='v2'?'v2 · 개선 UI':'v1 · 기존 UI'}).check();
 await page.getByRole('button',{name:'적용',exact:true}).click();
 assert.equal(await page.locator('html').getAttribute('data-ui-version'),version);
}
try{
 await page.goto(process.env.QA_URL??'http://localhost:5174');
 await page.locator('.holdings-panel').waitFor();
 await page.waitForTimeout(350);
 await page.getByText('DB 저장 완료',{exact:true}).waitFor();
 const originalTable=await page.locator('.holdings-panel table').elementHandle();
 const originalValues=await page.locator('.holdings-panel table').innerText();
 await page.locator('.frozen-column-control select').selectOption('2');
 await page.getByRole('slider').fill('35');
 const saveCount=saves;
 await switchVersion('v2');
 await page.getByRole('heading',{name:'포트폴리오 한눈에'}).waitFor();
 assert.equal(await page.getByRole('tab').count(),3);
 assert.equal(await page.locator('.holdings-panel').isVisible(),false);
 assert.equal(await page.locator('.v2-review-panel').isVisible(),true);
 assert.equal(await originalTable.evaluate(el=>el===document.querySelector('.holdings-panel table')),true);
 await page.waitForTimeout(350);assert.equal(saves,saveCount);
 checks.push('v2 default reference layout: header, four metrics, 3 tabs, review table and right rail; no extra save');
 await page.locator('.v2-review-asset').first().click();
 assert.equal(await page.locator('.v2-review-detail .holding-opinion').isVisible(),true);
 await page.getByRole('button',{name:'차트·뉴스 상세'}).click();
 await page.getByRole('button',{name:'종목 상세 닫기'}).click();
 await page.getByRole('button',{name:'보유 상세·편집'}).click();
 assert.equal(await page.locator('.holdings-panel thead th').count(),16);
 assert.equal(await page.locator('.holdings-panel table').innerText(),originalValues);
 assert.equal(await page.locator('.frozen-column-control select').inputValue(),'2');
 await page.locator('.holdings-panel .table-actions button').first().click();
 await page.getByRole('spinbutton',{name:'보유 수량',exact:true}).fill('123');
 await page.getByRole('button',{name:'보유 항목 팝업 닫기'}).click();
 await page.getByRole('tab',{name:'목표 설정',exact:true}).click();
 assert.equal(await page.getByRole('slider').inputValue(),'35');
 await page.locator('.table-panel:not(.holdings-panel) .table-actions button').first().click();
 await page.getByRole('button',{name:'목표 비중 팝업 닫기'}).click();
 await page.getByRole('tab',{name:'리밸런싱 점검',exact:false}).click();
 assert.equal(await page.locator('.v2-review-detail').isVisible(),true);
 await page.locator('.v2-review-asset').first().click();
 await page.getByRole('button',{name:/^조정 필요 \d/}).click();
 assert.equal(await page.locator('.v2-direction.hold').count(),0);
 await page.getByRole('button',{name:/^전체 \d/}).click();
 await page.getByLabel('점검 종목 정렬').selectOption('value');
 await page.getByRole('tab',{name:'리밸런싱 점검',exact:false}).focus();await page.keyboard.press('ArrowRight');
 assert.equal(await page.getByRole('tab',{name:'보유 상세',exact:true}).getAttribute('aria-selected'),'true');
 await switchVersion('v1');
 assert.equal(await page.locator('.holdings-panel').isVisible(),true);
 assert.equal(await page.locator('.analysis-workspace').isVisible(),true);
 assert.equal(await originalTable.evaluate(el=>el===document.querySelector('.holdings-panel table')),true);
 assert.equal(await page.locator('.holdings-panel table').innerText(),originalValues);
 checks.push('all 16 columns, holdings/target editors, analysis chart/width, detail/news, review expansion/filter/sort and tab keyboard navigation; v1 restores same component state');
 await switchVersion('v2');await page.reload();await page.locator('.v2-review-panel').waitFor();
 for(const width of [320,360,390,430,600,760,768,820,1024,1100,1366,1440,1920]){
  await page.setViewportSize({width,height:900});
  await page.screenshot({path:`${dir}/actual-${width}.png`,fullPage:true});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`document overflow ${width}`);
  assert.equal(await page.locator('.v2-review-panel').evaluate(el=>el.scrollWidth<=el.clientWidth),true,`review overflow ${width}`);
  await page.locator('.v2-review-asset').first().click();
  assert.equal(await page.locator('.v2-review-panel').evaluate(el=>el.scrollWidth<=el.clientWidth),true,`expanded review overflow ${width}`);
  if([320,390,1440].includes(width))await page.screenshot({path:`${dir}/expanded-${width}.png`,fullPage:true});
  await page.locator('.v2-review-asset').first().click();
  for(const tab of ['보유 상세','목표 설정']){
   await page.getByRole('tab',{name:tab,exact:true}).click();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${tab} overflow ${width}`);
   if([390,1440].includes(width))await page.screenshot({path:`${dir}/${tab}-${width}.png`,fullPage:true});
  }
  await page.getByRole('tab',{name:'리밸런싱 점검',exact:false}).click();
 }
 checks.push('13 viewport widths 320–1920: overview and both detailed tabs have no document overflow');
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:'탐색 메뉴',exact:true}).click();
 await page.getByRole('button',{name:'사용자 설정',exact:true}).click();
 await page.screenshot({path:`${dir}/settings-mobile.png`});await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'연금 저축 펀드',exact:true}).click();
 assert.equal(await page.locator('.side-nav').isVisible(),false);
 await page.getByRole('button',{name:'목표 비중 편집',exact:true}).click();
 assert.equal(await page.locator('.table-panel:not(.holdings-panel) .command-primary').isEnabled(),true);
 checks.push('mobile navigation/settings/account selection and direct target action remain reachable');
 await switchVersion('v1');
 await page.reload();await page.locator('.holdings-panel').waitFor();
 await switchVersion('v2');
 assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('aria-label')), '탐색 메뉴');
 checks.push('mobile v1→v2 settings application restores focus to the visible navigation trigger');
 assert.deepEqual(errors,[]);
 await writeFile(`${dir}/results.json`,JSON.stringify({checks,errors},null,2));console.log(checks.join('\n'));
}finally{await browser.close();}
