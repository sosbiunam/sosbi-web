/** SOSBI CMS. Public HTTP endpoint is read-only. All writes require an identified editor. */
const SOSBI_SECTIONS_ = ['announcements','events','past-events','projects','programs','launches','courses','team','contact','pages'];
const SOSBI_HEADERS_ = ['ID','Sección','Contenido JSON'];

function onOpen() {
  SpreadsheetApp.getUi().createMenu('SOSBI · Página web').addItem('Abrir panel', 'abrirPanelSOSBI').addToUi();
}

/** Run once from the editor, in the spreadsheet that will hold the website content. */
function instalarSOSBI() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  if (!book) throw new Error('Crea este proyecto desde Extensiones → Apps Script de una hoja de cálculo.');
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('SOSBI_SPREADSHEET_ID')) {
    if (props.getProperty('SOSBI_SPREADSHEET_ID') !== book.getId()) throw new Error('El proyecto ya está instalado en otra hoja.');
    return { spreadsheetUrl: book.getUrl(), installed: true };
  }
  const owner = Session.getEffectiveUser().getEmail().toLowerCase();
  if (!owner) throw new Error('No se pudo identificar la cuenta de instalación.');
  const seed = JSON.parse(HtmlService.createHtmlOutputFromFile('Seed').getContent());
  const contentName = book.getSheetByName('Contenido') ? 'Contenido CMS' : 'Contenido';
  const historyName = book.getSheetByName('Historial') ? 'Historial CMS' : 'Historial';
  const content = book.getSheetByName(contentName) || book.insertSheet(contentName);
  const history = book.getSheetByName(historyName) || book.insertSheet(historyName);
  if (content.getLastRow() > 0 || history.getLastRow() > 0) throw new Error('Las hojas Contenido/Historial ya tienen datos. Usa una hoja nueva para conservarlos.');
  const folder = DriveApp.createFolder('SOSBI · Imágenes y versiones');
  content.getRange(1,1,1,3).setValues([SOSBI_HEADERS_]);
  history.getRange(1,1,1,6).setValues([['Versión','Fecha y hora','Responsable','Acción','Referencia','Archivo de respaldo']]);
  content.getRange(2,1,seed.records.length,3).setValues(seed.records.map(r => [r.id,r.section,JSON.stringify(r)]));
  content.setFrozenRows(1); history.setFrozenRows(1);
  content.getRange('A1:C1').setBackground('#17375F').setFontColor('#ffffff').setFontWeight('bold');
  history.getRange('A1:F1').setBackground('#17375F').setFontColor('#ffffff').setFontWeight('bold');
  props.setProperties({SOSBI_SPREADSHEET_ID:book.getId(),SOSBI_FOLDER_ID:folder.getId(),SOSBI_EDITORS:owner,SOSBI_REVISION:'1',SOSBI_CONTENT_SHEET:contentName,SOSBI_HISTORY_SHEET:historyName});
  onOpen();
  return {spreadsheetUrl:book.getUrl(),folderUrl:folder.getUrl(),installed:true};
}

function abrirPanelSOSBI() {
  assertEditor_();
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutputFromFile('Admin').setWidth(1180).setHeight(820),'Administración SOSBI');
}

function doGet(e) {
  if (e && e.parameter && e.parameter.api === 'content') {
    const state = readState_();
    const now = Date.now();
    const records = state.records.filter(r => r.status === 'published' && (!r.publishAt || Date.parse(r.publishAt)<=now) && (!r.expiresAt || Date.parse(r.expiresAt)>now));
    return ContentService.createTextOutput(JSON.stringify({version:1,revision:state.revision,records:records})).setMimeType(ContentService.MimeType.JSON);
  }
  try { assertEditor_(); return HtmlService.createHtmlOutputFromFile('Admin').setTitle('Panel SOSBI').addMetaTag('viewport','width=device-width, initial-scale=1'); }
  catch (error) { return HtmlService.createHtmlOutput('<h2>Panel SOSBI</h2><p>Abre la hoja de administración y elige SOSBI · Página web → Abrir panel.</p><p>El acceso de edición requiere una cuenta autorizada.</p>'); }
}

function getBootstrap() {
  const actor = assertEditor_();
  const state = readState_();
  return {records:state.records,templates:seedRecords_(),revision:state.revision,actor:actor,history:history_(),siteUrl:PropertiesService.getScriptProperties().getProperty('SOSBI_SITE_URL') || 'https://sosbiunam.github.io/sosbi-web/'};
}

function getVersionRecords(version) {
  assertEditor_();
  return loadSnapshot_(version).records.map(r=>({id:r.id,title:r.title,section:r.section}));
}
function seedRecords_() { return JSON.parse(HtmlService.createHtmlOutputFromFile('Seed').getContent()).records; }

function mutate(request) {
  const actor = assertEditor_();
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    if (!request || typeof request !== 'object') throw new Error('Solicitud no válida.');
    const state = readState_();
    if (request.revision !== state.revision) throw new Error('Otra persona actualizó el contenido. Recarga el panel antes de continuar.');
    let records = JSON.parse(JSON.stringify(state.records));
    const action = request.action;
    if (action === 'save') {
      const input = request.record;
      if (!input || !/^[a-zA-Z0-9_-]{1,100}$/.test(input.id)) throw new Error('Publicación no válida.');
      const existing = records.find(r => r.id === input.id);
      const template = existing || seedRecords_().find(r => r.id === input.templateId && r.section === input.section && r.repeatable);
      if (!template) throw new Error('No se encontró la plantilla de esta sección.');
      const record = validateRecord_(input, template, !!existing);
      if (existing) records[records.indexOf(existing)] = record;
      else { record.order = Math.max(-1,...records.filter(r => r.section===record.section).map(r=>r.order))+1; records.push(record); }
    } else if (action === 'delete') {
      const target=records.find(r=>r.id===request.id);
      if (!target || !target.repeatable) throw new Error('Esta sección puede editarse u ocultarse, pero no eliminarse.');
      records=records.filter(r=>r.id!==request.id);
    } else if (action === 'reorder') {
      const selected=records.filter(r=>r.section===request.section);
      if (!Array.isArray(request.ids) || request.ids.length!==selected.length || new Set(request.ids).size!==selected.length || request.ids.some(id=>!selected.some(r=>r.id===id))) throw new Error('Orden no válido.');
      request.ids.forEach((id,i)=>{records.find(r=>r.id===id).order=i;});
    } else if (['restore-all','restore-record','restore-section'].includes(action)) {
      const old=loadSnapshot_(request.historyVersion);
      if (action==='restore-all') records=old.records;
      if (action==='restore-section') {
        if (!SOSBI_SECTIONS_.includes(request.section)) throw new Error('Sección no válida.');
        records=records.filter(r=>r.section!==request.section).concat(old.records.filter(r=>r.section===request.section));
      }
      if (action==='restore-record') {
        const previous=old.records.find(r=>r.id===request.id);
        if (!previous) throw new Error('La publicación no existía en esa versión.');
        records=records.filter(r=>r.id!==request.id).concat([previous]);
      }
    } else throw new Error('Acción no válida.');
    // Snapshot creation succeeds before the content is changed. Restoration itself is reversible.
    snapshot_(state, actor, action, request.id || request.record && request.record.id || request.section || 'sitio');
    writeState_(records,state.revision+1);
    return getBootstrap();
  } finally { lock.releaseLock(); }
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

function assertEditor_() {
  const email=Session.getActiveUser().getEmail().toLowerCase();
  const allowed=(PropertiesService.getScriptProperties().getProperty('SOSBI_EDITORS') || '').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
  if (!email || !allowed.includes(email)) throw new Error('Tu cuenta no tiene permiso de edición. Abre el panel desde la hoja de administración con una cuenta autorizada.');
  return email;
}
function book_() {
  const id=PropertiesService.getScriptProperties().getProperty('SOSBI_SPREADSHEET_ID');
  if (!id) throw new Error('Ejecuta instalarSOSBI antes de usar el panel.');
  return SpreadsheetApp.openById(id);
}
function folder_() { return DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('SOSBI_FOLDER_ID')); }
function contentSheet_() { return book_().getSheetByName(PropertiesService.getScriptProperties().getProperty('SOSBI_CONTENT_SHEET') || 'Contenido'); }
function historySheet_() { return book_().getSheetByName(PropertiesService.getScriptProperties().getProperty('SOSBI_HISTORY_SHEET') || 'Historial'); }
function readState_() {
  const sheet=contentSheet_();
  const rows=sheet.getLastRow()>1?sheet.getRange(2,1,sheet.getLastRow()-1,3).getValues():[];
  return {records:rows.filter(row=>row[0]).map(row=>JSON.parse(row[2])),revision:Number(PropertiesService.getScriptProperties().getProperty('SOSBI_REVISION') || 1)};
}
function writeState_(records,revision) {
  const sheet=contentSheet_();
  const oldCount=Math.max(0,sheet.getLastRow()-1);
  if (records.length) sheet.getRange(2,1,records.length,3).setValues(records.map(r=>[r.id,r.section,JSON.stringify(r)]));
  if (oldCount>records.length) sheet.getRange(records.length+2,1,oldCount-records.length,3).clearContent();
  SpreadsheetApp.flush();
  PropertiesService.getScriptProperties().setProperty('SOSBI_REVISION',String(revision));
}
function snapshot_(state,actor,action,reference) {
  const file=folder_().createFile('version-'+state.revision+'-'+Date.now()+'.json',JSON.stringify(state),MimeType.PLAIN_TEXT);
  // Version files remain private. Only selected uploaded images are shared publicly.
  historySheet_().appendRow([state.revision,new Date().toISOString(),actor,action,reference,file.getId()]);
}
function history_() {
  const sheet=historySheet_(), count=sheet.getLastRow()-1;
  if (count<1) return [];
  return sheet.getRange(Math.max(2,count-99+1),1,Math.min(100,count),5).getValues().reverse().map(row=>({version:Number(row[0]),at:String(row[1]),actor:row[2],action:row[3],reference:row[4]}));
}
function loadSnapshot_(version) {
  const sheet=historySheet_(),count=sheet.getLastRow()-1;
  const row=count>0?sheet.getRange(2,1,count,6).getValues().find(row=>Number(row[0])===Number(version)):null;
  if (!row) throw new Error('No se encontró la versión.');
  return JSON.parse(DriveApp.getFileById(row[5]).getBlob().getDataAsString('UTF-8'));
}
function validateRecord_(input,template,existing) {
  if (!['draft','published','hidden'].includes(input.status)) throw new Error('Estado no válido.');
  const result=JSON.parse(JSON.stringify(template));
  result.id=input.id; result.templateId=template.templateId || template.id;
  result.title=String(input.title || '').trim().slice(0,160);
  if (!result.title) throw new Error('Escribe un nombre para identificar esta publicación.');
  result.status=input.status;
  for (const key of ['publishAt','expiresAt']) {
    const value=input[key] || '';
    if (value && !Number.isFinite(Date.parse(value))) throw new Error('Fecha no válida.');
    result[key]=value?new Date(value).toISOString():'';
  }
  if (result.publishAt && result.expiresAt && result.expiresAt<=result.publishAt) throw new Error('La fecha de retiro debe ser posterior a la fecha de publicación.');
  if (!Array.isArray(input.fields) || input.fields.length!==template.fields.length) throw new Error('Los campos no coinciden con la plantilla.');
  result.fields=template.fields.map(field=>{
    const submitted=input.fields.find(f=>f.key===field.key);
    if (!submitted || typeof submitted.value!=='string' || submitted.value.length>6000) throw new Error('Campo no válido: '+field.label);
    const value=submitted.value;
    if (['url','image'].includes(field.type) && value && !safeUrl_(value,field.type==='image')) throw new Error('Enlace no válido: '+field.label);
    if (field.type==='email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Error('Correo no válido.');
    return Object.assign({},field,{value:value});
  });
  if (JSON.stringify(result).length>45000) throw new Error('La publicación tiene demasiado texto.');
  return result;
}
function safeUrl_(value,image) {
  if (/^https:\/\/[^\s<>]+$/i.test(value)) return true;
  if (!image && /^(mailto:|tel:)[^\s<>]+$/i.test(value)) return true;
  return !/^[a-z][a-z0-9+.-]*:/i.test(value) && !value.startsWith('//') && !/[\u0000-\u001f<>\\]/.test(value) && !value.includes('..');
}
