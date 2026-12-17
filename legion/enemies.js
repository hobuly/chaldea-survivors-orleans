(function(g){
'use strict';
// Chapter AI. Telegraph geometry is also the hit test and survives a save.
const defs={skSword:[8,86,3,71,.38,.45,4],skBow:[6,68,3,316,.85,2.6,5],zombie:[18,57,5,87,.65,.9,5],wolf:[9,126,4,165,.48,.65,6],wyvernLow:[10,122,4,252,.8,1.2,7],wyvernFear:[25,96,8,174,.95,1.1,8],wyvernDemon:[46,88,12,240,1.05,1.4,9],shade:[90,106,20,254,.9,1.25,10],banner:[64,80,15,357,1,2,0],crown:[105,98,22,275,.86,1.4,10],alpha:[140,115,26,265,.8,1.55,10],bell:[280,63,42,274,1.2,1.8,10],fafnir:[9000,92,90],rulerAlter:[16000,105,90],gillesCaster:[4500,88,70]};
const exit={banner:48,crown:70,alpha:126,bell:216},pi=Math.PI,D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),A=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),P=a=>({x:a.x,y:a.y}),offset=(a,h,r)=>({x:a.x+r*Math.cos(h),y:a.y+r*Math.sin(h)}),angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,Math.cos(a-b)))),alive=e=>e.hp>0&&!e.retired;
function make(c,type,x,y){
 const [hp,speed,xp]=defs[type],boss=defs[type].length===3,elite=!!exit[type]||type==='shade',dragon=/wyvern|fafnir|crown/.test(type),living=dragon||/wolf|alpha/.test(type)||boss,fly=dragon&&!boss,heavy=boss||elite||type==='zombie';
 const e={uid:c.uid(),x,y,type,hp,maxHp:hp,speed,xp,elite,boss,height:fly?34:0,r:boss?(type==='fafnir'?48:28):elite?22:15,angle:0,traits:{sense:living,blood:living,dragon,demon:!dragon&&!boss,heavy,fly,solid:!fly},state:'walk',next:c.s.time+(boss?2:.22),cycle:0,actions:[],bornAt:c.s.time,hitAt:-5};
 if(type==='rulerAlter')Object.assign(e,{absorbAt:null,absorbUntil:null,empowered:false,empoweredCycle:0,phase23:0,dir23:0,flip23:false,moving:false,footX:x,footY:y});
 return e
}
function trackRuler(e){
 const dx=e.x-(e.footX??e.x),dy=e.y-(e.footY??e.y),d=Math.hypot(dx,dy);
 e.footX=e.x;e.footY=e.y;e.moving=d>.0001;
 if(!e.moving)return;
 const a=Math.atan2(dy,dx);
 if(e.dir23==null||Math.cos(a-e.dir23*pi/4)<=.9)e.dir23=(8+Math.round(a*4/pi))%8;
 if(e.dir23!==2&&e.dir23!==6)e.flip23=e.dir23>=3&&e.dir23<=5;
 e.phase23=((e.phase23||0)+d/(180*(e.empowered?1.19:1.06)))%1
}
function absorb(c,e){
 const {s}=c,t=s.time;
 if(e.absorbAt==null&&e.hp<=e.maxHp/2){
  // Cancel the previous pattern and its wing orders. No free heal or invulnerability.
  const team=s.enemies.filter(z=>z===e||z.wing===e.uid);
  for(const actor of team){actor.actions=[];actor.ready=false}
  s.fx=s.fx.filter(z=>!team.some(a=>a.uid===z.owner&&(z.foe||z.kind==='order')));
  e.state='absorb';e.absorbAt=t;e.absorbUntil=t+1.8;e.next=e.absorbUntil;
  s.world.leylines=Array.from({length:7},(_,i)=>{
   let a=i*pi*2/7+.3,d=250+65*Math.sin(i*5);
   const x=e.x+Math.cos(a)*d,y=e.y+Math.sin(a)*d;
   return {x,y,at:t,spent:false}
  });
  s.bigUntil=Math.max(s.bigUntil||0,e.absorbUntil);
  c.log('bossAbsorb',{uid:e.uid,type:e.type,until:e.absorbUntil});
  c.notify('黑贞正在吸收灵脉 · 留意火环缺口')
 }
 if(e.absorbAt==null||e.empowered)return false;
 if(t+1e-8<e.absorbUntil)return true;
 for(const p of s.world.leylines||[])p.spent=true;
 e.empowered=true;e.state='walk';e.speed=139;e.next=t;
 c.log('bossEmpowered',{uid:e.uid,type:e.type});
 return false
}
function contains(z,p){
 const d=D(z,p);
 if(z.shape==='line'){
  const dx=z.x2-z.x,dy=z.y2-z.y,k=Math.max(0,Math.min(1,((p.x-z.x)*dx+(p.y-z.y)*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(p.x-z.x-k*dx,p.y-z.y-k*dy)<=z.width/2
 }
 return d<=z.radius&&d>=(z.inner||0)&&(z.shape!=='fan'||angle(z.angle,A(z,p))<=z.arc/2)&&(!z.gap||angle(z.angle,A(z,p))>z.gap/2)
}
function cancel(c,e){
 for(const z of c.s.fx)if(z.owner===e.uid&&z.foe&&(!z.started||z.move))z.end=c.s.time;
 e.actions=[]
}
function command(c,e){
 const {s}=c,t=s.time,m=s.party[0],k=e.type,a=A(e,m),d=D(e,m),q=defs[k];
 function warn(kind,center,shape,delay,dmg,props={},duration=.18){
  const z=c.fx(kind,{...P(center),owner:e.uid,foe:true,boss:e.boss,danger:dmg>0,angle:a,shape,hit:t+delay,end:t+delay+duration,...props});
  if(e.empowered)z.empowered=true;
  e.actions.push({id:z.actionId,dmg});e.next=Math.max(e.next,z.hit);return z
 }
 function line(kind,src,end,delay,dmg,width,move=true){
  const span=move?Math.max(.11,Math.min(.28,D(src,end)/1090)):.1;
  return warn(kind,src,'line',delay,dmg,{x2:end.x,y2:end.y,width,move,span},span+.04)
 }
 if(e.boss){
  if(e.eyeDelay){e.next=t+e.eyeDelay;e.eyeDelay=0;return}
  if(k==='fafnir'){
   if(e.cycle%3===2)line('ram',e,offset(e,a,Math.min(d+136,440)),.96,17,90);
   else if(e.cycle%2===0)warn('swing',e,'ring',.95,15,{radius:275,inner:62,gap:1.1,angle:a+1.4});
   else if(e.hp<=e.maxHp/2&&e.cycle%4===3){
    for(const h of [-1,1])warn('poison',offset(m,a+pi/2,h*76),'circle',1.4,7,{radius:90},3);
    e.next+=3
   }else{
    warn('breath',e,'fan',1.3,17,{radius:410,arc:1.48},1.8);e.next+=1.8
   }
  }else if(k==='rulerAlter'){
   const pattern=e.empowered?e.empoweredCycle++%3:-1;
   if(pattern===0){
    // Two distinct openings, each warned for 1.45s. Safe inside, outside or in the gap.
    for(let j=0;j<2;j++)warn('fury',e,'ring',1.45+j*1.7,16,{radius:370,inner:75,gap:1.62,angle:a+(j?-.57:1.12),start:t+1.7*j});
    const rush=line('blackRush',e,offset(e,a,Math.min(430,d+154)),4.22,14,64);rush.start=t+3.36
   }else if(pattern===1){
    warn('scorch',e,'fan',1.25,16,{radius:355,arc:1.75})
   }else if(pattern===2){
    for(const j of [-1,0,1])warn('brand',offset(m,a+pi/2,135*j),'circle',1.18+.36*(j+1),12,{radius:68,start:t+.36*(j+1)},1.1)
   }else if(e.cycle%2){
    let points=[];for(let j=0;j<3;j++){
     const p=s.footprints.at(-1-(2-j)*5)||m;
     if(points.some(q=>D(q,p)<89))continue;
     points.push(p);warn('brand',p,'circle',1.7+j*.35,11,{start:t+j*.35,radius:66},2.5)
    }
   }else{
    let wings=s.enemies.filter(o=>o.wing===e.uid&&alive(o));
    if(e.signalled&&wings.length<2&&!e.missedWing){e.missedWing=true;c.record('少了一边')}
    e.signalled=true;
    if(!wings.length)warn('scorch',e,'fan',1,14,{radius:245,arc:1.98});
    else{
     if(e.cycle%4)wings.reverse();
     for(let i=0;i<wings.length;i++){
      const z=wings[i];z.next=t+.76+i*1.18;z.ready=true;z.rush=t+1.5;
      c.fx('order',{owner:e.uid,...P(e),x2:z.x,y2:z.y,width:6,shape:'line',color:'#ff9560',start:z.next-.9,end:z.next})
     }
     e.next=t+3.1
    }
   }
  }else{
   let points=[];e.pageHit=false;
   for(let i of [20,13,6,0]){
    const p=s.footprints.at(-1-i)||m;
    if(points.some(z=>D(z,p)<42))continue;
    warn('ink',p,'circle',1.2+.4*points.length,14,{radius:57,order:points.length+1,page:e.cycle});points.push(p)
   }
  }
  e.next+=k==='gillesCaster'?2.1:1.55;s.bigUntil=e.next-1.5;
 }else{
  if((s.bigUntil>t&&!e.wing)||d>(e.role==='spear'?126:q[3])&&!e.wing)return;
  const lineAttack=/wyvern|crown|shade/.test(k);
  if(lineAttack&&s.diveUntil>t||k==='skBow'&&s.volleyUntil>t||!lineAttack&&k!=='skBow'&&k!=='banner'&&s.frontUntil>t)return;
  if(e.wing&&!e.ready)return;
  if(e.wing)e.ready=false;
  if(lineAttack)s.diveUntil=t+q[4]+.18;
  if(k==='skBow'){
   const n=e.role==='fan'?5:e.role==='triple'?3:1;
   const ahead=offset(m,m.angle,m.moving?Math.min(115,m.speed*.32):0);
   for(let j=0;j<n;j++){
    const dt=n===3?j*.22:0,point=n===5?offset(ahead,a+pi/2,(j-2)*66):offset(ahead,m.angle,dt*150);
    warn('arrow',point,'circle',.92+dt,n===1?5:4,{start:t+dt,radius:n===5?27:36,projectile:true,fromX:e.x,fromY:e.y-56})
   }
   s.volleyUntil=t+(n===3?1.44:1.04)
  }
  else if(k==='bell')warn('bell',e,'ring',1.2,10,{radius:265,inner:66,gap:1.3,angle:a+1.1});
  else if(k==='banner')warn('banner',e,'circle',1,0,{radius:112,color:'#ffae79'});
  else{
   if(k==='alpha')for(const z of s.enemies)if(z.type==='wolf'){z.swap=(z.swap||1)*-1;z.next=Math.max(z.next,t+.45)}
   s.frontUntil=t+(s.time<60?.26:.21);
   const end=offset(e,a,lineAttack||/wolf|alpha/.test(k)?Math.min(d+62,355):q[3]+6);
   if(k==='shade'&&e.window<25){
    const v=offset(offset(e,a,d/2),a+pi/2,70);line(k,e,v,.9,q[6],52);line(k,v,end,1.12,q[6],52)
   }else if(e.role==='spear')line('spear',e,offset(e,a,131),.57,6,32,false);
   else line(k,e,end,q[4],q[6],lineAttack?55:40)
  }
  e.next+=k==='crown'&&e.cycle%2===0?.42:q[5]
 }
 if(!e.boss&&k!=='banner'&&k!=='skBow')e.noTouch=Math.max(e.noTouch||0,t+q[4]+.15);
 e.angle=a;e.cycle++;e.state='wind';
}

function resolve(c,e,z,q){
 const s=c.s,t=s.time,m=s.party[0],k=z.kind,W=g.O27World;
 if(!z.started){
  z.started=true;e.state='recover';
  if(k==='banner')for(const n of s.enemies)if(n.squad===e.squad&&n.type==='skSword'&&D(n,e)<330)n.rush=t+.68;
  if(k==='swing'){
   W.wind(c,e.x,e.y,260,z.angle);
   for(const o of s.world.objects)if(!o.broken&&contains(z,o))W.breakAt(c,o.x,o.y,1,A(e,o),'enemy');
   for(const n of s.enemies)if(!n.boss&&contains(z,n)){const v=offset(n,A(e,n),64);c.move(n,v.x-n.x,v.y-n.y)}
  }
  if(k==='scorch')W.ignite(c,z.x,z.y,46,'enemy');
  if(k==='breath'){
   const shields=[...s.world.objects.filter(o=>!o.broken&&/wall|crack/.test(o.type)),...s.enemies.filter(o=>o.stoneUntil>t&&o.r>=18)];
   z.blocks=shields.filter(o=>contains(z,o)).map(o=>({...P(o),r:o.r}));
   for(let h=-.52;h<.6;h+=.26){const p=offset(e,z.angle+h,186);W.ignite(c,p.x,p.y,62,'enemy')}
   for(const b of z.blocks){W.ignite(c,b.x,b.y,b.r,'enemy');W.breakAt(c,b.x,b.y,1,z.angle,'enemy')}
  }
  if(k==='ink'&&D(e,z)<74&&e.staggerPage!==z.page){e.staggerPage=z.page;e.stunUntil=t+2;e.next=Math.max(e.next,t+2)}
  if(z.move&&(k==='crown'||k==='wyvernFear')){c.crowd.altitude(e,0);e.lowUntil=t+1.2;
   if(D(e,z)>z.width/2){z.arrived=true;z.end=t+.025;return}}
 }
 // Swept segment of the current tick. An enemy stops at the first obstruction.
 let shape=z;
 if(z.move&&e.bindUntil>t)return;
 if(z.move){
  if(z.arrived)return;
  let u=Math.min(1,(t-z.hit+1/60)/z.span),x=z.x+(z.x2-z.x)*u,y=z.y+(z.y2-z.y)*u;
  if(e.boss){
   e.trailX=e.x;e.trailY=e.y;e.trailAt=t;e.trailDir=z.angle;
   if(k==='blackRush'&&(!e.ghostAt||t-e.ghostAt>.055)){
    e.ghostAt=t;e.ghosts=[{x:e.x,y:e.y,t,dir:e.dir23,n:Math.floor((e.phase23||0)*8)},...(e.ghosts||[]).slice(0,2)]
   }
  }
  const prev=P(e),dx=x-prev.x,dy=y-prev.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/10));e.state='dash';
  for(let j=0;j<n;j++)if(c.move(e,dx/n,dy/n)){z.arrived=true;break}
  shape={...prev,x2:e.x,y2:e.y,width:z.width,shape:'line'};
  if(u>=1||z.arrived){
   z.arrived=true;e.state='recover';z.end=t+.025;
   if(k==='wyvernLow'||k==='crown')W.ignite(c,e.x,e.y,23,'enemy')
  }
 }
 if(z.spent||!q.dmg||!contains(shape,m))return;
 if(z.blocks?.some(o=>D(z,o)<D(z,m)&&D(o,m)<155&&angle(A(z,m),A(z,o))*D(z,o)<o.r))return;
 const ground=k==='poison'||k==='brand';
 const reason=({ram:'邪龙冲撞',blackRush:'黑旗冲锋',spear:'列阵长枪',ink:'教本 · 旧足迹',poison:'尼福尔海姆',breath:'灼热吐息',fury:'咆哮吧，吾之愤怒',brand:'焚路',swing:'邪龙横扫',bell:'断钟冲击',arrow:'弓手落点',scorch:'旗焰'})[k]||'近身突袭';
 z.spent=true;e.noTouch=t+.45;const hit=c.damage(q.dmg,e,{actionId:z.actionId,kind:k,reason,origin:'enemy',x:z.x,y:z.y,ground});
 if(hit){
  if(k==='ink')e.pageHit=true;
  if(k==='zombie'&&!e.fed){e.hp=Math.min(e.maxHp,e.hp+e.maxHp*.15);e.fed=true}
  if(k==='wyvernFear')m.weakUntil=t+2;
  if(k==='poison')m.poisonUntil=t+2.2;
  if(['wyvernDemon','poison','fury'].includes(k))m.frailUntil=t+4
 }
}
function step(c,dt){
 const s=c.s,t=s.time,m=s.party[0];s.footprints??=[];let ruler;
 if(!s.footprints.length||s.frame%6===0){s.footprints.push(P(m));if(s.footprints.length>21)s.footprints.shift()}
 if(m.poisonUntil>t&&!(m.poisonTick>t)){m.poisonTick=t+.5;c.damage(2,null,{kind:'poison',reason:'短毒',origin:'enemy',ground:true,x:m.x,y:m.y})}
 for(const e of s.enemies){
  if(!alive(e))continue;
  const k=e.type;
  if(k==='rulerAlter')ruler=e;
  if(!e.squad&&exit[k]<=t){cancel(c,e);e.retired=true;continue}
  if(k==='rulerAlter'&&!e.wings){
   e.wings=true;
   for(const sign of [-1,1]){const p=offset(e,A(e,m)+sign*pi/2,146),z=c.spawn('wyvernDemon',p.x,p.y);z.wing=e.uid;z.next=t+3}
   e.next=t+.12;
  }
  if(k==='rulerAlter'&&absorb(c,e))continue;
  if(e.stoneUntil>t||e.stunUntil>t||e.fallAt>t||!e.boss&&e.fearUntil>t&&e.actions.length){
   if(!e.boss&&e.actions.length){cancel(c,e);e.next=t+.55}
   e.state='stopped';if(!e.boss)continue
  }
  if(!e.boss&&e.hitAt===t&&!(e.kick>t)&&!e.traits.heavy&&!e.actions.length){
   e.kick=t+.25;const p=offset(e,A(m,e),10);c.move(e,p.x-e.x,p.y-e.y)
  }
  if(e.traits.fly&&!(e.lowUntil>t||e.fallLock>t))c.crowd.altitude(e,Math.min(34,e.height+dt*80));
  if(e.actions.length)e.actions=e.actions.filter(q=>{
   const z=s.fx.find(v=>v.actionId===q.id);
   if(!z||z.end<=t)return false;
   if(z.hit<=t)resolve(c,e,z,q);
   return true
  });
  if(k==='gillesCaster'&&!e.actions.length&&e.staggerPage===e.cycle-1&&!e.pageHit)c.record('今天换条路');
  if(e.stunUntil>t||e.actions.length)continue;
  if(e.next>t&&e.cycle&&!(e.fearUntil>t)&&k!=='rulerAlter'&&k!=='fafnir'&&k!=='wolf'&&t<e.next-.38)continue;
  const lure=e.lureUntil>t&&!e.boss,goal=lure?{x:e.lureX,y:e.lureY}:m,d=D(e,goal),flee=e.fearUntil>t&&!e.boss;
  if(k==='fafnir'&&e.cycle&&e.next>t){
   const h=A(e,m)+(e.cycle%2?1:-1)*(d>260?.53:d<145?2.42:1.58);
   e.angle=h;e.state='walk';c.move(e,Math.cos(h)*dt*143,Math.sin(h)*dt*143);continue
  }
  if(k==='zombie'&&t>=e.sprintAt){e.rush=t+1.27;e.sprintAt=t+4.25+e.uid%5*.31}
  if(!lure&&!flee&&t>=e.next&&d<=420&&(!e.squad||k!=='banner'||!e.cycle||!e.brokenLine))command(c,e);
  if(e.actions.length||e.bindUntil>t||d<(e.boss?42:10)&&!flee)continue;
  // A single lateral step during recovery. Keep both the direction and the
  // duration fixed, so a player crossing her feet cannot flip the sprite.
  if(k==='rulerAlter'&&e.cycle&&e.next>t){
   if(e.next-t>1.55)continue;
   if(e.stepCycle!==e.cycle&&d<190){
    e.stepCycle=e.cycle;e.stepUntil=Math.min(e.next,t+.95);
    e.stepAngle=A(e,goal)+(e.cycle%2?1:-1)*pi/2
   }
   if(e.stepUntil>t){
    e.state='walk';e.angle=e.stepAngle;
    const v=dt*e.speed*(e.slowUntil>t?.5:1);
    if(c.move(e,Math.cos(e.angle)*v,Math.sin(e.angle)*v))e.stepUntil=t;
    continue
   }
  }
  if(e.boss&&d<135||e.wing&&d<190)continue;
  if(k==='skBow'&&d<284&&!flee)continue;
  if(k==='banner'&&d<205&&!flee)continue;
  const stride=d>730?4:d>455?2:1;
  if(stride>1&&(s.frame+e.uid)%stride)continue;
  let a=A(e,goal)+(flee?pi:0);
  if(e.crossUntil>t&&!flee&&!lure)a=e.cross;
  else if(e.squad&&d>280&&!flee&&!lure&&!e.brokenLine)a+=Math.atan2((e.slot%10-4.5)*26,d);
  if(k==='wolf'&&!(e.crossUntil>t)&&d>185&&d<390)a+=(e.uid%2?1:-1)*(e.swap||1)*.46;
  if(e.detour>t)a+=e.turn;
  e.state='walk';e.angle=a;
  const v=dt*stride*e.speed*(e.slowUntil>t?.5:e.rush>t?(k==='zombie'?3.15:1.68):1);
  if(c.move(e,Math.cos(a)*v,Math.sin(a)*v)&&!(e.detour>t)){e.detour=t+.57;e.turn=(e.uid%2?-1:1)*1.34}
 }
 if(ruler)trackRuler(ruler)
}
function onDeath(c,e){
 cancel(c,e);
 if(e.type==='rulerAlter')for(const z of c.s.enemies)if(z.wing===e.uid){cancel(c,z);z.retired=true}
 if(e.type==='banner')for(const z of c.s.enemies)if(z.squad===e.squad&&z.rush)z.rush=0
}
g.O27Enemies={make,step,onDeath};
})(window);
