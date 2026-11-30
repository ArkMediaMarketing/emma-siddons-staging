/** Match the editor to the rendered designs without changing saved field IDs. */
export function refinePageEditor({$,container,fields,id}) {
 if(id==='services-and-fees'){refineServices({$,container,fields});return;}
 if(!['areas-covered','contact'].includes(id))return;
 const rename=id==='areas-covered'?{'Introduction':'Banner','Coverage introduction':'Introduction strip','Contact invitation':'Contact CTA'}:{'Introduction':'Banner','Get in touch':'Contact details','Personal service':'Service highlights','Contact invitation':'Contact CTA'};
 for(const field of fields)if(!field.hiddenFromEditor&&rename[field.section])field.section=rename[field.section];
 if(id==='contact')for(const field of fields)if(!field.hiddenFromEditor&&['Contact details','Enquiry form'].includes(field.section))field.section='Contact & enquiry';
 const label=(selector,name)=>{
  container.find(selector).each((_,el)=>{
   const node=$(el),key=node.attr('data-cms-prose')||node.attr('data-cms-rich')||node.attr('data-cms-link')||node.attr('data-cms');
   const field=fields.find(f=>f.id===key);if(field)field.label=name;
  });
 };
 const common=id==='areas-covered'?'.page-intro':'.contact-hero';
 label(`${common} .eyebrow`,'Banner label');label(`${common} h1`,'Main heading');
 label(`${common} img`,'Banner image');
 if(id==='areas-covered') {
  label('.page-intro__lead p','Introduction');
  // The old second paragraph is retained only for content-key compatibility.
  container.find('.page-intro__lead p').slice(1).each((_,el)=>{
   const keys=new Set($(el).find('[data-cms]').toArray().map(n=>$(n).attr('data-cms')));
   for(const f of fields){
    if(f.type==='prose'&&f.legacyIds?.some(k=>keys.has(k))){f.legacyIds=f.legacyIds.filter(k=>!keys.has(k));f.blocks=f.blocks.filter(b=>!fields.find(x=>x.id===b.id)?.legacyIds?.some(k=>keys.has(k)));}
    else if(keys.has(f.id)||f.legacyIds?.some(k=>keys.has(k)))f.hiddenFromEditor=true;
   }
  });
  label('.areas-summary p','Coverage introduction');
  label('.areas-overview__intro .eyebrow','Section label');label('.areas-overview__intro h2','Section heading');label('.areas-overview__intro>p:last-child','Introduction');
  label('.areas-approach__intro .eyebrow','Section label');label('.areas-approach__intro h2','Section heading');label('.areas-approach__intro>p:last-child','Introduction');
  label('.areas-approach__quote blockquote','Personal statement');
  label('.areas-approach__signature p','Attribution');
  label('.areas-cta h2','CTA heading');label('.areas-cta p','CTA description');label('.areas-cta img','CTA image');
 } else {
  label('.contact-hero__copy>p:last-child','Introduction');
  label('.contact-details>h2','Section heading');
  container.find('.contact-detail').each((index,el)=>{
   const prefix=['Telephone','Email','Coverage'][index];
   const heading=$(el).find('h3'),key=heading.attr('data-cms-rich');
   const field=fields.find(f=>f.id===key);if(field)field.label=prefix+' label';
  });
  label('.contact-detail p','Areas covered');
  label('.contact-form-panel>h2','Form heading');label('.contact-form-panel>p','Form introduction');
  container.find('.contact-promises p').each((index,el)=>{
   const key=$(el).attr('data-cms-prose')||$(el).attr('data-cms-rich');
   const field=fields.find(f=>f.id===key);if(field)field.label=['Personal advice','Local knowledge','Ongoing support'][index];
  });
  label('.contact-cta h2','CTA heading');label('.contact-cta p','CTA description');label('.contact-cta img','CTA image');
 }
 const order=['Search appearance','Banner',...(id==='areas-covered'?['Introduction strip','Areas overview','My approach']:['Contact & enquiry']),'Contact CTA'];
 const labels=['Page title','Search description','Banner label','Main heading','Introduction','Banner image','Section label','Section heading','Coverage introduction','Telephone label','Phone number','Email label','Email address','Coverage label','Areas covered','Form heading','Form introduction','Areas','Steps','Personal statement','Attribution','Personal advice','Local knowledge','Ongoing support','CTA heading','CTA description','CTA image','Button Text','Button URL'];
 for(const field of fields){const section=order.indexOf(field.section),rank=labels.indexOf(field.label);field.editorOrder=(section<0?99:section)*100+(rank<0?90:rank);}
 // The editor uses the catalog order for its section menu and field order.
 fields.sort((a,b)=>{const x=order.indexOf(a.section),y=order.indexOf(b.section);return (x<0?99:x)-(y<0?99:y);});
}

function refineServices({$,container,fields}){
 for(const field of fields)if(field.section==='Client testimonial')field.section='Who this service is for';
 const label=(selector,name)=>container.find(selector).each((_,el)=>{const node=$(el),key=node.attr('data-cms-prose')||node.attr('data-cms-rich')||node.attr('data-cms-link')||node.attr('data-cms');const field=fields.find(f=>f.id===key);if(field)field.label=name;});
 label('.services-hero .eyebrow','Banner label');label('.services-hero h1','Main heading');label('.services-hero__copy>p:not(.eyebrow)','Introduction');label('.services-hero>img','Banner image');
 label('.services-offer>.eyebrow','Section label');label('.services-offer>h2','Section heading');
 label('.services-fees>div>.eyebrow','Section label');label('.services-fees>div>h2','Section heading');label('.services-fees>div>p:not(.eyebrow)','Introduction');
 label('.services-fit .eyebrow','Suitability label');label('.services-fit h2','Suitability heading');
 container.find('.services-fit>p').each((index,el)=>{const node=$(el),key=node.attr('data-cms-prose')||node.attr('data-cms-rich');const field=fields.find(f=>f.id===key);if(field)field.label=index===0?'Buyer priorities':'Moving circumstances';});
 label('.services-quote blockquote','Client testimonial');label('.services-quote>div p','Client name & description');
 label('.services-cta h2','CTA heading');label('.services-cta__card p','CTA description');label('.services-cta img','CTA image');
 const order=['Search appearance','Banner','Why work with me','My services','Fees & process','Who this service is for','Contact CTA'];
 const labels=['Page title','Search description','Banner label','Main heading','Section label','Section heading','Introduction','Banner image','Benefits','Services','Fee details','Suitability label','Suitability heading','Buyer priorities','Moving circumstances','Client testimonial','Client name & description','CTA heading','CTA description','Button Text','Button URL'];
 for(const field of fields){const section=order.indexOf(field.section),rank=labels.indexOf(field.label);field.editorOrder=(section<0?99:section)*100+(rank<0?90:rank);}
 fields.sort((a,b)=>a.editorOrder-b.editorOrder);
}
