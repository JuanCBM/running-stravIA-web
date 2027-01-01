import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,join,extname} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('dist/running-strav-ia-web/browser');
const prefix='/running-stravIA-web/';
const contentTypes={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.woff2':'font/woff2','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
  try{
    const pathname=new URL(req.url,'http://localhost').pathname;
    if(!pathname.startsWith(prefix)){res.writeHead(404);res.end();return;}
    const relative=decodeURIComponent(pathname.slice(prefix.length))||'index.html';
    const path=resolve(root,relative);
    if(!path.startsWith(root+'/')){res.writeHead(403);res.end();return;}
    const data=await readFile(path);res.writeHead(200,{'Content-Type':contentTypes[extname(path)]??'application/octet-stream'});res.end(data);
  }catch{res.writeHead(404);res.end();}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const url='http://127.0.0.1:'+server.address().port+prefix+'#/';
let browser;
const screenshots=process.env.SCREENSHOTS==='1';
try{
  const path=process.env.CHROMIUM_PATH;
  browser=await chromium.launch({...(path?{executablePath:path}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  const data=JSON.parse(await readFile(join(root,'data/athlete.json'),'utf8'));
  const detail=data.activities.find(a=>a.date==='2026-09-27'&&a.splits.length)??data.activities.find(a=>a.splits.length);
  assert.ok(detail,'Real split activity required');
  if(screenshots)await mkdir('docs/screenshots',{recursive:true});
  const viewports=[[320,760],[390,844],[768,1024],[1280,900]];
  const routes=[['','Tu temporada'],['progreso','Progreso'],['entrenos','Entrenos'],['entrenos/'+detail.id,detail.name],['carreras','Carreras y marcas'],['plan','Plan']];
  for(const [width,height] of viewports){
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<820,colorScheme:'light',locale:'es-ES',timezoneId:'Europe/Madrid',reducedMotion:'reduce'});
    const page=await context.newPage();const errors=[];
    page.on('pageerror',e=>errors.push('pageerror: '+e.message));
    page.on('console',msg=>{if(msg.type()==='error')errors.push('console: '+msg.text());});
    page.on('response',resp=>{if(resp.status()>=400)errors.push('response '+resp.status()+' '+resp.url());});
    for(const [route,title] of routes){
      await page.goto(url+route,{waitUntil:'networkidle'});
      await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();
      await page.evaluate(()=>document.fonts.ready);
      const overflow=await page.evaluate(()=>({body:document.body.scrollWidth,doc:document.documentElement.scrollWidth,viewport:innerWidth}));
      assert.ok(overflow.body<=overflow.viewport&&overflow.doc<=overflow.viewport,'Horizontal overflow '+width+' '+route+' '+JSON.stringify(overflow));
      if(screenshots&&((width===320&&route==='')||(width===390&&route==='entrenos')||(width===768&&route==='progreso')||(width===1280&&['','carreras','plan','entrenos/'+detail.id].includes(route)))){
        const name=route.startsWith('entrenos/')?'ficha':route||'inicio';
        await page.screenshot({path:'docs/screenshots/'+width+'-'+name+'.jpg',type:'jpeg',quality:88,fullPage:false,animations:'disabled'});
      }
    }
    await page.goto(url+'entrenos');
    await page.getByRole('heading',{name:'Entrenos',exact:true,level:1}).waitFor();
    await page.getByLabel('Buscar',{exact:true}).fill('media');
    await page.waitForURL(/q=media/);
    await page.getByLabel('Actividad',{exact:true}).selectOption('running');
    await page.waitForURL(/type=running/);
    await page.getByLabel('Orden',{exact:true}).selectOption('distance');
    await page.waitForURL(/sort=distance/);
    const persisted=page.url();
    await page.reload();await page.getByLabel('Buscar',{exact:true}).waitFor();
    assert.equal(await page.getByLabel('Buscar',{exact:true}).inputValue(),'media');
    assert.equal(await page.getByLabel('Orden',{exact:true}).inputValue(),'distance');
    assert.equal(page.url(),persisted);
    await page.getByRole('button',{name:'Limpiar filtros'}).click();
    await page.waitForFunction(()=>!location.hash.includes('?'));
    await page.locator('rs-activity-row a').first().click();await page.waitForURL(/entrenos\/\d/);
    await page.goto(url+'progreso');
    await page.getByRole('button',{name:'Mensual',exact:true}).click();
    await page.getByRole('button',{name:'Periodo anterior'}).click();
    await page.getByRole('button',{name:'Ritmo',exact:true}).click();
    await page.locator('rs-bar-chart button').first().click();
    await page.waitForFunction(()=>document.querySelector('rs-bar-chart button')?.getAttribute('aria-pressed')==='true');
    await page.goto(url);
    const theme=page.getByRole('button',{name:'Cambiar a modo oscuro'});
    await theme.click();await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark');
    await page.reload();await page.getByRole('heading',{name:'Tu temporada',exact:true,level:1}).waitFor();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    // Also verify every route in dark mode.
    for(const [route,title] of routes){
      await page.goto(url+route,{waitUntil:'networkidle'});await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.body.scrollWidth<=innerWidth),true,'Dark overflow '+width+' '+route);
    }
    if(screenshots&&width===390){await page.goto(url);await page.getByRole('heading',{name:'Tu temporada',exact:true,level:1}).waitFor();await page.screenshot({path:'docs/screenshots/390-inicio-oscuro.jpg',type:'jpeg',quality:88,animations:'disabled'});}
    if(width===1280){
      await page.goto(url);await page.reload();await page.getByRole('heading',{name:'Tu temporada',exact:true,level:1}).waitFor();
      await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement?.textContent?.trim()),'Saltar al contenido');await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement?.id),'main-content');
    }
    assert.deepEqual(errors,[],'Browser errors at '+width);
    console.log(width+' px: '+routes.length+' routes × 2 themes, interactions, direct URLs, no horizontal overflow or console errors');
    await context.close();
  }
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
