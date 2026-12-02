const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base='http://sosbi.test/',seed=JSON.parse(fs.readFileSync(path.join(root,'data/site-content.json'),'utf8'));
const clone=v=>structuredClone(v),set=(r,k,value)=>{r.fields.find(f=>f.key===k).value=value;};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await browser.newPage({reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push({url:page.url(),message:e.message,stack:e.stack}));
  await page.route(base+'**',async route=>{
   const url=new URL(route.request().url());let file=path.join(root,decodeURIComponent(url.pathname));
   if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
   if(!fs.existsSync(file))return route.fulfill({status:404,body:'Archivo no encontrado'});
   const type={'.html':'text/html; charset=utf-8','.json':'application/json','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff':'font/woff','.woff2':'font/woff2'}[path.extname(file)];
   await route.fulfill({status:200,contentType:type||'application/octet-stream',body:fs.readFileSync(file)});
  });
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  async function loaded(file){await page.goto(base+file);await page.waitForFunction(()=>!!window.SOSBI_CONTENT);await page.waitForFunction(()=>document.querySelector('[data-cms-list]')?.children.length>0||!document.querySelector('[data-cms-list]'));}
  async function noOverflow(label){const metrics=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));assert(metrics.scroll<=metrics.width+1,label+' overflows '+JSON.stringify(metrics));}
  for(const width of [360,768,1024,1440]){
   await page.setViewportSize({width,height:950});
   for(const file of fs.readdirSync(root).filter(n=>n.endsWith('.html'))){
    await loaded(file);
    await page.evaluate(async()=>{await Promise.all([...document.images].map(img=>new Promise(resolve=>{img.loading='eager';if(img.complete&&img.naturalWidth)return resolve();img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});setTimeout(resolve,3000);})))});
    await noOverflow(file+' at '+width);
    const info=await page.evaluate(()=>({mainScroll:getComputedStyle(document.querySelector('main')).overflowY,missing:[...document.images].filter(n=>!n.complete||!n.naturalWidth).map(n=>n.getAttribute('src'))}));
    assert.equal(info.mainScroll,'visible',file+' has nested vertical scroll');assert.deepEqual(info.missing,[],file+' has missing images');
    const waves=await page.evaluate(()=>{
      const footer=document.querySelector('footer'),wave=footer?.querySelector(':scope > svg'),box=footer?.querySelector(':scope > .container');
      const hero=document.querySelector('.hero-section'),heroWave=hero?.querySelector('svg');
      const textBottom=hero?Math.max(...[...hero.querySelectorAll('h1,p,a,.hero-stats')].map(n=>n.getBoundingClientRect().bottom)):0;
      return {footerClear:!wave||!box||wave.getBoundingClientRect().top>=box.getBoundingClientRect().bottom-1,heroClear:!heroWave||heroWave.getBoundingClientRect().height===0||textBottom<=heroWave.getBoundingClientRect().top+1};
    });
    assert(waves.footerClear,file+' footer wave overlaps content at '+width);assert(waves.heroClear,file+' hero wave overlaps content at '+width);
   }
  }
  console.log('PASS: 40 page/viewport checks and all static images.');
  await page.setViewportSize({width:360,height:850});await loaded('index.html');
  await page.getByRole('button',{name:'Abrir o cerrar menú'}).click();await page.waitForFunction(()=>document.getElementById('navbarNav').classList.contains('show'));
  await page.getByRole('button',{name:'Coordinaciones',exact:true}).click();assert(await page.locator('#navbarNav').isVisible());await page.getByRole('link',{name:'Recursos Humanos',exact:true}).click();await page.waitForURL('**/recursos-humanos.html');
  const shared=clone(seed);set(shared.records.find(r=>r.id==='rh'),'name','Nombre compartido de prueba');set(shared.records.find(r=>r.id==='rh'),'social','https://example.org/perfil');
  for(const file of ['about.html','recursos-humanos.html']){await loaded(file);await page.evaluate(d=>SOSBI_CONTENT.render(d),shared);assert(await page.getByText('Nombre compartido de prueba',{exact:true}).count()>0);assert(await page.locator('a[href="https://example.org/perfil"]').count()>0);}
  const phones=clone(seed);set(phones.records.find(r=>r.id==='contact'),'phone1','55 0000 1111');set(phones.records.find(r=>r.id==='contact'),'phone2','55 2222 3333');
  for(const file of fs.readdirSync(root).filter(n=>n.endsWith('.html'))){await loaded(file);await page.evaluate(d=>SOSBI_CONTENT.render(d),phones);assert((await page.locator('footer').innerText()).includes('55 0000 1111 | 55 2222 3333'),file+' footer phone source differs');}
  await loaded('cursos.html');const courseText=await page.locator('body').innerText();assert(courseText.includes('Proyecto Sinapsis 2.0'));assert(courseText.includes('Fechas por anunciar'));assert(!courseText.includes('Junio')&&!courseText.includes('Julio'));assert.equal(await page.locator('.course-poster-card').count(),10);
  await loaded('index.html');assert(!(await page.locator('#intro-cursos').innerText()).includes('Tecnológico de Monterrey'));
  const settings=clone(seed);set(settings.records.find(r=>r.id==='course-settings'),'nextDate','Enero de prueba');await loaded('cursos.html');await page.evaluate(d=>SOSBI_CONTENT.render(d),settings);assert(await page.getByText('Enero de prueba',{exact:true}).count()>0);
  const source=clone(seed.records.find(r=>r.section==='announcements'));
  for(const width of [360,768,1440]){await page.setViewportSize({width,height:950});await loaded('index.html');for(const count of [0,1,2,7]){
   const fixture=clone(seed);fixture.records=fixture.records.filter(r=>r.section!=='announcements');for(let i=0;i<count;i++){const r=clone(source);r.id='ann-'+i;set(r,'title','Título muy largo para comprobar el carrusel '.repeat(9));fixture.records.push(r);}await page.evaluate(d=>SOSBI_CONTENT.render(d),fixture);assert.equal(await page.locator('#annCarouselTrack .carousel-slide').count(),count);await noOverflow('Announcements '+count+' at '+width);
  }}
  await loaded('eventos.html');assert(await page.getByText('Próximamente tendremos nuevos eventos. ¡Mantente atento!',{exact:true}).count()>0);assert.equal(await page.locator('[data-cms-list="past-events"] > [data-cms-item]').count(),6);
  const many=clone(seed),eventSource=clone(many.records.find(r=>r.section==='events'));many.records=many.records.filter(r=>r.section!=='events');for(let i=0;i<10;i++){const r=clone(eventSource);r.id='event-'+i;set(r,'startDate','2020-01-'+String(i+1).padStart(2,'0'));set(r,'endDate','2020-01-'+String(i+1).padStart(2,'0'));many.records.push(r);}await page.evaluate(d=>SOSBI_CONTENT.render(d),many);assert.equal(await page.locator('[data-cms-list="past-events"] > [data-cms-item]').count(),6);await page.locator('#eventArchive summary').click();assert.equal(await page.locator('[data-cms-list="event-archive"] > [data-cms-item]').count(),4);
  const fresh=clone(seed),future=clone(eventSource);future.id='future-event';set(future,'startDate','2099-01-01');set(future,'endDate','2099-01-02');set(future,'location','Ubicación editable');set(future,'details','Detalle editable');set(future,'link','https://example.org/registro');fresh.records.push(future);await page.evaluate(d=>SOSBI_CONTENT.render(d),fresh);assert(await page.getByText('Ubicación editable',{exact:false}).count()>0);assert(await page.getByText('Detalle editable',{exact:true}).count()>0);assert.equal(await page.locator('a[href="https://example.org/registro"]').count(),1);
  const progress=clone(seed);set(progress.records.find(r=>r.id==='braille'),'progress','73');await loaded('proyectos-actuales.html');await page.evaluate(d=>SOSBI_CONTENT.render(d),progress);assert.equal(await page.locator('[data-cms-id="braille"] [role=progressbar]').getAttribute('aria-valuenow'),'73');
  // Demo: saving does not alter the published snapshot; preview then publish is mandatory.
  await page.goto(base+'admin/');await page.getByRole('status').filter({hasText:'Contenido listo'}).waitFor();
  assert(!(await page.getByRole('button',{name:'Publicar cambios',exact:true}).isEnabled()));
  await page.locator('#fields').getByLabel('Título',{exact:true}).fill('Anuncio nuevo de prueba');
  await page.getByRole('button',{name:'Guardar cambios',exact:true}).click();await page.getByRole('status').filter({hasText:'Cambios guardados en el borrador'}).waitFor();
  const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('sosbi-cms-demo-v2')));assert(!before.publishedContent.records.some(r=>r.fields.some(f=>f.value==='Anuncio nuevo de prueba')));
  await page.getByRole('button',{name:'Vista previa de cambios',exact:true}).click();await page.locator('#site-preview-dialog').waitFor();await page.getByRole('button',{name:'Cerrar vista previa',exact:true}).click();assert(await page.getByRole('button',{name:'Publicar cambios',exact:true}).isEnabled());
  await page.getByRole('button',{name:'Publicar cambios',exact:true}).click();await page.getByRole('status').filter({hasText:'Versión publicada solo en la simulación'}).waitFor();
  const published=await page.evaluate(()=>JSON.parse(localStorage.getItem('sosbi-cms-demo-v2')));assert(published.publishedContent.records.some(r=>r.fields.some(f=>f.value==='Anuncio nuevo de prueba')));
  await page.getByRole('tab',{name:'Historial',exact:true}).click();await page.locator('#history-rows tr').first().getByRole('button',{name:'Restaurar…'}).click();await page.locator('#restore-scope').selectOption('restore-section');await page.locator('#restore-section').selectOption('announcements');await page.getByRole('button',{name:'Restaurar versión',exact:true}).click();await page.getByRole('status').filter({hasText:'Cambios guardados en el borrador'}).waitFor();
  const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('sosbi-cms-demo-v2')));assert(!restored.records.some(r=>r.fields.some(f=>f.value==='Anuncio nuevo de prueba')));assert(restored.publishedContent.records.some(r=>r.fields.some(f=>f.value==='Anuncio nuevo de prueba')),'Restoration changed the public version before publishing');
  await page.getByRole('tab',{name:'Publicar',exact:true}).click();await page.locator('#section').selectOption('events');assert.equal(await page.locator('#fields input[type=date]').count(),2);await page.locator('#section').selectOption('projects');const percent=page.locator('#fields').getByLabel('Porcentaje',{exact:true});assert.equal(await percent.getAttribute('max'),'100');await page.locator('#section').selectOption('contact');assert.equal(await page.locator('#fields').getByLabel('Teléfono principal',{exact:true}).count(),1);
  assert.deepEqual(errors,[],'Browser JavaScript errors');
  console.log('PASS: mobile navigation; shared team/contact; requested course changes; long-title and 0/1/2/7-card carousels; six recent events plus archive and empty state; semantic editable fields; real preview/publish separation and reversible restoration.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
