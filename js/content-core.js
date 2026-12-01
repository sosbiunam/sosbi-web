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
