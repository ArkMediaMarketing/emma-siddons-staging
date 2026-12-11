import test from 'node:test';
import assert from 'node:assert/strict';
import {load} from 'cheerio';
import {DatabaseSync} from 'node:sqlite';
import services from '../src/data/services.json' with {type:'json'};
const origin='http://localhost:8787';
async function call(path,method='GET',body){const response=await fetch(origin+path,{method,headers:{Origin:origin,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});assert.ok(response.ok,await response.clone().text());return response.json();}
test('Service descriptions remain without links and retired detail pages return Gone',async()=>{
 const cards=load(await(await fetch(origin+'/services-and-fees/')).text());
 assert.equal(cards('.services-cards a').length,0);
 assert.deepEqual(cards('.services-cards h3').toArray().map(h=>cards(h).text()),services.map(s=>s.title));
 for(const service of services){
  const id='services--'+service.slug,route='/' +service.slug+'/';
  const state=await call('/api/pages/'+id),original=structuredClone(state.values);
  const fields=state.document.fields.filter(f=>!f.hiddenFromEditor&&!f.editorGroup);
  assert.deepEqual([...new Set(fields.sort((a,b)=>(a.editorOrder??0)-(b.editorOrder??0)).map(f=>f.section))].filter(s=>s!=='Search appearance'),['Banner','About this service','What’s included','How we work together','Common questions','Contact CTA']);
  const included=fields.find(f=>f.type==='repeater');assert.equal(included.items.length,4);
  const heading=fields.find(f=>f.section==='Banner'&&f.label==='Main heading');assert.ok(heading);
  for(const path of [route,route.slice(0,-1),route+'index.html','/services'+route])assert.equal((await fetch(origin+path)).status,410);

 }
});

test('Saved service card repeaters cannot restore removed links',async()=>{
 const db=new DatabaseSync(new URL('../.local/content.sqlite',import.meta.url));
 const original=db.prepare('SELECT * FROM documents WHERE id=?').get('services-and-fees');
 const auditStart=db.prepare('SELECT coalesce(max(id),0) n FROM audit').get().n;
 try{
  const initial=await call('/api/pages/services-and-fees');
  const field=initial.document.fields.find(f=>f.id==='services-and-fees-services');assert.ok(field);
  const rows=field.items.map((item,index)=>({templateIndex:index,iconIndex:index,values:Object.fromEntries(item.allFields.map(f=>[f.id,initial.values[f.id]??f.value]))}));
  const saved=await call('/api/pages/services-and-fees','PUT',{revision:initial.revision,values:{...initial.values,[field.id]:rows}});
  await call('/api/pages/services-and-fees/publish','POST',{revision:saved.revision});
  const $=load(await(await fetch(origin+'/services-and-fees/')).text());
  assert.equal($('.services-cards li').length,4);assert.equal($('.services-cards a').length,0);
 }finally{
  if(original)db.prepare('INSERT OR REPLACE INTO documents(id,draft,published,revision,updated_at,published_at,updated_by) VALUES(?,?,?,?,?,?,?)').run(...['id','draft','published','revision','updated_at','published_at','updated_by'].map(k=>original[k]));
  else db.prepare('DELETE FROM documents WHERE id=?').run('services-and-fees');
  db.prepare('DELETE FROM audit WHERE document_id=? AND id>?').run('services-and-fees',auditStart);db.close();
 }
});
