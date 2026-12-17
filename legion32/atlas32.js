// Scaled cartography for the field trip and the chapter map. No hidden game state.
(function(g){
'use strict';
const C=Country32,B=C.bounds,{min,max,round,floor,ceil}=Math;
const ratio=.15;
let K,image,owner;
const hex=x=>parseInt('ff'+x.slice(4)+x.slice(2,4)+x.slice(0,2),16)>>>0;
const tones=s=>s.split(' ').map(hex);
const shades=tones('204638 2d6042 3a7246 568642 729b49 8eae54 a4be60 c0ce76');
const field=[
 tones('9b6328 b57f30 cf9630 eab447 ffce60 f3d273'),
 tones('737633 908738 a3a046 b5b048 c9c75b d1cf75'),
 tones('8b6031 a57c3d b58b4d c69e59 d1b26b d8ba7a')
];
function cartography(s,land){
 const w=s.world;
 if(owner===w&&image)return image;
 owner=w;image=K.surface(1800,1200);
 const ctx=image.getContext('2d'),im=ctx.createImageData(1800,1200),arr=new Uint32Array(im.data.buffer);
 let seed=w.seed;
 const hash=Wild30.hash;
 function noise(step){
  const n=Math.ceil(1800/step)+2,a=new Float32Array(n*(Math.ceil(1200/step)+2));
  for(let i=0;i<a.length;i++)a[i]=hash(i,step,seed)*2-1;
  return (x,y)=>{
   const u=x/step,v=y/step,i=floor(u),j=floor(v),k=i+j*n,b=v-j,d=u-i;
   return (a[k]*(1-d)+a[k+1]*d)*(1-b)+(a[k+n]*(1-d)+a[k+n+1]*d)*b
  }
 }
 const [grain,brush,hill,cloud]=[3,11,45,125].map(noise);
 for(let j=0,t=0;j<1200;j++){
  const y=B.y+j/ratio;let focus;
  for(let i=0;i<1800;i++,t++){
   const x=B.x+i/ratio,u=grain(i,j),n=.58*u+.65*brush(i,j)+hill(i,j)*1.16+cloud(i,j)*1.17+.47*hash(i,j,seed);
   if(i%120===0)focus=C.planAt(x,y);
   const k=focus?.farms.length?C.cropAt(x,y,focus.farms):0;
   if(k)arr[t]=field[floor((k-1)/3)][max(0,min(5,floor(n+1.65+((k-1)%3)*.56)))];
   else arr[t]=shades[max(0,min(7,floor(3.7+n)))];
  }
 }
 ctx.putImageData(im,0,0);
 ctx.save();ctx.scale(ratio,ratio);ctx.translate(-B.x,-B.y);
 for(const l of C.lakes){
  ctx.beginPath();
  for(let i=0;i<l.rows.length;i+=3)ctx.lineTo(l.rows[i][0],l.top+2*i);
  for(let i=l.rows.length-1;i>=0;i-=3)ctx.lineTo(l.rows[i][1],l.top+2*i);
  ctx.closePath();ctx.strokeStyle='#4e563edd';ctx.lineWidth=26;ctx.stroke();
  const grad=ctx.createLinearGradient(l.left,l.top,l.right,l.bottom);
  grad.addColorStop(0,'#568d8c');grad.addColorStop(.51,'#275671');grad.addColorStop(1,'#347c86');
  ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle='#92b398';ctx.lineWidth=12;ctx.stroke();
  ctx.save();ctx.clip();ctx.fillStyle='#96d3d982';
  for(let j=0;j<220;j++)ctx.fillRect(l.left+(l.right-l.left)*hash(j,18,seed),l.top+(l.bottom-l.top)*hash(j,7,seed),10+hash(j,10,seed)*49,5);
  ctx.restore()
 }
 const q=ctx.createRadialGradient(-3700,1780,220,-3700,1780,1070);
 q.addColorStop(0,'#443b33b0');q.addColorStop(.42,'#493e3a9b');q.addColorStop(1,'#6e584000');
 ctx.fillStyle=q;ctx.fillRect(-4800,690,2210,2200);ctx.lineJoin=ctx.lineCap='round';
 for(const h of [1,0])for(const a of C.paths){
  ctx.lineWidth=a.width*2+(h?26:-6);
  ctx.strokeStyle=h?'#61482d62':a.width<35?'#b69e71':'#d2b479';
  ctx.beginPath();for(const [x,y] of a.pts)ctx.lineTo(x,y);ctx.stroke()
 }
 const bridge=C.lakes[0];ctx.drawImage(K.A.bridge,465,205,606,250,bridge.x-bridge.span/2,bridge.y-78,bridge.span,158);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(land,0,0,2400,1600);
 ctx.restore();
 const objects=w.objects.filter(o=>!o.out&&!o.fixture),homes=w.buildings.slice(),mills=Art30.landmarks.filter(o=>o.kind==='mill'),decor=[];
 for(const p of C.plans.values()){
  const tile=C.tile(w,p.i,p.j);
  for(const o of tile.objects)if(!o.fixture&&!w.felled?.[o.uid])objects.push(o);
  homes.push(...tile.homes);mills.push(...tile.mills);decor.push(...tile.props)
 }
 K.scratch(image,()=>{
  ctx.scale(ratio,ratio);ctx.translate(-B.x,-B.y);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  const queue=[];
  for(const o of objects)if(!o.broken)queue.push([o.y,0,o]);
  for(const h of homes)queue.push([h.y,1,h]);
  for(const r of mills)queue.push([r.y,2,r]);
  for(const p of decor)if(p.i!==14)queue.push([p.y,3,p]);
  queue.push([822,3,{x:1120,y:824,i:5}],[837,3,{x:981,y:837,i:11}]);
  queue.sort((a,b)=>a[0]-b[0]);
  for(const [,kind,o] of queue){
   const {x,y}=o;
   if(kind===3){K.moduleAt(o.i,x,y);continue}
   if(kind===2){K.landmark(o,s,()=>1);continue}
   const r=kind?163:o.type==='tree'?132:o.type==='tower'?98:32;
   ctx.fillStyle='#1326306d';ctx.beginPath();ctx.ellipse(x+21,y+3,r,r*.29,.11,0,Math.PI*2);ctx.fill();
   if(kind){K.moduleAt(o.style,x,y);continue}
   if(o.type==='tree')K.moduleAt(o.variant||3,x,y);
   else if(o.type==='tower')K.moduleAt(2,x,y);
   else if(o.type==='cart')K.moduleAt(7,x,y);
   else if(o.axis==='v')K.moduleAt(9,x,y+12,61,93);
   else K.moduleAt(o.type==='crack'?10:9,x,y+4,63,84)
  }
 });
 return image
}
function fit(cv,top=0,bottom=0){
 const z=min(cv.width/B.w,(cv.height-top-bottom)/B.h);
 return {x:(cv.width-B.w*z)*.5,y:top+(cv.height-top-bottom-B.h*z)*.5,z}
}
function render(c,s,opt,land){
 const cv=c.canvas,{width:W,height:H}=cv;
 const top=opt.clean?0:opt.top??H*.098,bottom=opt.clean?0:opt.bottom??H*.143;
 const v=fit(cv,top,bottom),x=v.x,y=v.y,w=B.w*v.z,h=B.h*v.z;
 c.save();c.setTransform(1,0,0,1,0,0);c.fillStyle='#071427';c.fillRect(0,0,W,H);
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(cartography(s,land),x,y,w,h);
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 c.translate(x,y);c.scale(v.z,v.z);c.translate(-B.x,-B.y);
 const view={x:B.x,y:B.y,w:B.w,h:B.h,air:K.air,river:new Path2D(),level:.65};
 if(opt.sunlight!==false&&g.OrleansSun)OrleansSun.ground(c,s,view);
 c.fillStyle='rgba(15,31,69,'+(.48*K.night+.1*K.air.rain)+')';c.fillRect(B.x,B.y,B.w,B.h);
 if(K.dusk){c.fillStyle='rgba(240,123,51,'+(.2*K.dusk)+')';c.fillRect(B.x,B.y,B.w,B.h)}
 c.restore();
 if(opt.oldFrame){
  c.setLineDash([8,5]);c.strokeStyle='#fff8ce';c.lineWidth=max(2,H/500);
  c.strokeRect(x-B.x*v.z,y-B.y*v.z,2400*v.z,1600*v.z);c.setLineDash([])
 }
 if(!opt.clean&&!opt.hideLabels||opt.labels){
  const scale=opt.labels?max(.8,H/920):max(.76,min(1.15,w/730));
  c.font='bold '+round(15*scale)+'px "Microsoft YaHei", sans-serif';c.textAlign='center';c.textBaseline='middle';
  for(const a of C.points){
   const xx=round(x+(a.x-B.x)*v.z),yy=round(y+(a.y-B.y)*v.z),half=ceil(c.measureText(a.name).width*.5)+9*scale;
   const offset=scale*18;
   c.fillStyle='#162033';c.beginPath();c.arc(xx,yy,5*scale,0,Math.PI*2);c.fill();
   c.fillStyle=a.id==='camp'?'#ffe17c':'#fff2c7';c.beginPath();c.arc(xx,yy,3*scale,0,Math.PI*2);c.fill();
   c.fillStyle='#09192aeb';c.beginPath();c.roundRect(xx-half,yy+offset-scale*11,2*half,scale*23,4*scale);c.fill();
   c.fillStyle=a.id==='camp'?'#ffe17c':'#fff6db';c.fillText(a.name,xx,yy+offset+scale)
  }
 }
 if(opt.you){
  const m=s.party[0],dx=(m.x-B.x)*v.z,dy=(m.y-B.y)*v.z;
  const a=x+max(0,min(w,dx)),b=y+max(0,min(h,dy));
  c.strokeStyle='#071427';c.lineWidth=5;c.beginPath();c.arc(a,b,8,0,2*Math.PI);c.stroke();
  c.strokeStyle='#67ffff';c.lineWidth=2.8;c.stroke()
 }
 c.restore();return v
}
function locator(c,w,m){
 const {width:W,height:H}=c.canvas;
 c.fillStyle='#0d2132';c.fillRect(0,0,W,H);
 const k=W/B.w;
 c.save();c.scale(k,k);c.translate(-B.x,-B.y);
 c.fillStyle='#385745';c.fillRect(B.x,B.y,B.w,B.h);
 for(const l of C.lakes){
  c.beginPath();for(let j=0;j<l.rows.length;j+=8)c.lineTo(l.rows[j][0],l.top+2*j);
  for(let j=l.rows.length-1;j>=0;j-=8)c.lineTo(l.rows[j][1],l.top+2*j);
  c.fillStyle='#387da3';c.fill()
 }
 for(const r of C.paths)if(r.width>39){
  c.beginPath();for(const [x,y] of r.pts)c.lineTo(x,y);
  c.lineWidth=64;c.strokeStyle='#aba56f';c.stroke()
 }
 c.fillStyle='#ccaa4c';for(const p of C.farms)c.fillRect(p.cx-p.rx*.75,p.cy-p.ry*.7,p.rx*1.5,p.ry*1.4);
 c.fillStyle='#0f3e34ac';for(let i=900;i<5600;i+=145)for(let j=1600;j<6400;j+=150)if(C.canopy(i,j)>.46)c.fillRect(i,j,125,150);
 c.fillStyle='#818382';c.fillRect(0,0,2400,1600);
 for(const a of C.points){c.fillStyle=a.id==='fort'?'#f19773':a.id==='camp'?'#ffe274':'#fff5d7';c.fillRect(a.x-122,a.y-122,244,244)}
 c.restore();
 const x=max(4,min(W-4,(m.x-B.x)*k)),y=max(4,min(H-4,(m.y-B.y)*k));
 c.fillStyle='#75fffa';c.strokeStyle='#082443';c.lineWidth=2;c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill();c.stroke();
 c.strokeStyle='white';c.lineWidth=1.4;c.beginPath();c.arc(x,y,7.5,0,Math.PI*2);c.stroke()
}
function nearby(c,m){
 // Paused map uses a 1:4 transform relative to the chapter. The old-town
 // river, rescue signals, moving units and active objectives are drawn by app.js.
 c.save();c.scale(.25,.25);c.fillStyle='#193d37';c.fillRect(B.x,B.y,B.w,B.h);
 for(const p of C.plans.values()){
  if(Math.abs(p.x+400-m.x)>1660||Math.abs(p.y+400-m.y)>1260)continue;
  if(p.farms.length){
   c.fillStyle='#6b6136';
   for(let j=0;j<800;j+=20)for(let i=0;i<800;i+=20){
    const x=p.x+i,y=p.y+j;if(C.cropAt(x,y,p.farms))c.fillRect(x,y,20,20)
   }
  }
 }
 c.fillStyle='#236088';
 for(const l of C.lakes)if(m.x>l.left-1250&&m.x<l.right+1250){
  for(let y=l.top;y<l.bottom;y+=4){
   const v=C.lakeRow(l,y);c.fillRect(v[0],y,v[1]-v[0],4)
  }
 }
 c.lineJoin=c.lineCap='round';
 for(const r of C.paths){
  c.strokeStyle=r.width<35?'#77785e':'#a18c69';c.lineWidth=r.width<35?10:22;
  c.beginPath();for(const a of r.pts)c.lineTo(a[0],a[1]);c.stroke()
 }
 const l=C.lakes[0];c.fillStyle='#ccae77';c.fillRect(l.x-l.span/2,l.y-66,l.span,132);
 c.restore();
 for(const a of C.points){
  if(a.id==='camp'||a.id==='gate'||Math.abs(a.x-m.x)>1340||Math.abs(a.y-m.y)>920)continue;
  const x=a.x/4,y=a.y/4-15;c.strokeStyle='#0a2336';c.lineWidth=4;c.strokeText(a.name,x,y);c.fillStyle='#e3f4e7';c.fillText(a.name,x,y)
 }
}
g.Atlas32={init:kit=>K=kit,render,fit,locator,nearby};
})(window);
