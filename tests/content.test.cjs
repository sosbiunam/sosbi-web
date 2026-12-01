const assert=require('node:assert/strict');
const C=require('../js/content-core.js');
const T=require('../js/content-templates.js');
const seed=require('../data/content.json');
const event={id:'prueba',active:true,startDate:'2026-11-01',endDate:'2026-11-10'};
assert.deepEqual(C.validate(seed),[]);
assert.equal(C.events([event],new Date('2026-11-23T18:00:00Z')).upcoming.length,1);
assert.equal(C.events([event],new Date('2026-11-24T18:00:00Z')).recent.length,1);
assert.equal(C.events([event],new Date('2026-11-24T03:00:00Z')).upcoming.length,1);
assert.equal(Number.isFinite(C.day('2026-02-30')),false);
for(const edit of [d=>d.events[0].endDate='2026-02-30',d=>d.projects[0].percent=101,d=>d.team[1].id=d.team[0].id,d=>d.announcements[0].link='javascript:alert(1)']){
 const d=structuredClone(seed);edit(d);assert.ok(C.validate(d).length);
}
assert.ok(T.upcoming([]).includes('Próximamente tendremos nuevos eventos'));
assert.ok(!T.upcoming([event]).includes('data-bs-slide="next"'));
assert.ok(T.upcoming([event,{...event,id:'otra'}]).includes('data-bs-slide="next"'));
assert.ok(!T.announcement({type:'Evento',title:'<script>alert(1)</script>',image:'images/logo.webp'}).includes('<script>'));
assert.equal(C.events(seed.events,new Date('2026-12-01T18:00:00Z')).recent.length,6);
assert.ok(!JSON.stringify(seed).includes('Jornada de Orientación Vocacional'));
console.log('Reglas de contenido SOSBI verificadas.');
