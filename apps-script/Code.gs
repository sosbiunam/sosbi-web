/** SOSBI v2: readable draft tabs, immutable public versions and explicit preview/publish. */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('SOSBI · Página web').addItem('Abrir editor y vista previa','abrirPanelSOSBI').addItem('Revisión diaria de eventos','instalarRevisionDiariaSOSBI').addToUi();
}
function instalarSOSBI() {
  const book=SpreadsheetApp.getActiveSpreadsheet();
  if(!book)throw new Error('Abre este proyecto desde Extensiones → Apps Script de la hoja SOSBI.');
  const props=PropertiesService.getScriptProperties(),old=props.getProperty('SOSBI_SPREADSHEET_ID');
  if(old&&old!==book.getId())throw new Error('El proyecto pertenece a otra hoja.');
  if(props.getProperty('SOSBI_SCHEMA_VERSION')==='2'){onOpen();return {installed:true,spreadsheetUrl:book.getUrl()};}
  if(old)throw new Error('Se detectó una instalación anterior. Conserva una copia antes de migrar su contenido.');
  const owner=Session.getEffectiveUser().getEmail().toLowerCase();if(!owner)throw new Error('No se pudo identificar la cuenta.');
  const seed=seedRecords_();
  for(const table of SOSBI_MODEL.tables){
    let sheet=book.getSheetByName(table.name);
    if(!sheet&&table.alias&&book.getSheetByName(table.alias))sheet=book.getSheetByName(table.alias).setName(table.name);
    if(!sheet)sheet=book.insertSheet(table.name);
    ensureColumns_(sheet,table.columns.length);
    const populated=sheet.getLastRow()>1&&sheet.getRange(2,1,sheet.getLastRow()-1,1).getValues().some(row=>row[0]);
    if(populated)sheet.getRange(1,1,1,table.columns.length).setValues([table.columns.map(c=>c[1])]);
    else writeGrid_(sheet,SOSBI_MODEL.toTable(table,seed));
    styleHeader_(sheet,table.columns.length);
  }
  const contact=book.getSheetByName('Contacto')||book.insertSheet('Contacto');
  if(contact.getLastRow()<2)writeGrid_(contact,[['Clave','Valor'],['telefono_1',SOSBI_MODEL.values(seed.find(r=>r.id==='contact')).phone1],['telefono_2',SOSBI_MODEL.values(seed.find(r=>r.id==='contact')).phone2]]);
  const settings=book.getSheetByName('Edición cursos')||book.insertSheet('Edición cursos');
  if(settings.getLastRow()<2){const d=SOSBI_MODEL.values(seed.find(r=>r.id==='course-settings'));writeGrid_(settings,[['Clave','Valor'],['title',d.projectTitle],['message',d.message],['nextDate',d.nextDate]]);}
  styleHeader_(contact,2);styleHeader_(settings,2);
  const courseTable=SOSBI_MODEL.tables.find(t=>t.section==='courses'),courseSheet=book.getSheetByName('Cursos');
  const settingColumn=courseTable.columns.findIndex(c=>c[0]==='courseProjectTitle')+1;
  if(!courseSheet.getRange(2,settingColumn).getValues()[0][0]){const legacy=Object.fromEntries(readRows_(settings,2).slice(1));courseSheet.getRange(2,settingColumn,1,3).setValues([[legacy.title||'Proyecto Sinapsis 2.0',legacy.message||'',legacy.nextDate||'Fechas por anunciar']]);}
  settings.hideSheet();
  const extra=book.getSheetByName('Secciones adicionales')||book.insertSheet('Secciones adicionales');
  if(extra.getLastRow()<2)writeGrid_(extra,[['ID','Sección','Contenido JSON'],...seed.filter(r=>r.section==='pages').map(r=>[r.id,r.section,JSON.stringify(r)])]);
  extra.hideSheet();
  const history=book.getSheetByName('Historial')||book.insertSheet('Historial');
  // Existing history is archived in place; the new CMS uses dedicated columns after a copy is retained.
  if(history.getLastRow()>1&&String(history.getRange(1,1).getValues()[0][0])!=='Versión CMS')history.copyTo(book).setName('Historial anterior '+Date.now());
  history.clearContents();writeGrid_(history,[['Versión CMS','Fecha y hora','Responsable','Acción','Referencia','Archivo de respaldo']]);styleHeader_(history,6);
  const folder=DriveApp.createFolder('SOSBI · Imágenes y versiones');
  props.setProperties({SOSBI_SPREADSHEET_ID:book.getId(),SOSBI_FOLDER_ID:folder.getId(),SOSBI_EDITORS:owner,SOSBI_REVISION:'1',SOSBI_SCHEMA_VERSION:'2',SOSBI_PUBLISHED_VERSION:'0'});
  writePublished_(SOSBI_MODEL.published(seed),seed);
  instalarRevisionDiariaSOSBI();onOpen();
  return {installed:true,spreadsheetUrl:book.getUrl(),folderUrl:folder.getUrl()};
}
function abrirPanelSOSBI(){assertEditor_();SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutputFromFile('Admin').setWidth(1180).setHeight(850),'Administración SOSBI');}
function doGet(e){
  if(e&&e.parameter&&e.parameter.api==='content'){
    const content=readPublished_();
    if(!content)throw new Error('Todavía no existe una versión publicada.');
    const result={version:2,publishedVersion:content.publishedVersion,generatedAt:content.generatedAt,records:content.records.filter(r=>SOSBI_MODEL.isLive(r))};
    return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
  }
  try{assertEditor_();return HtmlService.createHtmlOutputFromFile('Admin').setTitle('Panel SOSBI').addMetaTag('viewport','width=device-width, initial-scale=1');}
  catch(error){return HtmlService.createHtmlOutput('<h2>Panel SOSBI</h2><p>Abre la hoja con tu cuenta autorizada y elige SOSBI · Página web → Abrir editor y vista previa.</p>');}
}
function getBootstrap(){
  const actor=assertEditor_(),state=readState_(),props=PropertiesService.getScriptProperties();
  return Object.assign(state,{actor,templates:seedRecords_(),history:history_(),publishedVersion:Number(props.getProperty('SOSBI_PUBLISHED_VERSION')||0),siteUrl:props.getProperty('SOSBI_SITE_URL')||'https://sosbiunam.github.io/sosbi-web/'});
}
function previewPublication(request){
  assertEditor_();const state=readState_();checkRevision_(request,state);
  return {content:SOSBI_MODEL.published(state.records),previewHash:state.draftHash,revision:state.revision};
}
function publishChanges(request){
  const actor=assertEditor_(),lock=LockService.getScriptLock();lock.waitLock(30000);
  try{
    const state=readState_();checkRevision_(request,state);
    if(request.previewHash!==state.draftHash)throw new Error('Revisa de nuevo la vista previa: el borrador cambió.');
    const content=SOSBI_MODEL.published(state.records);
    snapshot_(state,actor,'publish','sitio');writePublished_(content,state.records);bumpRevision_();
    return getBootstrap();
  }finally{lock.releaseLock();}
}
function mutate(request){
  const actor=assertEditor_(),lock=LockService.getScriptLock();lock.waitLock(30000);
  try{
    const state=readState_();checkRevision_(request,state);
    let records=JSON.parse(JSON.stringify(state.records));const action=request.action;
    if(action==='save'){
      const input=request.record;if(!input)throw new Error('Publicación no válida.');
      const existing=records.find(r=>r.id===input.id);
      const template=existing||seedRecords_().find(r=>r.section===input.section&&r.repeatable);
      if(!template||existing&&existing.section!==input.section)throw new Error('Sección no válida.');
      const record=validateRecord_(input,template);
      if(existing)records[records.indexOf(existing)]=record;
      else{record.order=Math.max(-1,...records.filter(r=>r.section===record.section).map(r=>r.order))+1;records.push(record);}
    }else if(action==='delete'){
      const record=records.find(r=>r.id===request.id);if(!record||!record.repeatable)throw new Error('Este registro no se puede eliminar.');
      records=records.filter(r=>r.id!==request.id);
    }else if(action==='reorder'){
      const selected=records.filter(r=>r.section===request.section);
      if(!Array.isArray(request.ids)||request.ids.length!==selected.length||new Set(request.ids).size!==selected.length||request.ids.some(id=>!selected.some(r=>r.id===id)))throw new Error('Orden no válido.');
      request.ids.forEach((id,i)=>records.find(r=>r.id===id).order=i);
    }else if(['restore-all','restore-record','restore-section'].includes(action)){
      const old=loadSnapshot_(request.historyVersion),previous=old.records;
      if(action==='restore-all')records=previous;
      if(action==='restore-section'){
        if(!Object.keys(SOSBI_MODEL.schemas).concat(['pages']).includes(request.section))throw new Error('Sección no válida.');
        records=records.filter(r=>r.section!==request.section).concat(previous.filter(r=>r.section===request.section));
      }
      if(action==='restore-record'){
        const record=previous.find(r=>r.id===request.id);if(!record)throw new Error('La publicación no existía en esa versión.');
        records=records.filter(r=>r.id!==request.id).concat([record]);
      }
    }else throw new Error('Acción no válida.');
    records.forEach(SOSBI_MODEL.validate);
    snapshot_(state,actor,action,request.id||request.record&&request.record.id||request.section||'sitio');
    writeDraft_(records);bumpRevision_();
    return getBootstrap();
  }finally{lock.releaseLock();}
}
function getVersionRecords(version){assertEditor_();return loadSnapshot_(version).records.map(r=>({id:r.id,title:r.title,section:r.section}));}
function instalarRevisionDiariaSOSBI(){
  assertEditor_();
  const owner=PropertiesService.getScriptProperties().getProperty('SOSBI_EDITORS').split(',')[0].trim().toLowerCase();
  if(Session.getEffectiveUser().getEmail().toLowerCase()!==owner)throw new Error('La cuenta instaladora debe activar la revisión diaria para evitar disparadores duplicados.');
  const handler='actualizarEventosDiario_';
  if(!ScriptApp.getProjectTriggers().some(trigger=>trigger.getHandlerFunction()===handler))ScriptApp.newTrigger(handler).timeBased().everyDays(1).atHour(3).inTimezone(SOSBI_MODEL.ZONE).create();
}
/** Private handler: not callable from google.script.run. */
function actualizarEventosDiario_(){
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try{
    const content=readPublished_();if(!content)return;
    const next=SOSBI_MODEL.published(content.sourceRecords||content.records);
    const before=content.records.filter(r=>r.section==='events').map(r=>[r.id,r.eventState]);
    const after=next.records.filter(r=>r.section==='events').map(r=>[r.id,r.eventState]);
    if(JSON.stringify(before)===JSON.stringify(after))return;
    snapshot_(readState_(),'Revisión diaria · Ciudad de México','event-lifecycle','events');
    writePublished_(next,content.sourceRecords||content.records);bumpRevision_();
  }finally{lock.releaseLock();}
}
function assertEditor_(){
  const email=Session.getActiveUser().getEmail().toLowerCase(),allowed=(PropertiesService.getScriptProperties().getProperty('SOSBI_EDITORS')||'').split(',').map(s=>s.trim().toLowerCase());
  if(!email||!allowed.includes(email))throw new Error('Tu cuenta no tiene permiso de edición. Abre la hoja con una cuenta autorizada.');return email;
}
function seedRecords_(){return JSON.parse(HtmlService.createHtmlOutputFromFile('Seed').getContent()).records;}
function book_(){const id=PropertiesService.getScriptProperties().getProperty('SOSBI_SPREADSHEET_ID');if(!id)throw new Error('Ejecuta instalarSOSBI primero.');return SpreadsheetApp.openById(id);}
function folder_(){return DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('SOSBI_FOLDER_ID'));}
function ensureColumns_(sheet,count){if(sheet.getMaxColumns()<count)sheet.insertColumnsAfter(sheet.getMaxColumns(),count-sheet.getMaxColumns());}
function styleHeader_(sheet,count){sheet.setFrozenRows(1);sheet.getRange(1,1,1,count).setBackground('#17375F').setFontColor('#ffffff').setFontWeight('bold');}
function readRows_(sheet,width){
  const count=sheet.getLastRow();if(!count)return [];
  return sheet.getRange(1,1,count,Math.min(width,sheet.getMaxColumns())).getValues().map(row=>row.map(value=>value instanceof Date?Utilities.formatDate(value,SOSBI_MODEL.ZONE,'yyyy-MM-dd'):value));
}
function readKeys_(name){return Object.fromEntries(readRows_(book_().getSheetByName(name),2).slice(1).filter(row=>row[0]));}
function courseSettings_(){
  const table=SOSBI_MODEL.tables.find(t=>t.section==='courses'),column=table.columns.findIndex(c=>c[0]==='courseProjectTitle')+1;
  const row=book_().getSheetByName('Cursos').getRange(2,column,1,3).getValues()[0];
  return {title:String(row[0]||''),message:String(row[1]||''),nextDate:String(row[2]||'')};
}
function readState_(){
  const book=book_();let records=[];
  for(const table of SOSBI_MODEL.tables){const sheet=book.getSheetByName(table.name)||book.getSheetByName(table.alias);if(!sheet)throw new Error('Falta la pestaña '+table.name);records=records.concat(SOSBI_MODEL.fromTable(table,readRows_(sheet,table.columns.length)));}
  const contact=readKeys_('Contacto'),settings=courseSettings_();
  records.push(SOSBI_MODEL.make('contact','contact',{phone1:contact.telefono_1||'',phone2:contact.telefono_2||''},{title:'Teléfonos de contacto'}));
  records.push(SOSBI_MODEL.make('course-settings','course-settings',{projectTitle:settings.title||'',message:settings.message||'',nextDate:settings.nextDate||''},{title:'Próxima edición de cursos'}));
  const extra=book.getSheetByName('Secciones adicionales');
  records=records.concat(extra?readRows_(extra,3).slice(1).filter(row=>row[0]).map(row=>JSON.parse(row[2])):seedRecords_().filter(r=>r.section==='pages'));
  return {records,revision:Number(PropertiesService.getScriptProperties().getProperty('SOSBI_REVISION')||1),draftHash:hash_(records)};
}
function writeGrid_(sheet,rows){
  const width=rows[0].length,oldCount=sheet.getLastRow();ensureColumns_(sheet,width);
  if(sheet.getMaxRows()<rows.length)sheet.insertRowsAfter(sheet.getMaxRows(),rows.length-sheet.getMaxRows());
  sheet.getRange(1,1,rows.length,width).setValues(rows);
  if(oldCount>rows.length)sheet.getRange(rows.length+1,1,oldCount-rows.length,width).clearContent();
}
function writeDraft_(records){
  const book=book_();for(const table of SOSBI_MODEL.tables)writeGrid_(book.getSheetByName(table.name),SOSBI_MODEL.toTable(table,records));
  const contact=SOSBI_MODEL.values(records.find(r=>r.id==='contact')),settings=SOSBI_MODEL.values(records.find(r=>r.id==='course-settings'));
  writeGrid_(book.getSheetByName('Contacto'),[['Clave','Valor'],['telefono_1',contact.phone1],['telefono_2',contact.phone2]]);
  writeGrid_(book.getSheetByName('Secciones adicionales'),[['ID','Sección','Contenido JSON'],...records.filter(r=>r.section==='pages').map(r=>[r.id,r.section,JSON.stringify(r)])]);
  SpreadsheetApp.flush();
}
function hash_(value){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(value),Utilities.Charset.UTF_8).map(byte=>((byte+256)%256).toString(16).padStart(2,'0')).join('');}
function checkRevision_(request,state){if(!request||request.revision!==state.revision||request.draftHash!==state.draftHash)throw new Error('Otra persona o una pestaña modificó el borrador. Actualiza el panel antes de continuar.');}
function bumpRevision_(){const props=PropertiesService.getScriptProperties();props.setProperty('SOSBI_REVISION',String(Number(props.getProperty('SOSBI_REVISION')||1)+1));}
function readPublished_(){const id=PropertiesService.getScriptProperties().getProperty('SOSBI_PUBLISHED_FILE_ID');return id?JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString('UTF-8')):null;}
function writePublished_(content,sourceRecords){
  const props=PropertiesService.getScriptProperties(),version=Number(props.getProperty('SOSBI_PUBLISHED_VERSION')||0)+1;
  const file=folder_().createFile('publicado-'+version+'-'+Date.now()+'.json',JSON.stringify(Object.assign({},content,{publishedVersion:version,sourceRecords:sourceRecords||content.records})),MimeType.PLAIN_TEXT);
  props.setProperties({SOSBI_PUBLISHED_FILE_ID:file.getId(),SOSBI_PUBLISHED_VERSION:String(version)});
}
function snapshot_(state,actor,action,reference){
  const published=readPublished_();
  const backup=Object.assign({},state,{published,draftRecords:state.records});
  if(action==='publish'&&published)backup.records=published.sourceRecords||published.records;
  const file=folder_().createFile('version-'+state.revision+'-'+Date.now()+'.json',JSON.stringify(backup),MimeType.PLAIN_TEXT);
  book_().getSheetByName('Historial').appendRow([state.revision,new Date().toISOString(),actor,action,reference,file.getId()]);
}
function history_(){
  const rows=readRows_(book_().getSheetByName('Historial'),6).slice(1).filter(row=>row[5]);
  return rows.slice(-100).reverse().map(row=>({version:Number(row[0]),at:String(row[1]),actor:row[2],action:row[3],reference:row[4]}));
}
function loadSnapshot_(version){const row=readRows_(book_().getSheetByName('Historial'),6).slice(1).find(row=>Number(row[0])===Number(version));if(!row)throw new Error('Versión no encontrada.');return JSON.parse(DriveApp.getFileById(row[5]).getBlob().getDataAsString('UTF-8'));}
function validateRecord_(input,template){
  const result=JSON.parse(JSON.stringify(template));result.id=input.id;result.status=input.status;
  if(['contact','course-settings'].includes(result.section)&&result.status!=='published')throw new Error('Esta configuración se mantiene activa. Guarda sus valores y publícalos después.');
  result.title=String(input.title||template.title).trim().slice(0,160);result.publishAt=input.publishAt||'';result.expiresAt=input.expiresAt||'';
  if(!Array.isArray(input.fields)||input.fields.length!==result.fields.length)throw new Error('Los campos no coinciden con la sección.');
  result.fields=result.fields.map(field=>{const submitted=input.fields.find(f=>f.key===field.key);if(!submitted||typeof submitted.value!=='string')throw new Error('Campo no válido.');return Object.assign({},field,{value:submitted.value});});
  const data=SOSBI_MODEL.values(result);result.title=String(data.title||data.name||result.title).slice(0,160);
  return SOSBI_MODEL.validate(result);
}

function uploadImage(input) {
  assertEditor_();
  const types={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'};
  if (!input || !types[input.type] || typeof input.base64!=='string' || input.base64.length>5600000) throw new Error('Selecciona una imagen JPG, PNG, WebP o GIF de hasta 4 MB.');
  const bytes=Utilities.base64Decode(input.base64);
  if (!bytes.length || bytes.length>4*1024*1024) throw new Error('La imagen supera 4 MB.');
  const unsigned=bytes.slice(0,12).map(b=>(b+256)%256);
  const valid=input.type==='image/jpeg' && unsigned[0]===255 && unsigned[1]===216 || input.type==='image/png' && unsigned.slice(0,4).join(',')==='137,80,78,71' || input.type==='image/gif' && unsigned.slice(0,3).join(',')==='71,73,70' || input.type==='image/webp' && unsigned.slice(0,4).join(',')==='82,73,70,70' && unsigned.slice(8,12).join(',')==='87,69,66,80';
  if (!valid) throw new Error('El contenido del archivo no coincide con el formato de imagen.');
  const name=(input.name || 'imagen').replace(/[^a-zA-Z0-9_.-]/g,'-').slice(0,90);
  const file=folder_().createFile(Utilities.newBlob(bytes,input.type,Date.now()+'-'+name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK,DriveApp.Permission.VIEW);
  return {url:'https://drive.google.com/thumbnail?id='+file.getId()+'&sz=w1600',name:name};
}

