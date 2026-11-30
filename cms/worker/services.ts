import seed from '../src/data/services.json' with {type:'json'};
import catalog from './catalog.json' with {type:'json'};
import {safeURL} from './validation.ts';
import {applyContent} from './content.ts';
import type {CmsEnv} from './types.ts';

const collectionId='managed-services';
const withSectionHeadings=(s:any)=>({journeyHeading:'A clear path, at your pace.',journeyIntro:'Personal support, shaped around your move and the decisions ahead.',faqHeading:'A little more about this service.',...s});
const escape=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paragraphs=(items:string[])=>items.map(p=>`<p>${escape(p)}</p>`).join('');
const initial=()=>seed.map(s=>({...structuredClone(s),id:'seed-'+s.slug,enabled:true,journeyHeading:'A clear path, at your pace.',journeyIntro:'Personal support, shaped around your move and the decisions ahead.',faqHeading:'A little more about this service.',image:'/images/'+s.image,cardDescription:s.paragraphs[0],buttonText:'Talk to me about your search',buttonUrl:'/contact/'}));
export async function serviceState(env:CmsEnv){
 const row=await env.DB.prepare('SELECT * FROM documents WHERE id=?').bind(collectionId).first();
 return row?{services:JSON.parse(row.draft).services.map(withSectionHeadings),published:row.published?JSON.parse(row.published).services.map(withSectionHeadings):null,revision:row.revision,updatedAt:row.updated_at}:{services:initial(),published:null,revision:0,updatedAt:null};
}
function validateServices(value:any,previous:any[]){
 if(!Array.isArray(value)||value.length>50)throw new Error('Invalid services collection (maximum 50 services).');
 const ids=new Set(),slugs=new Set();
 const text=(v:any,max=5000)=>{if(typeof v!=='string'||v.length>max)throw new Error('Invalid service text.');return v.trim();};
 const pairs=(v:any)=>{if(!Array.isArray(v)||v.length>20)throw new Error('Invalid service entries (maximum 20).');return v.map(pair=>{if(!Array.isArray(pair)||pair.length!==2)throw new Error('Invalid service entry.');return [text(pair[0],300),text(pair[1])];});};
 return value.map(s=>{
  if(!s||typeof s!=='object')throw new Error('Invalid service.');
  const id=text(s.id,80),slug=text(s.slug,100),title=text(s.title,180);
  if(!/^[a-zA-Z0-9-]+$/.test(id)||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||!title||ids.has(id)||slugs.has(slug))throw new Error('Invalid or duplicate service title, ID or page URL.');
  if(['admin','api','services','images','assets','favicon'].includes(slug)||catalog.documents.some(d=>!d.id.startsWith('services--')&&d.route==='/'+slug+'/'))throw new Error('This URL is reserved for another website page.');
  if(previous.some(x=>x.slug===slug&&x.id!==id))throw new Error('Invalid service URL: already used by a published service.');
  const existing=previous.find(x=>x.id===id);
  if(existing&&existing.slug!==slug)throw new Error('Use the existing URL for a published service.');
  ids.add(id);slugs.add(slug);
  if(typeof s.enabled!=='boolean'||!safeURL(s.image,true)||!safeURL(s.buttonUrl))throw new Error('Use a valid image and button URL.');
  const result:any={id,slug,title,enabled:s.enabled};
  for(const key of ['heading','intro','alt','label','about','included','cta','ctacopy','cardDescription','buttonText'])result[key]=text(s[key],key==='intro'||key==='cardDescription'?2000:5000);
  if(!result.heading||!result.intro)throw new Error('Invalid service: heading and introduction are required.');
  result.journeyHeading=text(s.journeyHeading??'A clear path, at your pace.',300);result.journeyIntro=text(s.journeyIntro??'Personal support, shaped around your move and the decisions ahead.',2000);result.faqHeading=text(s.faqHeading??'A little more about this service.',300);
  result.image=text(s.image,2048);result.buttonUrl=text(s.buttonUrl,2048);
  if(!Array.isArray(s.paragraphs)||s.paragraphs.length>20)throw new Error('Invalid service description.');
  result.paragraphs=s.paragraphs.map(p=>text(p));
  for(const key of ['items','steps','faqs'])result[key]=pairs(s[key]);
  return result;
 });
}
export async function serviceApi(req:Request,env:CmsEnv,email:string){
 const action=new URL(req.url).pathname.slice('/api/services'.length);
 const state=await serviceState(env);
 const response=(data:any,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
 if(req.method==='GET'&&!action)return response(state);
 if(!((req.method==='PUT'&&!action)||(req.method==='POST'&&['/publish','/discard'].includes(action))))return response({error:'Method not allowed'},405);
 const body:any=await req.json();
 if(!Number.isInteger(body.revision)||body.revision<0)return response({error:'Invalid revision.'},400);
 if(body.revision!==state.revision)return response({error:'Services changed in another session. Reload before saving.'},409);
 const time=new Date().toISOString();let result;
 if(req.method==='PUT'){
  const services=validateServices(body.services,state.published||initial());
  const draft=JSON.stringify({services});
  result=state.revision===0?await env.DB.prepare('INSERT OR IGNORE INTO documents(id,draft,revision,updated_at,updated_by) VALUES(?,?,1,?,?)').bind(collectionId,draft,time,email).run():await env.DB.prepare('UPDATE documents SET draft=?,revision=revision+1,updated_at=?,updated_by=? WHERE id=? AND revision=?').bind(draft,time,email,collectionId,body.revision).run();
 }else if(action==='/publish'){
  validateServices(state.services,state.published||initial());
  result=await env.DB.prepare('UPDATE documents SET published=draft,published_at=?,revision=revision+1,updated_at=?,updated_by=? WHERE id=? AND revision=?').bind(time,time,email,collectionId,body.revision).run();
 }else{
  result=await env.DB.prepare('UPDATE documents SET draft=COALESCE(published,?),revision=revision+1,updated_at=?,updated_by=? WHERE id=? AND revision=?').bind(JSON.stringify({services:initial()}),time,email,collectionId,body.revision).run();
 }
 if(!result.meta.changes)return response({error:'Services changed. Save or reload before continuing.'},409);
 await env.DB.prepare('INSERT INTO audit(document_id,action,actor,created_at) VALUES(?,?,?,?)').bind(collectionId,action.slice(1)||'save',email,time).run();
 return response(await serviceState(env));
}
export async function publishedServices(env:CmsEnv,preview=false){const state=await serviceState(env);return preview?state.services:state.published;}
export function serviceCards(services:any[]){return services.filter(s=>s.enabled).map(s=>`<li><img src="${escape(s.image)}" alt="${escape(s.alt)}" width="800" height="540" loading="lazy"><div><h3>${escape(s.title)}</h3><p>${escape(s.cardDescription)}</p><a class="service-text-link" data-link-arrow="right" href="/${escape(s.slug)}/">Find out more</a></div></li>`).join('');}
function main(s:any){
 const rule='<span class="rule" aria-hidden="true"></span>';
 const pairs=(items:any[])=>items.map(([h,p])=>`<li><h3>${escape(h)}</h3><p>${escape(p)}</p></li>`).join('');
 return `<section class="service-detail__hero"><div class="service-detail__hero-inner"><div><p class="eyebrow">${escape(s.title)}</p>${rule}<h1>${escape(s.heading)}</h1><p class="service-detail__lead">${escape(s.intro)}</p><a class="service-detail__button" href="${escape(s.buttonUrl)}">${escape(s.buttonText)}</a></div><img src="${escape(s.image)}" alt="${escape(s.alt)}" width="1200" height="900" fetchpriority="high"></div></section>
 <section class="service-detail__about"><div><p class="eyebrow">${escape(s.label)}</p>${rule}<h2>${escape(s.about)}</h2></div><div>${paragraphs(s.paragraphs)}</div></section>
 <section class="service-detail__included"><p class="eyebrow">What’s included</p>${rule}<h2>${escape(s.included)}</h2><ol>${pairs(s.items)}</ol></section>
 <section class="service-detail__journey"><div><p class="eyebrow">How we work together</p>${rule}<h2>${escape(s.journeyHeading)}</h2><p>${escape(s.journeyIntro)}</p></div><ol>${pairs(s.steps)}</ol></section>
 <section class="service-detail__faq"><div><p class="eyebrow">Common questions</p>${rule}<h2>${escape(s.faqHeading)}</h2></div><div>${s.faqs.map(([q,a],i)=>`<details name="service-faq" ${i===0?'open':''}><summary>${escape(q)}</summary><p>${escape(a)}</p></details>`).join('')}</div></section>
 <section class="service-detail__cta"><div class="service-detail__cta-card"><img src="/images/about-brief-2.webp" alt="Emma Siddons" width="320" height="214" loading="lazy"><div><h2>${escape(s.cta)}</h2><p>${escape(s.ctacopy)}</p></div><div class="service-detail__contact"><a href="tel:+447702630983">07702 630983</a><a href="mailto:info@emmasiddons.com">info@emmasiddons.com</a></div></div></section>`;
}
export async function renderService(req:Request,env:CmsEnv,slug:string,preview=false){
 const state=await serviceState(env);
 if(preview&&!state.revision)return null;
 const services=preview?state.services:state.published;
 // Before the collection is first published, existing editable pages still work.
 if(!services&&!preview)return null;
 const service=services?.find(s=>s.slug===slug&&(preview||s.enabled));
 if(!service)return new Response('Service not found',{status:404,headers:{'Cache-Control':'no-store'}});
 const shell=await env.ASSETS.fetch(new Request(new URL('/consultation-search-brief/',req.url)));
 const rewriter=new HTMLRewriter().on('main',{element(el){el.setInnerContent(main(service),{html:true});}}).on('title',{element(el){el.setInnerContent(service.title+' | Emma Siddons');}}).on('meta[name="description"]',{element(el){el.setAttribute('content',service.intro);}}).on('link[rel="canonical"]',{element(el){el.setAttribute('href',(env.PUBLIC_SITE_ORIGIN||new URL(req.url).origin)+'/'+service.slug+'/');}});
 const rows=await env.DB.prepare('SELECT * FROM documents WHERE id IN (?,?,?)').bind('header','footer','__none__').all();
 for(const row of rows.results){const schema=catalog.documents.find(d=>d.id===row.id);if(schema)await applyContent(rewriter,schema.fields,preview?JSON.parse(row.draft):row.published?JSON.parse(row.published):{});}
 const result=rewriter.transform(shell);return new Response(result.body,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-CMS-Origin':'emma-siddons-admin'}});
}
