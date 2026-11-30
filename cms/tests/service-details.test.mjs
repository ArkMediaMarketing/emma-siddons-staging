import test from 'node:test';
import assert from 'node:assert/strict';
import {load} from 'cheerio';
import services from '../src/data/services.json' with {type:'json'};
const origin='http://localhost:8787';
async function call(path,method='GET',body){const response=await fetch(origin+path,{method,headers:{Origin:origin,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});assert.ok(response.ok,await response.clone().text());return response.json();}
test('Service cards link to four detail pages with matching admin sections',async()=>{
 const cards=load(await(await fetch(origin+'/services-and-fees/')).text());
 assert.deepEqual(cards('.services-cards a').toArray().map(a=>cards(a).attr('href')),services.map(s=>'/' +s.slug+'/'));
 for(const service of services){
  const id='services--'+service.slug,route='/' +service.slug+'/';
  const state=await call('/api/pages/'+id),original=structuredClone(state.values);
  const fields=state.document.fields.filter(f=>!f.hiddenFromEditor&&!f.editorGroup);
  assert.deepEqual([...new Set(fields.sort((a,b)=>(a.editorOrder??0)-(b.editorOrder??0)).map(f=>f.section))].filter(s=>s!=='Search appearance'),['Banner','About this service','What’s included','How we work together','Common questions','Contact CTA']);
  const included=fields.find(f=>f.type==='repeater');assert.equal(included.items.length,4);
  const heading=fields.find(f=>f.section==='Banner'&&f.label==='Main heading');assert.ok(heading);
  const $=load(await(await fetch(origin+route)).text());
  assert.equal($('main h1').length,1);assert.equal($('.service-detail__included li').length,4);assert.equal($('.service-detail__faq details').length,3);

 }
});
