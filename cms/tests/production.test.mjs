import test from 'node:test';
import assert from 'node:assert/strict';
import {origin, pages, productionRoute} from '../worker/production.ts';
const get = path => productionRoute(new URL(path, origin));
test('Only production exposes the public sitemap and crawl policy',async()=>{
  for(const path of ['/sitemap.xml','/robots.txt']) assert.equal(get('https://emma-siddons-admin.tight-darkness-d12f.workers.dev'+path),undefined);
  const xml=await get('/sitemap.xml').text();
  assert.equal(xml.match(/<loc>/g).length,6);
  for(const page of pages) assert.ok(xml.includes('<loc>'+origin+page+'</loc>'));
  const policy=await get('/robots.txt').text();
  assert.ok(policy.includes('Allow: /\n') && policy.includes('Disallow: /admin') && policy.includes('Sitemap: '+origin+'/sitemap.xml'));
});
test('Production Wix aliases and apex go straight to www, keeping query strings',()=>{
  for(const [old,target] of [['/aboutemma','/about-me/'],['/how-can-emma-help-you','/how-i-can-help-you/'],['/services-and-fees','/services-and-fees/'],['/v2','/']]){
    for(const suffix of ['','/']){
      const response=get('http://emmasiddons.com'+old+suffix+'?ref=test');
      assert.equal(response.status,301);
      assert.equal(response.headers.get('location'),origin+target+'?ref=test');
      assert.equal(get(target),undefined);
    }
  }
});
