'use strict';
(function(root){
 function isStandalone(nav,media){return nav.standalone===true||media('(display-mode: standalone)').matches;}
 function isIPhone(nav){return /iPhone|iPod/.test(nav.userAgent||'');}
 function incomingSlug(path){return path.match(/^\/pocketlink\/add\/([a-z0-9-]{3,64})\/?$/)?.[1]||null;}
 const api={isStandalone,isIPhone,incomingSlug};
 if(typeof module==='object'&&module.exports){module.exports=api;return;}
 root.PocketPWA=api;
 const media=root.matchMedia.bind(root),standalone=()=>isStandalone(navigator,media);
 function updateMode(){document.documentElement.dataset.displayMode=standalone()?'standalone':'browser';}
 function addInstallAction(){
  const panel=document.getElementById('panel-content');if(!panel?.querySelector('.theme-picker')||standalone()||!isIPhone(navigator)||panel.querySelector('[data-install-iphone]'))return;
  const button=document.createElement('button');button.type='button';button.className='choice';button.dataset.installIphone='';button.textContent='Instalar en iPhone';button.addEventListener('click',()=>{location.href='install.html';});panel.append(button);
 }
 function updateTheme(){const colors={original:'#f4f6fa',writer:'#261c16',fantasy:'#101c14',horror:'#19191b',thriller:'#161b23',youth:'#efe0d5',historical:'#342a20',periodromance:'#f0e2cd',scifi:'#081623',terror:'#181315'};const color=colors[document.body.dataset.style]||colors.original;document.querySelector('meta[name="theme-color"]')?.setAttribute('content',color);}
 document.addEventListener('DOMContentLoaded',()=>{
  updateMode();updateTheme();
  const panel=document.getElementById('panel-content');if(panel)new MutationObserver(addInstallAction).observe(panel,{childList:true});
  new MutationObserver(updateTheme).observe(document.body,{attributes:true,attributeFilter:['data-style']});
  const mode=media('(display-mode: standalone)');mode.addEventListener?.('change',()=>{updateMode();addInstallAction();});
  root.addEventListener('pageshow',updateMode);
  const text=document.getElementById('installation-status');if(text&&standalone())text.textContent='Pocketlink ya está abierta como aplicación desde la pantalla de inicio.';
 });
})(typeof window==='object'?window:globalThis);
