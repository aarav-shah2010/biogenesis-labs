import {strict as assert} from 'node:assert';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {modeledIdeas, needleFree} from '../data/needle-free.mjs';
import {identity} from '../data/assessment.mjs';

const url=process.env.STUDIO_URL||'http://127.0.0.1:4176';
const browser=await chromium.launch({
  headless:true,
  executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
});
const dir=new URL('../test-results/',import.meta.url);
await mkdir(dir,{recursive:true});
const problems=[];
const external=[];
const context=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce',acceptDownloads:true});
await context.route('**/*',route=>{
  const request=route.request().url();
  if(request.startsWith(url+'/')||request===url)return route.continue();
  if(/^https?:/.test(request))external.push(request);
  return route.abort();
});
const page=await context.newPage();
page.on('pageerror',err=>problems.push(err.message));
page.on('response',response=>{if(response.status()>=400)problems.push(response.status()+' '+response.url());});
async function go(hash,heading){
  await page.goto(url+'/#/'+hash);
  await page.getByRole('heading',{name:heading,level:1}).waitFor();
}
async function screenshot(file,target=page){
  await target.screenshot({path:new URL(file+'.png',dir).pathname,animations:'disabled'});
}
try{
  await go('','Biosensors without the needle.');
  assert.equal(await page.locator('.needle-card').count(),needleFree.length);
  assert.equal(await page.getByRole('link',{name:/KidneySnap|OxalateLens|KetoneCheck/}).count(),0);
  for(const idea of modeledIdeas){
    await go(`idea/${idea.id}`,idea.headline);
    if(idea.id==='afterdark'){
      await page.getByRole('button',{name:'Turn to next well'}).click();
      await page.getByRole('status').filter({hasText:'Darker color'}).waitFor();
      await page.getByRole('button',{name:'Turn to next well'}).click();
      await page.getByRole('status').filter({hasText:'Paler color'}).waitFor();
    }
    await page.getByRole('button',{name:idea.challenge[1],exact:true}).click();
    await page.getByRole('status').filter({hasText:idea.demo[1].status}).waitFor();
    await page.getByRole('link',{name:'3D model',exact:true}).click();
    await page.locator('.viewer-viewport canvas').waitFor();
    await page.getByText('Loading assembly…').waitFor({state:'hidden'});
    await page.getByRole('slider',{name:'Explosion distance',exact:true}).press('End');
    await page.getByLabel('Select component').selectOption({index:1});
    await page.getByRole('button',{name:'Signal flow'}).click();
    if(idea.id==='sipsense'){
      const gallery=page.getByRole('group',{name:'Assembly components'});
      const presets=page.getByRole('group',{name:'Assembly presets'});
      await presets.getByRole('button',{name:'Optical paths'}).click();
      await page.getByLabel('Signal channel').selectOption('reference');
      assert.equal(await page.getByLabel('Signal channel').inputValue(),'reference');
      await gallery.getByRole('button',{name:/Light baffle/i}).click();
      await page.getByRole('heading',{name:/Light baffle/i,level:3}).waitFor();
      await page.getByRole('button',{name:'Focus component'}).click();
      await presets.getByRole('button',{name:'Cutaway'}).click();
      await page.getByRole('slider',{name:'Cut position'}).press('End');
      await page.getByRole('button',{name:'Turntable'}).click();
      await page.getByRole('group',{name:'Camera views'}).getByRole('button',{name:'Top'}).click();
      assert.equal(await page.getByRole('button',{name:'Turntable'}).getAttribute('aria-pressed'),'false');
      await page.getByRole('button',{name:'Reset camera'}).click();
      assert.equal(await presets.getByRole('button',{name:'Assembled'}).getAttribute('aria-pressed'),'true');
      await page.getByText('11 parts · 5 printable').waitFor();
    }
    await screenshot(idea.id+'-assembly');
    await page.getByRole('link',{name:'Build & test',exact:true}).click();
    await page.getByRole('link',{name:/Complete engineering package/}).waitFor();
  }
  for(const idea of needleFree.filter(idea=>!idea.demo)){
    await go(`idea/${idea.id}`,idea.headline);
    await page.getByRole('heading',{name:'How it detects the molecule'}).waitFor();
    await page.getByRole('link',{name:'Build & test',exact:true}).click();
    await page.getByRole('heading',{name:'Sources and prior work'}).waitFor();
  }
  const sip=modeledIdeas.find(idea=>idea.id==='sipsense');
  await go('idea/sipsense/build',sip.headline);
  const fitCheck=page.getByRole('checkbox',{name:/Print a fit sample/});
  await fitCheck.check();
  await page.reload();
  await fitCheck.waitFor();
  assert.equal(await fitCheck.isChecked(),true);
  await fitCheck.uncheck();
  await page.getByRole('button',{name:'Try simulated data'}).click();
  await page.getByText('Simulated data · software walkthrough', {exact:false}).waitFor();
  assert.match(await page.getByRole('row').filter({hasText:'colored'}).innerText(),/0\.967.*0\.092/s);
  const [benchDownload]=await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link',{name:'Export validation results'}).click(),
  ]);
  assert.equal(benchDownload.suggestedFilename(),'sipsense-simulated-results.csv');
  assert.match(await readFile(await benchDownload.path(),'utf8'),/simulated/i);
  await page.getByLabel('Import bench CSV').setInputFiles({name:'invalid.csv',mimeType:'text/csv',buffer:Buffer.from('bad,header')});
  await page.getByRole('alert').filter({hasText:'eight column headings'}).waitFor();
  const {exampleBench}=await import('../src/sipsenseBench.mjs');
  await page.getByLabel('Import bench CSV').setInputFiles({name:'test-fixture.csv',mimeType:'text/csv',buffer:Buffer.from(exampleBench)});
  await page.getByText('Imported bench CSV · provenance supplied by the team',{exact:false}).waitFor();
  await screenshot('sipsense-bench');
  await go('tsa','Give the judge a test to run.');
  for(const title of ['Engineering drawings','TSA portfolio draft']){
    const link=page.getByRole('link',{name:title,exact:true});
    const response=await context.request.get(url+await link.getAttribute('href'));
    assert.equal(response.status(),200);
    assert.equal((await response.body()).subarray(0,5).toString(),'%PDF-');
  }
  await go('','Biosensors without the needle.');
  await screenshot('home');
  await go('explore','Concept Explorer');
  await page.getByRole('textbox',{name:'Search concepts'}).fill('MMP-9');
  assert.equal(await page.locator('.concept-card').count(),1);
  await page.getByRole('button',{name:'Reset filters'}).click();
  assert.equal(await page.locator('.concept-card').count(),7);
  await page.getByLabel('Estimated minimum cost').selectOption('100');
  await page.getByLabel('Build complexity').selectOption('1');
  assert.equal(await page.locator('.concept-card').count(),3);
  for(const item of identity){
    await go(`concept/${item.id}`,item.name);
    await page.getByRole('button',{name:'Research',exact:true}).click();
    await page.locator('.text-panel .lead').waitFor();
    await page.getByRole('link',{name:'Mechanism',exact:true}).click();
    await page.locator('.stage-buttons button').nth(2).click();
    await page.getByRole('link',{name:'Digital twin',exact:true}).click();
    await page.getByText('Within simulated measurement envelope').waitFor();
    await page.getByRole('slider',{name:'Detector noise',exact:true}).press('End');
    await page.getByText('Invalid measurement · result withheld').waitFor();
    await page.getByRole('button',{name:'Reset simulation'}).click();
    if(item.id==='nephroratio'){
      await page.getByRole('slider',{name:'Secondary reference level',exact:true}).press('Home');
      await page.getByText('Withheld when either channel fails its guard.').waitFor();
      await page.getByRole('button',{name:'Reset simulation'}).click();
      await screenshot('digital-twin');
    }
    await page.getByRole('link',{name:'3D assembly',exact:true}).click();
    await page.locator('.viewer-viewport canvas').waitFor();
    await page.getByText('Loading assembly…').waitFor({state:'hidden'});
    await page.getByRole('slider',{name:'Explosion distance',exact:true}).press('End');
    await page.getByRole('slider',{name:'Enclosure opacity',exact:true}).press('Home');
    await page.getByRole('button',{name:'Section',exact:true}).click();
    await page.getByRole('slider',{name:'Cut position',exact:true}).press('ArrowRight');
    await page.getByRole('button',{name:'Dimensions',exact:true}).click();
    await page.getByLabel('Select component').selectOption('tcs34725');
    await page.getByRole('heading',{name:'Adafruit #1334 color sensor'}).waitFor();
    await page.getByRole('button',{name:'Focus component'}).click();
    await page.getByRole('button',{name:'Reset camera'}).click();
    await page.getByRole('button',{name:'Signal flow'}).click();
    await page.getByRole('button',{name:'Section',exact:true}).click();
    if(item.id==='glucotrace')await screenshot('assembly');
    await page.getByRole('link',{name:'CAD files',exact:true}).click();
    const trigger=page.getByRole('link',{name:/Complete engineering package/});
    const [download]=await Promise.all([page.waitForEvent('download'),trigger.click()]);
    assert.equal(download.suggestedFilename(),'engineering-package.zip');
  }
  await go('engineering/display-glucotrace','Engineering Workbench');
  await page.getByRole('heading',{name:'GlucoTrace exhibition',exact:true}).waitFor();
  await page.getByText('Loading assembly…').waitFor({state:'hidden'});
  await go('engineering/display-nephroratio','Engineering Workbench');
  await page.getByRole('heading',{name:'NephroRatio exhibition',exact:true}).waitFor();
  await page.getByText('Loading assembly…').waitFor({state:'hidden'});
  for(const item of identity){
    await go('ml/'+item.id,'Machine Learning Lab');
    await page.getByText('Held-out source groups').waitFor();
    await page.getByRole('heading',{name:'Synthetic inference sandbox'}).waitFor();
    await page.locator('.inference-panel input').first().fill('-999999');
    await page.getByText('Outside the synthetic feature bounds. Prediction withheld.').waitFor();
    await page.getByRole('button',{name:'Reset synthetic features'}).click();
    await page.locator('.inference-panel').getByText('Ridge model',{exact:true}).waitFor();
  }
  await go('live','Live Sensor Lab');
  await page.getByRole('button',{name:'Load example'}).click();
  await page.getByRole('heading',{name:'Simulated result'}).waitFor();
  await page.getByRole('button',{name:'White-normalized'}).click();
  await page.getByRole('button',{name:'Replay recording'}).click();
  await page.getByRole('button',{name:'Stop replay'}).waitFor();
  await page.getByRole('heading',{name:'Simulated result'}).waitFor();
  await page.getByRole('button',{name:'Stop replay'}).click();
  await page.getByRole('button',{name:'Run simulation'}).click();
  await page.getByRole('button',{name:'Stop simulation'}).waitFor();
  await page.getByRole('heading',{name:'Simulated result'}).waitFor();
  await page.getByRole('button',{name:'Stop simulation'}).click();
  await page.getByLabel('Experiment note').fill('Browser verification sample');
  await page.getByRole('button',{name:'Add note'}).click();
  await page.getByText('Browser verification sample').waitFor();
  const [exported]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Export CSV'}).click()]);
  assert.match(exported.suggestedFilename(),/optical\.csv$/);
  await screenshot('live');
  // A fake USB stream tests transport, decoder resynchronization and provenance. No physical read is claimed.
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'serial',{configurable:true,value:{
      requestPort:async()=>{
        const profile='glucotrace';
        const lines=[0,1].map(seq=>JSON.stringify({
          schema:'biogenesis/v1',origin:'device',device_id:'qa-virtual-port',run_id:'qa',profile,seq,
          t_ms:seq*510,saturation:21504,gain:4,integration_ms:50.4,units:'count',
          station:seq?'white':'signal',raw:[6000,7000,5500,11000+(seq*2000)],dark:[40,45,42,48],
        })).join('\n')+'\n';
        let stream;
        let timeout;
        return {
          open:async()=>{
            stream=new ReadableStream({
              start(controller){
                const enc=new TextEncoder();
                controller.enqueue(enc.encode(lines.slice(0,43)));
                timeout=setTimeout(()=>controller.enqueue(enc.encode(lines.slice(43))),30);
              },
              cancel(){clearTimeout(timeout);},
            });
          },
          get readable(){return stream;},
          close:async()=>{},
        };
      },
    }});
  });
  await page.reload();
  await page.getByRole('button',{name:'Connect USB'}).click();
  await page.getByText('qa-virtual-port',{exact:true}).waitFor();
  await page.getByText('White capture #1',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Disconnect USB'}).click();
  await page.getByRole('button',{name:'Connect USB',exact:true}).waitFor();
  await page.locator('.live-log li').filter({hasText:'Serial session ended.'}).waitFor();
  await go('compare','Comparison Center');
  await page.getByLabel('GlucoTrace',{exact:true}).uncheck();
  assert.ok(!(await page.locator('tbody tr').first().textContent()).includes('GlucoTrace'));
  await page.getByLabel('GlucoTrace',{exact:true}).check();
  await go('decision','Decision Room');
  await page.getByRole('heading',{name:'GlucoTrace',level:2}).waitFor();
  await page.getByLabel('Access to teacher-supervised facilities').uncheck();
  await page.getByRole('heading',{name:'No concept meets the current constraints'}).waitFor();
  await page.getByRole('button',{name:'Reset assumptions'}).click();
  await screenshot('decision');
  await go('competition','Competition Strategy');
  await page.getByRole('link',{name:'Healthcare impact',exact:true}).first().click();
  await page.getByRole('heading',{name:'Every demo teaches one decision clinicians already worry about'}).waitFor();
  assert.ok(await page.locator('.detail-card').count()>=15);
  await page.getByRole('link',{name:'Download healthcare impact guide'}).waitFor();
  await page.getByRole('link',{name:'Why it could win',exact:true}).click();
  await page.getByRole('heading',{name:'GlucoTrace judging case'}).waitFor();
  await page.getByRole('link',{name:'Bolder ideas',exact:true}).click();
  assert.equal(await page.locator('.bold-idea').count(),5);
  await page.getByRole('heading',{name:'RatioLock',exact:true}).waitFor();
  await page.getByRole('link',{name:'Read the NephroRatio judging case'}).click();
  await page.getByRole('heading',{name:'NephroRatio judging case'}).waitFor();
  await page.getByLabel('Preparation concept').selectOption('ferriscope');
  await page.getByRole('heading',{name:'FerriScope judging case'}).waitFor();
  await page.getByRole('link',{name:'Download portfolio guide'}).waitFor();
  await page.getByRole('link',{name:'Official rules',exact:true}).click();
  await page.getByRole('heading',{name:'Rules and rating form'}).waitFor();
  await page.getByRole('link',{name:'Mock judge'}).click();
  await page.getByRole('button',{name:'Show explanation guide'}).click();
  await page.getByRole('button',{name:'Can defend'}).click();
  await page.getByText('Self-assessed 1 of 20 questions.').waitFor();
  await page.getByRole('button',{name:'Next question'}).click();
  await page.getByText('Question 2 of 20').waitFor();
  await page.getByRole('link',{name:'Roadmap'}).click();
  assert.equal(await page.locator('.timeline [role=listitem]').count(),7);
  await page.getByLabel('Physical fabrication',{exact:true}).check();
  await page.getByRole('link',{name:'Exhibit design'}).click();
  assert.ok(await page.getByRole('link',{name:/Scaled exhibit package/}).count()===2);
  await go('library','Research Library');
  await page.getByRole('textbox',{name:'Search references'}).fill('10.1038/s41598-020-71977-w');
  await page.getByText('1 source records').waitFor();
  await go('downloads','Download Center');
  await page.getByRole('textbox',{name:'Search downloads'}).fill('firmware starter');
  await page.getByRole('link',{name:/Pico optical firmware starter/}).waitFor();
  const mobile=await context.newPage({viewport:{width:390,height:844}});
  await mobile.setViewportSize({width:390,height:844});
  await mobile.goto(url);
  await mobile.getByRole('heading',{name:'Biosensors without the needle.'}).waitFor();
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),390);
  await screenshot('home-mobile',mobile);
  await mobile.getByRole('button',{name:'Open navigation'}).click();
  await mobile.getByText('Original workspaces',{exact:true}).click();
  await mobile.getByRole('link',{name:'Decision Room',exact:true}).first().click();
  await mobile.getByRole('heading',{name:'Decision Room',level:1}).waitFor();
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(problems,[]);
  assert.deepEqual(external,[]);
  const catalog=await (await context.request.get(url+'/asset-catalog.json')).json();
  for(const file of catalog){
    const response=await context.request.head(url+file.url);
    assert.ok(response.ok(),file.url);
    assert.equal(Number(response.headers()['content-length']),file.bytes,file.url);
  }
  console.log(`Passed six needle-free routes, SipSense bench CSV, 7 original concept routes, 12 assemblies, twins, ML inference, live CSV/replay/export, simulated Web Serial, decision gates, judge mode, mobile layout, and ${catalog.length} HTTP download checks.`);
}catch(error){
  await screenshot('browser-failure').catch(()=>{});
  await writeFile(new URL('browser-errors.json',dir),JSON.stringify({problems,external},null,2));
  throw error;
}finally{await browser.close();}
