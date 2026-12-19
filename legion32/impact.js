// Presentation only: the record of a strike outlives the enemy, never a save.
(function(g){
'use strict';
const scenes=new WeakMap(),limit=56,span=.245;
const ease=t=>1-(1-t)*(1-t);
const family={artoria:'edge',alter:'edge',jeanne:'edge',jalter:'spike',medusa:'chain',kiyohime:'fire',marie:'glass',elizabeth:'glass',castoria:'glass'};
function record(s,e,m,meta,raw,x,y){
 if(!family[m?.defId]||!meta.reason||meta.ground||meta.periodic||raw<1||e.retired)return;
 const p=s.party[0],d=(x-p.x)**2+(y-p.y)**2;
 if(d>960*960)return;
 let a=scenes.get(s);
 if(!a){a={pool:[],cursor:0,at:-1,lastSound:-1,shake:-2,dir:0,force:0,seen:-1};scenes.set(s,a)}
 const t=s.time;
 const heavy=raw>=m.atk*1.55||raw>=38,smash=raw>=m.atk*3.6;
 const power=smash?3:heavy||e.boss||e.elite?2:1;
 const score=(m===p?3:0)+power*2+(e.hp<=0?1:0)+(e.boss?3:0)-d/190000;
 if(t!==a.at){a.at=t;a.count=0;a.best=-99}
 // Never let a distant wall of weak targets evict the closest few in one burst.
 if(++a.count>20&&(score<a.best-.3||a.count>34&&score<=a.best))return;
 const slot=a.cursor++%limit;
 const r=a.pool[slot]||(a.pool[slot]={});
 const ang=Math.atan2(y-m.y,x-m.x),dx=Math.cos(ang),dy=Math.sin(ang);
 r.x=x;r.y=y;r.dx=dx;r.dy=dy;r.t=t;r.id=m.defId;r.by=m.uid;r.target=e;r.dead=e.hp<=0;
 r.kind=meta.kind;r.power=power;r.score=score;r.seed=e.uid*31+s.frame;r.lead=m===p;
 r.h=(e.height||0)+(e.type==='fafnir'?106:e.boss?61:e.type==='wolf'?26:e.elite?47:33);
 r.voice=e.stoneUntil>t||meta.kind==='gaze'?'stone':family[m.defId];
 if(score>a.best)a.best=score;
}
const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
function prepare(s,low,cx,cy,w,h){
 const a=scenes.get(s);if(!a)return null;
 const now=s.time;
 const active=[],pose=new Map(),corpse=[],seen=new Set();
 let best=null,count=0;
 for(let r of a.pool){
  const age=now-r.t;
  if(age<0||age>span||r.x<cx-32||r.x>cx+w+32||r.y-r.h<cy-24||r.y-r.h>cy+h+24)continue;
  if(r.t>a.seen&&age<=.115&&r.score>0){count++;if(!best||r.score>best.score)best=r}
  active.push(r)
 }
 active.sort((l,r)=>r.t-l.t||r.score-l.score);
 let n=0;
 for(let r of active){
  if(seen.has(r.target))continue;
  seen.add(r.target);
  if(now-r.t<.155){
   if(r.dead&&!r.target.boss){if(corpse.length<(low?5:9))corpse.push(r)}
   else if(!r.dead)pose.set(r.target,r)
  }
  if(n>=(low?5:8))continue;
  let close=false;
  for(let i=0;i<n;i++){
   const prev=active[i];
   if((r.x-prev.x)**2+(r.y-r.h-prev.y+prev.h)**2 < (r.power===3?65:49)**2){close=true;break}
  }
  if(!close)active[n++]=r
 }
 active.length=n;
 if(best){
  const force=best.power===3?3:best.power===2||count>=4?2:1;
  if(now-a.lastSound>.088||force===3&&now-a.lastSound>.055){
   a.lastSound=now;a.sound={voice:best.voice,force,seed:best.seed,lead:best.lead,time:now,kill:best.dead,group:count>1}
  }
  if(best.lead&&now-a.shake>(force===3?.14:.31)){
   a.shake=now;a.dx=best.dx;a.dy=best.dy;a.force=force
  }
 }
 a.seen=now;
 const motion=!reduced?.matches;
 const f=(now-a.shake)/.125;
 const kick=motion&&f>=0&&f<1?(f<.46?1-f/.37:-.245*(1-f)/.54)*[0,1.5,3.2,5.5][a.force]:0;
 const lean=motion&&f>=0&&f<1.25?(f<.25?.45+2.2*f:(1.25-f)**2):0;
 return {active,pose,corpse,motion,lean:lean*(a.dx||0)*(a.force===3?-.085:.065),
   x:Math.round(kick*(a.dx||0)),y:Math.round(kick*(a.dy||0))}
}
// Deform around the planted foot. Large physical knockbacks already move the collider.
function react(c,r,t,motion){
 if(!motion)return;
 const e=r.target,age=t-r.t,u=Math.min(1,age/.15);
 const loaded=u<.2?.52+.48*ease(u/.2):u<.38?1:(1-u)**2/.3844;
 const scale=(e.boss?.28:e.elite?.7:1)*loaded;
 const fly=r.dead?ease(u):0;
 const d=(r.dead?0:e.knockAt===r.t?2:4+r.power*2)*scale+fly*(16+5*r.power);
 const x=r.dead?r.x:e.x,y=r.dead?r.y:e.y;
 c.translate(Math.round(x+r.dx*d),Math.round(y+r.dy*d-loaded*2-10*Math.sin(fly*3.14)));
 c.rotate(r.dx*(.105*scale+.27*fly));
 c.scale(1+.065*scale,1-.093*scale-.22*fly);c.translate(-e.x,-e.y)
}
function draw(c,frame,t,low,palettes){
 if(!frame)return;
 c.save();
 const px=(x,y,w,col)=>{c.fillStyle=col;c.fillRect(2*Math.round(x/2),2*Math.round(y/2),w,w)};
 // Short, hard-edged pixel wedges with a dark keyline, a colored rim and a hot core.
 function shard(x,y,dx,dy,len,width,color,offset=0){
  c.fillStyle=color;c.beginPath();
  const q=(u,v,move)=>{const X=2*Math.round((x+dx*u-dy*v)/2),Y=2*Math.round((y+dy*u+dx*v)/2);
   if(move)c.moveTo(X,Y);else c.lineTo(X,Y)};
  q(-len*.24,offset,true);q(len*.14,width+offset);q(len,offset);q(len*.18,-width+offset);c.closePath();c.fill()
 }
 for(let i=frame.active.length-1;i>=0;i--){
  const r=frame.active[i],age=t-r.t,u=age/span,hero=palettes[r.id];
  const [rim,hot,core]=r.voice==='stone'?['#605584','#beafff','#e9feff']:hero;
  const x=r.x,y=r.y-r.h,dx=r.dx,dy=r.dy,scale=(r.power===3?1.26:r.power===2?1.10:1)*(i<2?1:.67);
  const ink='#301d39',seed=r.seed;
  c.globalAlpha=Math.min(1,(1-u)*1.8);
  const side=(seed&1)?1:-1;
  if(age<.13&&(i<4||frame.active.length<6)){
   const size=scale*(1-.83*(age/.13)**1.7);
   const slash=r.voice==='edge'||r.voice==='spike';
   const ax=dx*.48-dy*.88*side,ay=dy*.48+dx*.88*side;
   for(let j=0;j<(low||i>2?4:6);j++){
    const k=j%2?-1:1,a=j<2?ax:j<4?dx:-ay,b=j<2?ay:j<4?dy:ax;
    const l=size*(j<2?(slash?33:21):j<4?(slash?16:27):13)*(j%2?.77:1);
    shard(x,y,k*a,k*b,l+3,5*size+1,ink);
    shard(x,y,k*a,k*b,l,4.3*size,hot);
    shard(x,y,k*a,k*b,l*.78,2.7*size,core)
   }
   const radius=Math.max(2,2*Math.round(3.3*size));
   c.fillStyle='#fffdec';
   for(let y0=-radius+2;y0<radius;y0+=2){
    const half=radius-Math.abs(y0);
    c.fillRect(2*Math.round((x-half)/2),2*Math.round((y+y0)/2),2*half,2)
   }
  }
  for(let j=0;j<(low?4:i<2?10:6);j++){
   const v=(seed*17+j*73)%101/101;
   const angle=(j%3===0?-1:1)*(.33+1.18*v)+(j%4===0?Math.PI:0);
   const vx=dx*Math.cos(angle)-dy*Math.sin(angle),vy=dx*Math.sin(angle)+dy*Math.cos(angle);
   const dist=scale*(9+(24+v*32)*ease(u));
   const X=x+dist*vx,Y=y+dist*vy-8*Math.sin(Math.PI*u)+13*u*u;
   const len=(1-u)*(r.dead?13:9)*(1.1-v*.4)*scale;
   if(len>3&&j<5){
    shard(X,Y,vx,vy,len,3.2,ink);
    shard(X,Y,vx,vy,len*.94,2,j%2?rim:hot);
    px(X,Y,2,core)
   }else {px(X-1,Y-1,4,ink);px(X-1,Y-2,3,j%2?hot:core)}
  }
 }
 c.restore()
}
function take(s){
 const a=scenes.get(s);if(!a)return;
 const v=a.sound;a.sound=null;return v&&s.time-v.time<.12?v:null
}
g.Impact32={record,prepare,react,draw,take}
})(window);
