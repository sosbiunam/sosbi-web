const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),M=require('../js/content-model.js'),seed=require('../data/site-content.json'),clone=v=>JSON.parse(JSON.stringify(v));
function environment(install=false){
 let email='editor@example.com',serial=0,now='2026-12-02T04:00:00Z';
 const props=install?{}:{SOSBI_SPREADSHEET_ID:'sheet',SOSBI_FOLDER_ID:'folder',SOSBI_EDITORS:email,SOSBI_REVISION:'1',SOSBI_SCHEMA_VERSION:'2',SOSBI_PUBLISHED_VERSION:'1',SOSBI_PUBLISHED_FILE_ID:'published-initial'};
 const sheets={},files=new Map(),triggers=[];
 class Sheet{
  constructor(name,rows=[]){this.name=name;this.rows=clone(rows);this.columns=Math.max(26,...rows.map(r=>r.length));this.maxRows=1000;}
  getLastRow(){return this.rows.length;}getMaxColumns(){return this.columns;}getMaxRows(){return this.maxRows;}insertColumnsAfter(a,n){this.columns+=n;}insertRowsAfter(a,n){this.maxRows+=n;}
  setName(name){delete sheets[this.name];this.name=name;sheets[name]=this;return this;}hideSheet(){this.hidden=true;}setFrozenRows(){}clearContents(){this.rows=[];return this;}
  copyTo(){const copy=new Sheet('Copia '+Object.keys(sheets).length,this.rows);sheets[copy.name]=copy;return copy;}
  getRange(row,col,height=1,width=1){const sheet=this;const range={getValues(){return Array.from({length:height},(_,i)=>Array.from({length:width},(_,j)=>sheet.rows[row-1+i]?.[col-1+j]??''));},setValues(values){values.forEach((r,i)=>r.forEach((v,j)=>{sheet.rows[row-1+i]??=[];sheet.rows[row-1+i][col-1+j]=v;}));return range;},clearContent(){for(let i=0;i<height;i++)for(let j=0;j<width;j++)if(sheet.rows[row-1+i])sheet.rows[row-1+i][col-1+j]='';while(sheet.rows.length&&sheet.rows.at(-1).every(v=>v===''))sheet.rows.pop();return range;},setBackground(){return range;},setFontColor(){return range;},setFontWeight(){return range;}};return range;}
  appendRow(row){this.rows.push(row);}
 }
 for(const table of M.tables){const name=install&&table.alias?table.alias:table.name;sheets[name]=new Sheet(name,M.toTable(table,seed.records));}
 const phones=M.values(seed.records.find(r=>r.id==='contact')),settings=M.values(seed.records.find(r=>r.id==='course-settings'));
 sheets.Contacto=new Sheet('Contacto',[['Clave','Valor'],['telefono_1',phones.phone1],['telefono_2',phones.phone2]]);
 sheets['Edición cursos']=new Sheet('Edición cursos',[['Clave','Valor'],['title',settings.projectTitle],['message',settings.message],['nextDate',settings.nextDate]]);
 sheets['Secciones adicionales']=new Sheet('Secciones adicionales',[['ID','Sección','JSON'],...seed.records.filter(r=>r.section==='pages').map(r=>[r.id,r.section,JSON.stringify(r)])]);
 sheets.Historial=new Sheet('Historial',install?[['Versión','Fecha'],['original','2026-12-01']]:[['Versión CMS','Fecha','Actor','Acción','Ref','Archivo']]);
 const book={getId:()=>'sheet',getUrl:()=>'https://docs.google.com/spreadsheets/d/test',getSheetByName:name=>sheets[name],insertSheet:name=>(sheets[name]=new Sheet(name))};
 const file=(id,content)=>({getId:()=>id,getBlob:()=>({getDataAsString:()=>content}),setSharing(){throw Error('A backup must not be shared publicly');}});
 const folder={getId:()=>'folder',getUrl:()=>'https://drive.google.com/drive/folders/test',createFile(name,content){const id='file-'+(++serial),f=file(id,content);files.set(id,f);return f;}};
 files.set('published-initial',file('published-initial',JSON.stringify({...M.published(seed.records),publishedVersion:1,sourceRecords:seed.records})));
 class TestDate extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return new Date(now).getTime();}}
 const menu={addItem(){return menu;},addToUi(){}};
 const context=vm.createContext({console,Date:TestDate,Intl,JSON,Set,Map,Number,Math,Object,String,RegExp,
  Session:{getActiveUser:()=>({getEmail:()=>email}),getEffectiveUser:()=>({getEmail:()=>email})},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k],setProperty:(k,v)=>{props[k]=v;},setProperties:o=>Object.assign(props,o)})},
  SpreadsheetApp:{openById:()=>book,getActiveSpreadsheet:()=>book,flush(){},getUi:()=>({createMenu:()=>menu})},
  DriveApp:{getFolderById:()=>folder,createFolder:()=>folder,getFileById:id=>files.get(id)},
  LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  ScriptApp:{getProjectTriggers:()=>triggers.map(t=>({getHandlerFunction:()=>t.handler})),newTrigger:handler=>{const data={handler},builder={timeBased(){return builder;},everyDays(days){data.days=days;return builder;},atHour(hour){data.hour=hour;return builder;},inTimezone(zone){data.zone=zone;return builder;},create(){triggers.push(data);}};return builder;}},
  HtmlService:{createHtmlOutputFromFile:()=>({getContent:()=>JSON.stringify(seed)})},
  ContentService:{MimeType:{JSON:'json'},createTextOutput:content=>({content,setMimeType(){return this;}})},
  Utilities:{DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},computeDigest:(a,s)=>Array.from(crypto.createHash('sha256').update(s).digest()),base64Decode:v=>Array.from(Buffer.from(v,'base64')),formatDate:value=>new Date(value).toISOString().slice(0,10)},MimeType:{PLAIN_TEXT:'text/plain'}
 });
 vm.runInContext(fs.readFileSync(path.join(root,'js/content-model.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(root,'apps-script/Code.gs'),'utf8'),context);
 return {context,props,sheets,triggers,files,setEmail:value=>{email=value;},setNow:value=>{now=value;}};
}
const env=environment(),c=env.context,boot=()=>clone(c.getBootstrap()),pub=()=>JSON.parse(c.doGet({parameter:{api:'content'}}).content);
const set=(r,k,value)=>r.fields.find(f=>f.key===k).value=value;
function change(payload){const s=boot();return clone(c.mutate({revision:s.revision,draftHash:s.draftHash,...payload}));}
function publish(){const s=boot(),preview=clone(c.previewPublication({revision:s.revision,draftHash:s.draftHash}));return clone(c.publishChanges({revision:s.revision,draftHash:s.draftHash,previewHash:preview.previewHash}));}
let s=boot();const initialTitle=M.values(pub().records.find(r=>r.id==='evento-1')).title;
const edited=clone(s.records.find(r=>r.id==='evento-1'));set(edited,'title','Título A');change({action:'save',record:edited});
assert.equal(M.values(pub().records.find(r=>r.id===edited.id)).title,initialTitle,'Saving draft changed the public version');
const beforePublish=boot(),firstPublishVersion=beforePublish.revision;publish();assert.equal(M.values(pub().records.find(r=>r.id===edited.id)).title,'Título A');
assert(!('sourceRecords'in pub()),'Private draft material leaked through API');assert(!('history'in pub()));
set(edited,'title','Título B');change({action:'save',record:edited});const stale=boot(),preview=c.previewPublication({revision:stale.revision,draftHash:stale.draftHash});
const directRow=env.sheets.Eventos.rows.find(row=>row[0]===edited.id);directRow[3]='Edición directa en la hoja';
assert.throws(()=>c.publishChanges({revision:stale.revision,draftHash:stale.draftHash,previewHash:preview.previewHash}),/modificó el borrador/);
change({action:'restore-record',historyVersion:firstPublishVersion,id:edited.id});assert.equal(M.values(boot().records.find(r=>r.id===edited.id)).title,initialTitle);assert.equal(M.values(pub().records.find(r=>r.id===edited.id)).title,'Título A','Restoration must remain in draft');
publish();assert.equal(M.values(pub().records.find(r=>r.id===edited.id)).title,initialTitle);
const source=clone(boot().records.find(r=>r.id==='evento-6'));set(source,'startDate','2026-11-18');set(source,'endDate','2026-11-18');change({action:'save',record:source});publish();
assert.equal(pub().records.find(r=>r.id==='evento-6').eventState,'finished');
set(source,'title','Cambio que no debe publicarse solo');change({action:'save',record:source});
env.setNow('2026-12-02T06:00:00Z');c.actualizarEventosDiario_();
const afterDaily=pub().records.find(r=>r.id==='evento-6');assert.equal(afterDaily.eventState,'recent');assert.notEqual(M.values(afterDaily).title,'Cambio que no debe publicarse solo');
const dailyCount=boot().history.length;c.actualizarEventosDiario_();assert.equal(boot().history.length,dailyCount,'Daily job published unchanged events again');
const team=boot().records.find(r=>r.id==='rh');assert.throws(()=>change({action:'delete',id:team.id}),/no se puede eliminar/);
const unsafe=clone(boot().records.find(r=>r.section==='announcements'));set(unsafe,'link','javascript:alert(1)');assert.throws(()=>change({action:'save',record:unsafe}),/Enlace/);
assert.throws(()=>c.uploadImage({type:'image/png',base64:Buffer.from('not png').toString('base64')}),/no coincide/);
for(const user of ['', 'stranger@example.com']){env.setEmail(user);assert.throws(()=>c.getBootstrap(),/permiso/);assert.throws(()=>c.publishChanges({}),/permiso/);assert.throws(()=>c.mutate({}),/permiso/);assert.throws(()=>c.getVersionRecords(1),/permiso/);assert(pub().records.length>0);}
const fresh=environment(true);fresh.context.instalarSOSBI();assert(fresh.sheets['Proyectos en desarrollo']);assert(!fresh.sheets.Proyectos);assert(Object.keys(fresh.sheets).some(name=>name.startsWith('Historial anterior ')));assert.equal(fresh.triggers.length,1);assert.equal(fresh.triggers[0].zone,'America/Mexico_City');assert.equal(fresh.triggers[0].days,1);assert.equal(fresh.triggers[0].hour,3);fresh.context.instalarSOSBI();assert.equal(fresh.triggers.length,1);
console.log('PASS: readable tabs; edit/preview/publish separation; direct-sheet conflict detection; published-version restoration into draft; daily day-14 update without publishing drafts; authorization; private snapshots; preserving existing sheets and history; idempotent daily trigger.');
