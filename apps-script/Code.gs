/** SOSBI — editor ligado a Google Sheets. No publicar tokens en el repositorio. */
const SOSBI_SCHEMA = [
  {
    "name": "Eventos",
    "key": "events",
    "fields": [
      [
        "ID",
        "id"
      ],
      [
        "Publicar",
        "active"
      ],
      [
        "Tipo de evento",
        "type"
      ],
      [
        "Título",
        "title"
      ],
      [
        "Resumen",
        "summary"
      ],
      [
        "Información adicional",
        "additional"
      ],
      [
        "Ubicación",
        "location"
      ],
      [
        "Inicio (AAAA-MM-DD)",
        "startDate"
      ],
      [
        "Fin (AAAA-MM-DD)",
        "endDate"
      ],
      [
        "Imagen",
        "image"
      ],
      [
        "Enlace",
        "link"
      ]
    ]
  },
  {
    "name": "Anuncios",
    "key": "announcements",
    "fields": [
      [
        "ID",
        "id"
      ],
      [
        "Publicar",
        "active"
      ],
      [
        "Orden",
        "order"
      ],
      [
        "Tipo",
        "type"
      ],
      [
        "Título",
        "title"
      ],
      [
        "Descripción",
        "description"
      ],
      [
        "Fecha visible",
        "date"
      ],
      [
        "Imagen",
        "image"
      ],
      [
        "Enlace",
        "link"
      ],
      [
        "Texto del botón",
        "linkText"
      ]
    ]
  },
  {
    "name": "Proyectos",
    "key": "projects",
    "fields": [
      [
        "ID",
        "id"
      ],
      [
        "Publicar",
        "active"
      ],
      [
        "Orden",
        "order"
      ],
      [
        "Nombre",
        "title"
      ],
      [
        "Imagen",
        "image"
      ],
      [
        "Etiquetas (separar con |)",
        "tags"
      ],
      [
        "Descripción",
        "description"
      ],
      [
        "Contexto y justificación",
        "context"
      ],
      [
        "Avances",
        "progress"
      ],
      [
        "Etapa",
        "stage"
      ],
      [
        "Porcentaje (0 a 100)",
        "percent"
      ]
    ]
  },
  {
    "name": "Programas",
    "key": "programs",
    "fields": [
      [
        "ID",
        "id"
      ],
      [
        "Publicar",
        "active"
      ],
      [
        "Tipo",
        "type"
      ],
      [
        "Nombre",
        "title"
      ],
      [
        "Para qué lo hacemos",
        "purpose"
      ],
      [
        "Fase",
        "phase"
      ],
      [
        "Avances de la fase",
        "progress"
      ],
      [
        "Imagen",
        "image"
      ]
    ]
  },
  {
    "name": "Lanzamientos",
    "key": "launches",
    "fields": [
      [
        "ID",
        "id"
      ],
      [
        "Publicar",
        "active"
      ],
      [
        "Nombre",
        "title"
      ],
      [
        "Descripción",
        "description"
      ],
      [
        "Fecha o convocatoria",
        "when"
      ],
      [
        "Imagen",
        "image"
      ]
    ]
  },
  {
    "name": "Cursos",
    "key": "courses",
    "fields": [
      [
        "ID",
        "id"
      ],
      [
        "Publicar",
        "active"
      ],
      [
        "Orden",
        "order"
      ],
      [
        "Nombre / texto alternativo",
        "title"
      ],
      [
        "Flyer",
        "image"
      ],
      [
        "Enlace",
        "link"
      ]
    ]
  },
  {
    "name": "Mesa directiva",
    "key": "team",
    "fields": [
      [
        "Cargo ID (no cambiar)",
        "id"
      ],
      [
        "Nombre",
        "name"
      ],
      [
        "Cargo",
        "role"
      ],
      [
        "Fotografía",
        "image"
      ],
      [
        "LinkedIn",
        "link"
      ]
    ]
  }
];
const SOSBI_SHEET_ID = "1ufCO5z25BDxGPBrCJtqL6dvChQXG6ANVTwc_0526zwA";
const SOSBI_REPO = 'sosbiunam/sosbi-web';
const SOSBI_BRANCH = 'main';
const SOSBI_SITE = 'https://sosbiunam.github.io/sosbi-web/';
/* SOSBI: reglas compartidas por página y pruebas. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.SosbiContent=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const TYPES=['Novedad','Proyecto','Curso','Evento'];
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function url(value,fallback=''){const s=String(value||'').trim();if(/^https:\/\/[^\s<>"']+$/i.test(s))return s;if(/^(?:images\/)[^<>"'\\?#]+$/.test(s)&&!s.split('/').includes('..'))return s;if(/^[a-z0-9-]+\.html(?:#[a-zA-Z0-9_-]+)?$/.test(s))return s;return fallback;}
function day(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(String(s)))return NaN;const t=Date.parse(s+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?t/86400000:NaN;}
function today(now=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);}
function events(rows,now=new Date()){const current=day(today(now));const valid=rows.filter(x=>x.active!==false&&Number.isFinite(day(x.endDate))&&Number.isFinite(day(x.startDate)));return {upcoming:valid.filter(x=>current-day(x.endDate)<14).sort((a,b)=>a.startDate.localeCompare(b.startDate)),recent:valid.filter(x=>current-day(x.endDate)>=14).sort((a,b)=>b.endDate.localeCompare(a.endDate))};}
function active(rows){return rows.filter(x=>x.active!==false).slice().sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0));}
function dateLabel(s){return Number.isFinite(day(s))?new Intl.DateTimeFormat('es-MX',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(s+'T12:00:00Z')):String(s||'');}
function validate(d){
 const errors=[];if(d?.schemaVersion!==1)errors.push('Versión de contenido no compatible.');
 for(const key of ['events','announcements','projects','programs','launches','courses','team']){if(!Array.isArray(d?.[key])){errors.push('Falta '+key);continue;}const ids=new Set();for(const x of d[key]){if(!/^[a-zA-Z0-9_-]+$/.test(String(x.id||'')))errors.push(key+': ID inválido');if(ids.has(x.id))errors.push(key+': ID repetido '+x.id);ids.add(x.id);if(!String(x.title||x.name||'').trim())errors.push(key+': falta título o nombre');for(const f of ['image','link'])if(x[f]&&!url(x[f]))errors.push(key+': enlace inválido en '+x.id);}}
 for(const x of d.events||[])if(!Number.isFinite(day(x.startDate))||!Number.isFinite(day(x.endDate))||day(x.endDate)<day(x.startDate))errors.push('Fechas inválidas: '+x.id);
 for(const x of d.announcements||[])if(!TYPES.includes(x.type))errors.push('Tipo de anuncio inválido: '+x.id);
 for(const x of d.projects||[])if(!Number.isFinite(Number(x.percent))||Number(x.percent)<0||Number(x.percent)>100)errors.push('Porcentaje fuera de 0 a 100: '+x.id);
 if(!d.courseEdition||['title','message','nextDate'].some(k=>!String(d.courseEdition[k]||'').trim()))errors.push('Completa los datos de la edición de cursos.');
 for(const x of d.projects||[])if(!Array.isArray(x.tags))errors.push('Etiquetas inválidas: '+x.id);
 for(const id of ['rh','proyectos','comunicacion','rrpp'])if(!(d.team||[]).some(x=>x.id===id))errors.push('Falta el cargo de coordinación: '+id);
 if(!Array.isArray(d.contact?.phones)||d.contact.phones.length!==2||d.contact.phones.some(p=>!String(p).trim()))errors.push('Se requieren los dos teléfonos.');
 return errors;
}
return {TYPES,escape,url,day,today,events,active,dateLabel,validate};
});

/* Conserva los componentes y las clases del diseño SOSBI. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./content-core.js'));else root.SosbiTemplates=factory(root.SosbiContent);})(typeof globalThis!=='undefined'?globalThis:this,function(C){
'use strict';const e=C.escape,u=C.url;
const image=(src,alt,cls='')=>'<img src="'+e(u(src,'images/logo.webp'))+'" alt="'+e(alt)+'" class="'+e(cls)+'" loading="lazy" decoding="async">';
const link=(href,label,cls='ann-card-link')=>u(href)?'<a href="'+e(u(href))+'" class="'+e(cls)+'">'+e(label)+' <i class="bi bi-arrow-right" aria-hidden="true"></i></a>':'';
const para=text=>e(text).replace(/\n/g,'<br>');
function announcement(x){const kind={Evento:['evento','gold'],Curso:['curso','teal'],Proyecto:['proyecto','blue'],Novedad:['novedad','marine']}[x.type]||['novedad','marine'];return '<article class="ann-card"><div class="ann-card-img-wrap">'+image(x.image,x.title)+'</div><div class="ann-card-accent ann-accent-'+kind[1]+'"></div><div class="ann-card-body"><div><span class="ann-card-type type-'+kind[0]+'">'+e(x.type)+'</span><h3 class="ann-card-title">'+e(x.title)+'</h3><p class="ann-card-text">'+para(x.description)+'</p></div><div class="ann-card-footer"><span class="ann-card-date">'+e(x.date)+'</span>'+link(x.link,x.linkText||'Más información')+'</div></div></article>';}
function event(x,recent=false,now=new Date()){const ended=C.day(C.today(now))>C.day(x.endDate);const dates=C.dateLabel(x.startDate)+(x.endDate!==x.startDate?' — '+C.dateLabel(x.endDate):'');if(recent)return '<div class="col-lg-4 col-md-6 col-12">'+announcement({type:'Evento',title:x.title,description:x.summary,date:dates,image:x.image,link:x.link,linkText:'Más información'})+'</div>';return '<article class="upcoming-event-card" id="'+e(x.id)+'"><div class="upcoming-event-img-col">'+image(x.image,x.title)+'</div><div class="upcoming-event-content"><span class="ann-card-type type-evento">'+e(x.type)+(ended?' · Finalizado':'')+'</span><h3>'+e(x.title)+'</h3><div class="event-text-scroll"><p>'+para(x.summary)+'</p>'+(x.additional?'<p>'+para(x.additional)+'</p>':'')+'</div><p><i class="bi bi-geo-alt" aria-hidden="true"></i> '+e(x.location)+'</p><p class="small">'+e(dates)+'</p>'+(!ended?link(x.link,'Más información / Registro'): '')+'</div></article>';}
function upcoming(rows,now){return rows.length?'<div id="cmsEventCarousel" class="carousel slide"><div class="carousel-inner">'+rows.map((x,i)=>'<div class="carousel-item '+(i===0?'active':'')+'">'+event(x,false,now)+'</div>').join('')+'</div>'+(rows.length>1?'<div class="d-flex justify-content-center gap-3 mb-4"><button class="carr-btn" type="button" data-bs-target="#cmsEventCarousel" data-bs-slide="prev" aria-label="Evento anterior"><i class="bi bi-chevron-left" aria-hidden="true"></i></button><button class="carr-btn" type="button" data-bs-target="#cmsEventCarousel" data-bs-slide="next" aria-label="Evento siguiente"><i class="bi bi-chevron-right" aria-hidden="true"></i></button></div>':'')+'</div>':'<article class="cms-empty text-center"><i class="bi bi-calendar-event" aria-hidden="true"></i><h3>Próximamente tendremos nuevos eventos</h3><p>¡Mantente atento! Muy pronto compartiremos nuevas actividades de SOSBI.</p></article>';}
function project(x,i=0){const color=i%2?'var(--main-dorado)':'var(--contrast-turquesa-claro)';const pct=Math.max(0,Math.min(100,Number(x.percent)));return '<article class="project-case-card" id="'+e(x.id)+'" style="--project-color:'+color+'"><div class="project-img-col '+(i%2?'order-lg-2':'')+'">'+image(x.image,x.title)+'</div><div class="project-content-col"><div class="d-flex flex-wrap gap-2 mb-3">'+(x.tags||[]).map(t=>'<span class="project-tag cms-tag">'+e(t)+'</span>').join('')+'</div><h4 class="mb-3">'+e(x.title)+'</h4>'+(x.description?'<p>'+para(x.description)+'</p>':'')+'<div class="info-block"><h6>Contexto y Justificación</h6><p>'+para(x.context)+'</p></div><div class="progress-container mt-auto"><div class="progress-status d-flex justify-content-between gap-3"><span>Avances del Proyecto</span><span>'+e(x.stage)+' ('+pct+'%)</span></div><p class="text-muted small mb-2">'+para(x.progress)+'</p><div class="progress mt-2"><div class="progress-bar progress-bar-striped" role="progressbar" aria-label="Avance de '+e(x.title)+'" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100" style="width:'+pct+'%;background-color:'+color+'"></div></div></div></div></article>';}
function program(x){return '<div class="row justify-content-center mb-4"><div class="col-lg-10"><article class="program-card-new"><div class="row align-items-center g-4"><div class="col-lg-7"><span class="project-tag cms-tag mb-3">'+e(x.type)+'</span><h4>'+e(x.title)+'</h4><h6>¿Por qué lo hacemos?</h6><p>'+para(x.purpose)+'</p><div class="p-3 bg-white rounded-3 shadow-sm"><h6>'+e(x.phase)+'</h6><p class="mb-0">'+para(x.progress)+'</p></div></div><div class="col-lg-5">'+image(x.image,x.title,'img-fluid rounded-4')+'</div></div></article></div></div>';}
function launch(x,i){return '<div class="col-lg-5 col-md-6"><article class="launch-card-clean '+(i%2?'launch-light':'launch-dark')+'">'+(x.image?image(x.image,x.title,'cms-launch-image'):'<div class="launch-icon-box"><i class="bi bi-stars" aria-hidden="true"></i></div>')+'<h4>'+e(x.title)+'</h4><p>'+para(x.description)+'</p><span class="badge rounded-pill bg-warning text-dark cms-wrap">'+e(x.when)+'</span></article></div>';}
function member(x){return '<div class="col-lg-3 col-md-4 col-sm-6 text-center"><article class="team-card '+({rh:"leadership-card-rh",proyectos:"leadership-card-proy",comunicacion:"leadership-card-com",rrpp:"leadership-card-rrpp"}[x.id]||"leadership-card")+' pb-4 shadow-sm h-100">'+image(x.image,x.name,'team-img-placeholder mb-3')+'<h6 class="px-2 fw-bold">'+e(x.name)+'</h6><p class="small text-muted mt-1">'+e(x.role)+'</p>'+link(x.link,'LinkedIn','team-social-link')+'</article></div>';}
function course(x){const img=image(x.image,x.title);return '<div class="course-poster-card">'+(u(x.link)?'<a href="'+e(u(x.link))+'">'+img+'</a>':img)+'</div>';}
return {image,announcement,event,upcoming,project,program,launch,member,course};
});


function onOpen(){
 SpreadsheetApp.getUi().createMenu('SOSBI')
 .addItem('Activar editor y guardar respaldo inicial','inicializarEditor')
 .addItem('Vista previa del borrador','vistaPrevia')
 .addItem('Validar información','validarInformacion')
 .addItem('Publicar cambios','publicarCambios')
 .addSeparator().addItem('Subir imagen a la celda seleccionada','mostrarCargaImagen')
 .addItem('Restaurar versión como borrador','restaurarVersion')
 .addSeparator().addItem('Configurar conexión con GitHub','configurarConexion')
 .addItem('Instalar revisión diaria de eventos','instalarRevisionDiaria')
 .addToUi();
}
function libro_(){return SpreadsheetApp.openById(SOSBI_SHEET_ID);}
function propiedades_(){return PropertiesService.getScriptProperties();}
function tabla_(name){
 const s=libro_().getSheetByName(name);if(!s)throw new Error('Falta la pestaña '+name);
 return {sheet:s,rows:s.getDataRange().getValues()};
}
function valor_(v,key){
 if(v instanceof Date)return Utilities.formatDate(v,'America/Mexico_City','yyyy-MM-dd');
 if(key==='active'){if(typeof v==='boolean')return v;if(v==='')return false;if(/^(true|verdadero|sí|si)$/i.test(String(v)))return true;if(/^(false|falso|no)$/i.test(String(v)))return false;throw new Error('Usa la casilla Publicar para activar o desactivar un registro.');}
 if(key==='percent'||key==='order')return v===''?0:Number(v);
 if(key==='tags')return String(v||'').split('|').map(x=>x.trim()).filter(Boolean);
 return String(v??'').trim();
}
function objetoClave_(name){const t=tabla_(name);const out={};t.rows.slice(1).filter(r=>r[0]).forEach(r=>out[String(r[0])]=String(r[1]??''));return out;}
function leerBorrador_(){
 const d={schemaVersion:1,updatedAt:new Date().toISOString()};
 SOSBI_SCHEMA.forEach(s=>{
  const t=tabla_(s.name),headers=t.rows[0].map(String);
  if(s.fields.some((f,i)=>headers[i]!==f[0]))throw new Error('No cambies los encabezados de '+s.name+'.');
  d[s.key]=t.rows.slice(1).filter(r=>r.some(v=>v!==''&&v!==false)).map(r=>{
   const item={};s.fields.forEach((f,i)=>item[f[1]]=valor_(r[i],f[1]));return item;
  });
 });
 const contacto=objetoClave_('Contacto');d.contact={phones:[contacto.telefono_1||'',contacto.telefono_2||''],email:'sosbi.unam@gmail.com'};
 d.courseEdition=objetoClave_('Edición cursos');
 if(!d.courseEdition.title||!d.courseEdition.message||!d.courseEdition.nextDate)throw new Error('Completa los tres campos de Edición cursos.');
 const errors=SosbiContent.validate(d);if(errors.length)throw new Error(errors.join('\n'));
 return d;
}
function validarInformacion(){try{leerBorrador_();SpreadsheetApp.getUi().alert('La información es válida. Puedes abrir la vista previa o publicar.');}catch(e){SpreadsheetApp.getUi().alert('Revisa el borrador:\n'+e.message);}}
function vistaPrevia(){
 try{
 const d=leerBorrador_(),T=SosbiTemplates,C=SosbiContent,ev=C.events(d.events);
 const sections='<h1>Vista previa — borrador SOSBI</h1><p>Estos cambios aún no están publicados. Cierra esta ventana y usa Publicar cambios cuando estén listos.</p>'+
 '<h2>Anuncios</h2><div class="preview-grid">'+C.active(d.announcements).map(T.announcement).join('')+'</div>'+
 '<h2>Eventos próximos</h2>'+T.upcoming(ev.upcoming)+
 '<h2>Eventos recientes</h2><div class="row g-4">'+ev.recent.slice(0,6).map(x=>T.event(x,true)).join('')+'</div>'+
 '<h2>Proyectos</h2>'+C.active(d.projects).map(T.project).join('')+
 '<h2>Programas</h2>'+C.active(d.programs).map(T.program).join('')+
 '<h2>Lanzamientos</h2><div class="row g-4">'+C.active(d.launches).map(T.launch).join('')+'</div>'+
 '<h2>Mesa directiva</h2><div class="row g-4">'+d.team.map(T.member).join('')+'</div>'+
 '<h2>Catálogo de cursos</h2><div class="course-catalog-grid">'+C.active(d.courses).map(T.course).join('')+'</div>'+
 '<h2>Contacto</h2><p>'+d.contact.phones.map(C.escape).join(' | ')+'</p><p>'+C.escape(d.courseEdition.message)+' — '+C.escape(d.courseEdition.nextDate)+'</p>';
 let html='<!doctype html><html lang="es"><head><base href="'+SOSBI_SITE+'" target="_blank"><meta name="viewport" content="width=device-width,initial-scale=1">'+
 '<link rel="stylesheet" href="css/bootstrap.min.css"><link rel="stylesheet" href="css/bootstrap-icons.css"><link rel="stylesheet" href="css/template-sosbi.css"><link rel="stylesheet" href="css/responsive.css">'+
 '<style>body{padding:24px;background:#f4f7fc}.preview-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:16px}h2{margin:40px 0 20px}.carousel-item{display:block !important}.project-case-card{margin-bottom:24px}.course-catalog-grid img{max-width:100%}</style></head><body>'+sections+'</body></html>';
 html=html.replace(/src="(https:\/\/drive\.google\.com\/[^"]+)"/g,(match,src)=>{const id=driveId_(src.replace(/&amp;/g,'&'));return id?'src="https://drive.google.com/thumbnail?id='+id+'&sz=w1200"':match;});
 SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(1100).setHeight(760),'Vista previa SOSBI');
 }catch(e){SpreadsheetApp.getUi().alert(e.message);}
}
function configurarConexion(){
 const ui=SpreadsheetApp.getUi();const html=HtmlService.createHtmlOutput(
 '<p>Conecta únicamente el repositorio sosbiunam/sosbi-web.</p><p>Usa un token de GitHub de acceso específico al repositorio con Contents: Read and write. Se guarda en las propiedades privadas del script, nunca en las celdas ni en la página.</p>'+
 '<label>Token <input id="token" type="password" autocomplete="off"></label><button onclick="guardar()">Guardar conexión</button><p id="estado"></p>'+
 '<script>function guardar(){var t=document.getElementById("token").value;document.getElementById("token").value="";google.script.run.withSuccessHandler(function(){document.getElementById("estado").textContent="Conexión guardada."}).withFailureHandler(function(e){document.getElementById("estado").textContent=e.message}).guardarConexion(t)}</script>'
 ).setWidth(550).setHeight(320);ui.showModalDialog(html,'Conectar GitHub');
}
function guardarConexion(token){
 if(!/^[A-Za-z0-9_]{20,300}$/.test(String(token)))throw new Error('Token no válido.');
 // Se comprueba el acceso antes de guardar; no se devuelve ni se registra el token.
 const r=UrlFetchApp.fetch('https://api.github.com/repos/'+SOSBI_REPO,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'},muteHttpExceptions:true});
 if(r.getResponseCode()!==200)throw new Error('GitHub no permitió acceder al repositorio.');
 const repo=JSON.parse(r.getContentText());if(!repo.permissions?.push)throw new Error('El token necesita escritura de contenido en este repositorio.');
 propiedades_().setProperty('GITHUB_TOKEN',token);return true;
}
function github_(path,method,body){
 const token=propiedades_().getProperty('GITHUB_TOKEN');if(!token)throw new Error('Configura primero la conexión con GitHub.');
 const options={method:method||'get',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},muteHttpExceptions:true};
 if(body!==undefined){options.contentType='application/json';options.payload=JSON.stringify(body);}
 const r=UrlFetchApp.fetch('https://api.github.com/repos/'+SOSBI_REPO+path,options);
 if(r.getResponseCode()<200||r.getResponseCode()>=300)throw new Error('GitHub rechazó la operación ('+r.getResponseCode()+'). No se reemplazó la publicación; revisa permisos o cambios simultáneos.');
 return JSON.parse(r.getContentText());
}
function carpeta_(key,name){
 const id=propiedades_().getProperty(key);if(id)return DriveApp.getFolderById(id);
 const f=DriveApp.createFolder(name);propiedades_().setProperty(key,f.getId());return f;
}
function driveId_(source){const m=String(source).match(/^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=[^&]+&)?id=)([a-zA-Z0-9_-]+)/);return m?m[1]:null;}
function prepararImagenes_(d){
 const entries=[],cache={};
 for(const key of ['events','announcements','projects','programs','launches','courses','team'])for(const x of d[key]){
  if(!x.image)continue;const id=driveId_(x.image);if(!id)continue;
  if(cache[id]){x.image=cache[id];continue;}
  const file=DriveApp.getFileById(id),blob=file.getBlob(),mime=blob.getContentType(),ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[mime];
  if(!ext)throw new Error('La imagen '+file.getName()+' debe ser JPG, PNG o WebP.');
  if(blob.getBytes().length>5*1024*1024)throw new Error(file.getName()+': máximo 5 MB. Optimiza la imagen antes de publicarla.');
  const digest=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,blob.getBytes()).map(v=>('0'+((v+256)%256).toString(16)).slice(-2)).join('');
  const path='images/contenido/'+digest.slice(0,24)+'.'+ext;
  const stored=github_('/git/blobs','post',{content:Utilities.base64Encode(blob.getBytes()),encoding:'base64'});
  if(!entries.some(x=>x.path===path))entries.push({path,mode:'100644',type:'blob',sha:stored.sha});cache[id]=path;x.image=path;
 }
 return entries;
}
function publicarInterno_(draft,note){
 const original=JSON.parse(JSON.stringify(draft)),d=JSON.parse(JSON.stringify(draft));
 const entries=prepararImagenes_(d);
 // El respaldo retiene los enlaces a Drive del borrador para restaurar también las imágenes.
 const folder=carpeta_('HISTORY_FOLDER','SOSBI — historial de publicaciones');
 const version=Utilities.getUuid(),date=new Date();
 const snapshot=folder.createFile(Utilities.newBlob(JSON.stringify(original,null,2),'application/json',version+'.json'));
 try{
  const base=github_('/git/ref/heads/'+SOSBI_BRANCH).object.sha;
  const tree=github_('/git/commits/'+base).tree.sha;
  entries.push({path:'data/content.json',mode:'100644',type:'blob',content:JSON.stringify(d,null,2)+'\n'});
  const newTree=github_('/git/trees','post',{base_tree:tree,tree:entries});
  const commit=github_('/git/commits','post',{message:'Actualizar contenido SOSBI: '+note,tree:newTree.sha,parents:[base]});
  // GitHub rechaza el cambio si main avanzó mientras se preparaba el commit.
  github_('/git/refs/heads/'+SOSBI_BRANCH,'patch',{sha:commit.sha,force:false});
  propiedades_().setProperty('LAST_PUBLISHED_FILE',snapshot.getId());
  propiedades_().setProperty('LAST_EVENT_GROUPS',firmaEventos_(original));
  const hist=libro_().getSheetByName('Historial');
  hist.appendRow([version,Utilities.formatDate(date,'America/Mexico_City','yyyy-MM-dd HH:mm:ss'),Session.getEffectiveUser().getEmail(),snapshot.getId(),commit.sha,note]);
  return commit.sha;
 }catch(error){
  // La copia privada se conserva para recuperar el borrador si hubo un fallo.
  throw error;
 }
}
function publicarCambios(){
 const lock=LockService.getScriptLock();if(!lock.tryLock(1000))throw new Error('Otra publicación está en curso. Intenta de nuevo en unos momentos.');
 try{const d=leerBorrador_();const sha=publicarInterno_(d,'Publicación desde la hoja');SpreadsheetApp.getUi().alert('Cambios enviados a GitHub. La página se actualizará después de completar su publicación.\nCommit: '+sha.slice(0,7));}
 catch(e){SpreadsheetApp.getUi().alert('No se completó la publicación:\n'+e.message);}finally{lock.releaseLock();}
}
function firmaEventos_(d){
 const current=Utilities.formatDate(new Date(),'America/Mexico_City','yyyy-MM-dd');
 return d.events.filter(x=>x.active!==false).map(x=>x.id+':'+((Date.parse(current+'T00:00:00Z')-Date.parse(x.endDate+'T00:00:00Z'))/86400000>=14?'reciente':'proximo')).sort().join('|');
}
function instalarRevisionDiaria(){
 if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='actualizarEventosDiario'))ScriptApp.newTrigger('actualizarEventosDiario').timeBased().atHour(3).everyDays(1).inTimezone('America/Mexico_City').create();
 SpreadsheetApp.getUi().alert('Revisión diaria instalada. Solo utiliza la última versión publicada; nunca publica cambios de un borrador.');
}
function actualizarEventosDiario(){
 const lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;
 try{const id=propiedades_().getProperty('LAST_PUBLISHED_FILE');if(!id)return;const d=JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString());const next=firmaEventos_(d);if(next===propiedades_().getProperty('LAST_EVENT_GROUPS'))return;d.updatedAt=new Date().toISOString();publicarInterno_(d,'Revisión de fechas de eventos');}finally{lock.releaseLock();}
}
function restaurarVersion(){
 const ui=SpreadsheetApp.getUi(),answer=ui.prompt('Restaurar borrador','Pega el valor de Versión de la pestaña Historial. No se publica automáticamente.',ui.ButtonSet.OK_CANCEL);
 if(answer.getSelectedButton()!==ui.Button.OK)return;
 const row=tabla_('Historial').rows.slice(1).find(r=>String(r[0])===answer.getResponseText().trim());
 if(!row||!row[3])throw new Error('No hay un respaldo restaurable para esa versión.');
 const d=JSON.parse(DriveApp.getFileById(String(row[3])).getBlob().getDataAsString());
 const errors=SosbiContent.validate(d);if(errors.length)throw new Error('El respaldo no es compatible.');
 const backup=carpeta_('HISTORY_FOLDER','SOSBI — historial de publicaciones');
 backup.createFile(Utilities.newBlob(JSON.stringify(leerBorrador_(),null,2),'application/json','borrador-antes-de-restaurar-'+Date.now()+'.json'));
 SOSBI_SCHEMA.forEach(s=>{const sheet=libro_().getSheetByName(s.name),width=s.fields.length;if(sheet.getLastRow()>1)sheet.getRange(2,1,sheet.getLastRow()-1,width).clearContent();const rows=d[s.key].map(x=>s.fields.map(([,k])=>Array.isArray(x[k])?x[k].join(' | '):x[k]??''));if(rows.length)sheet.getRange(2,1,rows.length,width).setValues(rows);});
 libro_().getSheetByName('Contacto').getRange(2,2,2,1).setValues(d.contact.phones.map(x=>[x]));
 const ed=libro_().getSheetByName('Edición cursos');const values=ed.getDataRange().getValues();for(let i=1;i<values.length;i++)if(values[i][0]in d.courseEdition)ed.getRange(i+1,2).setValue(d.courseEdition[values[i][0]]);
 ui.alert('Borrador restaurado. Revisa la vista previa y pulsa Publicar cambios si quieres aplicarlo.');
}
function mostrarCargaImagen(){
 const cell=SpreadsheetApp.getActiveRange();const allowed=SOSBI_SCHEMA.find(s=>s.name===cell.getSheet().getName());
 if(!allowed||cell.getRow()<2||allowed.fields[cell.getColumn()-1]?.[1]!=='image')throw new Error('Selecciona primero una celda de Imagen, Fotografía o Flyer.');
 const template=HtmlService.createTemplateFromFile('Imagen');template.target=JSON.stringify({sheetId:cell.getSheet().getSheetId(),row:cell.getRow(),column:cell.getColumn()});
 SpreadsheetApp.getUi().showSidebar(template.evaluate().setTitle('Subir imagen'));
}
function guardarImagen(req){
 const bytes=Utilities.base64Decode(req.data||'');if(bytes.length>5*1024*1024||bytes.length<12)throw new Error('La imagen debe pesar menos de 5 MB.');
 const type=req.mime,ok=type==='image/jpeg'&&((bytes[0]+256)%256)===255&&((bytes[1]+256)%256)===216||type==='image/png'&&((bytes[0]+256)%256)===137&&bytes[1]===80||type==='image/webp'&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
 if(!ok)throw new Error('Formato de imagen no válido.');
 const s=libro_().getSheets().find(s=>s.getSheetId()===req.target.sheetId),spec=SOSBI_SCHEMA.find(x=>x.name===s?.getName());
 if(!spec||req.target.row<2||spec.fields[req.target.column-1]?.[1]!=='image')throw new Error('Celda de destino no válida.');
 const folder=carpeta_('IMAGE_FOLDER','SOSBI — imágenes de la página'),file=folder.createFile(Utilities.newBlob(bytes,type,String(req.name||'imagen').replace(/[^\w.\- áéíóúñÁÉÍÓÚÑ]/g,'').slice(0,100)));
 s.getRange(req.target.row,req.target.column).setValue(file.getUrl());return file.getUrl();
}

function inicializarEditor(){
 const lock=LockService.getScriptLock();if(!lock.tryLock(1000))throw new Error('Otra operación está en curso.');
 try{
 if(propiedades_().getProperty('LAST_PUBLISHED_FILE')){onOpen();SpreadsheetApp.getUi().alert('El editor ya tiene respaldo inicial.');return;}
 const response=UrlFetchApp.fetch(SOSBI_SITE+'data/content.json',{muteHttpExceptions:true});
 if(response.getResponseCode()!==200)throw new Error('Primero debe publicarse la actualización de la página que incluye data/content.json.');
 const d=JSON.parse(response.getContentText()),errors=SosbiContent.validate(d);if(errors.length)throw new Error('La publicación inicial no es válida.');
 const version='inicial-'+Utilities.getUuid(),file=carpeta_('HISTORY_FOLDER','SOSBI — historial de publicaciones').createFile(Utilities.newBlob(JSON.stringify(d,null,2),'application/json',version+'.json'));
 propiedades_().setProperty('LAST_PUBLISHED_FILE',file.getId());propiedades_().setProperty('LAST_EVENT_GROUPS',firmaEventos_(d));
 libro_().getSheetByName('Historial').appendRow([version,Utilities.formatDate(new Date(),'America/Mexico_City','yyyy-MM-dd HH:mm:ss'),Session.getEffectiveUser().getEmail(),file.getId(),'','Respaldo inicial de la página publicada']);
 onOpen();SpreadsheetApp.getUi().alert('Editor activado y respaldo inicial guardado. Configura la conexión con GitHub antes de publicar.');
 }finally{lock.releaseLock();}
}
