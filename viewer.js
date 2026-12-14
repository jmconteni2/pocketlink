'use strict';
(()=>{
 const query=new URLSearchParams(location.search),slug=query.get('slug')||'',profilePath='/p/'+slug;const cover=query.has('cover');if(cover)document.documentElement.classList.add('pocket-cover-mode');
 const original='https://booktrigger-links.jmconteni2.workers.dev';
 document.addEventListener('click',e=>{
  const a=e.target.closest('a');if(!a||cover)return;
  let u;try{u=new URL(a.href,location.href);}catch{return;}
  if(a.dataset.pocketPlatform==='iphone'){a.target='_blank';a.rel='noopener noreferrer';return;}
  if(u.origin===location.origin&&u.searchParams.has('add')){const id=u.searchParams.get('add');if(/^[a-z0-9-]{3,64}$/.test(id)){e.preventDefault();e.stopImmediatePropagation();parent.postMessage({type:'pocket-collect',url:original+'/p/'+id},location.origin);return;}}
  const add=u.pathname.match(/^\/pocketlink\/add\/([a-z0-9-]{3,64})\/?$/);
  if((u.origin===location.origin||u.origin===original)&&add){e.preventDefault();e.stopImmediatePropagation();parent.postMessage({type:'pocket-collect',url:original+'/p/'+add[1]},location.origin);return;}
  const profile=(u.origin===location.origin||u.origin===original)?u.pathname.match(/^\/p\/([a-z0-9-]{3,64})\/?$/):u.hostname==='booklinks.pages.dev'?u.pathname.match(/^\/([a-z0-9-]{3,64})\/?$/):null;
  if(profile){e.preventDefault();e.stopImmediatePropagation();location.href='profile.html?slug='+profile[1];return;}
  if(u.origin===location.origin){if(u.pathname==='/')a.href='https://booklinks.pages.dev/';else if(!u.hash||u.pathname!==location.pathname)a.href=original+u.pathname+u.search+u.hash;}
  if(!['http:','https:','mailto:','tel:'].includes(new URL(a.href).protocol)){e.preventDefault();return;}
  if(a.href!==location.href&&!a.getAttribute('href').startsWith('#')){a.target='_blank';a.rel='noopener noreferrer';}
 },true);
 // The web cannot reserve a real gift in a test clone. Open the public original for that action.
 document.addEventListener('click',e=>{if(e.target.closest('[data-gift-link]')){e.preventDefault();e.stopImmediatePropagation();window.open(original+profilePath,'_blank','noopener');}},true);
 document.addEventListener('DOMContentLoaded',()=>{const ready=()=>{if(document.querySelector('.profile-page'))parent.postMessage({type:cover?'pocket-cover-ready':'pocket-profile-ready',slug:slug},location.origin);};ready();new MutationObserver(ready).observe(document.body,{childList:true,subtree:true});});
 if(cover){
  const still=()=>{document.querySelectorAll('video').forEach(v=>{v.pause();v.muted=true;v.autoplay=false;v.removeAttribute('autoplay');v.preload='metadata';if(v.poster){const img=document.createElement('img');img.src=v.poster;img.className=v.className;img.style.cssText=v.style.cssText;v.replaceWith(img);}});document.querySelectorAll('iframe').forEach(f=>{const m=f.src.match(/youtube(?:-nocookie)?\.com\/embed\/([a-zA-Z0-9_-]{11})/);if(m){const img=document.createElement('img');img.src='https://i.ytimg.com/vi/'+m[1]+'/hqdefault.jpg';img.className=f.className;img.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover';f.replaceWith(img);}});};
  document.addEventListener('DOMContentLoaded',()=>{still();new MutationObserver(still).observe(document.body,{childList:true,subtree:true});});
 }
})();
