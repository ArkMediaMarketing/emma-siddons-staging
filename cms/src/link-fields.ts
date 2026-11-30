/** Pair a link's label and destination without changing their stored CMS IDs. */
export function pairLinkFields<T extends {id:string;type:string;label:string;linkTextIds?:string[];legacyIds?:string[]}>(fields:T[]):T[]{
 const paired=new Set<string>();
 const result=fields.map(field=>{
  if(field.type!=='link')return field;
  const parts=(field.linkTextIds||[]).filter(id=>fields.some(f=>f.id===id&&f.type==='text'&&!/^Brand (name|tagline)/.test(f.label)));
  parts.forEach(id=>paired.add(id));
  return {...field,linkTextIds:parts,...(parts.length?{legacyIds:parts}:{})};
 });
 // Only links move to their paired label's position. Rich-text/prose legacy IDs
 // refer to hidden storage fields and must not affect the visible order.
 const position=(field:T)=>{const key=field.type==='link'&&field.linkTextIds?.length?field.linkTextIds[0]:field.id;const index=fields.findIndex(f=>f.id===key);return index<0?fields.findIndex(f=>f.id===field.id):index;};
 return result.filter(f=>!paired.has(f.id)).sort((a,b)=>position(a)-position(b));
}

/** Decorations belong to the website style, never the button copy field. */
export function cleanButtonText(value:unknown):string{return String(value??'').replace(/\s*[→↗↓]\s*$/,'').trim();}
