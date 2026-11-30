/** Editorial metadata follows the visible page hierarchy, keeping all storage keys. */
const modernPages=new Set(['areas-covered','contact','services-and-fees']);
export function prepareEditorStructure({$,container,id}){
 const active=selector=>container.find(selector).filter((_,el)=>!$(el).closest('[data-retired]').length);
 if(id==='about-me'){
  active('.principles').attr('data-editor-repeater','principles').attr('data-editor-repeater-label','Personal service principles');
  active('.reviews__track').attr('data-editor-repeater','reviews').attr('data-editor-repeater-label','Client reviews');
 }
 if(id==='off-market-homes-hertfordshire'){
  active('.offmarket-benefits__inner').attr('data-editor-repeater','benefits').attr('data-editor-repeater-label','Benefits');
  const details=active('.offmarket-questions>details');
  if(details.length>1){const group=$('<div style="display:contents" data-editor-repeater="questions" data-editor-repeater-label="FAQs"></div>');details.first().before(group);details.appendTo(group);}
 }
}
export function finaliseEditorSchema({$,container,fields,id,scope}){
 const active=selector=>container.find(selector).filter((_,el)=>!$(el).closest('[data-retired]').length);
 const fieldFor=node=>{const n=$(node);return fields.find(f=>f.id===(n.attr('data-cms-prose')||n.attr('data-cms-rich')||n.attr('data-cms-link')||n.attr('data-cms')));};
 const label=(selector,name)=>active(selector).each((index,el)=>{const f=fieldFor(el)||($(el).find('cms-text').length===1?fields.find(f=>f.id===$(el).find('cms-text').attr('data-cms')):null);if(f&&!f.hiddenFromEditor)f.label=typeof name==='function'?name(index,el):name;});
 for(const f of fields)if(f.type==='text'&&typeof f.value==='string'&&/^[★☆↗→←↓+\s]+$/.test(f.value))f.hiddenFromEditor=true;
 if(scope!=='main'){
  for(const f of fields){if(f.hiddenFromEditor)continue;f.section=scope==='header'?(f.label.startsWith('Brand')?'Brand identity':/Phone|Email/.test(f.label)?'Contact details':'Navigation'):(f.label.startsWith('Brand')?'Brand identity':f.label==='Copyright text'?'Copyright':'Footer navigation');}
  label('a[href^="tel:"]','Telephone URL');label('a[href^="mailto:"]','Email URL');
  for(const f of fields)if(f.type==='link'&&f.label==='Button URL')f.label='Link URL';
  return;
 }
 const merge=(from,to)=>{for(const f of fields)if(from.includes(f.section))f.section=to;};
 if(id==='home-new'){
  merge(['About me'],'About Emma');merge(['Initial retainer','Success fee'],'Services & fees');
  for(const f of fields){if(f.hiddenFromEditor)continue;const old=f.label;if(/^Initial retainer/.test(old))f.label=old.replace('Initial retainer heading','Retainer heading').replace('Initial retainer content','Retainer details');if(/^Success fee/.test(old))f.label=old.replace('Success fee heading','Success fee heading').replace('Success fee content','Success fee details');}
  label('.nh-introduction img','About image');
  const image=fieldFor(active('.nh-introduction img').first());if(image)image.section='About Emma';
  label('.nh-fees__figures>p','Fee agreement note');
  label('.nh-reviews [data-review-label]','Reviews label');
  active('.nh-review').each((index,el)=>{const quote=fieldFor($(el).find('blockquote'));const author=fieldFor($(el).find('figcaption'));if(quote)quote.label='Review quote';if(author)author.label='Reviewer name';});
 }
 if(!modernPages.has(id)){
  merge(['Hero','Profile','Search introduction','Guide introduction','Introduction'],'Banner');merge(['Contact'],'Contact CTA');
  // Keep headings and body copy distinct without repeating the section name in every label.
  for(const f of fields){if(f.hiddenFromEditor||f.type==='repeater')continue;
   if(f.label.endsWith(' label'))f.label='Section label';
   else if(f.label.endsWith(' heading'))f.label=f.section==='Banner'?'Main heading':'Section heading';
   else if(f.label.endsWith(' content'))f.label=f.section==='Banner'?'Introduction':'Content';
   else if(f.label.endsWith(' image')&&f.label!=='Coverage map')f.label=f.section==='Banner'?'Banner image':f.section==='Contact CTA'?'CTA image':'Section image';
  }
  label('h1','Main heading');label('.cta h2,.contact h2,.nh-contact h2','CTA heading');label('.cta p,.contact__copy p,.nh-contact__copy>p:not(.eyebrow)','CTA description');
  label('.b-hero .trust','Review rating');label('.b-hero .badge strong','Years of local knowledge');label('.b-hero .badge span','Local knowledge description');
 }
 if(id.startsWith('services--')){
  label('.service-detail__hero .eyebrow','Banner label');label('.service-detail__hero h1','Main heading');label('.service-detail__lead','Introduction');label('.service-detail__hero img','Banner image');
  label('.service-detail__about .eyebrow','Section label');label('.service-detail__about h2','Section heading');label('.service-detail__about>div:last-child p','Service description');
  label('.service-detail__included .eyebrow','Section label');label('.service-detail__included h2','Section heading');
  label('.service-detail__cta img','CTA image');label('.service-detail__cta h2','CTA heading');label('.service-detail__cta p','CTA description');
 }
 if(id==='services-and-fees'){
  const managedCards=fields.find(f=>f.type==='repeater'&&f.label==='Services');if(managedCards)managedCards.hiddenFromEditor=true;
  label('.services-fit>p','Who this service suits content');
  label('.services-quote>div','Testimonial attribution');
 }
 if(id==='contact')label('.contact-details>h2','Contact details heading');
 if(id==='about-me'){
  const facts=fields.find(f=>f.id==='about-me-repeater-0');if(facts){facts.label='Credentials';for(const item of facts.items||[]){if(item.fields[0])item.fields[0].label='Key fact';if(item.fields[1])item.fields[1].label='Description';}}
  label('.story__intro .eyebrow','Section label');label('.story__intro h2','Section heading');label('.story__intro>p:not(.eyebrow)','Introduction');
 }
 if(id==='how-i-can-help-you'){
  const names=['Finding time','Choosing an area','Off-market opportunities','Privacy and discretion','Independent support'];
  active('.pick__panel').each((index,el)=>{const panel=$(el),name=names[index]||'Search situation';for(const f of fields){const keys=new Set(panel.find('[data-cms],[data-cms-link],[data-cms-rich],[data-cms-prose],[data-cms-repeat]').toArray().flatMap(n=>Object.entries(n.attribs||{}).filter(([k])=>k.startsWith('data-cms')).map(([,v])=>v)));if(!keys.has(f.id)||f.hiddenFromEditor)continue;f.section='Your situation';if(f.type==='repeater')f.label=name+' checklist';else if(f.type==='image')f.label=name+' image';else if(f.type==='richtext'||f.type==='prose')f.label=name+(f.label==='Section heading'?' heading':f.label==='Section label'?' label':' content');}});
  active('.pick__tabs button').each((index,el)=>$(el).find('cms-text').each((_,n)=>{const f=fields.find(f=>f.id===$(n).attr('data-cms'));if(f)f.label=names[index]+' tab label';}));
  active('.stepper__panel').each((index,el)=>{const panel=$(el),h=fieldFor(panel.find('h3')),p=fieldFor(panel.find('p'));const names=['Listening','Research','Property assessment','Negotiation','Completion'];if(h)h.label=names[index]+' heading';if(p)p.label=names[index]+' description';});
  active('.stepper__nav button').each((index,el)=>$(el).find('cms-text').each((_,n)=>{const f=fields.find(f=>f.id===$(n).attr('data-cms'));if(!f)return;if(/^\d+$/.test($(n).text().trim()))f.hiddenFromEditor=true;else f.label=['Listening','Research','Property assessment','Negotiation','Completion'][index]+' tab label';}));
  active('.stepper__controls button').each((index,el)=>$(el).find('cms-text').each((_,n)=>{const f=fields.find(f=>f.id===$(n).attr('data-cms'));if(f)f.label=index===0?'Previous step label':'Next step label';}));
  label('.stepper__head h2','Section heading');label('.stepper__head>p','Introduction');
  // Step numbers are generated/display controls, rather than content fields.
  active('.stepper__panel>span').each((_,el)=>{for(const n of $(el).find('[data-cms]').addBack('[data-cms]').toArray()){const f=fields.find(f=>f.id===$(n).attr('data-cms'));if(f)f.hiddenFromEditor=true;}});
 }
 if(id==='off-market-homes-hertfordshire'){
  active('.offmarket-hero [data-cms],.offmarket-hero [data-cms-link],.offmarket-hero [data-cms-rich],.offmarket-hero [data-cms-prose]').each((_,el)=>{const f=fieldFor(el);if(f)f.section='Banner';});
  label('.offmarket-hero .eyebrow','Banner label');label('.offmarket-hero h1','Main heading');label('.offmarket-hero .page-intro__lead p','Introduction');label('.offmarket-hero img','Banner image');
  merge(['Private buying guide'],'Frequently asked questions');
  merge(['Off-market search process'],'Process');
  label('.offmarket-process__heading .eyebrow','Process label');label('.offmarket-process__heading h2','Process heading');label('.offmarket-process__heading>p','Process introduction');
  label('.offmarket-process__copy h3','Search approach heading');label('.offmarket-process__copy p','Search approach description');label('.offmarket-process__panel>img','Process image');label('.offmarket-process__methods>.eyebrow','Search methods label');
  label('.offmarket-suitability__heading .eyebrow','Section label');label('.offmarket-suitability__heading h2','Section heading');label('.offmarket-suitability__heading>p','Introduction');
  for(const [suffix,section,heading] of [['search-methods','Process','Method heading'],['suitability','Who this service suits','Buyer profile heading']]){const repeater=fields.find(f=>f.id===id+'-'+suffix);if(repeater){repeater.section=section;for(const item of repeater.items||[])for(const f of item.fields)f.label=f.type==='prose'?'Description':heading;}}
  const benefits=fields.find(f=>f.id==='off-market-homes-hertfordshire-benefits');
  if(benefits){benefits.section='Benefits';benefits.label='Benefits';for(const item of benefits.items||[]){for(const f of item.fields){if(f.type==='richtext'||f.type==='prose')f.label=/<h2\b/.test(item.template)&&f.label.toLowerCase().includes('heading')?'Benefit heading':'Description';}const fragment=$('<div>').html(item.template);for(const tag of ['h2','p']){const n=fragment.find(tag).first(),key=n.attr('data-cms-prose')||n.attr('data-cms-rich')||n.find('cms-text').attr('data-cms');const f=item.fields.find(f=>f.id===key);if(f)f.label=tag==='h2'?'Benefit heading':'Description';}}}
  label('.offmarket-cta h2','CTA heading');label('.offmarket-cta .contact__copy p','CTA description');label('.offmarket-cta img','CTA image');
  label('.service-content-cards>div:first-child .eyebrow','Off-market definition label');label('.service-content-cards>div:first-child h2','Off-market definition heading');label('.service-content-cards>div:first-child p:not(.eyebrow)','Off-market definition');
  label('.service-content-cards>div:last-child .eyebrow','Local approach label');label('.service-content-cards>div:last-child h2','Local approach heading');label('.service-content-cards>div:last-child p:not(.eyebrow)','Local approach content');
 }
 // Derive section order from rendered content instead of the order fields were discovered.
 const order=['Search appearance'];
 container.find('[data-cms],[data-cms-link],[data-cms-rich],[data-cms-prose],[data-cms-repeat]').each((_,el)=>{const f=fieldFor(el)||fields.find(f=>f.id===$(el).attr('data-cms-repeat'));if(f&&!f.hiddenFromEditor&&!order.includes(f.section))order.push(f.section);});
 if(!modernPages.has(id)){
  const ranks=['Page title','Search description','Section label','Main heading','Section heading','Introduction','Content','Banner image','Section image','CTA heading','CTA description','CTA image','Button Text','Button URL'];
  for(const f of fields){const section=order.indexOf(f.section),rank=ranks.indexOf(f.label);f.editorOrder=(section<0?99:section)*100+(rank<0?40:rank);}
 }
}

/** Keep decorative link glyphs out of editable copy and draw them with CSS. */
export function decorateLinkArrows({$,container,fields}){
 container.find('a').each((_,el)=>{
  const link=$(el);let glyph=null;
  link.find('cms-text[data-cms]').each((_,node)=>{
   const n=$(node),value=n.text(),match=value.match(/\s*([→↗↓])\s*$/);if(!match)return;
   glyph=match[1];const field=fields.find(f=>f.id===n.attr('data-cms'));if(field)field.decorativeArrow=true;
   n.text(value.replace(/\s*[→↗↓]\s*$/,''));
  });
  if(glyph&&!link.find('svg').length)link.attr('data-link-arrow',glyph==='↗'?'external':glyph==='↓'?'down':'right');
 });
}
export function orderEditorFields({$,container,fields}){
 const sectionOrder=[],positions=new Map();let index=1;
 container.find('[data-cms],[data-cms-link],[data-cms-rich],[data-cms-prose],[data-cms-repeat]').each((_,el)=>{
  const n=$(el);for(const attr of ['data-cms-prose','data-cms-rich','data-cms-repeat','data-cms-link','data-cms']){
   const key=n.attr(attr),f=fields.find(f=>f.id===key);if(!f)continue;
   if(!positions.has(key))positions.set(key,index++);
   if(!f.hiddenFromEditor&&!f.editorGroup&&!sectionOrder.includes(f.section))sectionOrder.push(f.section);
  }
 });
 for(const f of fields){const section=sectionOrder.indexOf(f.section);f.editorOrder=(section<0?99:section+1)*10000+(positions.get(f.id)||9000);}
 // The Off-market CTA portrait is positioned first visually by CSS.
 const ctaImage=fields.find(f=>f.id==='off-market-homes-hertfordshire-image-1');
 const ctaHeading=fields.find(f=>f.section==='Contact CTA'&&f.label==='CTA heading');
 if(ctaImage&&ctaHeading)ctaImage.editorOrder=ctaHeading.editorOrder-1;
 for(const repeater of fields.filter(f=>f.type==='repeater'))for(const item of repeater.items||[]){
  const fragment=$('<div>').html(item.template),positions=new Map();let index=0;
  fragment.find('*').each((_,el)=>{for(const [key,value]of Object.entries(el.attribs||{}))if(key.startsWith('data-cms')&&!positions.has(value))positions.set(value,index++);});
  item.fields.sort((a,b)=>{const rank=f=>f.label==='Question'?0:f.label==='Answer'?1:2;return rank(a)-rank(b)||(positions.get(a.id)??9999)-(positions.get(b.id)??9999);});
 }
}
