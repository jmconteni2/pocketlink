'use strict';
(function(root){
 const origin='https://booktrigger-links.jmconteni2.workers.dev';
 function publicPath(path,method){return ['GET','HEAD'].includes(method)&&(/^\/public\/[a-z0-9-]{3,64}\.json$/.test(path)||/^\/covers\/[a-z0-9-]{3,64}\/[a-zA-Z0-9._-]+\.webp$/.test(path)||path==='/api/gifts/status')||method==='POST'&&path==='/api/click';}
 function assets(value){if(typeof value==='string')return /^\/(?:covers|assets)\//.test(value)?origin+value:value;if(Array.isArray(value))return value.map(assets);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,v])=>[key,assets(v)]));return value;}
 function pathFrom(query){const slug=query.get('slug')||'';return /^[a-z0-9-]{3,64}$/.test(slug)?'/p/'+slug:'/p/invalid-profile-link';}
 const api={origin,publicPath,assets,pathFrom};
 if(typeof module==='object'&&module.exports){module.exports=api;return;}
 root.PocketNetwork=api;root.pocketProfilePath=()=>pathFrom(new URLSearchParams(location.search));
 const original=root.fetch.bind(root);
 root.fetch=async function(input,options={}){
  const source=typeof input==='string'||input instanceof URL?String(input):input.url;
  const url=new URL(source,location.href),method=String(options.method||(typeof input==='object'?input.method:'')||'GET').toUpperCase();
  const isAPI=/^\/(?:public|covers|api)\//.test(url.pathname);
  if((url.origin===location.origin||url.origin===origin)&&isAPI){
   if(!publicPath(url.pathname,method))throw new TypeError('Esta acción no está disponible en Pocketlink.');
   const headers=new Headers(options.headers||(typeof input==='object'?input.headers:undefined));if(method==='GET'||method==='HEAD')headers.delete('Content-Type');
   const response=await original(origin+url.pathname+url.search,{...options,method,headers,credentials:'omit',cache:'no-store'});
   if(response.ok&&method!=='HEAD'&&url.pathname.startsWith('/public/')){const data=assets(await response.json()),nextHeaders=new Headers(response.headers);nextHeaders.delete('Content-Length');nextHeaders.delete('Content-Encoding');return new Response(JSON.stringify(data),{status:response.status,statusText:response.statusText,headers:nextHeaders});}
   return response;
  }
  return original(input,options);
 };
})(typeof window==='object'?window:globalThis);
