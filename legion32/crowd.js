// Spatial index is runtime-only. Rebuild from the saved circles, never save buckets.
(function(g){
'use strict';
g.Crowd31=function(s){
 const live=e=>e.hp>0&&!e.retired, grid=new Map(), scenery=new Map(), cells=new WeakMap();
 const key=(x,y)=>Math.floor(x/64)*1000000+Math.floor(y/64);
 let terrain,objects,stamp=-1;
 function add(map,k,e){let a=map.get(k);if(!a)map.set(k,a=[]);a.push(e)}
 function cache(){
  if(terrain===s.world.objects&&objects===terrain.length)return;
  terrain=s.world.objects;objects=terrain.length;scenery.clear();
  for(const o of terrain){
   const r=o.r+64;
   for(let i=Math.floor((o.x-r)/64);i<=Math.floor((o.x+r)/64);i++)
    for(let j=Math.floor((o.y-r)/64);j<=Math.floor((o.y+r)/64);j++)add(scenery,i*1000000+j,o)
  }
 }
 const none=[];
 function around(x,y){return scenery.get(key(x,y))||none}
 function put(e){
  const k=key(e.x,e.y),old=cells.get(e);
  if(old===k)return;
  if(old!==undefined){const bucket=grid.get(old);if(bucket){const i=bucket.indexOf(e);if(i>=0)bucket.splice(i,1);if(!bucket.length)grid.delete(old)}}
  cells.set(e,k);add(grid,k,e)
 }
 function start(){
  cache();
  if(stamp===s.frame)return;
  stamp=s.frame;
  for(const [k,a] of grid){
   for(let i=a.length-1;i>=0;i--)if(!live(a[i])){cells.delete(a[i]);a.splice(i,1)}
   if(!a.length)grid.delete(k)
  }
  for(const e of s.enemies)if(live(e)&&!cells.has(e))place(e,e.x,e.y)
 }
 function foe(e,x,y,sweep=false){
  const vx=x-e.x,vy=y-e.y,len=vx*vx+vy*vy;
  const ix=Math.floor(x/64),iy=Math.floor(y/64),b=e.r>16?2:1;
  for(let i=ix-b;i<=ix+b;i++)for(let j=iy-b;j<=iy+b;j++){
   const a=grid.get(i*1000000+j);if(!a)continue;
   for(let n=0;n<a.length;n++){
    const o=a[n];if(o===e||!live(o)||(e.height>4)!==(o.height>4))continue;
    const dx=x-o.x,dy=y-o.y,r=e.r+o.r;
    const sq=dx*dx+dy*dy;
    if(sq<r*r-1e-6)return o;
    // Catch grazes with both endpoints outside the circle.
    if(sweep&&sq<r*r+len){
     const back=dx*vx+dy*vy;
     if(back>0&&back<len&&sq-back*back/len<r*r-1e-6)return o
    }
   }
  }
 }
 function wall(e,x,y){
  if(e.height>4||e.boss&&e.type!=='fafnir')return false;
  for(const o of around(x,y)){
   if(o.broken)continue;
   const d=(x-o.x)**2+(y-o.y)**2;
   if(d<(o.r+e.r)**2-1e-6)return true
  }
  return false
 }
 // Test the exact circle before spawning. Searching for the nearest free spot
 // after a failed edge placement can push a new enemy into the camera.
 function free(x,y,r,height){
  const probe={x,y,r,height};
  return !wall(probe,x,y)&&!foe(probe,x,y)
 }
 function place(e,x,y){
  cache();
  for(let j=0;;j++){
   const n=j===0?1:Math.ceil(j*6.29);
   for(let i=0;i<n;i++){
    const a=i*6.2831853/n+e.uid*2.399963;
    const u=x+Math.cos(a)*j*11,v=y+Math.sin(a)*j*11;
    if(wall(e,u,v)||foe(e,u,v))continue;
    e.x=u;e.y=v;put(e);return
   }
  }
 }
 function altitude(e,h){
  const change=(e.height>4)!==(h>4);
  e.height=h;
  if(change)place(e,e.x,e.y)
 }
 function move(e,x,y,fast){
  const dx=x-e.x,dy=y-e.y,dist=Math.sqrt(dx*dx+dy*dy);
  if(!dist)return true;
  // Short substeps for pulls, knockback and dash. The starting circle remains reserved until commit.
  const steps=Math.ceil(dist/7);
  for(let j=0;j<steps;j++){
   const u=e.x+dx/steps,v=e.y+dy/steps;
   let other=foe(e,u,v,true);
   if(!other&&!wall(e,u,v)){e.x=u;e.y=v;put(e);continue}
   if(!fast&&dist<8){
    const sign=e.uid%2?1:-1;
    for(const k of [1,-1,2,-2]){
     const a=sign*k*.76,tx=e.x+dx*Math.cos(a)-dy*Math.sin(a),ty=e.y+dx*Math.sin(a)+dy*Math.cos(a);
     if(!foe(e,tx,ty,true)&&!wall(e,tx,ty)){e.x=tx;e.y=ty;put(e);return false}
    }
   }
   return true
  }
  return false
 }
 return {start,place,move,altitude,around,cache,free,has:e=>cells.has(e)}
}
})(window);
