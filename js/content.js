/* Carga la última publicación; conserva el HTML estático si la red falla. */
(function(){
'use strict';const C=window.SosbiContent,T=window.SosbiTemplates;
function put(selector,html){const el=document.querySelector(selector);if(el)el.innerHTML=html;}
function setImage(el,src,alt){if(el){el.src=C.url(src,'images/logo.webp');el.alt=alt;}}
function phones(values){document.querySelectorAll('[data-cms-phones]').forEach(el=>{el.replaceChildren();values.forEach((p,i)=>{if(i)el.append(document.createElement(el.dataset.cmsPhones==='lines'?'br':'span'));const a=document.createElement('a');a.href='tel:'+p.replace(/[^\d+]/g,'');a.textContent=(i&&el.dataset.cmsPhones!=='lines'?' | ':'')+p;a.className='cms-phone';el.append(a);});});}
function carousel(){
 const viewport=document.querySelector('[data-cms-announcements]'),dots=document.getElementById('carrDots'),prev=document.getElementById('carrPrev'),next=document.getElementById('carrNext');if(!viewport||!dots)return;
 dots.replaceChildren();const cards=[...viewport.children];cards.forEach((card,i)=>{const b=document.createElement('button');b.type='button';b.className='carr-dot';b.setAttribute('aria-label','Ir al anuncio '+(i+1));b.onclick=()=>viewport.scrollTo({left:card.offsetLeft-cards[0].offsetLeft,behavior:'smooth'});dots.append(b);});
 const move=direction=>viewport.scrollBy({left:direction*((cards[0]?.getBoundingClientRect().width||300)+12),behavior:'smooth'});
 if(prev)prev.onclick=()=>move(-1);if(next)next.onclick=()=>move(1);
 const update=()=>{const at=Math.round(viewport.scrollLeft/((cards[0]?.getBoundingClientRect().width||300)+12));[...dots.children].forEach((b,i)=>{b.classList.toggle('active',i===at);b.setAttribute('aria-pressed',String(i===at));});if(prev)prev.disabled=viewport.scrollLeft<2;if(next)next.disabled=viewport.scrollLeft+viewport.clientWidth>=viewport.scrollWidth-2;};
 viewport.addEventListener('scroll',update,{passive:true});viewport.onkeydown=ev=>{if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();move(ev.key==='ArrowRight'?1:-1);}};update();
}
function render(d){
 put('[data-cms-announcements]',C.active(d.announcements).map(T.announcement).join(''));carousel();
 const list=C.events(d.events);put('[data-cms-upcoming]',T.upcoming(list.upcoming));
 const recent=document.querySelector('[data-cms-recent]');if(recent){recent.innerHTML=list.recent.slice(0,6).map(x=>T.event(x,true)).join('')||'<p class="text-center">Aquí compartiremos nuestras actividades realizadas.</p>';const more=document.getElementById('cms-more-events');if(more){more.hidden=list.recent.length<=6;more.onclick=()=>{recent.innerHTML=list.recent.map(x=>T.event(x,true)).join('');more.hidden=true;};}}
 put('[data-cms-projects]',C.active(d.projects).map(T.project).join(''));
 put('[data-cms-programs]',C.active(d.programs).map(T.program).join(''));
 put('[data-cms-launches]',C.active(d.launches).map(T.launch).join(''));
 put('[data-cms-team]',d.team.map(T.member).join(''));
 put('[data-cms-courses]',C.active(d.courses).map(T.course).join(''));
 document.querySelectorAll('[data-cms-course-title]').forEach(el=>el.textContent=d.courseEdition.title);
 document.querySelectorAll('[data-cms-course-date]').forEach(el=>el.textContent=d.courseEdition.nextDate);
 document.querySelectorAll('[data-cms-course-message]').forEach(el=>el.textContent=d.courseEdition.message);
 phones(d.contact.phones);
 document.querySelectorAll('[data-cms-coordinator]').forEach(el=>{const x=d.team.find(x=>x.id===el.dataset.cmsCoordinator);if(!x)return;setImage(el.querySelector('.coordinator-img'),x.image,x.name);const name=el.querySelector('.px-4 h4'),role=el.querySelector('.px-4 > p');if(name)name.textContent=x.name;if(role)role.textContent=x.role;const a=el.querySelector('.team-social-link');if(a){a.hidden=!C.url(x.link);if(!a.hidden){a.href=C.url(x.link);a.rel='noopener noreferrer';a.setAttribute('aria-label','LinkedIn de '+x.name);}}});
 document.querySelectorAll('[data-cms-home-project]').forEach(el=>{const x=d.projects.find(x=>x.id===el.dataset.cmsHomeProject);if(!x)return;const title=el.querySelector('h4');if(title)title.textContent=x.title;const a=el.querySelector('a');if(a)a.href='proyectos-actuales.html#'+x.id;});
}
document.addEventListener('error',ev=>{if(ev.target.tagName==='IMG'&&!ev.target.dataset.fallback){ev.target.dataset.fallback='true';ev.target.src='images/logo.webp';}},true);
document.addEventListener('DOMContentLoaded',async()=>{
 document.querySelectorAll('img').forEach(img=>{if(img.complete&&!img.naturalWidth&&!img.dataset.fallback){img.dataset.fallback='true';img.src='images/logo.webp';}});
 // El desplazamiento del carrusel funciona incluso sin conexión.
 carousel();
 try{const response=await fetch('data/content.json',{cache:'no-cache',signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('Contenido no disponible');const d=await response.json();const errors=C.validate(d);if(errors.length)throw Error(errors.join('; '));render(d);}catch(error){console.warn('SOSBI mantiene la versión incluida en la página:',error.message);}
});
})();
