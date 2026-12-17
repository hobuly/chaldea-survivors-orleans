(function(g){
'use strict';
const pi=Math.PI,alive=e=>e.hp>0&&!e.retired;
const labels={line:'龙牙军团',army:'盾枪与旗手',dead:'尸潮奔袭',wolves:'狼群横穿',sky:'飞龙封路',bows:'五十弓手'};
// Fixed chapter appointments. New companies approach from one side, never in a closed ring.
const schedule=[
 [0,'line',100,0],[0,'line',50,0],[10,'wolves',22,1],[18,'dead',50,-1],[27,'sky',20,0],[37,'army',88,1],[49,'bows',50,-1],
 [60,'line',72,1],[67,'wolves',26,0],[76,'army',104,-1],[89,'sky',24,1],[95,'dead',50,0],[104,'bows',50,0],[112,'wolves',30,1],[121,'army',120,-1],[134,'dead',50,1],[142,'sky',26,0],[151,'bows',50,1],[158,'line',90,-1],[168,'wolves',24,1],[177,'army',130,0],[191,'dead',50,-1],[199,'bows',50,1],[207,'sky',28,-1],[217,'army',150,0],
 [251,'wolves',20,-1],[273,'dead',50,1],[296,'line',50,0],[321,'sky',20,-1],[342,'wolves',20,1],[374,'line',50,0],[410,'dead',50,-1],[438,'wolves',20,1]
];
function flow(s){return s.legions??={next:0,rng:(s.seed^33117)>>>0,groups:[],up:0,elite:0,total:0}}
function rnd(f){return (f.rng=(Math.imul(f.rng,1664525)+1013904223)>>>0)/4294967296}
function deploy(c,i,row){
 const {s}=c,m=s.party[0],f=flow(s),[at,kind,count,side]=row,t=s.time;
 const a=at===0?(i?1.38:0):(m.moving?m.angle:Math.floor(t/9)*2.4)+side*(s.difficulty==='training'?-1:1)*1.15;
 const dx=Math.cos(a),dy=Math.sin(a),cols=at===0?10:kind==='army'?12:kind==='wolves'?6:kind==='sky'?8:10;
 const group={id:i+1,kind,n:count,phase:'approach',at:t,dx,dy,flag:0,loss:0};
 f.groups.push(group);if(i<1000&&!s.boss.current)s.waveName=labels[kind];c.log('company',{id:i+1,formation:kind,count});
 if(at>0&&i<1000)c.notify(labels[kind]+' × '+count+(kind==='army'?' · 先斩旗手':''));
 for(let j=0;j<count;j++){
  const col=j%cols,row=Math.floor(j/cols);
  const lateral=(col-(cols-1)/2)*(kind==='sky'?58:at===0?46:41);
  const front=i>=1000?497:at===0?(i?414:116):kind==='bows'?495:kind==='wolves'?565:543;
  const d=front+row*(kind==='sky'?58:39)+3*Math.sin(j*3.2);
  const flag=kind==='army'&&j===Math.floor(count/(2*cols))*cols+6;
  const type=at===0&&j>=count-10?'skBow':flag?'banner':kind==='wolves'?'wolf':kind==='dead'?'zombie':kind==='sky'?(j%5?'wyvernLow':'wyvernFear'):kind==='bows'||kind==='army'&&j>=count-12?'skBow':'skSword';
  const e=c.spawn(type,m.x+dx*d-dy*lateral,m.y+dy*d+dx*lateral);
  e.angle=a+pi;e.squad=group.id;e.window=s.window;e.slot=j;e.next=t+.44+rnd(f)*.6;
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
// Reinforce the open flank only when the current groups have been thinned out.
function replenish(c,f){
 const s=c.s,t=s.time,boss=s.boss.current,upcoming=schedule[f.next];
 if(t<10||t-f.last<2||t>=449||t>=56&&t<60||t>=226&&t<242||t>=306&&t<312||t>=355&&t<362||t<f.reserveAt||upcoming&&upcoming[0]-t<2.25)return;
 if(boss&&(t-s.boss.spawned[boss]<3||s.enemies.some(e=>e.state==='absorb')))return;
 const m=s.party[0];let count=0,near=0;
 for(const e of s.enemies)if(alive(e)){
  count++;if((e.x-m.x)**2+(e.y-m.y)**2<290**2)near++
 }
 const limit=boss?18:t<45?42:t<100?58:76;
 if(count>limit||near>(boss?6:18))return;
 const reserve=upcoming&&upcoming[0]-t<4?upcoming[2]:0;
 const pack=boss?50:t<60?50:t<180?66:78;
 if(count+pack+reserve>s.cap-5)return;
 f.reinforced=(f.reinforced||0)+1;
 f.reserveAt=t+(boss?5.3:t<45?4:3.45);
 deploy(c,1000+f.reinforced,[t,f.reinforced%4===0?'dead':'line',f.reinforced%4===0?50:pack,f.reinforced%2?1:-1])
}
function step(c){
 const s=c.s,t=s.time,m=s.party[0],f=flow(s);
 if(s.frame%6)return;
 const live=s.enemies.filter(alive);
 for(const e of live){
  if(!e.squad||e.actions.length||e.stoneUntil>t||e.rescueId||e.holdUntil)continue;
  if((e.x-m.x)**2+(e.y-m.y)**2>1150**2||t-e.bornAt>34&&Math.hypot(m.x-e.x,m.y-e.y)>640)e.retired=true
 }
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
  const room=s.cap-s.enemies.filter(alive).length;
  let size=n;
  if(room<n){
   const min=kind==='army'?80:kind==='line'?50:n;
   const far=s.enemies.filter(e=>alive(e)&&e.squad&&t-e.bornAt>3&&!e.actions.length&&!e.rescueId&&!e.holdUntil&&!e.boss&&!(e.stoneUntil>t)&&Math.hypot(e.x-m.x,e.y-m.y)>760).sort((a,b)=>(b.x-m.x)**2+(b.y-m.y)**2-(a.x-m.x)**2-(a.y-m.y)**2);
   size=Math.min(n,room+far.length);
   if(size<min)break;
   for(let j=0;j<size-room;j++)far[j].retired=true
  }
  deploy(c,f.next++,[due,kind,size,side]);f.last=t
 }
 replenish(c,f)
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

