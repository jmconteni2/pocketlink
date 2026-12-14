(function(root){'use strict';
const origin='https://booktrigger-links.jmconteni2.workers.dev';
const styles=['original','writer','fantasy','horror','thriller','youth','historical','periodromance','scifi','terror'];
const ornaments=['dragon','typewriter','candles','badge','camera','bust','fan','orbit','skull','knight','monarch'];
const refreshInterval=24*60*60*1000;
const presets=['Bookstagramers','Editoriales','Escritores','Lectores','Agentes literarios','Ilustradores','Librerías'];
function slugFrom(value){try{const u=new URL(String(value));if(u.protocol!=='https:'||u.username||u.password||u.port)return null;let m;if(u.hostname==='booklinks.pages.dev')m=u.pathname.match(/^\/([a-z0-9-]{3,64})\/?$/);else if(u.origin===origin)m=u.pathname.match(/^\/(?:p|pocketlink\/add)\/([a-z0-9-]{3,64})\/?$/);return m?m[1]:null;}catch{return null;}}
function text(v,n=120){return typeof v==='string'?v.slice(0,n):'';}
function image(v){if(typeof v!=='string'||v.length>2200000)return '';if(/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(v))return v;if(/^\/covers\/[a-zA-Z0-9._/-]+$/.test(v)&&!v.includes('..'))return origin+v;try{const u=new URL(v);if(u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<2000)return u.href;}catch{}return '';}
function profile(p,requested){if(!p||typeof p!=='object'||p.unavailable)throw Error('Este perfil no está disponible.');const slug=/^[a-z0-9-]{3,64}$/.test(p.slug||'')?p.slug:requested;if(!/^[a-z0-9-]{3,64}$/.test(slug||''))throw Error('Enlace de perfil no válido.');const blocks=(Array.isArray(p.headerBlocks)?p.headerBlocks:[]).filter(b=>b&&typeof b==='object'&&!b.hidden).slice(0,12).map(b=>({type:text(b.type,20),image:image(b.image),title:text(b.title),covers:(Array.isArray(b.covers)?b.covers:[]).slice(0,5).map(c=>({cover:image(c.cover),title:text(c.title)})),headerPoster:image(b.headerPoster),headerVideoURL:text(b.headerVideoURL,2000)}));return {id:slug,slug,title:text(p.title)||'Perfil',subtitle:text(p.subtitle),avatar:image(p.avatar),background:image(p.background),theme:text(p.theme,30),baseTheme:text(p.baseTheme,30),headerDesign:text(p.headerDesign,20)||'standard',headerPoster:image(p.headerPoster),headerVideoURL:text(p.headerVideoURL,2000),revision:text(String(p._pocketRevision||p.updated||p.revision||''),80),blocks,collectedAt:Date.now(),shelfId:null};}
function blank(){return {version:1,appearanceVersion:2,style:'original',refreshMode:'daily',shelves:[],profiles:[]};}
function shelfPreset(s,name){
 if(s.preset===null)return null;
 if(presets.includes(s.preset))return s.preset;
 // Old collections did not record the origin. Recognize their existing preset names once.
 return presets.find(p=>p.toLocaleLowerCase()===name.toLocaleLowerCase())||null;
}
function shelfSeparators(s){
 const source=Array.isArray(s.separators)?s.separators:ornaments.includes(s.ornament)?[{id:'legacy-'+s.id,type:s.ornament,position:s.ornamentPosition}]:[];
 const seen=new Set(),out=[];
 for(const v of source){if(!v||typeof v.id!=='string'||!v.id||v.id.length>160||seen.has(v.id)||!ornaments.includes(v.type))continue;seen.add(v.id);out.push({id:v.id,type:v.type,position:Number.isInteger(v.position)?Math.max(0,Math.min(5000,v.position)):0});}
 return out;
}
function renameShelf(state,id,name){
 const s=state.shelves.find(s=>s.id===id);if(!s||s.preset)return false;
 name=text(name,60).trim();if(!name)throw Error('Escribe un nombre para la estantería.');
 if(state.shelves.some(x=>x!==s&&x.name.toLocaleLowerCase()===name.toLocaleLowerCase()))throw Error('Ya existe esa estantería.');
 s.name=name;return true;
}
function addSeparator(shelf,type,id,position){
 if(!shelf||!ornaments.includes(type)||!id||shelf.separators.some(s=>s.id===id))return false;
 shelf.separators.push({id,type,position:Math.max(0,position)});return true;
}
function moveSeparator(state,from,id,to,position,beforeId){
 const source=state.shelves.find(s=>s.id===from),target=state.shelves.find(s=>s.id===to);if(!source||!target)return false;
 const i=source.separators.findIndex(s=>s.id===id);if(i<0||source!==target&&target.separators.some(s=>s.id===id))return false;
 const item=source.separators.splice(i,1)[0];item.position=Math.max(0,Math.min(state.profiles.filter(p=>p.shelfId===to).length,Math.floor(position)||0));
 const before=target.separators.findIndex(s=>s.id===beforeId);if(before<0)target.separators.push(item);else target.separators.splice(before,0,item);
 return true;
}
function normalize(data){if(!data||data.version!==1||!Array.isArray(data.shelves)||!Array.isArray(data.profiles)||data.shelves.length>100||data.profiles.length>5000)throw Error('La copia no es compatible.');const out=blank();out.style=styles.includes(data.style)?data.style:'original';out.refreshMode=data.refreshMode==='manual'?'manual':'daily';const ids=new Set();for(const s of data.shelves){if(!s||typeof s.id!=='string'||!s.id||s.id.length>80||ids.has(s.id))continue;const name=text(s.name,60).trim();if(!name)continue;ids.add(s.id);const preset=shelfPreset(s,name);out.shelves.push({id:s.id,name:preset||name,preset,separators:shelfSeparators(s)});}const seen=new Set();for(const p of data.profiles){if(!p||!(/^[a-z0-9-]{3,64}$/).test(p.slug||'')||seen.has(p.slug))continue;const v=profile({...p,headerBlocks:p.blocks},p.slug);v.shelfId=ids.has(p.shelfId)?p.shelfId:null;v.snapshot=/^snapshot-[a-z0-9-]{3,64}\.webp$/.test(p.snapshot||'')?p.snapshot:'';v.snapshotAt=Number.isFinite(p.snapshotAt)?Math.max(0,p.snapshotAt):0;v.etag=text(p.etag,200);v.snapshotRevision=text(p.snapshotRevision,80);v.retryAt=Number.isFinite(p.retryAt)?Math.max(0,p.retryAt):0;v.checkedAt=Number.isFinite(p.checkedAt)?Math.max(0,p.checkedAt):0;v.collectedAt=Number.isFinite(p.collectedAt)?Math.max(0,p.collectedAt):Date.now();seen.add(v.id);out.profiles.push(v);}return out;}
function collect(state,p){const old=state.profiles.find(x=>x.id===p.id);if(old){Object.assign(old,p,{shelfId:old.shelfId,collectedAt:old.collectedAt,snapshot:old.snapshot||'',snapshotAt:old.snapshotAt||0,snapshotRevision:old.snapshotRevision||''});return false;}state.profiles.unshift(p);return true;}
function refresh(state,data,requested,now=Date.now()){const card=profile(data,requested),old=state.profiles.find(p=>p.id===requested||p.slug===requested||p.id===card.id);if(!old)return false;const next={...card,id:old.id,shelfId:old.shelfId,collectedAt:old.collectedAt,snapshot:old.snapshot||'',snapshotAt:old.snapshotAt||0,snapshotRevision:old.snapshotRevision||''};const previous={...old};for(const k of ['checkedAt','retryAt'])delete previous[k];const changed=Object.keys(card).some(k=>!['collectedAt','shelfId'].includes(k)&&JSON.stringify(old[k])!==JSON.stringify(card[k]));Object.assign(old,next,{checkedAt:now,retryAt:0});return changed;}
function due(state,now=Date.now()){return state.profiles.filter(p=>(!p.retryAt||now>=p.retryAt)&&(!p.checkedAt||now-p.checkedAt>=refreshInterval)).sort((a,b)=>(a.checkedAt||0)-(b.checkedAt||0)).map(p=>p.slug);}
function merge(state,data){
 const incoming=normalize(data),names=new Map(state.shelves.map(s=>[s.name.toLocaleLowerCase(),s.id])),mapping=new Map();
 for(const s of incoming.shelves){let id=names.get(s.name.toLocaleLowerCase());if(!id){id='s-'+Date.now().toString(36)+'-'+mapping.size;state.shelves.push({id,name:s.name,preset:s.preset,separators:[]});names.set(s.name.toLocaleLowerCase(),id);}mapping.set(s.id,id);}
 let count=0;for(const p of incoming.profiles){if(state.profiles.some(x=>x.id===p.id))continue;state.profiles.push({...p,shelfId:mapping.get(p.shelfId)||null});count++;}
 for(const shelf of incoming.shelves){
  const target=state.shelves.find(s=>s.id===mapping.get(shelf.id)),imported=incoming.profiles.filter(p=>p.shelfId===shelf.id),current=state.profiles.filter(p=>p.shelfId===target.id);
  target.separators ||= [];for(const sep of shelf.separators){if(target.separators.some(s=>s.id===sep.id))continue;
   const next=imported[Math.min(sep.position,imported.length)],previous=imported[Math.min(sep.position,imported.length)-1];
   let position=next?current.findIndex(p=>p.id===next.id):previous?current.findIndex(p=>p.id===previous.id)+1:current.length;
   if(position<0)position=current.length;target.separators.push({...sep,position});
  }
 }
 return count;
}
root.PocketCore={origin,presets,styles,ornaments,refreshInterval,slugFrom,profile,blank,normalize,collect,refresh,due,merge,image,renameShelf,addSeparator,moveSeparator};
})(typeof module==='object'?module.exports:window);
