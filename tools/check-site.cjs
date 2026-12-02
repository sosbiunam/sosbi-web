/* Browser validation: dimensions, images, navigation, live content and editor workflows. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const base='http://sosbi.test/';
const seed=JSON.parse(fs.readFileSync(path.join(root,'data/site-content.json'),'utf8'));
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await browser.newPage({reducedMotion:'reduce'}),errors=[];
  await page.route(base+'**',async route=>{
    const url=new URL(route.request().url());let file=path.join(root,decodeURIComponent(url.pathname));
    if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    if(!fs.existsSync(file))return route.fulfill({status:404,body:'Archivo no encontrado'});
    const type={'.html':'text/html; charset=utf-8','.json':'application/json','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff':'font/woff','.woff2':'font/woff2'}[path.extname(file)];
    await route.fulfill({status:200,contentType:type||'application/octet-stream',body:fs.readFileSync(file)});
  });
  page.on('pageerror',e=>errors.push({url:page.url(),message:e.message,stack:e.stack}));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  for(const width of [360,768,1024,1440]){
   await page.setViewportSize({width,height:950});
   for(const file of fs.readdirSync(root).filter(n=>n.endsWith('.html'))){
    await page.goto(base+file);await page.waitForFunction(()=>!!window.SOSBI_CONTENT);
    await page.evaluate(async()=>{
      await Promise.all([...document.images].map(img=>new Promise(resolve=>{img.loading='eager';if(img.complete&&img.naturalWidth)return resolve();img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});setTimeout(resolve,3000);})));
    });
    const info=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,mainScroll:getComputedStyle(document.querySelector('main')).overflowY,missing:[...document.images].filter(n=>!n.complete||!n.naturalWidth).map(n=>n.getAttribute('src'))}));
    if(info.scroll>info.width+1)console.log(await page.evaluate(()=>[...document.querySelectorAll('body *')].map(n=>({tag:n.tagName,cls:n.className,right:n.getBoundingClientRect().right,left:n.getBoundingClientRect().left})).filter(n=>n.right>innerWidth+1||n.left< -1).slice(0,15)));
    assert(info.scroll<=info.width+1,file+' overflows at '+width+': '+JSON.stringify(info));
    assert.equal(info.mainScroll,'visible',file+' has a nested main scroll container');
    assert.deepEqual(info.missing,[],file+' has missing images at '+width);
   }
  }
  await page.setViewportSize({width:360,height:850});await page.goto(base);
  await page.getByRole('button',{name:'Abrir o cerrar menú'}).click();
  await page.waitForFunction(()=>document.getElementById('navbarNav').classList.contains('show'));
  await page.getByRole('button',{name:'Coordinaciones',exact:true}).click();
  assert(await page.locator('#navbarNav').isVisible(),'Coordination toggle closed the whole menu');
  await page.getByRole('link',{name:'Recursos Humanos',exact:true}).click();await page.waitForURL('**/recursos-humanos.html');
  // One team change updates both board and coordination.
  const changed=structuredClone(seed);changed.records.find(r=>r.id==='team-5').fields.find(f=>f.key==='name').value='Nombre de prueba';
  for(const file of ['about.html','recursos-humanos.html']){await page.goto(base+file);await page.waitForFunction(()=>!!window.SOSBI_CONTENT);await page.evaluate(d=>SOSBI_CONTENT.render(d),changed);assert(await page.getByText('Nombre de prueba',{exact:true}).count()>0);}
  await page.goto(base);await page.waitForFunction(()=>!!window.SOSBI_CONTENT);
  const hidden=structuredClone(seed);hidden.records=hidden.records.filter(r=>r.section!=='announcements');
  await page.evaluate(d=>SOSBI_CONTENT.render(d),hidden);assert.equal(await page.locator('#annCarouselTrack .carousel-slide').count(),0);
  const hostile=structuredClone(seed),announcement=hostile.records.find(r=>r.section==='announcements');announcement.fields.find(f=>f.label==='Título').value='<img src=x onerror=alert(1)>';
  await page.evaluate(d=>SOSBI_CONTENT.render(d),hostile);assert.equal(await page.locator('#annCarouselTrack img[src=x]').count(),0);
  // Duplicate a different event template and verify it renders the right field schema.
  const duplicate=structuredClone(seed),source=duplicate.records.find(r=>r.id==='events-2'),copy=structuredClone(source);copy.id='event-copy';copy.templateId=source.id;copy.fields.find(f=>f.label==='Título').value='Evento duplicado de prueba';duplicate.records.push(copy);
  await page.goto(base+'eventos.html');await page.waitForFunction(()=>!!window.SOSBI_CONTENT);await page.evaluate(d=>SOSBI_CONTENT.render(d),duplicate);assert.equal(await page.locator('[data-cms-id="event-copy"]').getByText('Evento duplicado de prueba',{exact:true}).count(),1);
  // Demo writes only to localStorage. No outbound message is sent.
  await page.goto(base+'admin/');await page.getByRole('status').filter({hasText:'Contenido listo'}).waitFor();
  await page.locator('#title').fill('Prueba de publicación');
  const visibleTitle=page.locator('#fields input:not([type=hidden]):not([type=file])').first();await visibleTitle.fill('Título de prueba');
  await page.getByRole('button',{name:'Guardar borrador',exact:true}).click();await page.getByRole('status').filter({hasText:'Cambios guardados'}).waitFor();
  await page.locator('#filter-section').selectOption('announcements');assert.equal(await page.getByRole('heading',{name:'Prueba de publicación',exact:true}).count(),1);
  await page.getByRole('tab',{name:'Historial'}).click();assert.equal(await page.locator('#history-rows tr').count(),1);
  await page.getByRole('button',{name:'Restaurar…',exact:true}).click();await page.locator('#restore-scope').selectOption('restore-section');await page.locator('#restore-section').selectOption('announcements');await page.getByRole('button',{name:'Restaurar versión',exact:true}).click();await page.getByRole('status').filter({hasText:'Cambios guardados'}).waitFor();
  assert.equal(await page.locator('#history-rows tr').count(),2);
  await page.getByRole('tab',{name:'Publicar',exact:true}).click();await page.locator('#section').selectOption('team');assert(await page.locator('#fields').getByLabel('Nombre').count()>0);await page.locator('#section').selectOption('events');assert.equal(await page.locator('#section').inputValue(),'events');
  assert.deepEqual(errors,[],'JavaScript errors');
  console.log('PASS: 40 page/viewport checks, images, mobile menu, shared team data, empty feeds, safe text rendering, event templates, drafts and reversible section restoration.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
