var SOSBI_VIEW = (function (M) {
  'use strict';
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const v=M.values;
  const attrs=(r,section=r.section)=>' data-cms-id="'+esc(r.id)+'" data-cms-item="'+esc(section)+'"';
  function image(src,alt,cls='') { return '<img src="'+esc(M.safeUrl(src,true)||'images/logo.webp')+'" alt="'+esc(alt)+'" class="'+esc(cls)+'" loading="lazy" decoding="async">'; }
  function link(url,text,cls='ann-card-link') { const safe=M.safeUrl(url);return safe?'<a href="'+esc(safe)+'" class="'+esc(cls)+'">'+esc(text||'Conocer más')+' <i class="bi bi-arrow-right" aria-hidden="true"></i></a>':''; }
  function date(value) { return Number.isFinite(M.day(value))?new Intl.DateTimeFormat('es-MX',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'}).format(new Date(value+'T12:00:00Z')):value||'Fecha por anunciar'; }
  function paragraphs(text,cls='') { return String(text||'').split(/\n+/).filter(Boolean).map(line=>'<p class="'+esc(cls)+'">'+esc(line)+'</p>').join(''); }
  function announcement(r) {
    const d=v(r), category={Novedad:'novedad',Proyecto:'proyecto',Curso:'curso',Evento:'evento'}[d.category]||'novedad';
    return '<div class="carousel-slide flex-shrink-0"'+attrs(r)+'><article class="ann-card announcement-'+category+'"><div class="ann-card-img-wrap">'+image(d.image,d.title)+'</div><div class="ann-card-accent"></div><div class="ann-card-body"><div><span class="ann-card-type type-'+category+'">'+esc(d.category)+'</span><h3 class="ann-card-title">'+esc(d.title)+'</h3><p class="ann-card-text">'+esc(d.description)+'</p></div><div class="ann-card-footer"><span class="ann-card-date"><i class="bi bi-calendar3 me-1" aria-hidden="true"></i>'+esc(d.dateText)+'</span>'+link(d.link,d.linkText)+'</div></div></article></div>';
  }
  function event(r,kind='upcoming',now=new Date()) {
    const d=v(r),state=M.eventState(r,now),range=d.startDate===d.endDate?date(d.endDate):date(d.startDate)+' – '+date(d.endDate);
    if(kind!=='upcoming')return '<div class="col-lg-4 col-md-6 col-12"'+attrs(r,'past-events')+'><article class="ann-card"><div class="ann-card-img-wrap">'+image(d.image,d.title)+'</div><div class="ann-card-accent ann-accent-teal"></div><div class="ann-card-body"><div><span class="ann-card-type type-evento">Finalizado</span><h3 class="ann-card-title">'+esc(d.title)+'</h3><p class="ann-card-text">'+esc(d.summary)+'</p>'+(d.details?'<details class="event-details"><summary>Información adicional</summary>'+paragraphs(d.details)+'</details>':'')+'</div><div class="event-location">'+esc(d.location)+'</div><div class="ann-card-footer"><time class="ann-card-date" datetime="'+esc(d.endDate)+'">'+esc(range)+'</time>'+link(d.link,'Ver registro')+'</div></div></article></div>';
    const badge=Number.isFinite(M.day(d.startDate))?'<span class="badge-day">'+esc(d.startDate.slice(-2))+'</span><span class="badge-month">'+esc(new Intl.DateTimeFormat('es-MX',{month:'long',timeZone:'UTC'}).format(new Date(d.startDate+'T12:00:00Z')))+'</span>':'<span class="badge-month">Por anunciar</span>';
    return '<div class="carousel-item"'+attrs(r)+'><article class="upcoming-event-card"><div class="upcoming-event-img-col">'+image(d.image,d.title)+'<div class="floating-date-badge">'+badge+'</div></div><div class="upcoming-event-content"><span class="ann-card-type type-evento mb-3">'+esc(state==='finished'?'Finalizado':d.category)+'</span><h3>'+esc(d.title)+'</h3><div class="event-text-scroll">'+paragraphs(d.summary)+paragraphs(d.details)+(state==='finished'?'<p class="event-finished-note">Este evento finalizó. Se conserva aquí durante los 14 días posteriores a su fecha de término.</p>':'')+'</div><div class="event-location"><i class="bi bi-geo-alt-fill me-2" aria-hidden="true"></i>'+esc(d.location)+'</div><p class="event-date-range">'+esc(range)+'</p>'+link(d.link,'Registro e información')+'</div></article></div>';
  }
  function project(r) {
    const d=v(r),progress=Math.max(0,Math.min(100,Number(d.progress)||0));
    const tags=String(d.tags||'').split('|').map(tag=>tag.trim()).filter(Boolean).map(tag=>'<span class="project-tag">'+esc(tag)+'</span>').join(' ');
    return '<article class="project-case-card"'+attrs(r)+'><div class="project-img-col">'+image(d.image,d.title)+'</div><div class="project-content-col"><div>'+tags+'</div><h4 class="mb-3">'+esc(d.title)+'</h4>'+paragraphs(d.description,'project-description')+'<h5>Contexto y justificación</h5>'+paragraphs(d.context)+'<h5>Avances del proyecto</h5><div class="progress-status">'+esc(d.stage)+' ('+progress+'%)</div><div class="progress mb-3"><div class="progress-bar" role="progressbar" aria-label="Avance de '+esc(d.title)+'" aria-valuenow="'+progress+'" aria-valuemin="0" aria-valuemax="100" style="width:'+progress+'%"></div></div>'+paragraphs(d.advances)+'</div></article>';
  }
  function program(r) {
    const d=v(r);
    return '<div class="col-12"'+attrs(r)+'><article class="program-card-new"><div class="row align-items-center g-4"><div class="col-lg-7"><span class="project-tag mb-3">'+esc(d.category)+'</span><h4>'+esc(d.title)+'</h4><h5>¿Para qué lo hacemos?</h5>'+paragraphs(d.purpose)+'<h5>'+esc(d.phase)+'</h5>'+paragraphs(d.advances)+'</div><div class="col-lg-5">'+image(d.image,d.title,'img-fluid rounded-4')+'</div></div></article></div>';
  }
  function launch(r) {
    const d=v(r);
    return '<div class="col-lg-6 col-12"'+attrs(r)+'><article class="launch-card-clean '+(r.order%2?'launch-light':'launch-dark')+'">'+(d.image?image(d.image,d.title,'launch-image'):'')+'<h4>'+esc(d.title)+'</h4>'+paragraphs(d.description)+'<p class="launch-date">'+esc(d.dateText)+'</p></article></div>';
  }
  function course(r) { const d=v(r),img=image(d.image,d.title);return '<div class="course-poster-card"'+attrs(r)+'>'+(M.safeUrl(d.link)?'<a href="'+esc(M.safeUrl(d.link))+'">'+img+'</a>':img)+'</div>'; }
  function emptyEvents() {return '<div class="carousel-item active" data-cms-empty="events"><article class="upcoming-event-card empty-events-card"><div class="upcoming-event-img-col">'+image('images/logo.webp','SOSBI UNAM')+'</div><div class="upcoming-event-content"><span class="ann-card-type type-novedad">Próximamente</span><h3>Próximamente tendremos nuevos eventos. ¡Mantente atento!</h3><p>Consulta esta sección y nuestras redes para conocer las siguientes actividades.</p></div></article></div>';}
  function list(section,records,now=new Date()) {
    const live=records.filter(r=>r.section===section&&M.isLive(r,now)).sort((a,b)=>a.order-b.order);
    if(section==='events'||section==='past-events'||section==='event-archive'){
      const groups=M.events(records,now),selected=section==='events'?groups.upcoming:section==='past-events'?groups.recent:groups.archive;
      let html=selected.map(r=>event(r,section==='events'?'upcoming':'recent',now)).join('');
      if(section==='events'){if(!html)return emptyEvents();html=html.replace('class="carousel-item"','class="carousel-item active"');}return html;
    }
    return live.map(r=>({announcements:announcement,projects:project,programs:program,launches:launch,courses:course}[section]||(()=>''))(r)).join('');
  }
  return {esc,image,date,list,announcement,event,project,program,launch,course,emptyEvents};
})(typeof module!=='undefined'&&module.exports?require('./content-model.js'):SOSBI_MODEL);
if(typeof module!=='undefined'&&module.exports)module.exports=SOSBI_VIEW;
