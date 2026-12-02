/* Shared content contract: website, preview, editor and Apps Script use the same rules. */
var SOSBI_MODEL = (function () {
  'use strict';
  const EMAIL = 'sosbi.unam@gmail.com', ZONE = 'America/Mexico_City';
  const f = (key,label,type='text',extra={}) => Object.assign({key,label,type},extra);
  const schemas = {
    events: [f('category','Tipo de evento'),f('title','Título','text',{required:true}),f('summary','Resumen','textarea'),f('details','Información adicional','textarea'),f('location','Ubicación'),f('startDate','Fecha de inicio','date',{required:true}),f('endDate','Fecha de término','date',{required:true}),f('image','Imagen','image'),f('link','Enlace de registro','url')],
    announcements: [f('category','Tipo','select',{choices:['Novedad','Proyecto','Curso','Evento']}),f('title','Título','text',{required:true}),f('description','Descripción','textarea'),f('dateText','Fecha visible'),f('image','Imagen','image'),f('link','Enlace de destino','url'),f('linkText','Texto del botón')],
    projects: [f('title','Nombre','text',{required:true}),f('image','Imagen','image'),f('tags','Etiquetas (separar con |)'),f('description','Descripción','textarea'),f('context','Contexto y justificación','textarea'),f('advances','Texto de avances','textarea'),f('stage','Etapa'),f('progress','Porcentaje','number',{min:0,max:100})],
    programs: [f('category','Tipo de programa'),f('title','Nombre','text',{required:true}),f('purpose','Para qué lo hacemos','textarea'),f('phase','Fase actual'),f('advances','Avances de la fase','textarea'),f('image','Imagen','image')],
    launches: [f('title','Nombre','text',{required:true}),f('description','Descripción','textarea'),f('dateText','Fecha o mensaje'),f('image','Imagen','image')],
    courses: [f('title','Nombre / texto alternativo','text',{required:true}),f('image','Flyer','image',{required:true}),f('link','Enlace','url')],
    team: [f('name','Nombre','text',{required:true}),f('role','Cargo','text',{required:true}),f('image','Fotografía','image'),f('social','Enlace profesional','url')],
    contact: [f('phone1','Teléfono principal'),f('phone2','Teléfono secundario')],
    'course-settings': [f('projectTitle','Nombre del bloque de cursos'),f('message','Mensaje de próxima edición'),f('nextDate','Fecha o mensaje de próxima edición')]
  };
  const tables = [
    {section:'events',name:'Eventos',columns:[['id','ID'],['visible','Mostrar'],['category','Tipo de evento'],['title','Título'],['summary','Resumen'],['details','Información adicional'],['location','Ubicación'],['startDate','Inicio (AAAA-MM-DD)'],['endDate','Fin (AAAA-MM-DD)'],['image','Imagen'],['link','Enlace de registro']]},
    {section:'announcements',name:'Anuncios',columns:[['id','ID'],['visible','Mostrar'],['order','Orden'],['category','Tipo'],['title','Título'],['description','Descripción'],['dateText','Fecha visible'],['image','Imagen'],['link','Enlace de destino'],['linkText','Texto del botón']]},
    {section:'projects',name:'Proyectos en desarrollo',alias:'Proyectos',columns:[['id','ID'],['visible','Mostrar'],['order','Orden'],['title','Nombre'],['image','Imagen'],['tags','Etiquetas (separar con |)'],['description','Descripción'],['context','Contexto y justificación'],['advances','Avances'],['stage','Etapa'],['progress','Porcentaje (0 a 100)']]},
    {section:'programs',name:'Programas activos',alias:'Programas',columns:[['id','ID'],['visible','Mostrar'],['category','Tipo de programa'],['title','Nombre'],['purpose','Para qué lo hacemos'],['phase','Fase actual'],['advances','Avances de la fase'],['image','Imagen']]},
    {section:'launches',name:'Próximos lanzamientos',alias:'Lanzamientos',columns:[['id','ID'],['visible','Mostrar'],['title','Nombre'],['description','Descripción'],['dateText','Fecha o mensaje'],['image','Imagen']]},
    {section:'courses',name:'Cursos',columns:[['id','ID'],['visible','Mostrar'],['order','Orden'],['title','Nombre / texto alternativo'],['image','Flyer'],['link','Enlace']]},
    {section:'team',name:'Mesa directiva',columns:[['id','Cargo ID (no cambiar)'],['name','Nombre'],['role','Cargo'],['image','Fotografía'],['social','Enlace profesional']]}
  ];
  const editorial = [['status','Estado editorial'],['publishAt','Publicar desde (ISO)'],['expiresAt','Retirar desde (ISO)']];
  tables.forEach(table => { table.columns=table.columns.concat(editorial); });
  tables.find(table=>table.section==='courses').columns.push(['courseProjectTitle','Nombre del bloque de cursos'],['courseMessage','Mensaje de próxima edición'],['courseNextDate','Fecha o mensaje de próxima edición']);
  function values(record) { return Object.fromEntries((record.fields||[]).map(field=>[field.key,field.value])); }
  function make(section,id,input,meta={}) {
    const fields=(schemas[section]||[]).map(field=>Object.assign({},field,{value:String(input[field.key]??'')}));
    return Object.assign({id,section,title:String(input.title||input.name||section),status:'published',order:0,publishAt:'',expiresAt:'',repeatable:!['team','contact','course-settings','pages'].includes(section),fields},meta);
  }
  function today(now=new Date()) {
    const parts=new Intl.DateTimeFormat('en-US',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now));
    const get=type=>parts.find(p=>p.type===type).value; return get('year')+'-'+get('month')+'-'+get('day');
  }
  function day(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value||'')) return NaN;
    const [y,m,d]=value.split('-').map(Number), date=new Date(Date.UTC(y,m-1,d));
    return date.toISOString().slice(0,10)===value?date.getTime()/86400000:NaN;
  }
  function eventState(record,now=new Date()) {
    const data=values(record), end=day(data.endDate), current=day(today(now));
    if (!Number.isFinite(end)) return 'pending';
    const elapsed=current-end;
    return elapsed>=14?'recent':elapsed>0?'finished':'upcoming';
  }
  function isLive(record,now=Date.now()) {
    return record.status==='published'&&(!record.publishAt||Date.parse(record.publishAt)<=Number(new Date(now)))&&(!record.expiresAt||Date.parse(record.expiresAt)>Number(new Date(now)));
  }
  function safeUrl(value,image=false) {
    if (!value) return '';
    if (typeof value!=='string'||/[\u0000-\u0020<>\\]/.test(value.replace(/ /g,''))||value.trim()!==value) return '';
    if (/^https:\/\/[^\s<>]+$/i.test(value)) return value;
    if (!image&&/^(mailto:|tel:)[^\s<>]+$/i.test(value)) return value;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(value)&&!value.startsWith('//')&&!value.split('/').includes('..')&&!/[<>\\\u0000-\u001f]/.test(value)) return value;
    return '';
  }
  function validate(record) {
    if (!record||!/^[a-zA-Z0-9_-]{1,100}$/.test(record.id||'')) throw new Error('ID no válido.');
    if (!['published','draft','hidden'].includes(record.status)) throw new Error('Estado no válido.');
    const schema=schemas[record.section];
    if (!schema&&record.section!=='pages') throw new Error('Sección no válida.');
    const data=values(record);
    for (const field of schema||record.fields) {
      const value=data[field.key];
      if (typeof value!=='string'||value.length>6000) throw new Error('Campo no válido: '+field.label);
      if (record.status==='published'&&field.required&&!value.trim()) throw new Error('Completa '+field.label+' en '+record.title+'.');
      if (field.choices&&!field.choices.includes(value)) throw new Error('Tipo no válido: '+value);
      if (['image','url'].includes(field.type)&&value&&!safeUrl(value,field.type==='image')) throw new Error('Enlace no válido: '+field.label);
      if (field.type==='date'&&value&&!Number.isFinite(day(value))) throw new Error('Fecha no válida: '+field.label);
      if (field.type==='number'&&(!Number.isFinite(Number(value))||Number(value)<field.min||Number(value)>field.max)) throw new Error('El porcentaje debe estar entre 0 y 100.');
    }
    if (record.section==='events'&&data.startDate&&data.endDate&&data.endDate<data.startDate) throw new Error('La fecha de término no puede ser anterior al inicio.');
    for(const key of ['publishAt','expiresAt'])if(record[key]&&!Number.isFinite(Date.parse(record[key])))throw new Error('Fecha de programación no válida.');
    if(record.publishAt&&record.expiresAt&&Date.parse(record.expiresAt)<=Date.parse(record.publishAt))throw new Error('El retiro debe ser posterior a la publicación.');
    if(JSON.stringify(record).length>45000)throw new Error('La publicación tiene demasiado texto.');
    return record;
  }
  function published(records,now=new Date()) {
    const ids=new Set();
    records.forEach(record=>{validate(record);if(ids.has(record.id))throw new Error('ID duplicado: '+record.id);ids.add(record.id);});
    for(const id of ['presidencia','vicepresidencia','secretaria','tesoreria','rh','proyectos','comunicacion','rrpp','contact','course-settings'])if(!ids.has(id))throw new Error('Falta el registro fijo '+id+'. Conserva los IDs de mesa directiva y configuración.');
    return {version:2,generatedAt:new Date(now).toISOString(),records:records.filter(record=>record.status==='published').map(record=>record.section==='events'?Object.assign({},record,{eventState:eventState(record,now)}):record)};
  }
  function events(records,now=new Date()) {
    const list=records.filter(r=>r.section==='events'&&isLive(r,now));
    const recent=list.filter(r=>eventState(r,now)==='recent').sort((a,b)=>values(b).endDate.localeCompare(values(a).endDate)||a.id.localeCompare(b.id));
    return {upcoming:list.filter(r=>eventState(r,now)!=='recent').sort((a,b)=>values(a).startDate.localeCompare(values(b).startDate)||a.order-b.order),recent:recent.slice(0,6),archive:recent.slice(6)};
  }
  function fromTable(table,rows) {
    return rows.slice(1).filter(row=>row[0]).map((row,i)=>{
      const obj={};table.columns.forEach(([key],col)=>obj[key]=row[col]??'');
      const status=obj.status==='Borrador'?'draft':obj.status==='Oculto'||obj.visible===false?'hidden':'published';
      return make(table.section,String(obj.id),obj,{status,order:obj.order===''?i:Number(obj.order),publishAt:String(obj.publishAt||''),expiresAt:String(obj.expiresAt||'')});
    });
  }
  function toTable(table,records) {
    const rows=[table.columns.map(c=>c[1]),...records.filter(r=>r.section===table.section).sort((a,b)=>a.order-b.order).map(record=>{
      const data=Object.assign(values(record),{id:record.id,visible:record.status==='published',order:record.order,status:{published:'Publicado',draft:'Borrador',hidden:'Oculto'}[record.status],publishAt:record.publishAt||'',expiresAt:record.expiresAt||''});
      return table.columns.map(([key])=>key==='progress'?Number(data[key]||0):data[key]??'');
    })];
    if(table.section==='courses'){
      const settings=records.find(r=>r.id==='course-settings');
      if(settings){const data=values(settings);if(rows.length===1)rows.push(table.columns.map(()=>''));for(const [key,value]of [['courseProjectTitle',data.projectTitle],['courseMessage',data.message],['courseNextDate',data.nextDate]])rows[1][table.columns.findIndex(c=>c[0]===key)]=value||'';}
    }
    return rows;
  }
  return {EMAIL,ZONE,schemas,tables,make,values,today,day,eventState,isLive,safeUrl,validate,published,events,fromTable,toTable};
})();
if (typeof module !== 'undefined' && module.exports) module.exports=SOSBI_MODEL;
