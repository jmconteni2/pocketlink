'use strict';
const C=window.PocketCore,key='pocketlink.iphone.collection.v1',native=window.PocketNative;
let state=C.blank(),lastAdded='',pending=false,noticeTimer,shelfDraft=null,selectedSeparator=null;
try{const saved=localStorage.getItem(key);if(saved)state=C.normalize(JSON.parse(saved));}catch{setTimeout(()=>notify('No se pudo abrir la colección guardada. Los datos existentes no se sobrescribirán.'),300);}
const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let savedState=JSON.stringify(state);
let unreadableCollection=false;try{const raw=localStorage.getItem(key);if(raw)C.normalize(JSON.parse(raw));}catch{unreadableCollection=true;}
function persist(){if(unreadableCollection){notify('No se puede leer la colección guardada. No se ha sobrescrito.');return false;}try{localStorage.setItem(key,JSON.stringify(state));savedState=JSON.stringify(state);return true;}catch{state=C.normalize(JSON.parse(savedState));render();notify('No se ha podido guardar el cambio. Comprueba el espacio y los permisos de almacenamiento.');return false;}}
function notify(message){$('notice').textContent=message;$('notice').classList.add('visible');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').classList.remove('visible'),3500);}
function panel(html){shelfDraft=null;setActiveSeparator(null);$('panel-content').innerHTML=html;if(!$('panel').open)$('panel').showModal();}
function closePanel(){shelfDraft=null;$('panel').close();}
function background(p){const theme=p.theme==='custom'?p.baseTheme:p.theme;return {nocturno:'#171f2f',oceano:'#0c3454',bosque:'#204b3a',burdeos:'#652c3e',arena:'#8b6d53',editorial:'#476454',perla:'#626d7b',aurora:'#443d69',grafito:'#34383e'}[theme]||'#173b43';}
function ytPoster(url){const m=String(url||'').match(/(?:youtu\.be\/|[?&]v=|youtube\.com\/(?:embed|shorts)\/)([a-zA-Z0-9_-]{11})/);return m?'https://i.ytimg.com/vi/'+m[1]+'/hqdefault.jpg':'';}
function cover(p){return '<span class="book-cover live-cover" data-live-cover="'+esc(p.slug)+'" style="--cover-bg:'+background(p)+'"><img class="cover-avatar" src="'+esc(p.avatar||'icon.png')+'" alt=""><span class="cover-title">'+esc(p.title)+'</span></span>';}
function legacyCover(p){if(native&&p.snapshot)return '<span class="book-cover snapshot-cover"><img class="profile-snapshot" src="'+esc(p.snapshot)+'?v='+p.snapshotAt+'" alt=""></span>';let content='',design=p.headerDesign,visual=p.blocks.find(b=>['image','video','carousel'].includes(b.type));if(design==='custom'&&visual)design=visual.type==='image'?'business':visual.type==='video'?'cinema':'carousel';const image=p.blocks.find(b=>b.type==='image'&&b.image)?.image,video=p.blocks.find(b=>b.type==='video')?.headerVideoURL||p.headerVideoURL;if(design==='business'&&image)content+='<img class="cover-banner" src="'+esc(image)+'" alt="">';if(design==='cinema'){const poster=p.blocks.find(b=>b.type==='video')?.headerPoster||p.headerPoster||(!native?ytPoster(video):'');if(poster)content+='<img class="cover-banner" src="'+esc(poster)+'" alt="">';}if(design==='carousel'){const covers=(p.blocks.find(b=>b.type==='carousel')?.covers||[]).filter(c=>c.cover).slice(0,3);if(covers.length)content+='<div class="cover-carousel">'+covers.map(c=>'<img src="'+esc(c.cover)+'" alt="">').join('')+'</div>';}if(design==='standard'||design==='business'||(!content&&p.avatar))content+='<img class="cover-avatar" src="'+esc(p.avatar||'icon.png')+'" alt="">';if(!content)content='<img class="cover-avatar" src="icon.png" alt="">';return '<span class="book-cover '+esc(design)+'" style="--cover-bg:'+background(p)+'">'+content+'<span class="cover-title">'+esc(p.title)+'</span>'+(p.subtitle?'<span class="cover-subtitle">'+esc(p.subtitle)+'</span>':'')+'</span>';}
const styleNames={original:'Original',writer:'Estudio de escritor',fantasy:'Fantasía esmeralda',horror:'Terror gótico',thriller:'Thriller',youth:'Romance juvenil',historical:'Histórico',periodromance:'Romance de época',scifi:'Ciencia ficción',terror:'Terror'};
const separatorNames={dragon:'Dragón',typewriter:'Máquina de escribir',candles:'Candelabro',badge:'Placa de policía',camera:'Cámara instantánea',bust:'Busto de bronce',fan:'Abanico',orbit:'Esfera orbital',skull:'Calavera',knight:'Caballero con armadura',monarch:'Mariposa monarca'};
const rowPositions=new Map();let lastAppearance='';
function styleChoices(value){return C.styles.map(k=>'<option value="'+k+'" '+(k===value?'selected':'')+'>'+styleNames[k]+'</option>').join('');}
function cardHTML(p){return '<button class="book '+(p.id===lastAdded?'new-book':'')+'" data-profile="'+esc(p.id)+'" aria-label="Abrir '+esc(p.title)+'">'+cover(p)+'</button>';}
function separatorHTML(shelf,sep){
 const editing=selectedSeparator?.shelfId===shelf.id&&selectedSeparator.id===sep.id;
 return '<div class="separator-item'+(editing?' is-editing':'')+'" data-separator-item="'+esc(sep.id)+'"><button class="separator-grip" data-separator="'+esc(sep.id)+'" aria-label="Mover separador: '+separatorNames[sep.type]+'"><img src="art/ornament-'+sep.type+'.png" alt="" draggable="false"></button><button class="separator-remove" data-remove-separator="'+esc(sep.id)+'" aria-label="Eliminar separador: '+separatorNames[sep.type]+'"'+(editing?'':' hidden')+'>×</button></div>';
}
function shelfHTML(id,title,profiles,editable,empty='Añade tus fichas a esta estantería.'){
 const shelf=state.shelves.find(s=>s.id===id),items=[];
 const separators=shelf&&!$('search').value.trim()?shelf.separators:[];
 const slots=new Map();for(const sep of separators){const at=Math.min(sep.position,profiles.length);if(!slots.has(at))slots.set(at,[]);slots.get(at).push(sep);}
 for(let i=0;i<=profiles.length;i++){for(const sep of slots.get(i)||[])items.push(separatorHTML(shelf,sep));if(i<profiles.length)items.push(cardHTML(profiles[i]));}
 return '<section class="shelf" data-shelf="'+esc(id)+'"><div class="shelf-heading"><h2>'+esc(title)+'</h2><small>'+profiles.length+'</small>'+(editable?'<button data-edit-shelf="'+esc(id)+'" aria-label="Editar '+esc(title)+'">···</button>':'')+'</div><div class="shelf-row" tabindex="0" role="group" aria-label="Fichas de '+esc(title)+'">'+(items.length?items.join(''):'<p class="empty-shelf">'+esc(empty)+'</p>')+'</div><div class="shelf-board" aria-hidden="true"></div></section>';
}
function render(){
 document.querySelectorAll('.shelf').forEach(el=>{const row=el.querySelector('.shelf-row');if(row)rowPositions.set(el.dataset.shelf,row.scrollLeft);});
 document.body.dataset.style=state.style;
 if(state.style!==lastAppearance){lastAppearance=state.style;if(native&&typeof native.setAppearance==='function')native.setAppearance(state.style);}
 const query=$('search').value.trim().toLocaleLowerCase();
 const profiles=state.profiles.filter(p=>(p.title+' '+p.subtitle).toLocaleLowerCase().includes(query));
 const unfiled=profiles.filter(p=>!p.shelfId).sort((a,b)=>b.collectedAt-a.collectedAt);
 const empty=query?(profiles.length?'No hay fichas nuevas con ese nombre.':'No hay fichas con ese nombre.'):'Las fichas nuevas aparecen aquí hasta que las muevas a una estantería.';
 let html=shelfHTML('','Nuevas',unfiled,false,empty);
 for(const shelf of state.shelves)html+=shelfHTML(shelf.id,shelf.name,profiles.filter(p=>p.shelfId===shelf.id),true);
 $('collection').innerHTML=html;
 document.querySelectorAll('.shelf').forEach(el=>{const row=el.querySelector('.shelf-row');if(row)row.scrollLeft=rowPositions.get(el.dataset.shelf)||0;});
 observeCards();window.PocketWeb?.observeCovers();
}
function addShelf(){panel('<h2>Añadir estantería</h2>'+C.presets.filter(name=>!state.shelves.some(s=>s.name.toLocaleLowerCase()===name.toLocaleLowerCase())).map(name=>'<button class="choice" data-preset="'+esc(name)+'">'+esc(name)+'</button>').join('')+'<label for="shelf-name">O escribe tu propio nombre</label><input id="shelf-name" maxlength="60" placeholder="Mi estantería"><button class="action" id="create-shelf">Crear estantería</button>');}
function createShelf(name,preset=null){name=String(name||'').trim().slice(0,60);if(!name)return notify('Escribe un nombre para la estantería.');if(state.shelves.some(s=>s.name.toLocaleLowerCase()===name.toLocaleLowerCase()))return notify('Ya tienes una estantería con ese nombre.');state.shelves.push({id:crypto.randomUUID(),name,preset:C.presets.includes(preset)?preset:null,separators:[]});if(persist()){closePanel();render();}}
function editShelf(id){
 const shelf=state.shelves.find(s=>s.id===id);if(!shelf)return;
 panel('<h2>Editar estantería</h2><label for="shelf-name">Nombre</label><input id="shelf-name" value="'+esc(shelf.name)+'" maxlength="60"'+(shelf.preset?' readonly aria-readonly="true"':'')+'><p id="separators-label" class="field-label">Separadores <small id="separator-count">'+shelf.separators.length+'</small></p><div class="separator-carousel" role="group" aria-labelledby="separators-label"><button class="separator-option separator-none" data-clear-separators aria-label="Quitar todos los separadores"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="m6 18 12-12"/></svg></button>'+C.ornaments.map(k=>'<button class="separator-option" data-add-separator="'+k+'" aria-label="Añadir separador: '+separatorNames[k]+'"><img src="art/ornament-'+k+'.png" alt="" draggable="false"></button>').join('')+'</div><span id="separator-feedback" class="sr-only" role="status" aria-live="polite"></span><button class="action" data-save-shelf="'+esc(id)+'">Guardar estantería</button><button class="choice" data-shelf-up="'+esc(id)+'">Subir estantería</button><button class="choice" data-shelf-down="'+esc(id)+'">Bajar estantería</button><button class="choice danger" data-delete-shelf="'+esc(id)+'">Eliminar estantería</button>');
 shelfDraft={id,separators:shelf.separators.map(s=>({...s}))};
}
function saveShelf(id){
 const shelf=state.shelves.find(s=>s.id===id);if(!shelf||shelfDraft?.id!==id)return;
 try{if(!shelf.preset)C.renameShelf(state,id,$('shelf-name').value);shelf.separators=shelfDraft.separators.map(s=>({...s}));if(persist()){render();closePanel();}}catch(e){notify(e.message);}
}
function setActiveSeparator(value){
 selectedSeparator=value;
 document.querySelectorAll('[data-separator-item]').forEach(el=>{const active=value&&el.dataset.separatorItem===value.id&&el.closest('.shelf')?.dataset.shelf===value.shelfId;el.classList.toggle('is-editing',Boolean(active));const remove=el.querySelector('.separator-remove');if(remove)remove.hidden=!active;});
}
function organize(id){const p=state.profiles.find(p=>p.id===id);if(!p)return;panel('<h2>'+esc(p.title)+'</h2><p class="muted">Guardar en estantería</p><button class="choice" data-move="'+esc(id)+'" data-to="">Nuevas</button>'+state.shelves.map(s=>'<button class="choice" data-move="'+esc(id)+'" data-to="'+esc(s.id)+'">'+esc(s.name)+'</button>').join('')+'<button class="choice danger" data-remove="'+esc(id)+'">Quitar de mi colección</button>');}
function settings(){panel('<h2>Dale tu toque personal</h2><div class="theme-picker"><input type="hidden" id="shelf-style" value="'+esc(state.style)+'"><button type="button" id="theme-toggle" class="theme-toggle" aria-expanded="false" aria-controls="theme-options"><span id="theme-label">'+styleNames[state.style]+'</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div id="theme-options" class="theme-options" hidden role="group" aria-label="Diseño de biblioteca">'+C.styles.map(k=>'<button type="button" class="theme-option" data-theme="'+k+'" aria-pressed="'+(k===state.style)+'"><span>'+styleNames[k]+'</span><span class="theme-check" aria-hidden="true">✓</span></button>').join('')+'</div></div><button class="action" id="save-style">Guardar preferencias</button>');}
function toggleThemes(open){const toggle=$('theme-toggle'),options=$('theme-options');if(!toggle||!options)return;toggle.setAttribute('aria-expanded',String(open));options.hidden=!open;}
async function requestProfile(value){const slug=C.slugFrom(value);if(!slug)return notify('Introduce un enlace de BookTrigger Links.');if(pending)return;pending=true;notify('Añadiendo perfil…');closePanel();if(native){native.fetchProfile(slug);return;}try{const r=await fetch('/public/'+slug+'.json',{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('No se pudo abrir ese perfil.');const p=await r.json();receive(p,slug);}catch(e){pending=false;notify(e.message||'No hay conexión. Inténtalo de nuevo.');}}
function receive(p,slug){pending=false;try{const card=C.profile(p,slug),fresh=C.collect(state,card);lastAdded=card.id;if(!persist())return;render();queueSnapshot(card);window.scrollTo({top:0,behavior:'smooth'});notify(fresh?'Añadido a tu Pocketlink':'Ya está en tu Pocketlink');if(fresh&&state.shelves.length)organize(card.id);}catch(e){notify(e.message);}}
let refreshing=false,refreshTimer;const refreshRequests=new Map();
function visibleProfiles(){const ids=new Set();document.querySelectorAll('[data-profile]').forEach(el=>{const r=el.getBoundingClientRect();if(r.bottom>0&&r.top<window.innerHeight&&r.right>0&&r.left<window.innerWidth)ids.add(el.dataset.profile);});return state.profiles.filter(p=>ids.has(p.id));}
function finishRefresh(slug,raw){const done=refreshRequests.get(slug);if(!done)return;refreshRequests.delete(slug);done(raw);}
function scheduleVisible(){clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>{if(document.hidden)return;if(state.refreshMode!=='manual')visibleProfiles().forEach(p=>{if(!p.retryAt||Date.now()>=p.retryAt)if(!p.snapshot||p.snapshotRevision!==p.revision)queueSnapshot(p);});void refreshSaved();},450);}
let cardObserver;
function observeCards(){if(typeof IntersectionObserver==='undefined')return;if(!cardObserver)cardObserver=new IntersectionObserver(scheduleVisible,{threshold:.15});cardObserver.disconnect();document.querySelectorAll('[data-profile]').forEach(el=>cardObserver.observe(el));}
async function refreshSaved(force=false){
 if(refreshing||document.hidden||(!force&&state.refreshMode==='manual'))return;const visible=visibleProfiles(),due=new Set(force?visible.map(p=>p.slug):C.due(state));const targets=visible.filter(p=>due.has(p.slug)).slice(0,12);if(!targets.length)return;
 refreshing=true;try{for(const p of targets){const slug=p.slug;if(document.hidden)break;try{let data;
 if(native){if(typeof native.refreshProfile!=='function')break;const raw=await new Promise(resolve=>{const timer=setTimeout(()=>finishRefresh(slug,null),45000);refreshRequests.set(slug,value=>{clearTimeout(timer);resolve(value);});native.refreshProfile(slug);});if(!raw)throw Error('offline');data=JSON.parse(raw);}
 else{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);try{const response=await fetch('/public/'+slug+'.json',{cache:'default',signal:controller.signal,headers:p.etag?{'If-None-Match':p.etag}:{}});if(response.status===304)data={notModified:true};else{if(!response.ok)throw Error('offline');data=await response.json();p.etag=response.headers.get('ETag')||'';}}finally{clearTimeout(timer);}}
 if(data.notModified){p.checkedAt=Date.now();p.retryAt=0;persist();if(!p.snapshot||p.snapshotRevision!==p.revision)queueSnapshot(p);continue;}
 const changed=C.refresh(state,data,slug);if(persist()&&changed){document.querySelectorAll('[data-profile]').forEach(el=>{if(el.dataset.profile===p.id){el.setAttribute('aria-label','Abrir '+p.title);el.innerHTML=cover(p);}});queueSnapshot(p);window.PocketWeb.observeCovers();}
 }catch{p.retryAt=Date.now()+60*60*1000;persist();}}}finally{refreshing=false;if(force)notify('Comprobación terminada. Se conservan las fichas guardadas.');}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleVisible();});
const snapshotRequests=new Map();
function queueSnapshot(p){if(!p||!native||typeof native.captureProfile!=='function'||snapshotRequests.has(p.slug))return;snapshotRequests.set(p.slug,p.revision||'');native.captureProfile(p.slug);}
function receiveSnapshot(slug,filename){const revision=snapshotRequests.get(slug);snapshotRequests.delete(slug);const p=state.profiles.find(p=>p.slug===slug);if(!p)return;if(!/^snapshot-[a-z0-9-]{3,64}\.webp$/.test(filename||'')){p.retryAt=Date.now()+60*60*1000;persist();return;}p.snapshot=filename;p.snapshotAt=Date.now();p.snapshotRevision=revision||p.revision||'';if(persist())document.querySelectorAll('[data-profile]').forEach(el=>{if(el.dataset.profile===p.id)el.innerHTML=cover(p);});}
window.Pocketlink={receiveSnapshot,refreshSaved,receiveRefresh:finishRefresh,receiveProfile:(raw,slug)=>{try{receive(JSON.parse(raw),slug);}catch{pending=false;notify('No se pudo leer el perfil.');}},failure:message=>{pending=false;notify(message);},receiveLink:requestProfile};
$('search').addEventListener('input',render);$('settings').onclick=settings;$('add-shelf').onclick=addShelf;$('add-profile').onclick=()=>panel('<h2>Añadir un perfil</h2><label for="profile-url">Enlace de la Booklink</label><input id="profile-url" type="url" placeholder="https://booklinks.pages.dev/nombre"><button class="action" id="collect-url">Añadir a mi Pocketlink</button>');
// Touch scrolling stays native until a stationary long press lifts a card.
let held=false,cardGesture=null,dragFrame=0;
function cancelCardGesture(){
 const g=cardGesture;if(!g)return;clearTimeout(g.timer);cancelAnimationFrame(dragFrame);dragFrame=0;
 g.ghost?.remove();g.source.classList.remove('drag-source');document.querySelectorAll('.drop-target,.drop-before,.drop-end').forEach(el=>el.classList.remove('drop-target','drop-before','drop-end'));
 document.body.classList.remove('dragging-card');cardGesture=null;
}
function updateDropTarget(){
 const g=cardGesture;if(!g?.active)return;
 g.ghost.style.left=(g.x-g.offsetX)+'px';g.ghost.style.top=(g.y-g.offsetY)+'px';
 let target=document.elementFromPoint(g.x,g.y)?.closest('.shelf');if(g.separator&&!target?.dataset.shelf)target=null;
 if(g.target!==target){g.target?.classList.remove('drop-target');g.target=target;target?.classList.add('drop-target');}
 document.querySelectorAll('.drop-before,.drop-end').forEach(el=>el.classList.remove('drop-before','drop-end'));
 if(g.separator&&target){
  const row=target.querySelector('.shelf-row'),items=Array.from(row.children).filter(el=>el!==g.source&&(el.hasAttribute('data-profile')||el.hasAttribute('data-separator-item')));
  let index=items.findIndex(el=>{const r=el.getBoundingClientRect();return g.x<r.left+r.width/2;});if(index<0)index=items.length;
  g.position=items.slice(0,index).filter(el=>el.hasAttribute('data-profile')).length;g.beforeId=items[index]?.dataset.separatorItem||null;
  if(items[index])items[index].classList.add('drop-before');else row.classList.add('drop-end');
 }
}
function scrollDuringDrag(){
 const g=cardGesture;if(!g?.active)return;
 const edge=75,height=window.innerHeight;
 const delta=g.y<edge?-Math.ceil((edge-g.y)/6):g.y>height-edge?Math.ceil((g.y-height+edge)/6):0;
 if(delta)window.scrollBy(0,Math.max(-16,Math.min(16,delta)));
 if(g.separator&&g.target){const row=g.target.querySelector('.shelf-row'),r=row.getBoundingClientRect(),left=Math.max(0,r.left),right=Math.min(window.innerWidth,r.right);if(g.x<left+50)row.scrollLeft-=10;else if(g.x>right-50)row.scrollLeft+=10;}
 updateDropTarget();dragFrame=requestAnimationFrame(scrollDuringDrag);
}
function startCardGesture(target,x,y,kind,pointerId){
 cancelCardGesture();held=false;if(target.closest('[data-remove-separator]'))return;const source=target.closest('[data-profile],[data-separator-item]');if(!source){setActiveSeparator(null);return;}const separator=source.hasAttribute('data-separator-item');if(!separator)setActiveSeparator(null);
 const g=cardGesture={source,id:separator?source.dataset.separatorItem:source.dataset.profile,separator,from:source.closest('.shelf').dataset.shelf,x,y,startX:x,startY:y,kind,pointerId,active:false};
 g.timer=setTimeout(()=>{
  if(cardGesture!==g)return;held=true;g.active=true;if(g.separator)setActiveSeparator({shelfId:g.from,id:g.id});
  const r=source.getBoundingClientRect();g.offsetX=g.x-r.left;g.offsetY=g.y-r.top;
  g.ghost=source.cloneNode(true);g.ghost.removeAttribute('data-profile');g.ghost.removeAttribute('data-separator-item');g.ghost.removeAttribute('aria-label');g.ghost.setAttribute('aria-hidden','true');g.ghost.classList.add('drag-ghost');g.ghost.style.width=r.width+'px';
  document.body.append(g.ghost);source.classList.add('drag-source');document.body.classList.add('dragging-card');
  notify(g.separator?'Arrastra el separador para cambiarlo de sitio.':'Arrastra la ficha a otra estantería.');updateDropTarget();dragFrame=requestAnimationFrame(scrollDuringDrag);
 },500);
}
function moveCardGesture(x,y){
 const g=cardGesture;if(!g)return;g.x=x;g.y=y;
 if(!g.active){if(Math.hypot(x-g.startX,y-g.startY)>8){held=true;cancelCardGesture();}return;}
 if(g.separator&&!g.moved&&Math.hypot(x-g.startX,y-g.startY)>10){
  g.moved=true;setActiveSeparator(null);g.ghost.classList.remove('is-editing');const remove=g.ghost.querySelector('.separator-remove');if(remove)remove.hidden=true;
 }
 updateDropTarget();
}
function finishCardGesture(cancelled=false){
 const g=cardGesture;if(!g)return;
 const active=g.active,target=g.target,id=g.id,moved=g.separator?Boolean(g.moved):Math.hypot(g.x-g.startX,g.y-g.startY)>10;
 cancelCardGesture();if(!active||cancelled)return;
 if(!moved){if(!g.separator)setTimeout(()=>organize(id),0);return;}
 if(g.separator){if(target&&C.moveSeparator(state,g.from,id,target.dataset.shelf,g.position,g.beforeId)&&persist()){render();notify('Separador colocado.');}return;}
 if(!target)return;
 const p=state.profiles.find(p=>p.id===id),to=target.dataset.shelf||null;
 if(!p||p.shelfId===to)return;p.shelfId=to;
 if(persist()){render();notify('Ficha movida a '+(state.shelves.find(s=>s.id===to)?.name||'Nuevas')+'.');}
}
$('collection').addEventListener('touchstart',e=>{if(e.touches.length!==1){cancelCardGesture();return;}const t=e.touches[0];startCardGesture(e.target,t.clientX,t.clientY,'touch');},{passive:true});
document.addEventListener('touchmove',e=>{if(cardGesture?.kind!=='touch')return;if(e.touches.length!==1){cancelCardGesture();return;}const t=e.touches[0];moveCardGesture(t.clientX,t.clientY);if(cardGesture?.active)e.preventDefault();},{passive:false});
document.addEventListener('touchend',e=>{if(cardGesture?.kind!=='touch')return;if(cardGesture.active)e.preventDefault();finishCardGesture();},{passive:false});
document.addEventListener('touchcancel',()=>{if(cardGesture?.kind==='touch')finishCardGesture(true);});
$('collection').addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button!==0)return;startCardGesture(e.target,e.clientX,e.clientY,'pointer',e.pointerId);});
document.addEventListener('pointermove',e=>{if(cardGesture?.kind==='pointer'&&cardGesture.pointerId===e.pointerId){moveCardGesture(e.clientX,e.clientY);if(cardGesture?.active)e.preventDefault();}});
document.addEventListener('pointerup',e=>{if(cardGesture?.kind==='pointer'&&cardGesture.pointerId===e.pointerId)finishCardGesture();});
document.addEventListener('pointercancel',()=>{if(cardGesture?.kind==='pointer')finishCardGesture(true);});
$('collection').addEventListener('dragstart',e=>e.preventDefault());
window.addEventListener('blur',()=>finishCardGesture(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden)finishCardGesture(true);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cardGesture){e.preventDefault();finishCardGesture(true);}});
$('collection').addEventListener('scroll',e=>{if(e.target.classList.contains('shelf-row'))rowPositions.set(e.target.closest('.shelf').dataset.shelf,e.target.scrollLeft);scheduleVisible();},true);
$('collection').addEventListener('contextmenu',e=>{const b=e.target.closest('[data-profile],[data-separator-item]');if(b){e.preventDefault();if(cardGesture?.kind==='touch'||e.sourceCapabilities?.firesTouchEvents)return;cancelCardGesture();held=true;if(b.dataset.separatorItem)setActiveSeparator({shelfId:b.closest('.shelf').dataset.shelf,id:b.dataset.separatorItem});else organize(b.dataset.profile);}});
window.addEventListener('scroll',scheduleVisible,{passive:true});
$('collection').addEventListener('click',e=>{const remove=e.target.closest('[data-remove-separator]');if(remove){const shelf=state.shelves.find(s=>s.id===remove.closest('.shelf').dataset.shelf);if(shelf){shelf.separators=shelf.separators.filter(s=>s.id!==remove.dataset.removeSeparator);selectedSeparator=null;if(persist())render();}return;}const edit=e.target.closest('[data-edit-shelf]');if(edit)return editShelf(edit.dataset.editShelf);const b=e.target.closest('[data-profile]');if(!b||held)return;const p=state.profiles.find(p=>p.id===b.dataset.profile);if(native)native.openProfile(p.slug);else window.PocketWeb.openProfile(p.slug);});
$('panel-content').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='theme-toggle'){toggleThemes(b.getAttribute('aria-expanded')!=='true');return;}if(b.dataset.theme){$('shelf-style').value=b.dataset.theme;$('theme-label').textContent=styleNames[b.dataset.theme];document.querySelectorAll('[data-theme]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));toggleThemes(false);$('theme-toggle').focus();return;}if(b.dataset.preset)return createShelf(b.dataset.preset,b.dataset.preset);if(b.id==='create-shelf')return createShelf($('shelf-name').value);if(b.hasAttribute('data-clear-separators')){if(shelfDraft){shelfDraft.separators=[];$('separator-count').textContent='0';$('separator-feedback').textContent='Sin separadores.';}return;}if(b.dataset.addSeparator){if(shelfDraft){const position=state.profiles.filter(p=>p.shelfId===shelfDraft.id).length;C.addSeparator(shelfDraft,b.dataset.addSeparator,crypto.randomUUID(),position);$('separator-count').textContent=String(shelfDraft.separators.length);$('separator-feedback').textContent=shelfDraft.separators.length+' separadores.';}return;}if(b.id==='save-style'){state.style=$('shelf-style').value;if(persist()){render();closePanel();}return;}if(b.id==='collect-url')return requestProfile($('profile-url').value);if(b.dataset.saveShelf)return saveShelf(b.dataset.saveShelf);if(b.dataset.shelfUp||b.dataset.shelfDown){const id=b.dataset.shelfUp||b.dataset.shelfDown,i=state.shelves.findIndex(s=>s.id===id),j=i+(b.dataset.shelfUp?-1:1);if(j>=0&&j<state.shelves.length)[state.shelves[i],state.shelves[j]]=[state.shelves[j],state.shelves[i]];persist();render();return closePanel();}if(b.dataset.deleteShelf){const id=b.dataset.deleteShelf;state.shelves=state.shelves.filter(s=>s.id!==id);state.profiles.forEach(p=>{if(p.shelfId===id)p.shelfId=null;});persist();render();return closePanel();}if(b.dataset.move){const p=state.profiles.find(p=>p.id===b.dataset.move);p.shelfId=b.dataset.to||null;persist();render();return closePanel();}if(b.dataset.remove){state.profiles=state.profiles.filter(p=>p.id!==b.dataset.remove);persist();render();return closePanel();}});
$('panel').addEventListener('close',()=>{shelfDraft=null;});
$('panel').addEventListener('keydown',e=>{if(!$('theme-toggle'))return;if(e.key==='Escape'&&!$('theme-options').hidden){e.preventDefault();e.stopPropagation();toggleThemes(false);$('theme-toggle').focus();}else if(e.target.id==='theme-toggle'&&e.key==='ArrowDown'){e.preventDefault();toggleThemes(true);$('theme-options').querySelector('button').focus();}});
$('collection').addEventListener('error',e=>{if(e.target.tagName==='IMG'){if(e.target.classList.contains('profile-snapshot')){const p=state.profiles.find(p=>p.id===e.target.closest('[data-profile]')?.dataset.profile);if(p){p.snapshot='';persist();render();queueSnapshot(p);}}else if(!e.target.src.endsWith('/icon.png'))e.target.src='icon.png';}},true);
window.addEventListener('storage',e=>{if(e.key!==key||document.getElementById('panel').open)return;try{state=e.newValue?C.normalize(JSON.parse(e.newValue)):C.blank();savedState=JSON.stringify(state);render();}catch{notify('No se pudo actualizar la colección de la otra pestaña.');}});
render();scheduleVisible();if(!native){const m=location.pathname.match(/^\/pocketlink\/add\/([a-z0-9-]{3,64})\/?$/),slug=m?.[1]||new URLSearchParams(location.search).get('add');if(/^[a-z0-9-]{3,64}$/.test(slug||'')){const clean=new URL(location.href);clean.searchParams.delete('add');history.replaceState(history.state,'',clean.pathname+clean.search+clean.hash);requestProfile(C.origin+'/p/'+slug);}}

