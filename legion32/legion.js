(function(g){
'use strict';
const pi=Math.PI,alive=e=>e.hp>0&&!e.retired;
const labels={line:'龙牙军团',army:'盾枪与旗手',dead:'尸潮奔袭',wolves:'狼群横穿',sky:'飞龙封路',bows:'五十弓手'};
// Fixed chapter appointments. Companies rotate through four ingress lanes so the
// player reads a real surround. The opening keeps its readable right/down push.
const schedule=[
 [0,'line',100,0],[0,'line',50,0],[7,'wolves',22,1],[16,'dead',50,-1],[26,'sky',20,0],[36,'army',88,1],[48,'bows',50,-1],
 [60,'line',72,1],[67,'wolves',26,0],[76,'army',104,-1],[89,'sky',24,1],[95,'dead',50,0],[104,'bows',50,0],[112,'wolves',30,1],[121,'army',120,-1],[134,'dead',50,1],[142,'sky',26,0],[151,'bows',50,1],[158,'line',90,-1],[168,'wolves',24,1],[177,'army',130,0],[191,'dead',50,-1],[199,'bows',50,1],[207,'sky',28,-1],[217,'army',150,0],
 [251,'wolves',20,-1],[273,'dead',50,1],[296,'line',50,0],[321,'sky',20,-1],[342,'wolves',20,1],[374,'line',50,0],[410,'dead',50,-1],[438,'wolves',20,1]
];
function flow(s){return s.legions??={next:0,rng:(s.seed^33117)>>>0,groups:[],up:0,elite:0,total:0}}
function rnd(f){return (f.rng=(Math.imul(f.rng,1664525)+1013904223)>>>0)/4294967296}
function deploy(c,i,row){
 const {s}=c,m=s.party[0],f=flow(s),[at,kind,count,side]=row,t=s.time;
 const lane=i%4,sign=s.difficulty==='training'?-1:1;
 const a0=at===0?(i?1.38:0):lane*pi/2+(rnd(f)-.5)*.18+side*.13*sign;
 // Use a main column and real flanking files at the same instant. The fourth
 // lane stays clear. Keep the flag in the main column and one morale pool.
 const two=kind==='wolves'||kind==='bows'||!!s.boss.current;
 const main=!at?count:two?Math.ceil(count*.54):kind==='army'?Math.ceil(count*.65):Math.ceil(count*.45);
 const cuts=!at?[count]:two?[main,count]:[main,main+Math.ceil((count-main)/2),count];
 const files=cuts.map((end,k)=>{
  const start=cuts[k-1]||0,sz=end-start;
  const turn=k===0?0:k===1?(i===2?1:side||1)*sign:2;
  const a=a0+turn*pi/2,dx=Math.cos(a),dy=Math.sin(a);
  const cols=!at?10:kind==='army'&&!k?12:Math.min(10,Math.ceil(Math.sqrt(sz*2)));
  const front=!at?(i?414:116):(kind==='wolves'?580:kind==='bows'?514:548)-Math.abs(dy)*126+k*28;
  return {a,dx,dy,front,cols,start,end}
 });
 const {dx,dy}=files[0];
 const group={id:i+1,kind,n:count,phase:'approach',at:t,dx,dy,flag:0,loss:0,lanes:files.map(v=>v.a)};
 f.groups.push(group);if(i<1000&&!s.boss.current)s.waveName=labels[kind];c.log('company',{id:i+1,formation:kind,count,lanes:group.lanes});
 if(at>0&&i<1000)c.notify(labels[kind]+' × '+count+(kind==='army'?' · 先斩旗手':''));
 for(let j=0;j<count;j++){
  const file=files[j<main?0:j<cuts[1]?1:2],{a,dx,dy,cols,front}=file;
  const local=j-file.start,col=local%cols,row=Math.floor(local/cols);
  const lateral=(col-(cols-1)/2)*(kind==='sky'?58:at===0?46:41);
  const d=front+row*(kind==='sky'?58:39)+3*Math.sin(j*3.2);
  const flag=kind==='army'&&file===files[0]&&j===Math.floor(main/(2*cols))*cols+6;
  const type=at===0&&j>=count-10?'skBow':flag?'banner':kind==='wolves'?'wolf':kind==='dead'?'zombie':kind==='sky'?(j%5?'wyvernLow':'wyvernFear'):kind==='bows'||kind==='army'&&j>=count-12?'skBow':'skSword';
  const e=c.spawn(type,m.x+dx*d-dy*lateral,m.y+dy*d+dx*lateral);
  e.angle=a+pi;e.squad=group.id;e.window=s.window;e.slot=j;e.fileOffset=col-(cols-1)*.5;e.next=t+.44+rnd(f)*.6;
  if(flag){group.flag=e.uid;e.role='flag';continue}
  e.role=type==='skBow'?['single','triple','fan'][j%3]:type==='skSword'?(row===0||kind==='army'&&row===1?'shield':row===2||kind==='army'&&row===3?'spear':'sword'):kind;
  if(type==='skSword'){
   const mult=e.role==='shield'?3.3:e.role==='spear'?2.5:1.6;
   e.hp=e.maxHp=Math.ceil(e.maxHp*mult*(1+Math.min(1,t/180)*1.2));e.speed*=1.26
  }else if(type==='skBow'){e.hp=e.maxHp*=2.45;e.speed*=1.45}
  else if(type==='zombie'){e.hp=e.maxHp*=1.75}
  if(e.role==='spear')e.speed*=1.08;
  if(kind==='dead')e.sprintAt=t+.8+(j%5)*.41+rnd(f)*1.1;
  if(kind==='wolves'){e.cross=a+pi;e.crossUntil=t+6.3;e.speed=188}
  if(kind==='sky'){e.cross=a+pi;e.crossUntil=t+2;e.speed=153}
  const p=rnd(f),v=Math.min(1,t/60);
  e.grade=p<.01+.01*v?2:p<.13+.07*v?1:0;
  if(e.grade){
   e.maxHp=e.hp=Math.ceil(e.hp*(e.grade===2?3:1.65));e.speed*=e.grade===2?1.21:1.11;
   if(e.grade===2){e.elite=true;f.elite++}else f.up++
  }
  f.total++
 }
}
// Separate the ordinary edge stream from the appointments above. It has its
// own saved RNG and a floor inside (not in addition to) the existing cap.
const SPECIAL=4,EDGE_FLOOR=16;
const edgePools=g.O27Waves.map(w=>Object.entries(w.edge||{}).flatMap(([k,n])=>Array(n).fill(k)));
function protectedUnit(e,s){
 const w=s.world,t=s.time;
 return e.boss||e.wing||e.actions.length||e.holdUntil||e.stoneUntil>t||e.stunUntil>t||e.fallAt>t||e.bindUntil>t||
  e.rescueId&&e.rescueId===w.rescue?.uid||w.camp.defendUntil>t&&w.camp.raids?.includes(e.uid)
}
function offscreen(e,m,rx,ry,margin){
 return Math.abs(e.x-m.x)>rx+70+margin||e.y<m.y-ry-32-margin||e.y>m.y+ry+138+margin
}
function edgePoint(c,p,side,rx,ry,fly,shore=false){
 const s=c.s,m=s.party[0],w=s.world,vert=side%2===1,sign=side<2?1:-1;
 for(let i=0;i<6;i++){
  const offset=(rnd(p)*2-1)*.94;
  let dx=vert?offset*rx:sign*(rx+69+rnd(p)*40);
  let dy=vert?sign*(ry+(sign<0?36:fly?143:100)+rnd(p)*32):offset*ry;
  // In portrait, all four screen edges can lie in the lake. Start on dry
  // ground beyond the camera, then let the normal shallow-water slowdown apply.
  let extra=0;
  if(shore)while(extra<640&&O27World.water(m.x+dx,m.y+dy,w)){
   if(vert)dy+=sign*64;else dx+=sign*64;
   extra+=64
  }
  // Keep one way out. At the camp the first gap is always to the west.
  if(dx*p.gapX+dy*p.gapY>Math.hypot(dx,dy)*(s.time<3?.77:.958))continue;
  const x=m.x+dx,y=m.y+dy;
  if(!fly){
   if(O27World.water(x,y,w))continue;
   // Avoid sending a whole flank into the back of a building or tower.
   const f=65/Math.hypot(dx,dy);
   if(c.crowd.around(x-dx*f,y-dy*f).some(o=>!o.broken&&(o.x-x+dx*f)**2+(o.y-y+dy*f)**2<(o.r+17)**2))continue
  }
  if(c.crowd.free(x,y,16,fly?34:0))return {x,y,extra}
 }
}
function edges(c,f,rx,ry){
 const s=c.s,m=s.party[0],t=s.time,boss=s.boss.current;
 const p=f.edge??={rng:(s.seed^36911)>>>0,credit:0,period:-1,total:0};
 const pool=edgePools[s.window];
 if(!pool?.length||t>=480||boss&&(t-s.boss.spawned[boss]<2.4||s.enemies.some(e=>e.state==='absorb'))){
  p.credit=0;return
 }
 const pressure=[0,0,0,0];
 let live=0,loose=0,visible=0,near=0;
 for(const e of s.enemies)if(alive(e)){
  live++;
  const x=e.x-m.x,y=e.y-m.y,dx=Math.abs(x),dy=Math.abs(y);
  if(dx<145&&dy<145)near++;
  // Only ordinary enemies count against their target. Troops influence
  // the choice of flank, but a full company cannot zero the spawn rate.
  if(e.reinforcement){
   loose++;
   if(dx<rx&&dy<ry)visible++
  }
  if(dx<rx+155&&dy<ry+188){
   const side=dx*ry>dy*rx?(x>0?0:2):(y>0?1:3);
   pressure[side]+=e.reinforcement?1:.085
  }
 }
 const prev=s.history.at(-5),vx=prev?m.x-prev.x:0,vy=prev?m.y-prev.y:0;
 const speed=Math.hypot(vx,vy),moving=speed>60;
 const period=Math.floor(t/4);
 if(p.period!==period){
  p.period=period;
  const a=period===0?pi:(moving?Math.atan2(vy,vx):period*2.4)+(rnd(p)>.5?1:-1)*(1+rnd(p));
  p.gapX=Math.cos(a);p.gapY=Math.sin(a)
 }
 const burst=!boss&&(t>=9&&t<11||t>=24&&t<27||t>=43&&t<46||t>=60&&t%24>=16&&t%24<20);
 const base=boss?(t>=360?8:11):t<5?12:t<15?17:t<60?21:t<120?26:t<180?30:34;
 const target=Math.round((base+(burst?6:0))*(s.difficulty==='hell'?1.14:1));
 const debt=target-visible-(moving?.25:.52)*(loose-visible);
 const soon=schedule[f.next];
 const reserve=soon&&soon[0]-t<2?Math.min(soon[2],Math.max(0,s.cap-SPECIAL-live-Math.max(0,EDGE_FLOOR-loose))):0;
 const room=Math.min(s.cap-SPECIAL-live-reserve,target+(boss?5:12)-loose);
 if(room<=0||debt<=0){p.credit=0;return}
 const rate=Math.min(boss?3.2:t<8?6:t<60?10:13,1.8+debt*(moving?.83:.53))*(near>(boss?5:13)?.48:1);
 p.credit=Math.min(3,p.credit+rate*.2);
 const n=Math.min(room,Math.ceil(debt),Math.floor(p.credit));
 for(let j=0;j<n;j++){
  const type=pool[Math.floor(rnd(p)*pool.length)],fly=type.startsWith('wyvern');
  let allowed=15,pos;
  while(allowed&&!pos){
   let best=-Infinity,side=0;
   for(let i=0;i<4;i++)if(allowed&(1<<i)){
    const lead=moving?(i%2?vy:vx)*(i<2?1:-1)/speed:0;
    const score=lead*4+4*rnd(p)-Math.min(pressure[i],8);
    if(score>best){best=score;side=i}
   }
   allowed&=~(1<<side);
   pos=edgePoint(c,p,side,rx,ry,fly);
   if(pos)pressure[side]+=1.8
  }
  if(!pos&&!fly){
   const start=Math.floor(rnd(p)*4);
   for(let i=0;i<4;i++){
    const side=(start+i)%4,q=edgePoint(c,p,side,rx,ry,false,true);
    if(q&&(!pos||q.extra<pos.extra))pos=q
   }
  }
  if(!pos)continue;
  const e=c.spawn(type,pos.x,pos.y);
  e.reinforcement=true;e.window=s.window;e.angle=Math.atan2(m.y-e.y,m.x-e.x);
  if(pos.extra)e.shoreApproach=pos.extra;
  e.xp=rnd(p)<.28?2:0;
  if(type==='zombie')e.sprintAt=t+1.1+rnd(p)*1.8;
  p.credit--;p.total++
 }
}
// Reinforce the open flank only when the current groups have been thinned out.
function replenish(c,f,headroom){
 const s=c.s,t=s.time,boss=s.boss.current,upcoming=schedule[f.next];
 if(t<10||t-f.last<2||t>=449||t>=56&&t<60||t>=226&&t<242||t>=306&&t<312||t>=355&&t<362||t<f.reserveAt||upcoming&&upcoming[0]-t<2.25)return;
 if(boss&&(t-s.boss.spawned[boss]<3||s.enemies.some(e=>e.state==='absorb')))return;
 const m=s.party[0];let count=0,near=0,troops=0;
 for(const e of s.enemies)if(alive(e)){
  count++;if(!e.reinforcement)troops++;if((e.x-m.x)**2+(e.y-m.y)**2<290**2)near++
 }
 const limit=boss?18:t<45?42:t<100?58:76;
 if(troops>limit||near>(boss?6:18))return;
 const reserve=upcoming&&upcoming[0]-t<4?upcoming[2]:0;
 const pack=boss?50:t<60?50:t<180?66:78;
 if(count+pack+reserve>s.cap-headroom)return;
 f.reinforced=(f.reinforced||0)+1;
 f.reserveAt=t+(boss?5.3:t<45?4:3.45);
 deploy(c,1000+f.reinforced,[t,f.reinforced%4===0?'dead':'line',f.reinforced%4===0?50:pack,f.reinforced%2?1:-1])
}
function step(c){
 const s=c.s,t=s.time,m=s.party[0],f=flow(s);
 if(s.frame%6)return;
 const live=s.enemies.filter(alive);
 const zoom=Wild30.zoom(s.viewW,s.viewH),rx=s.viewW/zoom/2,ry=s.viewH/zoom/2;
 let loose=0;
 for(const e of live){
  if(e.reinforcement){
   const x=e.x-m.x,y=e.y-m.y;
   if(!e.entered&&Math.abs(x)<rx-9&&y>-ry+25&&y<ry-4)e.entered=true;
   const shore=!e.entered&&e.shoreApproach||0;
   if(offscreen(e,m,rx,ry,t-e.bornAt>8+shore/55?16:176+shore)&&!protectedUnit(e,s))e.retired=true;
   else loose++;
   continue
  }
  if(!e.squad||protectedUnit(e,s))continue;
  if((e.x-m.x)**2+(e.y-m.y)**2>1150**2||t-e.bornAt>34&&offscreen(e,m,rx,ry,20))e.retired=true
 }
 const headroom=s.drill?0:SPECIAL+Math.max(0,(s.boss.current?9:EDGE_FLOOR)-loose);
 for(const group of f.groups){
  let flag=false,n=0,attack=false;
  for(const e of live)if(e.squad===group.id&&alive(e)){
   n++;if(e.uid===group.flag)flag=true;
   if((e.x-m.x)**2+(e.y-m.y)**2<275**2)attack=true
  }
  group.loss=group.n-n;
  if(group.phase!=='broken'&&(group.flag&&!flag||n<group.n*.33)){
   group.phase='broken';
   for(const e of live)if(e.squad===group.id){
    e.brokenLine=true;e.rush=0;e.next=Math.max(e.next,t+.85);
    if(!e.elite)e.fearUntil=Math.max(e.fearUntil||0,t+.62)
   }
   if(group.flag)c.notify(flag?'损失惨重 · 队列溃散':'军旗倒下 · 队列溃散')
  }else if(attack&&group.phase==='approach')group.phase='attack'
 }
 f.groups=f.groups.filter(x=>x.loss<x.n);
 while(schedule[f.next]&&t>=schedule[f.next][0]){
  const [due,kind,n,side]=schedule[f.next];
  // Never release an overdue column together with the next one or inside a boss entrance.
  if(t-due>=5){
   c.log('standDown',{company:f.next+1,due,formation:kind});f.next++;continue
  }
  if(due&&f.last!=null&&t-f.last<2)break;
  const room=s.cap-headroom-s.enemies.filter(alive).length;
  let size=n;
  if(room<n){
   const min=kind==='army'?80:kind==='line'?50:n;
   const far=s.enemies.filter(e=>alive(e)&&e.squad&&t-e.bornAt>3&&!protectedUnit(e,s)&&offscreen(e,m,rx,ry,64)).sort((a,b)=>(b.x-m.x)**2+(b.y-m.y)**2-(a.x-m.x)**2-(a.y-m.y)**2);
   size=Math.min(n,room+far.length);
   if(size<min)break;
   for(let j=0;j<size-room;j++)far[j].retired=true
  }
  deploy(c,f.next++,[due,kind,size,side]);f.last=t
 }
 replenish(c,f,headroom);
 if(!s.drill&&s.frame>0&&s.frame%12===0)edges(c,f,rx,ry)
}
function contact(c){
 const s=c.s,t=s.time,m=s.party[0];let count=0,dead=0,source=null,best=Infinity;
 for(const e of s.enemies){
  if(!alive(e)||e.boss||e.height>4||e.stoneUntil>t||e.stunUntil>t||e.fallAt>t||e.noTouch>t||m.passUntil>t||
     (e.x-m.x)**2+(e.y-m.y)**2>(e.r+14)**2){if(e.touchAt!=null)delete e.touchAt;continue}
  e.touchAt??=t;
  if(t-e.touchAt<.12)continue;
  count++;if(e.type==='zombie')dead++;
  const d=(e.x-m.x)**2+(e.y-m.y)**2;if(d<best){source=e;best=d}
 }
 if(!count){s.nextTouch=0;return}
 if(s.nextTouch>t+1e-8)return;
 s.nextTouch=(s.nextTouch||t)+.16;
 const dps=count>=5&&dead>=3?24:[0,3,7,12,16,20][Math.min(5,count)];
 c.damage(dps*.16,source,{touch:true,origin:'enemy',kind:'contact',reason:'贴身挤压 × '+count,x:source.x,y:source.y})
}
g.Legion31={step,contact,schedule}
})(window);
