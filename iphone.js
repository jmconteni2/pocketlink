'use strict';
(()=>{
 let scrollY=0,observer;const frame=()=>document.getElementById('profile-frame');
 function syncViewport(){document.documentElement.style.setProperty('--visible-height',(window.visualViewport?.height||window.innerHeight)+'px');document.querySelectorAll('[data-live-cover]').forEach(resizeCover);}
 function resizeCover(el){el.style.setProperty('--cover-scale',String(el.clientWidth/393));}
 function closeViewer(){const viewer=document.getElementById('profile-viewer');if(viewer.hidden)return;viewer.hidden=true;frame().src='about:blank';document.body.classList.remove('viewer-open');window.scrollTo(0,scrollY);document.querySelector('[data-profile="'+viewer.dataset.slug+'"]')?.focus({preventScroll:true});window.Pocketlink?.refreshSaved();}
 function openProfile(slug,history=true){if(!/^[a-z0-9-]{3,64}$/.test(slug))return;const viewer=document.getElementById('profile-viewer');if(viewer.hidden)scrollY=window.scrollY;viewer.dataset.slug=slug;viewer.hidden=false;document.body.classList.add('viewer-open');document.getElementById('viewer-original').href=window.PocketCore.origin+'/p/'+slug;frame().src='profile.html?slug='+slug;if(history)window.history.pushState({pocketProfile:slug},'', '#profile/'+slug);document.getElementById('viewer-back').focus();}
 function observeCovers(){if(!observer)observer=new IntersectionObserver(entries=>{for(const item of entries){const el=item.target;if(item.isIntersecting&&!el.querySelector('iframe')){resizeCover(el);const f=document.createElement('iframe');f.src='profile.html?slug='+el.dataset.liveCover+'&cover=1';f.style.opacity='0';f.title='Vista de la ficha';f.tabIndex=-1;f.setAttribute('aria-hidden','true');f.setAttribute('sandbox','allow-scripts allow-same-origin');el.append(f);}else if(!item.isIntersecting)el.querySelector('iframe')?.remove();}},{rootMargin:'0px',threshold:.05});observer.disconnect();document.querySelectorAll('[data-live-cover]').forEach(el=>observer.observe(el));}
 window.PocketWeb={openProfile,observeCovers};
 window.addEventListener('DOMContentLoaded',()=>{
  document.getElementById('viewer-back').onclick=()=>{if(history.state?.pocketProfile)history.back();else closeViewer();};
  document.querySelector('.footer-legal').target='_blank';document.querySelector('.footer-legal').rel='noopener noreferrer';
  window.addEventListener('popstate',e=>{if(e.state?.pocketProfile)openProfile(e.state.pocketProfile,false);else closeViewer();});
  if(/^#profile\/[a-z0-9-]{3,64}$/.test(location.hash))openProfile(location.hash.slice(9),false);
  document.getElementById('panel').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='profile-url'){e.preventDefault();document.getElementById('collect-url').click();}});
  syncViewport();
  if(navigator.storage?.persist)navigator.storage.persist().catch(()=>{});
 });
 window.addEventListener('resize',syncViewport);window.visualViewport?.addEventListener('resize',syncViewport);
 window.addEventListener('message',event=>{if(event.origin!==location.origin)return;if(event.data?.type==='pocket-cover-ready'){for(const f of document.querySelectorAll('[data-live-cover] iframe'))if(f.contentWindow===event.source)f.style.opacity='1';return;}if(event.source!==frame().contentWindow)return;if(event.data?.type==='pocket-collect'){closeViewer();history.replaceState({},'',location.pathname);window.Pocketlink.receiveLink(event.data.url);}if(event.data?.type==='pocket-profile-ready'&&/^[a-z0-9-]{3,64}$/.test(event.data.slug||'')){document.getElementById('viewer-original').href=window.PocketCore.origin+'/p/'+event.data.slug;document.getElementById('profile-viewer').dataset.slug=event.data.slug;}});
})();
