import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {load} from 'cheerio';
const origin='http://localhost:8787';
async function call(path,method='GET',body){const response=await fetch(origin+path,{method,headers:{Origin:origin,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});assert.ok(response.ok,await response.clone().text());return response.json();}

test('Managed services create private dynamic pages, publish cards in order, reject conflicts and unpublish',async()=>{
 const db=new DatabaseSync(new URL('../.local/content.sqlite',import.meta.url));
 const original=db.prepare('SELECT * FROM documents WHERE id=?').get('managed-services');
 const auditStart=db.prepare('SELECT coalesce(max(id),0) n FROM audit').get().n;
 try{
  const initial=await call('/api/services');
  const service={...structuredClone(initial.services[0]),id:'test-managed-service',slug:'managed-service-test',title:'Managed service test',heading:'A new dynamic page',enabled:true};
  const services=[service,...initial.services];
  const saved=await call('/api/services','PUT',{revision:initial.revision,services});
  assert.equal((await fetch(origin+'/managed-service-test/')).status,404);
  assert.ok(!(await(await fetch(origin+'/services-and-fees/')).text()).includes('Managed service test'));
  const preview=await fetch(origin+'/admin/service-preview/managed-service-test/');assert.equal(preview.status,200);assert.ok((await preview.text()).includes('A new dynamic page'));
  const conflict=await fetch(origin+'/api/services',{method:'PUT',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({revision:initial.revision,services})});assert.equal(conflict.status,409);
  const published=await call('/api/services/publish','POST',{revision:saved.revision});
  assert.ok((await(await fetch(origin+'/managed-service-test/')).text()).includes('A new dynamic page'));
  let $=load(await(await fetch(origin+'/services-and-fees/')).text());assert.equal($('.services-cards h3').first().text(),'Managed service test');assert.equal($('.services-cards a').length,0);
  for(const s of initial.services)assert.equal((await fetch(origin+'/'+s.slug+'/')).status,410);
  const reordered=[...published.services.slice(1),{...published.services[0],heading:'Draft changed heading'}];
  const reorderedDraft=await call('/api/services','PUT',{revision:published.revision,services:reordered});
  assert.ok(!(await(await fetch(origin+'/managed-service-test/')).text()).includes('Draft changed heading'));
  const next=await call('/api/services/publish','POST',{revision:reorderedDraft.revision});
  $=load(await(await fetch(origin+'/services-and-fees/')).text());assert.equal($('.services-cards h3').last().text(),'Managed service test');assert.equal($('.services-cards a').length,0);
  const unsafe=structuredClone(next.services);unsafe[0].image='javascript:alert(1)';
  const invalid=await fetch(origin+'/api/services',{method:'PUT',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({revision:next.revision,services:unsafe})});assert.equal(invalid.status,400);
  const hidden=next.services.map(s=>s.id===service.id?{...s,enabled:false}:s);
  const hiddenDraft=await call('/api/services','PUT',{revision:next.revision,services:hidden});
  assert.equal((await fetch(origin+'/managed-service-test/')).status,200);
  await call('/api/services/publish','POST',{revision:hiddenDraft.revision});
  assert.equal((await fetch(origin+'/managed-service-test/')).status,404);
  assert.ok(!(await(await fetch(origin+'/services-and-fees/')).text()).includes('Managed service test'));
 }finally{
  if(original)db.prepare('INSERT OR REPLACE INTO documents(id,draft,published,revision,updated_at,published_at,updated_by) VALUES(?,?,?,?,?,?,?)').run(...['id','draft','published','revision','updated_at','published_at','updated_by'].map(k=>original[k]));
  else db.prepare('DELETE FROM documents WHERE id=?').run('managed-services');
  db.prepare('DELETE FROM audit WHERE document_id=? AND id>?').run('managed-services',auditStart);
  db.close();
 }
});
