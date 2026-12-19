(function(g){
'use strict';
const S=800,{sin,cos,abs,hypot,floor}=Math;
function hash(x,y,seed){
 let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(seed,1597334677);
 n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296
}
function core(i,j){return i>=0&&i<3&&j>=0&&j<2}
function lane(n,k){return 400+64*sin(n*.005+k)+37*sin(n*.0103-k)}
function sector(i,j,w){
 let key=i+','+j,seed=w.seed,n=0,rnd=()=>hash(i*157+ ++n,j*131+17,seed);
 let x=i*S,y=j*S,id=hash(i,j,seed),type=id<.27?0:id<.57?1:id<.85?2:3;
 let objects=[],props=[],lamp=null,house=null;
 let U=v=>-1000000000000-(i*10000+j)*1000-v;
 const cross=[x+lane(y+400,2+i),y+lane(x+400,7+j)];
 const post={x:cross[0]+85,y:cross[1]-83,key};
 if(w.country&&g.Country32?.inside(i,j)){
  const p=Country32.tile(w,i,j);
  return {key,x,y,i,j,type,post,country:true,props:p.props,objects:Country32.scenery(w,i,j)}
 }
 if((i+j)%2===0)lamp={x:post.x,y:post.y-90};
 if(type===3){
  house={x:x+(rnd()<.5?170:632),y:y+257,style:rnd()<.5?0:1};
  for(const dx of [-76,0,76])objects.push({x:house.x+dx,y:house.y-25,r:43,type:'house',fixture:true,uid:U(dx),out:true});
 }
 const count=[9,2,3,3][type];
 for(let k=0;k<count*8&&objects.length<count+(house?3:0);k++){
  let a=90+rnd()*620,b=80+rnd()*640,xx=x+a,yy=y+b;
  if(abs(a-lane(yy,2+i))<106||abs(b-lane(xx,7+j))<105||objects.some(o=>hypot(o.x-xx,o.y-yy)<(o.fixture?211:139)))continue;
  if(type===1&&a<340&&b>445)continue;
  let uid=U(k+101);
  objects.push({x:xx,y:yy,uid,type:'tree',r:27,broken:!!w.felled?.[uid],variant:rnd()<.26?4:3,out:true,fallAt:0,fallUntil:0})
 }
 for(let k=0;k<5;k++){
  let a=x+65+rnd()*674,b=y+80+rnd()*630;
  if(hypot(a-post.x,b-post.y)<130||objects.some(o=>hypot(o.x-a,o.y-b)<120)||abs(a-x-lane(b,2+i))<74||abs(b-y-lane(a,7+j))<74)continue;
  props.push({x:a,y:b,i:k===0&&type===1?12:14})
 }
 return {key,x,y,i,j,type,objects,props,house,post,lamp}
}
function update(s){
 const w=s.world,m=s.party[0],i=floor(m.x/S),j=floor(m.y/S),key=i+','+j;
 if(key===w.block)return;
 w.block=key;w.felled??={};
 for(let o of w.objects)if(o.out&&o.broken)w.felled[o.uid]=true;
 const prev=w.cells||[];w.cells=[];w.objects=w.objects.filter(o=>!o.out);
 for(let b=j-2;b<=j+2;b++)for(let a=i-2;a<=i+2;a++){
  if(core(a,b))continue;
  const tile=prev.find(u=>u.i===a&&u.j===b)||sector(a,b,w);
  if(tile.objects)delete tile.objects;
  w.cells.push(tile)
 }
 // Recreate unloaded obstacle lists deterministically, retaining live objects by ID.
}
function stream(s){
 const w=s.world,old=w.objects,block=w.block;update(s);if(block===w.block)return;
 const keep=new Map(old.filter(o=>o.out).map(o=>[o.uid,o]));
 w.objects=w.objects.filter(o=>!o.out);
 for(const t of w.cells)for(const o of sector(t.i,t.j,w).objects)w.objects.push(keep.get(o.uid)||o)
}
function name(w,m){
 const here=w.cells?.find(z=>z.key===w.block);
 if(here?.country&&m)return Country32.feature(m.x,m.y);
 return here?['橡树林','长麦垄','行军草甸','驿道村舍'][here.type]:'奥尔良'
}
// Camera and off-screen arrivals must agree, including portrait and ultra-wide views.
function zoom(w,h){return Math.max(w/1640,h/930,Math.min(w/1095,h/624))}
function horde(c){
 const s=c.s,m=s.party[0],t=s.time,w=s.world;
 const a=s.flow??={};
 if(s.frame%12)return;
 for(const e of s.enemies)if((e.boss||e.wing||e.elite&&!e.squad)&&!e.actions.length&&!(e.absorbUntil>t)&&!(e.stoneUntil>t)&&hypot(e.x-m.x,e.y-m.y)>1200){
  const u=Math.atan2(e.y-m.y,e.x-m.x)+Math.PI*.63;
  c.crowd.place(e,m.x+830*cos(u),m.y+830*sin(u));e.next=t+1.1;e.footX=e.x;e.footY=e.y
 }
 // Compact remote XP into an existing gem. Never turn despawned monsters into rewards.
 if(s.drops.length>85){
  let packed=0;
  s.drops=s.drops.filter(o=>{if(!o.magnet&&hypot(o.x-m.x,o.y-m.y)>920){packed+=o.xp;return false}return true});
  a.banked=(a.banked||0)+packed
 }
 if(a.banked&&s.drops.length){const z=s.drops.find(d=>!d.magnet&&hypot(d.x-m.x,d.y-m.y)<410);if(z){z.xp+=a.banked;a.banked=0}}
}
g.Wild30={stream,hash,lane,name,horde,core,zoom};
})(window);


/* Orléans • fixed combat clock and serializable chapter director */
(function(g){
'use strict';
const TAU=Math.PI*2, TICK=1/60, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),
 names={artoria:'阿尔托莉雅',alter:'黑呆',jalter:'黑贞',castoria:'术呆',medusa:'美杜莎',jeanne:'贞德',kiyohime:'清姬',elizabeth:'伊丽莎白',marie:'玛丽'},
 speeds={artoria:312,alter:304,jalter:310,castoria:296,medusa:376,jeanne:304,kiyohime:288,elizabeth:320,marie:396},
 growth=[12,38,60,90,116,144,176,210,255,288,330,360],
 expNeeds=[35,75,75,82,105,95,120,143,100,58,65,48],
 stages=[90,210,288],supplies=[144,216,288,360],chapters=['fafnir','gillesCaster','rulerAlter'],
 gearTable=[
 ['bag','旧旅行袋','拾取范围扩大 55%，救援仍需亲自靠近。'],
 ['wrap','井边的绷带','首次跌破半血恢复 18% 生命，每场章节首领战刷新。'],
 ['path','雨后的马道','移速提高 12%，浅水不再减速。'],
 ['choir','唱诗班席位','每次取得补给，全员获得 20 NP。'],
 ['letter','来不及寄出的信','首次致命直伤保留 1 点生命，无敌 1 秒。每局一次。'],
 ['pass','断桥通行证','穿过缺口或两名大敌之间，震开附近轻敌。冷却 8 秒。'],
 ['echo','两次钟声之间','每第三次普攻产生一次回响。'],
 ['delay','暂停的死亡','定身中的普通敌人倒下时，延迟一秒释放溢出伤害。'],
 ['hearth','久未熄灭的炉火','己方地面效果延长 40%，危险地表也会延长。'],
 ['vane','逆向的风标','每 6 秒吸回附近经验，也拉近轻敌。'],
 ['vacant','最后一排空位','章节首领入场时，每个拒招留下的空位换来临时保护。'],
 ['candle','守夜人的蜡烛','连续 5 秒未掉血，下一次贴身威胁时震开轻敌。']
].map(([id,title,desc])=>({id,title,desc}));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clone=x=>JSON.parse(JSON.stringify(x));
function create(opts={}){
 const H=g.O27Heroes,W=g.O27World,E=g.O27Enemies,events=g.O27Waves;
 const seed=(Number(opts.seed)>>>0)||1217;
 const s=opts.snapshot?clone(typeof opts.snapshot==='string'?JSON.parse(opts.snapshot):opts.snapshot):{
  version:32,seed,rng:seed,scenario:opts.scenario||'free',difficulty:opts.difficulty||'story',time:0,frame:0,partial:0,
  phase:'running',party:[],enemies:[],fx:[],choices:[],prompt:'',log:[],damageLog:[],seals:3,pendingSeals:[],gear:[],
  kills:0,records:[],stats:{spawned:0,cancelled:0,retired:0,damage:0,damageTaken:0,blocked:0,xp:0,refused:0,upgrades:0},world:{},drops:[],xp:0,
  seq:0,window:-1,waveName:'',node:0,commands:[],rewards:[],issued:{},boss:{current:'',uid:0,spawned:{},defeated:{}},
  asc:0,level:1,nextGrowth:0,history:[],timer:{},input:[],rewardId:0,gearState:{},signal:'',signalUntil:0,
  cap:opts.mobile?192:210,viewW:opts.viewW||1280,viewH:opts.viewH||720,seen:{}
 };
 function uid(){return ++s.seq}
 function rand(){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
 function shuffled(arr){const x=arr.slice();for(let i=x.length-1;i>0;i--){let j=Math.floor(rand()*(i+1));[x[i],x[j]]=[x[j],x[i]]}return x}
 const important=new Set(['wave','offer','choose','pick','result','seal','bossIn','bossOut','bossAbsorb','bossEmpowered','gear','record','ascend']);
 function log(kind,obj={}){
  s.log.push({time:s.time,kind,...obj});
  if(s.log.length>6000)s.log=s.log.filter((e,i)=>i>=s.log.length-5000||important.has(e.kind))
 }
 // Keep replay inputs exact to one simulation tick and the stick's 0.001 precision.
 // The runtime retains full debug objects; a local save only needs the recent
 // event tail and past decisions. No action is replayed during deserialization.
 function save(){
  const trace=[];
  for(const item of s.input)trace.push(Math.round(item.time*60),Math.round(item.x*1000),Math.round(item.y*1000));
  const history=s.log.filter((e,i)=>i>=s.log.length-1600||important.has(e.kind));
  return clone({...s,input:[],trace,log:history})
 }
 if(s.trace){
  for(let i=0;i<s.trace.length;i+=3)s.input.push({time:s.trace[i]/60,x:s.trace[i+1]/1000,y:s.trace[i+2]/1000});
  delete s.trace
 }
 s.seen??={};
 function notify(msg){s.signal=msg;s.signalUntil=s.time+2}
 function record(msg){if(msg&&!s.records.includes(msg)){s.records.push(msg);log('record',{msg});notify(msg)}}
 function fx(kind,obj={}){
  obj.kind=kind;obj.actionId??=uid();obj.start??=s.time;obj.hit??=obj.start;obj.end??=obj.start+.35;
  s.fx.push(obj);return obj
 }
 function gear(id){return s.gear.some(o=>o.id===id)}
 function move(m,dx,dy){
  const collision=W.move(c,m,dx,dy);m.x=clamp(m.x,-1e7,1e7);m.y=clamp(m.y,-1e7,1e7);return !!collision
 }
 function spawn(type,x,y){
  const e=E.make(c,type,clamp(x,-1e7,1e7),clamp(y,-1e7,1e7));
  e.uid??=uid();e.type=type;e.spawnedAt=s.time;e.bornAt??=s.time;
  if(!e.boss&&!e.elite&&s.difficulty!=='story'){
   e.maxHp=e.hp=Math.round(e.hp*(s.difficulty==='hell'?1.3:1.15)*10)/10
  }
  c.crowd.place(e,e.x,e.y);s.enemies.push(e);s.stats.spawned++;
  log('spawn',{type,uid:e.uid,x:e.x,y:e.y,window:s.window});return e
 }
 function heal(amount){
  const m=s.party[0];if(!m||m.hp<=0||!(amount>0))return 0;
  const v=Math.min(amount,m.maxHp-m.hp);m.hp+=v;
  if(v>0)fx('heal',{owner:m.uid,x:m.x,y:m.y,radius:46,amount:v});
  return v
 }
 function hit(e,dmg,source,meta={}){
  if(!e||e.hp<=0||e.retired||!(dmg>0)||!Number.isFinite(dmg))return 0;
  if(meta.actionId!=null&&!meta.periodic&&!meta.ground){
   const key=meta.actionId+'@'+e.uid;
   if(s.seen[key]>s.time)return 0;
   s.seen[key]=s.time+12
  }
  if(e.holdUntil){e.overkill+=dmg;return 0}
  if(e.boss&&e.vulnerableUntil>s.time&&source?.defId)dmg*=1.35;
  const ix=e.x,iy=e.y;
  const take=Math.min(e.hp,dmg);e.hp-=take;e.hitAt=s.time;e.lastMeta={...meta,by:source?.uid};s.stats.damage+=take;
  if(source?.defId)source.damageDealt=(source.damageDealt||0)+take;
  // A single non-periodic hit over 60% of max health knocks normal/elite monsters back; bosses brace.
  if(!e.boss&&!meta.periodic&&!meta.ground&&dmg>e.maxHp*.6){
   const ox=Number.isFinite(source?.x)?source.x:null,oy=Number.isFinite(source?.y)?source.y:null;
   let dx=ox==null?Math.cos(e.angle||0):e.x-ox,dy=oy==null?Math.sin(e.angle||0):e.y-oy;
   const d=Math.hypot(dx,dy);
   if(d<.001){dx=Math.cos(e.angle||0);dy=Math.sin(e.angle||0)}
   else{dx/=d;dy/=d}
   const force=Math.min(110,26+120*(dmg/e.maxHp-.6));
   c.move(e,dx*force,dy*force);e.kick=Math.max(e.kick||0,s.time+.32);e.knockAt=s.time;
   log('knockback',{uid:e.uid,by:source?.uid,amount:take,force:Math.round(force)})
  }
  if(meta.fire&&!meta.ground)W.ignite(c,e.x,e.y,meta.radius||24,meta.origin||'hero');
  if(e.hp<=0&&gear('delay')&&!e.boss&&!e.elite&&(e.stoneUntil>s.time||e.stunUntil>s.time)){
   e.holdUntil=s.time+1;e.stunUntil=e.holdUntil;e.overkill=dmg-take;e.hp=.001;
  }
  g.Impact32?.record(s,e,source,meta,dmg,ix,iy);
  log('hit',{by:source?.uid,target:e.uid,amount:take,actionId:meta.actionId,skill:meta.kind,x:e.x,y:e.y});return take
 }
 function damage(amount,source,meta={}){
  const m=s.party[0],t=s.time;
  if(!(amount>0)||!Number.isFinite(amount)||!m||m.hp<=0||m.invUntil>t)return 0;
  if(!meta.touch&&(meta.ground?m.groundUntil>t:m.contactUntil>t))return 0;
  if(source&&!meta.touch&&source.traits)source.noTouch=t+.45;
  if(!meta.ground){
   amount*=s.difficulty==='hell'?1.2:s.difficulty==='training'?1.1:1;
   if(source?.obsessionUntil>t)amount*=1.15;
  }
  if(H.block(c,source,amount,meta)){m.shieldFlash=t;s.stats.blocked++;log('block',{by:source?.uid,actionId:meta.actionId});return 0}
  if(!meta.touch&&!meta.ground&&m.frailUntil>t){amount+=2;m.frailUntil=0}
  if(meta.ground)m.groundUntil=t+.5;else if(!meta.touch)m.contactUntil=t+.45;
  if(m.shieldUntil&&m.shieldUntil<=t)m.shield=0;
  const absorb=Math.min(m.shield||0,amount);m.shield-=absorb;amount-=absorb;
  if(amount<=0){m.shieldFlash=t;return 0}
  if(!meta.ground&&amount>=m.hp&&gear('letter')&&!s.gearState.letter){
   s.gearState.letter=true;amount=Math.max(0,m.hp-1);m.invUntil=t+1;notify('来不及寄出的信 · 守住最后一点生命')
  }
  const hp=m.hp,take=Math.min(hp,amount);m.hp=Math.max(0,Math.round((m.hp-take)*1e6)/1e6);m.hitAt=t;s.stats.damageTaken+=take;
  if(take>0){
   if(!meta.touch||!(m.bloodAt+.2>t)){
    m.bloodAt=t;m.bloodX=m.x;m.bloodY=m.y;
    m.bloodDir=Math.atan2((source?.y??meta.y??m.y)-m.y,(source?.x??meta.x??m.x)-m.x);
   }
   s.gearState.unhurt=t;
   const event={time:t,source:source?.type||meta.kind||'未知',uid:source?.uid,reason:meta.reason||meta.kind||'来源未记录',amount:take,x:meta.x??source?.x??m.x,y:meta.y??source?.y??m.y,origin:meta.origin,actionId:meta.actionId};
   s.damageLog.push(event);if(s.damageLog.length>3)s.damageLog.shift();log('damage',event);
   g.CS?.Motion23?.signal?.(s,m,m.hp>0?1:3)
  }
  if(hp>=m.maxHp*.5&&m.hp>0&&m.hp<m.maxHp*.5&&gear('wrap')&&!s.gearState.wrap){
   s.gearState.wrap=true;heal(m.maxHp*.18);notify('井边的绷带 · 恢复生命')
  }
  return take
 }
 const c={crowd:g.Crowd31(s),s,uid,rand,fx,log,record,hit,damage,heal,spawn,move,notify};
 function member(defId,x,y){
  const m={uid:uid(),defId,x,y,hp:125,maxHp:125,np:0,angle:0,speed:speeds[defId],atk:18,cards:{},asc:s.asc,final:'',
   moving:false,dir23:0,flip23:false,phase23:0,invUntil:0,shield:0,power:1+.14*s.asc,cdMul:1-.04*s.asc,npMul:1+.05*s.asc,rangeMul:1+.05*s.asc,cardCount:0};
  s.party.push(m);H.init(c,m);m.hp=m.maxHp;m.echoEvery=gear('echo')?3:0;return m
 }
 function pick(m,id,final=false){
  if(final)m.final=id;
  else{m.cards[id]=(m.cards[id]||0)+1;m.cardCount++;m.power+=.065}
  if(id==='universalPower')m.power+=.075;
  else if(id==='universalRange')m.rangeMul+=.09;
  else if(id==='universalSpeed')m.cdMul=Math.max(.5,m.cdMul*.92);
  else H.onPick(c,m,id);
  log('pick',{hero:m.defId,id,final});
  if(m!==s.party[0]&&!m.final&&m.cardCount>=4){
   const q=H.finals[m.defId]?.find(k=>!k.need||m.cards[k.need]);if(q)pick(m,q.id,true)
  }
 }
 function actorMove(dt,input){
  const m=s.party[0],x=input.x||0,y=input.y||0,len=Math.max(1,Math.hypot(x,y));
  for(let i=0;i<s.party.length;i++){
   const a=s.party[i],ox=a.x,oy=a.y;
   if(!i){
    const speed=a.speed*(a.speedMulHero||1)*(gear('path')?1.12:1)*(a.slowUntil>s.time?.75:1);
    if(x||y){a.angle=Math.atan2(y,x);move(a,speed*x/len*dt,speed*y/len*dt)}
   }else{
    // Continuous arrival: move by real displacement only. No 18px dead zone,
    // so a follower never freezes while the leader keeps moving (V26 chattering).
    // Min(d, cap*dt) lands exactly on the slot without overshoot; slower
    // followers chase at cap continuously instead of stop/start pulses.
    const base=-Math.PI*.75+i*TAU/3,tx=m.x+Math.cos(base)*136,ty=m.y+Math.sin(base)*112;
    const dx=tx-a.x,dy=ty-a.y,d=Math.hypot(dx,dy);
    if(d>1e-6){
     const cap=a.speed*(a.speedMulHero||1)*1.12;
     const step=Math.min(cap*dt,d);
     a.x=clamp(a.x+dx/d*step,-1e7,1e7);a.y=clamp(a.y+dy/d*step,-1e7,1e7);a.angle=Math.atan2(dy,dx)
    }
   }
   a.stepX=a.x-ox;a.stepY=a.y-oy;
   const motion=g.CS?.Motion23;
   if(motion)motion.advance(a,ox,oy);
   else{const d=Math.hypot(a.stepX,a.stepY);a.moving=d>.0001;if(a.moving){a.dir23=(8+Math.round(a.angle*4/Math.PI))%8;a.phase23=(a.phase23+d/136.8)%1}}
  }
  if(s.frame%6===0){s.history.push({time:s.time,x:m.x,y:m.y});if(s.history.length>32)s.history.shift()}
 }


 function plan(i){
  const w=events[i];s.window=i;s.waveName=w.name||w.title||w.label||'';s.node=Math.min(5,Math.floor(w.start/72));
  log('wave',{index:i,title:s.waveName});let side=s.difficulty==='training'&&i%2? -1:1;
  const a=s.party[0].angle;
  for(const [type,num] of Object.entries(w.counts)){
   if(chapters.includes(type)||i===25&&type==='wyvernDemon')continue;
   for(let j=0;j<num;j++){
    let off=0,angle=a,r=308+rand()*75,z=(j-(num-1)/2),spread=0;
    if(i===0){r=j===0?64:188+Math.abs(j-3)*39;angle+=j===0?0:(j-3)*.36}
    else if(i===1){spread=z*39+(j>=4?70:-70);r=320}
    else if(i===2){angle=j<6?Math.PI:0;spread=(j%6-2.5)*45;off=j<6?0:1.2;r=320}
    else if(i===3){angle+=type==='wolf'?Math.PI:0;spread=z*48;off=type==='wolf'?2:0}
    else if(i===4){if(type==='wyvernLow'){off=j*1.4;angle+=.8*side*(j?1:-1)}
     else{spread=((j%3)-1)*65;off=Math.floor(j/3)*2.6}}
    else if(i===5){off=type==='banner'?0:type==='skBow'?1.25:.5+Math.floor(j/4)*2.2;spread=type==='skSword'?(j%4-1.5)*56:z*110}
    else if(i===6){if(type!=='crown'){off=type==='wyvernLow'?4+j*1.4:3.5+Math.floor(j/4)*2.5;spread=(j%4-1.5)*62}}
    else{
     const elite=['alpha','bell','shade'].includes(type),windowLength=w.end-w.start;
     let delay=i===8?.8:i===19?5:i===14&&type!=='wyvernFear'?2.2:i===17&&type!=='wyvernDemon'?2:0;
     const usable=windowLength-delay-(i===24?5:i===18?4:2);
     const batches=Math.max(1,Math.min(Math.round(usable/3),Math.ceil(num/3)));
     const batch=Math.floor(j*batches/num);off=elite?j*3:delay+batch*Math.min(4,usable/batches);
     angle+=side*((i%4===1?1:0)*Math.PI/3+((batch+i)%3-1)*.92);
     if(type==='wolf')angle+=j%2?1.5:-1.5;
     else if(type==='skBow')angle+=Math.PI;
     else if(type.startsWith('wyvern'))angle+=j%2?-.78:.78;
     if(!elite)spread=(j%5-2)*49
    }
    if(s.difficulty==='hell'&&((i===5&&type==='skBow')||(i===11&&type==='skSword'&&j<3)||(i===16&&type==='wolf'&&j<3))){
     angle=a;off=.6;spread=(j%3-1)*54;r=355
    }
    s.commands.push({at:w.start+off,until:w.end,i,type,j,r,angle,spread:side*spread})
   }
  }
 }
 function place(r,angle,spread=0,body=15){
  const m=s.party[0];
  for(let j=0;j<32;j++){
   const a=angle+(j%2?-1:1)*Math.ceil((j%8)/2)*Math.PI/4+Math.floor(j/8)*.197,co=Math.cos(a),si=Math.sin(a),
    x=m.x+co*r-si*spread,y=m.y+si*r+co*spread;
   if(!(s.world.objects||[]).some(o=>!o.broken&&Math.hypot(o.x-x,o.y-y)<(o.r||16)+body))return [x,y]
  }
  return [clamp(m.x+Math.cos(angle)*r,-1e7,1e7),clamp(m.y+Math.sin(angle)*r,-1e7,1e7)]
 }
 function director(){
  const t=s.time,b=s.boss;
  if(s.drill)return;
  if(t>=480)return;
  while(events[s.window+1]&&events[s.window+1].start<=t)plan(s.window+1);
  if(t>=330&&b.defeated.fafnir==null)b.skipShades=true;
  if(!b.current){
   const next=b.defeated.fafnir==null?'fafnir':b.defeated.gillesCaster==null?'gillesCaster':'rulerAlter';
   const due=next==='fafnir'?240:next==='gillesCaster'?Math.max(310,b.defeated.fafnir+2):Math.max(360,b.defeated.gillesCaster+2);
   if(t+1e-8>=due&&b.spawned[next]==null){
    const e=spawn(next,...place(335,s.party[0].angle,0,48));b.current=next;b.uid=e.uid;b.spawned[next]=t;
    s.gearState.wrap=false;
    if(gear('vacant')&&s.stats.refused)s.party[0].invUntil=Math.max(s.party[0].invUntil,t+Math.min(3-s.party.length,s.stats.refused)*3);
    log('bossIn',{type:next});notify(({fafnir:'邪龙 · 法夫纳',gillesCaster:'螺湮城教本 · 吉尔·德·雷',rulerAlter:'终战 · 龙之魔女 黑贞'})[next])
   }
  }
  if(!s.commands.length)return;
  let regular=s.enemies.filter(e=>!e.boss&&!e.elite&&e.hp>0&&!e.retired).length;
  s.commands=s.commands.filter(cmd=>{
   if(t+1e-8<cmd.at)return true;
   const {type,i,until}=cmd,shade=type==='shade';
   const busy=shade&&s.enemies.some(e=>e.type==='shade'&&e.hp>0&&!e.retired);
   const full=regular>=s.cap&&!['shade','banner','bell','crown','alpha'].includes(type);
   if(t>=until||b.defeated.rulerAlter!=null||i>=26&&b.current!=='rulerAlter'||shade&&b.skipShades||full&&t>=cmd.at+2||
      i===26&&type==='wyvernLow'&&s.enemies.filter(e=>e.type==='wyvernDemon'&&e.hp>0).length>=2){
    s.stats.cancelled++;log('cancel',{index:i,type});return false
   }
   if(busy||full)return true;
   const e=spawn(type,...place(cmd.r,cmd.angle,cmd.spread));e.window=i;if(!e.boss&&!e.elite)regular++;return false
  })
 }
 function settle(){
  const t=s.time;
  for(const e of s.enemies){
   if(e.done)continue;
   if(e.holdUntil&&e.holdUntil<=t){
    e.holdUntil=0;e.hp=0;
    fx('echo',{x:e.x,y:e.y,radius:105});
    if(e.overkill>0)for(const n of s.enemies)if(n!==e&&n.hp>0&&dist(e,n)<105)hit(n,e.overkill,null,{kind:'暂停的死亡'})
   }
  }
  // Resolve chain deaths regardless of the order in which targets were spawned.
  let again;
  do{
   again=false;
   for(const e of s.enemies){
   if(e.done)continue;
   if(e.retired){e.done=true;s.stats.retired++;log('retire',{type:e.type,uid:e.uid});continue}
   if(e.hp>0)continue;
   e.done=true;again=true;s.kills++;
   if(chapters.includes(e.type)){
    const b=s.boss;b.current='';b.uid=0;b.defeated[e.type]=t;
    log('bossOut',{type:e.type});
    s.fx=s.fx.filter(o=>!(o.owner===e.uid&&o.danger&&o.hit>t))
   }
   E.onDeath(c,e);W.onDeath(c,e);H.onDeath?.(c,e);
   const xp=e.xp??e.exp??({skSword:3,skBow:3,zombie:5,wolf:4,wyvernLow:4,wyvernFear:8,wyvernDemon:12,shade:20,banner:15,crown:22,alpha:26,bell:42}[e.type]||50);
   if(xp>0)s.drops.push({x:e.x,y:e.y,xp});
   const slayer=s.party.find(a=>a.uid===e.lastMeta?.by);if(slayer)slayer.lastHits=(slayer.lastHits||0)+1;
   log('kill',{type:e.type,x:e.x,y:e.y,uid:e.uid,by:e.lastMeta?.by});
   if(e.type==='alpha')queue('supply','alpha')
   }
  }while(again&&s.enemies.some(e=>!e.done&&(e.hp<=0||e.retired)));
  s.enemies=s.enemies.filter(e=>!e.done);
  if(s.drill&&(s.drill==='stone'?t>=s.drillEnd&&s.party[0].hp>0:s.boss.defeated[s.drill]!=null)){
   s.phase='victory'
  }else if(s.boss.defeated.rulerAlter!=null){
   s.phase='victory';if(s.stats.refused===2&&s.party.length===1)record('独自抵达')
  }else if(s.party[0].hp<=0){s.phase='dead';s.party[0].state='down'}
  else if(t>=(s.drillEnd||480))s.phase='timeout';
  if(s.phase!=='running')log('result',{result:s.phase,kills:s.kills})
 }
 function repel(radius,delta){
  const m=s.party[0];
  fx('repel',{owner:m.uid,x:m.x,y:m.y,radius,shape:'ring'});
  for(const e of s.enemies){
   let d=dist(e,m);if(e.boss||e.elite||e.traits?.heavy||d>radius)continue;
   const a=Math.atan2(e.y-m.y,e.x-m.x);
   move(e,Math.cos(a)*delta,Math.sin(a)*delta)
  }
 }
 function equipment(){
  const m=s.party[0],t=s.time,gs=s.gearState;
  if(gear('vane')&&(gs.vane||0)<=t){
   gs.vane=t+6;
   for(const d of s.drops)if(dist(d,m)<470)d.magnet=true;
   for(const e of s.enemies)if(!e.boss&&!e.elite&&!e.traits?.heavy&&dist(e,m)<380){
    const k=Math.min(.65,75/Math.max(1,dist(e,m)));move(e,(m.x-e.x)*k,(m.y-e.y)*k)
   }
  }
  if(gear('candle')&&t-(gs.unhurt||0)>=5&&s.enemies.some(e=>!e.boss&&!e.elite&&dist(e,m)<63)){
   repel(120,105);gs.unhurt=t
  }
  if(gear('pass')&&(gs.pass||0)<=t&&m.moving){
   const near=s.enemies.filter(e=>(e.boss||e.elite||e.traits?.heavy)&&dist(e,m)<170);
   const between=near.some(a=>near.some(b=>(a.x-m.x)*(b.x-m.x)+(a.y-m.y)*(b.y-m.y)<0));
   const breach=(s.world.objects||[]).some(p=>p.type==='crack'&&p.broken&&p.brokenAt>0&&dist(m,p)<52);
   if(between||breach){repel(145,130);gs.pass=t+8}
  }
  const r=gear('bag')?175:113;
  s.drops=s.drops.filter(d=>{
   const n=dist(d,m);
   if(!d.magnet&&n>r&&!(t>=58&&t<60&&n<420))return true;
   d.magnet=true;
   if(n>18){d.x+=(m.x-d.x)*Math.min(1,14/n);d.y+=(m.y-d.y)*Math.min(1,14/n);return true}
   s.stats.xp+=d.xp;
   if(t>=360){for(const a of s.party)a.np=Math.min(100,a.np+d.xp/6)}
   else{
    s.xp+=d.xp;
    const max=expNeeds[s.nextGrowth]||100;
    if(s.xp>=2*max){s.xp=max;gs.refresh=true}
   }
   return false
  })
 }


 function queue(type,key,extra={}){
  const id=type+'_'+key;
  if(s.issued[id])return;
  s.issued[id]=true;
  s.rewards.push({type,id,time:s.time,...extra})
 }
 function checkRewards(){
  const t=s.time;
  for(const n of [30,130])if(t>=n)queue('recruit',n);
  const i=s.nextGrowth;
  if(i<growth.length&&(t>=growth[i]||i>0&&s.scenario==='free'&&t>=growth[i]-4&&s.xp>=expNeeds[i])){
   queue('card',i,{level:i+1});s.xp=clamp(s.xp-expNeeds[i],0,expNeeds[i+1]||100);s.nextGrowth++
  }
  for(const n of stages)if(t>=n)queue('asc',n);
  if(t>=345)queue('final',345);
  for(const n of supplies)if(t>=n)queue('supply',n);
  if(s.rewards.length){
   const pending=s.rewards[0];
   if(pending.wait==null){
    const dangers=s.fx.filter(o=>o.danger&&o.hit>t);
    pending.wait=Math.max(t,...dangers.map(o=>Math.min(o.hit+.16,o.end)))
   }
   if(t>=pending.wait)openNext()
  }
 }
 function hasNeed(m,k){return !k.need||(Array.isArray(k.need)?k.need:[k.need]).every(q=>m.cards[q])}
 function cardOptions(task){
  const n=s.party.length,chosen=[],ids=new Set(),
    reserve=[{id:'universalPower',title:'强化魔力',desc:'提高自身攻击威力。'},{id:'universalRange',title:'延展术式',desc:'招式范围扩大 9%。'},{id:'universalSpeed',title:'加速吟唱',desc:'缩短攻击间隔。'}];
  for(let i=0;i<3;i++){
   const ix=task.index??(!i?0:i===1&&n>1?1+((s.level-1)%(n-1)):Math.floor(rand()*n));
   const m=s.party[ix];let pool=shuffled(H.pools[m.defId].filter(k=>!ids.has(k.id)&&(m.cards[k.id]||0)<(k.max??3)&&hasNeed(m,k)));
   if(!i&&task.level===1&&s.scenario!=='free'){
    const target=({A:'medusa_2',B:'jeanne_3',C:'medusa_1'})[s.scenario];
    const forced=pool.find(k=>k.id===target);if(forced)pool.unshift(forced)
   }
   const k=pool[0]||reserve.find(k=>!ids.has(k.id));ids.add(k.id);
   const nextFinal=ix>0&&!m.final&&m.cardCount===3&&H.finals[m.defId]?.find(q=>!q.need||q.need===k.id||hasNeed(m,q));
   const level=(m.cards[k.id]||0)+1;
   const desc=k.levels?.[level-1]?'第 '+level+' 级 · '+k.levels[level-1]:k.desc;
   chosen.push({...k,desc:desc+(nextFinal?' · 同时觉醒「'+nextFinal.title+'」':''),hero:m.defId,index:ix,action:'pick'})
  }
  return chosen
 }
 const skip={id:'skip',title:'战地包扎',desc:'放弃这次选择，立即恢复 15% 最大生命。',action:'heal'};
 function openNext(){
  s.phase='running';s.prompt='';s.choices=[];s.task=null;
  while(s.rewards.length){
   const task=s.rewards.shift(),t=task.type,m=s.party[0];
   if(t==='asc'){
    s.asc++;
    for(const a of s.party){a.asc=s.asc;a.power+=.14;a.npMul+=.05;a.cdMul-=.04;a.rangeMul+=.05;fx('ascend',{owner:a.uid,x:a.x,y:a.y,radius:74,end:s.time+.72})}
    notify('灵基再临 · 第 '+s.asc+' 阶');log('ascend',{level:s.asc});continue
   }
   let cards=[],prompt='';
   if(t==='recruit'){
    let ids=shuffled(Object.keys(names).filter(id=>H.pools[id]?.length&&!s.party.some(a=>a.defId===id)));
    if(s.scenario==='C'&&s.party.length===1)ids=['jeanne',...ids.filter(id=>id!=='jeanne')];
    prompt='召唤同伴，或继续独行';
    cards=ids.slice(0,3).map(id=>({id:'join_'+id,action:'join',hero:id,title:names[id],desc:H.pools[id][0].desc}));
    cards.push({id:'refuse',action:'refuse',title:'这次独行',desc:'指定一位在场成员，额外选择一项个人能力。'})
   }else if(t==='recipient'){
    prompt='将额外能力交给谁？';
    cards=s.party.map((a,j)=>({id:'recipient_'+j,index:j,hero:a.defId,title:names[a.defId],desc:'从本人的三项能力中选择一项。',action:'recipient'}))
   }else if(t==='card'){
    prompt=task.index==null?'选择本次成长':'独行奖励 · 选择个人能力';
    cards=cardOptions(task);cards.push(skip);
    if(s.world.reroll)cards.push({id:'reroll',title:'桥头来信',desc:'免费更换一项候选。',action:'reroll'})
   }else if(t==='final'){
    prompt='最终再临 · 选择队长的变化';
    cards=H.finals[m.defId].map(k=>({...k,hero:m.defId,action:'final'}))
   }else if(t==='supply'){
    prompt='行军补给 · 选择一件礼装';
    const restricted=gearTable.filter(k=>!gear(k.id)&&!(k.id==='vacant'&&(s.party.length===3||!s.stats.refused))&&!(k.id==='letter'&&s.gearState.letter)&&!(k.id==='delay'&&!s.party.some(a=>a.defId==='medusa'&&a.cards.medusa_1)));
    const pool=shuffled(restricted);
    const basic=pool.findIndex(k=>['bag','path','wrap','choir','letter','echo','candle'].includes(k.id));
    if(basic>0)pool.unshift(...pool.splice(basic,1));
    cards=pool.slice(0,s.world.extraSupply?4:3).map(o=>({...o,action:'equip'}));
    cards.push(skip);
    if(s.gearState.refresh)cards.push({id:'refresh',action:'refresh',title:'补给换货',desc:'消耗积累的经验，重新挑选。'})
   }else if(t==='replace'){
    prompt='装备「'+task.item.title+'」 · 换下哪一件？';
    cards=s.gear.map((k,index)=>({...k,index,action:'replace'}));
    cards.push({id:'cancel',title:'返回补给',desc:'保留原有礼装，重新查看选项。',action:'cancel'})
   }
   if(!cards.length)continue;
   s.prompt=prompt;s.choices=cards;s.task=task;s.phase='choice';s.rewardId++;log('offer',{id:task.id,choices:cards.map(k=>k.id)});break
  }
 }
 function equip(item,index){
  const {id,title,desc}=item;s.gear[index]={id,title,desc};
  for(const m of s.party)m.echoEvery=gear('echo')?3:0;
  if(id==='vane')s.gearState.vane=s.time+6;
  if(id==='candle')s.gearState.unhurt=s.time;
  log('gear',{id,index})
 }
 function choose(id){
  if(s.phase!=='choice')return false;
  const o=typeof id==='number'?s.choices[id]:s.choices.find(z=>z.id===id);if(!o)return false;
  const m=s.party[0],task=s.task,t=o.action;
  log('choose',{id:o.id,task:task.id});
  if(t==='join'){
   if(s.party.length>=3)return false;
   const a=member(o.hero,m.x,m.y);pick(a,H.pools[o.hero][0].id);notify(names[o.hero]+' 加入前线')
  }else if(t==='refuse'){
   s.stats.refused++;s.rewards.unshift(s.party.length===1?{type:'card',index:0,id:'bonus_'+s.stats.refused}:{type:'recipient',id:'who_'+s.stats.refused})
  }else if(t==='recipient')s.rewards.unshift({type:'card',index:o.index,id:'bonus_'+s.stats.refused});
  else if(t==='pick')pick(s.party[o.index],o.id);
  else if(t==='final')pick(m,o.id,true);
  else if(t==='heal')heal(m.maxHp*.15);
  else if(t==='reroll'){
   const prev=s.choices.slice(0,3),ix=2;
   for(let attempt=0;attempt<20;attempt++){
    const fresh=cardOptions(task).find(k=>!prev.some(z=>z.id===k.id));
    if(fresh){prev[ix]=fresh;break}
   }
   s.world.reroll=0;s.choices=[...prev,skip];s.rewardId++;return true
  }else if(t==='refresh'){
   s.gearState.refresh=false;s.rewards.unshift(task);openNext();return true
  }else if(t==='equip'){
   if(s.gear.length===3){
    s.rewards.unshift({type:'replace',item:o,id:'replace_'+task.id,offer:s.choices,prev:task});openNext();return true
   }
   equip(o,s.gear.length)
  }else if(t==='replace')equip(task.item,o.index);
  else if(t==='cancel'){
   s.task=task.prev;s.choices=task.offer;s.rewardId++;s.prompt='行军补给 · 选择一件礼装';return true
  }
  if(task.type==='card'){s.stats.upgrades++;if(task.level)s.level++}
  if(task.type==='supply'||task.type==='replace'){
   s.world.extraSupply=0;
   if(gear('choir'))for(const a of s.party)a.np=Math.min(100,a.np+20)
  }
  openNext();return true
 }
 function seal(type,index=0){
  if(s.phase!=='paused'||s.seals<=0||!['heal','np','push'].includes(type)||!s.party[index])return false;
  const m=s.party[0];
  if(s.pendingSeals.some(k=>k.type===type&&(type!=='np'||k.index===index)))return false;
  if(type==='np'&&s.party[index].np>=100)return false;
  if(type==='heal'&&m.hp>=m.maxHp&&!(m.poisonUntil>s.time||m.burnUntil>s.time||m.slowUntil>s.time||m.weakUntil>s.time||m.frailUntil>s.time))return false;
  s.pendingSeals.push({type,index});s.seals--;log('seal',{type,index});return true
 }
 function pause(yes=true){
  if(yes){
   if(s.phase!=='running')return false;
   s.pausedFrom='running';s.phase='paused';return true
  }
  if(s.phase!=='paused')return false;
  const m=s.party[0];
  for(const {type,index} of s.pendingSeals){
   if(type==='heal'){
    heal(m.maxHp*.55);m.poisonUntil=m.burnUntil=m.slowUntil=m.weakUntil=m.frailUntil=0;m.invUntil=Math.max(m.invUntil,s.time+1.2)
   }else if(type==='np')s.party[index].np=100;
   else{
    s.fx=s.fx.filter(o=>!(o.projectile&&!o.boss&&o.danger&&dist(o,m)<235));
    repel(235,135);m.passUntil=s.time+1.5
   }
  }
  s.pendingSeals=[];s.phase=s.pausedFrom||'running';return true
 }
 function tick(input){
  s.time=++s.frame/60;s.fx=s.fx.filter(o=>o.end>s.time);
  if(s.frame%120===0)for(const key of Object.keys(s.seen))if(s.seen[key]<=s.time)delete s.seen[key];
  Wild30.stream(s);c.crowd.start();director();
  if(!s.drill||s.drill==='stone')Legion31.step(c);
  Wild30.horde(c);actorMove(TICK,input);
  H.step(c,TICK);W.step(c,TICK);E.step(c,TICK);Legion31.contact(c);settle();
  if(s.phase==='running'){equipment();if(!s.drill)checkRewards()}
 }
 function step(dt,input={}){
  if(s.phase!=='running'||!(dt>0)||!Number.isFinite(dt))return s;
  const x=input.x||0,y=input.y||0,last=s.input[s.input.length-1];
  const ix=Math.round(x*1000)/1000||0,iy=Math.round(y*1000)/1000||0;
  if(!last||last.x!==ix||last.y!==iy)s.input.push({time:s.time,x:ix,y:iy});
  s.partial+=dt;
  while(s.partial>=TICK-1e-9&&s.phase==='running'){s.partial=Math.max(0,s.partial-TICK);tick({x:ix,y:iy})}
  if(s.phase!=='running')s.partial=0;
  return s
 }
 // The drill uses normal combat, hero cards and boss AI. No chapter rewards,
 // fabricated damage or time stepping. Only the encounter and team are preset.
 function startDrill(id){
  const stone=id==='stone';
  s.drill=id;
  s.time=s.drillStart=({stone:0,fafnir:240,gillesCaster:310,rulerAlter:360})[id];
  s.frame=s.time*60;s.drillEnd=s.time+(stone?30:120);s.asc=stone?0:3;
  s.waveName=stone?'石像连爆 · 练习':'首领练习';
  const m=member('medusa',1200,860);
  W.init(c);Wild30.stream(s);c.crowd.start();
  for(const n of [1,10,11,12,14,4,5])pick(m,'medusa_'+n);
  if(stone){
   Legion31.step(c);m.clock.atk=.75;
   notify('面朝敌群石化 · 击碎石像触发连爆');return
  }
  for(const n of [2,3,7,9,13,20])pick(m,'medusa_'+n);
  for(const [name,n] of [['artoria',2],['jalter',1]]){
   const a=member(name,m.x,m.y);pick(a,name+'_'+n)
  }
  const e=spawn(id,...place(335,0,0,48));
  s.boss.current=id;s.boss.uid=e.uid;s.boss.spawned[id]=s.time;
  log('bossIn',{type:id});
  notify(({fafnir:'引向障碍 · 红线亮起后横移',gillesCaster:'引他踩进墨迹 · 注意封路',rulerAlter:'避开旗焰 · 半血后找火环缺口'})[id])
 }
 // The map viewer runs only the ordinary movement and terrain systems. It
 // never starts the director, combat clocks, encounters or save pipeline.
 if(opts.walk&&!opts.snapshot){
  member(names[opts.leader]?opts.leader:'medusa',1200,860);
  W.init(c);Wild30.stream(s);c.crowd.start();
  s.time=119;s.frame=7140;s.world.camp.level=2;
  return {state:s,walk(dt,input={}){
   s.partial+=clamp(dt,0,.12);
   while(s.partial>=TICK-1e-9){
    s.partial=Math.max(0,s.partial-TICK);
    s.time=++s.frame/60;actorMove(TICK,input);
    Wild30.stream(s);c.crowd.start()
   }
  },visit(p){
   const m=s.party[0];m.x=p.x;m.y=p.y;m.moving=false;m.stepX=m.stepY=0;
   s.history.length=0;s.partial=0;Wild30.stream(s);c.crowd.start()
  }}
 }
 if(!opts.snapshot&&['stone',...chapters].includes(opts.drill)){
  startDrill(opts.drill)
 }else if(!opts.snapshot){
  const test={A:['medusa','medusa_1'],B:['jeanne','jeanne_1'],C:['medusa','medusa_2']}[s.scenario];
  const id=test?.[0]||(names[opts.leader]&&H.pools[opts.leader]?.length?opts.leader:'medusa');
  const m=member(id,1200,860);W.init(c);Wild30.stream(s);
  const start=test?.[1]||opts.skill;
  const card=H.pools[id].find(k=>k.id===start)||H.pools[id][0];pick(m,card.id);
  c.crowd.start();director();Legion31.step(c)
 }else if(!['victory','timeout','dead'].includes(s.phase)){
  c.crowd.start();if(s.phase!=='paused')s.pausedFrom=s.phase;
  s.phase='paused';s.party[0].invUntil=Math.max(s.party[0].invUntil,s.time+.5)
 }
 return {state:s,step,choose,pause,seal,save}
}
g.O27Core={create,gearTable,names}
})(window);
