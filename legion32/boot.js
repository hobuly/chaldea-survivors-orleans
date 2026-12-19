// The menu runs without an atlas. Each renderer binds to the same decoded images.
(()=>{
'use strict';
const {assets,world,fx}=window.fastManifest;
const local=location.protocol==='file:',cacheName='orleans32-verified-v1';
let cache=null;
try{if(!local&&window.caches)cache=caches.open(cacheName).catch(()=>null)}catch{}
const inflight=new Map(),loaded=new Set(),dest=new Map(),progress=new Map();
const slow=!!navigator.connection?.saveData;
const panel=document.getElementById('prepare'),bar=panel.querySelector('progress');
let fxTask,session=0;
const $=id=>document.getElementById(id);
function bind(obj,ids){
 for(const id of ids){
  if(!assets[id])throw Error('缺少资源索引 '+id);
  if(!dest.has(id))dest.set(id,[]);
  dest.get(id).push(obj)
 }
 return Promise.resolve()
}
async function verify(bytes,f){
 if(bytes.byteLength!==f.size)throw Error('未下载完整');
 if(window.crypto?.subtle){
  const bytesHash=await crypto.subtle.digest('SHA-256',bytes);
  const hex=Array.from(new Uint8Array(bytesHash),v=>v.toString(16).padStart(2,'0')).join('');
  if(hex!==f.hash)throw Error('资源校验失败')
 }
}
async function network(id,f,retry){
 const ctrl=new AbortController();let timer;
 const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>ctrl.abort(),12500)};
 try{
  arm();
  const res=await fetch(f.src,{signal:ctrl.signal,cache:retry?'reload':'default'});
  if(!res.ok)throw Error('网络错误 '+res.status);
  if(!res.body?.getReader)return await res.arrayBuffer();
  const reader=res.body.getReader(),bytes=new Uint8Array(f.size);let n=0;
  for(;;){
   const {value,done}=await reader.read();if(done)break;
   arm();bytes.set(value,n);n+=value.byteLength;progress.set(id,n)
  }
  if(n!==f.size)throw Error('资源不完整');
  return bytes.buffer
 }finally{clearTimeout(timer)}
}
async function decode(src){
 const image=new Image();image.decoding='async';
 await new Promise((ok,no)=>{image.onload=ok;image.onerror=()=>no(Error('图片解码失败'));image.src=src});
 if(image.decode)await image.decode().catch(()=>{if(!image.naturalWidth)throw Error('图片解码失败')});
 return image
}
async function load(id,retry){
 const f=assets[id],url=f.src;
 if(local||url.startsWith('data:'))return decode(url);
 const store=await cache;
 const cached=!retry&&store&&await store.match(url).catch(()=>null);
 let buf;
 if(cached){
  try{buf=await cached.arrayBuffer();await verify(buf,f)}
  catch{buf=null;store.delete(url).catch(()=>{})}
 }
 if(!buf){buf=await network(id,f,retry);await verify(buf,f)}
 const blob=new Blob([buf],{type:url.endsWith('.png')?'image/png':'image/webp'});
 const src=URL.createObjectURL(blob);
 try{
  const img=await decode(src);
  if(!cached&&store)store.put(url,new Response(blob)).catch(()=>{});
  return img
 }finally{URL.revokeObjectURL(src)}
}
function request(id){
 if(loaded.has(id))return Promise.resolve();
 if(inflight.has(id))return inflight.get(id);
 const task=(async()=>{
  let image;
  try{image=await load(id,false)}
  catch{progress.set(id,0);image=await load(id,true)}
  for(const obj of dest.get(id)||[])obj[id]=image;
  progress.set(id,assets[id].size);loaded.add(id)
 })().finally(()=>inflight.delete(id));
 inflight.set(id,task);
 return task
}
function effects(){
 if(fxTask)return fxTask;
 fxTask=new Promise((ok,no)=>{
  const script=document.createElement('script');
  script.src=fx.src;if(!local)script.integrity=fx.sri;
  script.onerror=()=>{fxTask=null;script.remove();no(Error('战斗程序未能下载'))};
  script.onload=()=>{if(!window.AllFX){script.onerror();return}loaded.add('fx');ok()};
  document.head.appendChild(script)
 });
 return fxTask
}
function warm(ids){for(const id of ids)request(id).catch(()=>{})}
function prefetch(){effects().catch(()=>{});warm(world)}
function hide(){
 session++;panel.hidden=true;$('sheet').inert=false
}
function gate(ids,play,scene=true){
 const needed=[...new Set([...ids,...(scene?world:[])])];
 if((!scene||loaded.has('fx'))&&needed.every(id=>loaded.has(id)))return play();
 const key=++session;
 const target=scene?[...needed,'fx']:needed;
 const total=target.reduce((n,id)=>n+(id==='fx'?fx.size:assets[id].size),0);
 const refresh=()=>{
  let bytes=0;
  for(const id of target)bytes+=loaded.has(id)?(id==='fx'?fx.size:assets[id].size):progress.get(id)||0;
  bar.value=Math.min(99,Math.floor(100*bytes/total));
  $('loadTotal').textContent=(bytes/1e6).toFixed(1)+' / '+(total/1e6).toFixed(1)+' MB';
  $('loadPct').textContent=bar.value+'%'
 };
 $('loadTitle').textContent=scene?'正在准备战场':'正在准备同伴';
 $('again').hidden=true;$('cancelLoad').onclick=hide;
 panel.hidden=false;$('sheet').inert=true;refresh();
 const timer=setInterval(()=>{if(key===session)refresh();else clearInterval(timer)},100);
 const pending=needed.map(request);
 if(scene)pending.push(effects());
 return Promise.all(pending).then(()=>{
  if(key!==session)return;
  hide();return play()
 },()=>{
  if(key!==session)return;
  clearInterval(timer);refresh();$('loadTitle').textContent='加载中断，已保留下载进度';
  $('again').hidden=false;$('again').onclick=()=>gate(ids,play,scene)
 }).finally(()=>clearInterval(timer))
}
function fatal(err){
 console.error(err);
 $('sheet').hidden=false;$('sheet').innerHTML='<div class="panel">启动失败，请重新加载。<button onclick="location.reload()">重新加载</button></div>'
}
window.asset27=p=>assets['face_'+p.split('/').pop().split('.')[0]]?.src||p;
window.OrleansBoot={bind,gate,warm,prefetch,has:id=>loaded.has(id),fatal,slow};
})();
