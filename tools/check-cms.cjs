const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),seed=JSON.parse(fs.readFileSync(path.join(root,'data/site-content.json'),'utf8'));
const clone=v=>JSON.parse(JSON.stringify(v));
let email='editor@example.com',serial=0;
const files=new Map(),properties={SOSBI_SPREADSHEET_ID:'sheet',SOSBI_FOLDER_ID:'folder',SOSBI_EDITORS:email,SOSBI_REVISION:'1'};
class Sheet{
 constructor(rows){this.rows=rows;}
 getLastRow(){return this.rows.length;}
 getRange(row,col,height=1,width=1){const sheet=this;return {getValues(){return Array.from({length:height},(_,i)=>Array.from({length:width},(_,j)=>sheet.rows[row-1+i]?.[col-1+j]??''));},setValues(values){values.forEach((r,i)=>r.forEach((v,j)=>{sheet.rows[row-1+i]??=[];sheet.rows[row-1+i][col-1+j]=v;}));return this;},clearContent(){for(let i=0;i<height;i++)for(let j=0;j<width;j++)if(sheet.rows[row-1+i])sheet.rows[row-1+i][col-1+j]='';while(sheet.rows.length&&sheet.rows.at(-1).every(v=>v===''))sheet.rows.pop();}};}
 appendRow(row){this.rows.push(row);}
}
const sheets={Contenido:new Sheet([['ID','Sección','Contenido JSON'],...seed.records.map(r=>[r.id,r.section,JSON.stringify(r)])]),Historial:new Sheet([['Versión','Fecha','Actor','Acción','Ref','Archivo']])};
const folder={createFile(name,content){const id='file-'+(++serial);const item={getId:()=>id,getBlob:()=>({getDataAsString:()=>content}),setSharing(){}};files.set(id,item);return item;}};
const ctx=vm.createContext({console,Date,JSON,Set,Number,Math,Object,String,RegExp,
 Session:{getActiveUser:()=>({getEmail:()=>email})},
 PropertiesService:{getScriptProperties:()=>({getProperty:key=>properties[key],setProperty:(key,value)=>{properties[key]=value;}})},
 SpreadsheetApp:{openById:()=>({getSheetByName:name=>sheets[name]}),flush(){}},
 DriveApp:{getFolderById:()=>folder,getFileById:id=>files.get(id)},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 HtmlService:{createHtmlOutputFromFile:()=>({getContent:()=>JSON.stringify(seed)})},
 ContentService:{MimeType:{JSON:'json'},createTextOutput:content=>({content,setMimeType(){return this;}})},
 Utilities:{base64Decode:v=>Array.from(Buffer.from(v,'base64'))},MimeType:{PLAIN_TEXT:'text/plain'}
});
vm.runInContext(fs.readFileSync(path.join(root,'apps-script/Code.gs'),'utf8'),ctx);
function bootstrap(){return clone(ctx.getBootstrap());}
let state=bootstrap();assert.equal(state.records.length,seed.records.length);
const item=clone(state.records.find(r=>r.section==='announcements'));item.fields.find(f=>f.label==='Título').value='Título actualizado';
state=clone(ctx.mutate({revision:state.revision,action:'save',record:item}));assert.equal(state.revision,2);assert.equal(state.history.length,1);assert.equal(state.history[0].actor,email);
assert.throws(()=>ctx.mutate({revision:1,action:'delete',id:item.id}),/Otra persona/);
state=clone(ctx.mutate({revision:state.revision,action:'delete',id:item.id}));assert(!state.records.some(r=>r.id===item.id));
state=clone(ctx.mutate({revision:state.revision,action:'restore-record',historyVersion:2,id:item.id}));assert(state.records.some(r=>r.id===item.id));
state=clone(ctx.mutate({revision:state.revision,action:'restore-all',historyVersion:1}));assert.equal(JSON.stringify(state.records),JSON.stringify(seed.records));
const team=clone(state.records.find(r=>r.section==='team'));assert.throws(()=>ctx.mutate({revision:state.revision,action:'delete',id:team.id}),/no eliminarse/);
// A section can be repopulated even after the last live record is removed.
for(const record of state.records.filter(r=>r.section==='announcements'))state=clone(ctx.mutate({revision:state.revision,action:'delete',id:record.id}));
const fresh=clone(seed.records.find(r=>r.section==='announcements'));fresh.templateId=fresh.id;fresh.id='new-announcement';state=clone(ctx.mutate({revision:state.revision,action:'save',record:fresh}));assert(state.records.some(r=>r.id===fresh.id));
const unsafe=clone(fresh);unsafe.fields.find(f=>f.type==='url').value='javascript:alert(1)';assert.throws(()=>ctx.mutate({revision:state.revision,action:'save',record:unsafe}),/Enlace no válido/);
assert.throws(()=>ctx.uploadImage({type:'image/png',base64:Buffer.from('not a png').toString('base64')}),/no coincide/);
const draft=clone(fresh);draft.status='draft';state=clone(ctx.mutate({revision:state.revision,action:'save',record:draft}));
let publicData=JSON.parse(ctx.doGet({parameter:{api:'content'}}).content);assert(!publicData.records.some(r=>r.id===fresh.id));assert(!('history'in publicData));assert(!('actor'in publicData));
draft.status='published';draft.publishAt='2099-01-01T00:00:00.000Z';state=clone(ctx.mutate({revision:state.revision,action:'save',record:draft}));publicData=JSON.parse(ctx.doGet({parameter:{api:'content'}}).content);assert(!publicData.records.some(r=>r.id===fresh.id));
for(const user of ['', 'stranger@example.com']){email=user;assert.throws(()=>ctx.getBootstrap(),/permiso/);assert.throws(()=>ctx.mutate({revision:state.revision,action:'save',record:item}),/permiso/);assert.throws(()=>ctx.getVersionRecords(1),/permiso/);}
assert(JSON.parse(ctx.doGet({parameter:{api:'content'}}).content).records.length>0);
console.log('PASS: CMS authorization, optimistic concurrency, snapshots before changes, delete/recreate, individual/full restore, draft/schedule filtering, safe URLs and image validation.');
