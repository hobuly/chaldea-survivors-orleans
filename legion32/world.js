(function(g){
'use strict';
const W=2400,H=1600,cell=32, cap=(x,a,b)=>Math.min(b,Math.max(a,x)),
 dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), sq=(x,y)=>x*x+y*y,
 near=(p,q,r)=>sq(p.x-q.x,p.y-q.y)<=r*r,live=e=>e.hp>0&&!e.retired,
 ground=e=>!(e.height>4),hero=s=>s.party[0], stone=(e,t)=>e.stoneUntil>t&&!e.boss,
 gear=(s,id)=>s.gear?.some(g=>g.id===id),sec=(s,d,origin)=>d*(origin==='hero'&&gear(s,'hearth')?1.4:1),
 small=e=>!e.boss&&!e.elite,now=c=>c.s.time;
function msg(s,text){s.signal=text;s.signalUntil=s.time+2}
// 贞德旗光（当前举旗 m.flag 与插地 m.fixed）对守军的保护判定。
// 与 heroes.js block() 对队长使用同一距离/扇区口径：width*.75，正面 ±1.47rad（1 号卡 ±2.28；24 号卡背后也挡）。
const hasCard=(m,n)=>!!m.cards?.[m.defId+'_'+n]||m.final===m.defId+'_'+n;
function flagShield(s,tgt,src,t){
 for(const m of s.party){
  if(m.defId!=='jeanne')continue;
  for(const f of [m.flag,m.fixed]){
   if(!f||!(f.end>t)||dist(f,tgt)>f.width*.75)continue;
   if(src){
    const a=Math.atan2(src.y-tgt.y,src.x-tgt.x),d=Math.abs(Math.atan2(Math.sin(a-f.angle),Math.cos(a-f.angle)));
    if(d>(hasCard(m,1)?2.28:1.47)&&!hasCard(m,24))continue
   }
   return f
  }
 }
 return null
}
function roadAt(a,b,f,w){
 const route=w.routes?.[a+'-'+b];
 if(route){const q=f*(route.length-1),i=Math.min(route.length-2,Math.floor(q));return route[i].map((v,k)=>v+(route[i+1][k]-v)*(q-i))}
 const p=w.zones.find(z=>z.id===a),q=w.zones.find(z=>z.id===b);
 if(a==='forest'&&b==='camp'){
  const line=[[440,380],[653,477],[716,640],[735,746],[850,848],[976,918],[1200,860]];
  const i=Math.min(5,Math.floor(f*6)),r=f*6-i;
  return line[i].map((v,j)=>v+(line[i+1][j]-v)*r)
 }
 if(a==='bridge'&&b==='camp'){
  const x=1240+(w.weather==='昨夜下雨'?38:0);
  return f<.32?[1040+(x-1040)*f/.32,380]:[x+(1200-x)*(f-.32)/.68+26*Math.sin(Math.PI*(f-.32)/.68),380+480*(f-.32)/.68]
 }
 if(a==='gate'&&b==='street')return [2090-270*f-43*Math.sin(f*Math.PI),670+510*f];
 const dy=(a==='forest'||a==='bridge')?0:30*Math.sin(f*Math.PI);
 return [p.x*(1-f)+q.x*f+24*Math.sin(f*Math.PI*2),p.y*(1-f)+q.y*f+dy]
}
function riverWidth(y,w){
 const bank=w?.weather==='昨夜下雨'?154:w?.weather==='旱天'?83:115;
 const end=Math.max(0,(y-624)/86);
 return bank*(y<148?Math.sqrt(Math.max(0,1-((y-148)/148)**2)):1)*Math.sqrt(Math.max(0,1-end*end))
}
function water(x,y,w){
 if(w?.country&&(x<0||x>=2400||y<0||y>=1600))return Country32.wet(x,y);
 const width=riverWidth(y,w);
 return y>=0&&y<710&&(y<314||y>=446)&&Math.abs(x-1040-55*Math.sin((y-380)/115))<width
}
function fuel(x,y,w){
 if(w.country&&(x<0||x>=W||y<0||y>=H))return Country32.field(x,y)>0||Country32.burnable(x,y);
 if(x<116||x>W-116||y<106||y>H-106||water(x,y,w))return false;
 if(Object.values(w.routes||{}).some(l=>l.some(([a,b])=>(x-a)**2+(y-b)**2<36**2)))return false;
 if(w.camp&&near(w.camp,{x,y},96))return false;
 if((w.buildings||[]).some(h=>Math.abs(h.x-x)<142&&Math.abs(h.y-y)<104))return false;
 // Lawn, meadow, forest floor and wheat all carry fire now; roads, water, camp and houses stay out.
 return true
}
// Layout gets its own random stream. Never consume combat randomness here.
function layout(w,seed){
 let state=seed>>>0;
 const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 w.seed=seed;w.routes={};w.farms=[];w.season=rnd()*6;
 let uid=-100;
 const add=(type,x,y,r,axis='')=>w.objects.push({uid:uid--,type,x,y,r,axis,broken:false,fallAt:0,fallUntil:0});
 // Fortified quarter built against the east and south boundaries. Two road portals.
 for(let i=0;i<=12;i++){
  const x=1680+58*i;
  if(i<=3||i>=10)add('wall',x,802,29,'h');
  add('wall',x,1570,29,'h')
 }
 add('tower',1938,802,55);add('tower',2176,802,55);
 for(let i=1;i<=13;i++){
  const y=802+i*55;
  if(i<=3||i>=9){
   add(i===10||i===11?'crack':'wall',1680,y,28,'v');
   if(w.branch==='城西墙已塌'&&(i===10||i===11))w.objects.at(-1).broken=true;
  }
  add('wall',2376,y,28,'v')
 }
 // The harbour route goes by the east bank, all paths are shaped before vegetation.
 for(const [a,b] of w.roads){
  const key=a+'-'+b,pts=[],amp=(rnd()-.5)*125;
  for(let i=0;i<=48;i++){
   const f=i/48,[x,y]=roadAt(a,b,f,w),u=Math.sin(Math.PI*f);
   let dx=0,dy=0;
   if(key==='gate-street'){dx=64*u;dy=amp*u*.14}
   else if(key==='field-forest'){dx=amp*u+25*Math.sin(f*Math.PI*2);dy=0}
   else if(key==='hill-gate'||key==='camp-field'||key==='forest-bridge'||key==='bridge-hill'){
    dy=(key==='forest-bridge'&&x>740||key==='bridge-hill'&&x<1300)?0:amp*u*(key==='forest-bridge'||key==='bridge-hill'?.5:.8)
   }else if(key==='street-camp')dy=amp*u*.28;
   else if(key==='hill-camp')dx=amp*u*.24;
   pts.push([x+dx,y+dy])
  }
  const valid=([x,y])=>!water(x,y,w)&&!w.objects.some(o=>!o.broken&&Math.hypot(o.x-x,o.y-y)<o.r+47);
  // Shape around fixed buildings using lateral samples. Smooth only safe points.
  for(let i=1;i<48;i++){
   if(valid(pts[i]))continue;
   const [x,y]=pts[i];let found=false;
   for(let d=6;d<165&&!found;d+=6)for(let j=0;j<12;j++){
    const p=[x+d*Math.cos(j*Math.PI/6),y+d*Math.sin(j*Math.PI/6)];
    if(valid(p)){pts[i]=p;found=true;break}
   }
  }
  for(let pass=0;pass<8;pass++)for(let i=1;i<48;i++){
   const q=pts[i].map((p,k)=>(pts[i-1][k]+2*p+pts[i+1][k])/4);
   if(valid(q))pts[i]=q
  }
  w.routes[key]=pts
 }
 const targets=[[489,382],[520,1110],[915,380],[1165,380],[2030,666],[1270,668],[1830,1150],[1494,445],[709,875],[992,824]];
 const lines=Object.values(w.routes).flat();
 // Door lanes connect to the closest reachable edge via a small grid.
 w.lanes=[];
 const grid=20,n=120,roadSet=new Set(lines.map(([x,y])=>Math.round(x/grid)+n*Math.round(y/grid)));
 for(const h of w.buildings){
  const start=Math.round(h.x/grid)+n*Math.ceil((h.y+58)/grid),prev=new Map([[start,-1]]),queue=[start];
  let goal=-1;
  for(const cur of queue){
   if(roadSet.has(cur)){goal=cur;break}
   for(const step of [-1,1,-n,n,-n-1,-n+1,n+1,n-1]){
    const next=cur+step,x=next%n*grid,y=Math.floor(next/n)*grid;
    if(prev.has(next)||x<60||y<90||y>1550||x>2330||water(x,y,w))continue;
    if(w.objects.some(o=>!o.broken&&Math.hypot(x-o.x,y-o.y)<o.r+23))continue;
    prev.set(next,cur);queue.push(next)
   }
  }
  if(goal===-1)continue;
  const lane=[];
  for(let cur=goal;cur!==-1;cur=prev.get(cur))lane.unshift([cur%n*grid,Math.floor(cur/n)*grid]);
  lane.unshift([h.x,h.y+2]);
  for(let pass=0;pass<4;pass++)for(let i=1;i<lane.length-1;i++){
   const [x,y]=lane[i].map((v,k)=>(lane[i-1][k]+2*v+lane[i+1][k])/4);
   if(!water(x,y,w)&&!w.objects.some(o=>!o.broken&&Math.hypot(x-o.x,y-o.y)<o.r+21))lane[i]=[x,y]
  }
  w.lanes.push(lane)
 }
 function grove(cx,cy,rx,ry,n){
  for(let trial=0;trial<120&&n;trial++){
   const x=Math.round(cx+(rnd()*2-1)*rx),y=Math.round(cy+(rnd()*2-1)*ry);
   if(x<94||x>2290||y<160||y>1500||water(x,y,w)||y<750&&x>804&&x<1290)continue;
   if(w.lanes.some(l=>l.some(([a,b])=>Math.hypot(a-x,b-y)<70)))continue;
   if(targets.some(([a,b])=>Math.hypot(a-x,b-y)<113)||lines.some(([a,b])=>Math.hypot(a-x,b-y)<114))continue;
   if(w.objects.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+(o.type==='tree'?108:106)))continue;
   if(w.buildings.some(h=>Math.abs(h.x-x)<234&&Math.abs(h.y-y)<266))continue;
   add('tree',x,y,27);w.objects.at(-1).variant=rnd()<.26?4:3;n--
  }
 }
 grove(415,409,398,348,12);grove(744,670,124,188,3);grove(1580,266,305,185,4);
 grove(2157,484,159,139,2);grove(975,1440,176,75,2);grove(161,1305,103,215,2);
 // Furlongs of uneven length, with narrow uncultivated seams between strips.
 const scale=w.weather==='昨夜下雨'?.9:w.weather==='旱天'?1.08:1;
 for(const [cx,cy,rx,ry,a] of [[307,1083,175,246,.24],[500,1344,347,173,-.15],[680,1020,155,140,-.39]]){
  const angle=a+(rnd()-.5)*.2,grow=1.4;
  w.farms.push({cx,cy,rx:rx*scale*grow,ry:ry*grow,co:Math.cos(angle),si:Math.sin(angle),phase:rnd()*6})
 }
}
function fieldAt(x,y,w){
 if(w.country&&(x<0||x>=W||y<0||y>=H))return Country32.field(x,y);
 if(x>965||y<765)return 0;
 for(const p of w.farms||[]){
  const u=(x-p.cx)*p.co+(y-p.cy)*p.si,v=(y-p.cy)*p.co-(x-p.cx)*p.si;
  const a=u/p.rx,b=v/p.ry;
  if(a*a*a*a+b*b*b*b>.97+.09*Math.sin(v*.033+p.phase)+.11*Math.sin(u*.025+p.phase))continue;
  const line=(u+666+9*Math.sin(v*.019+p.phase)+v*.13)%68;
  return line<6?0:line<11?1:line<48?2:3
 }
 return 0
}
function climate(w,t){
 const clock=((t/480*24+6)%24+24)%24;
 const sun=Math.sin((clock-6)*Math.PI/12),day=cap(.5+sun*1.15,0,1);
 const dusk=Math.max(0,1-Math.abs(sun)*2.8);
 const phase=clock<5?'深夜':clock<8?'清晨':clock<16?'白昼':clock<19?'黄昏':clock<22?'入夜':'深夜';
 const stage=w.weather==='昨夜下雨'?1:w.weather==='旱天'?2:0;
 const sequence=[['薄雾','晴朗','阵雨','晴朗','薄雾','晴朗'],['阵雨','薄雾','晴朗','阵雨','薄雾','晴朗'],['晴朗','晴朗','薄雾','晴朗','阵雨','薄雾']][stage];
 const idx=Math.floor(t/80)%6,sky=sequence[idx],last=sequence[(idx+5)%6],mix=t<80?1:cap((t%80)/10,0,1);
 const value=k=>(last===k?1-mix:0)+(sky===k?mix:0);
 return {day,dusk,night:1-day,sky,phase,rain:value('阵雨'),fog:value('薄雾'),hour:String(Math.floor(clock)).padStart(2,'0')+':'+String(Math.floor(clock*60)%60).padStart(2,'0')}
}


function init(c){
 const s=c.s;
 const zones=[['camp','旧井营地',1200,860],['field','沃库勒尔麦田',510,1130],['forest','汝拉林缘',440,380],['bridge','浅滩与旧桥',1040,380],['street','里昂废街',1820,1180],['hill','战场之丘',1570,370],['gate','奥尔良城门',2090,670]].map(([id,name,x,y])=>({id,name,x,y}));
 const roads=[['camp','field'],['field','forest'],['forest','bridge'],['bridge','camp'],['bridge','hill'],['hill','gate'],['gate','street'],['street','camp'],['hill','camp']];
 const fixed=s.seed===1217;
 const weather=fixed?'晴天':['晴天','昨夜下雨','旱天'][s.seed%3];
 const branch=fixed?'旧墙完好':['麦田倒车','城西墙已塌','林间有小路'][Math.floor(s.seed/7)%3];
 if(branch==="林间有小路")roads.push(["forest","camp"]);
 const w=s.world={zones,roads,weather,branch,objects:[],fires:[],ash:[],burnt:{},fronts:[],soldiers:[],rescue:null,
  camp:{x:1200,y:860,count:0,level:0,lit:false,damage:0,alarmAt:0,defendUntil:0,hintUntil:0},
  used:[],history:[],pending:[],flags:[],region:'camp',reroll:0,extraSupply:0,scouts:0,fireAt:{},nextGuard:0,scars:[]};
 function add(type,r,list){
  for(const [x,y] of list)w.objects.push({uid:c.uid(),type,r,x,y,broken:false,fallUntil:0,fallAt:0,angle:0})
 }
 add('cart',33,[[320,1020],[648,1280],[1665,222],[1500,925],[2040,1240]]);
 if(branch==='麦田倒车')add('cart',33,[[756,1140]]);
 // The house is drawn once, with three overlapping circles along its foundation.
 w.buildings=[];let fixture=-1;
 const foot=(type,x,y,r)=>w.objects.push({uid:fixture--,type,x,y,r,fixture:true,broken:false});
 function house(x,y,style){
  w.buildings.push({x,y,style});
  for(const dx of [-76,0,76])foot('house',x+dx,y-25,43)
 }
 house(154,796,0);house(1495,754,1);house(1885,1450,0);
 house(2180,1392,1);house(1300,1460,0);house(2134,360,0);
 house(1020,1260,1);
 foot('well',1120,801,34);
 foot('arch',1400,1170,23);foot('arch',1512,1170,23);
 foot('hay',356,1200,29);foot('hay',610,1406,29);
 if(g.Country32)w.country=1;
 layout(w,s.seed);
 // Join the inherited road network at walkable ground. No extra entrances through fortifications.
 let lanes=w.lanes,targets=Object.values(w.routes).flat().concat(lanes.flat());
 for(let [x,y] of [[0,0],[0,800],[400,0],[1200,0],[2000,0],[400,1600],[1200,1600],[2400,0]]){
  if(x===0||x===2400)y+=Wild30.lane(x,7+y/800);else x=x-400+Wild30.lane(y,2+Math.floor(x/800));
  const step=20,queue=[[x,y]],prev=[-1],seen=new Set();
  for(let n=0;n<queue.length;n++){
   const [a,b]=queue[n];
   if(targets.some(([u,v])=>(u-a)**2+(v-b)**2<28**2)){
    const route=[];for(let k=n;k>=0;k=prev[k])route.unshift(queue[k]);
    lanes.push(route);break
   }
   for(let [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){
    let u=a+dx*step,v=b+dy*step,key=Math.round(u)+'/'+Math.round(v);
    if(seen.has(key)||u<0||v<0||u>2400||v>1600)continue;seen.add(key);
    if(water(u,v,w)||w.objects.some(o=>!o.broken&&(u-o.x)**2+(v-o.y)**2<(o.r+32)**2))continue;
    queue.push([u,v]);prev.push(n)
   }
  }
 }
 c.log('terrain',{seed:s.seed,weather,branch})
}
// Nearby colliders are checked with short sweeps. A destroyed trunk may slow a pursuer once, never seal the route.
function breakOne(c,o,a,origin){
 const t=now(c);if(o.broken||o.fallAt)return;
 if(o.type==='crack'){
  o.broken=true;o.brokenAt=t;o.origin=origin;
  c.fx('crack',{x:o.x,y:o.y,radius:o.r,shape:'circle',color:'#d4c298'});
  c.log('breach',{uid:o.uid,origin,x:o.x,y:o.y});return
 }
 if(o.type!=='cart'&&o.type!=='tree')return;
 o.fallAt=t+.65;o.angle=a;o.origin=origin;
 o.x2=cap(o.x+Math.cos(a)*128,-1e7,1e7);o.y2=cap(o.y+Math.sin(a)*128,-1e7,1e7);
 const f=c.fx('timber',{x:o.x,y:o.y,x2:o.x2,y2:o.y2,angle:a,width:49,shape:'line',hit:o.fallAt,end:o.fallAt+.25,danger:true,color:'#f3ab6b'});
 o.actionId=f.actionId
}
function breakAt(c,x,y,r=80,angle=0,origin='hero'){
 for(const o of c.s.world.objects)if(!o.broken&&near(o,{x,y},r+o.r))breakOne(c,o,angle,origin)
}
function distanceToLine(p,a,b){
 const x=b.x-a.x,y=b.y-a.y,k=cap(((p.x-a.x)*x+(p.y-a.y)*y)/(sq(x,y)||1),0,1);
 return Math.hypot(p.x-a.x-k*x,p.y-a.y-k*y)
}
function timber(c){
 const s=c.s,t=s.time,m=hero(s);
 for(const o of s.world.objects){
  if(!o.fallAt||o.broken||t<o.fallAt)continue;
  o.broken=true;o.brokenAt=t;o.fallUntil=t+3;
  const b={x:o.x2,y:o.y2};
  if(near(b,s.world.camp,120))o.fallUntil=t;
  if(distanceToLine(m,o,b)<33)c.damage(4,null,{kind:'倒木与翻车',reason:o.type==='tree'?'倒木砸中队长':'马车滚向队长',origin:o.origin,x:o.x,y:o.y,actionId:o.actionId});
  for(const e of s.enemies)if(live(e)&&ground(e)&&small(e)&&distanceToLine(e,o,b)<28+(e.r||12)){
   e.stunUntil=Math.max(e.stunUntil||0,t+.5);move(c,e,Math.cos(o.angle)*48,Math.sin(o.angle)*48)
  }
 }
}
function move(c,e,dx,dy){
 const s=c.s,w=s.world,t=s.time,m=hero(s),player=e===m;
 const floating=e.height>4&&!stone(e,t),body=e.r||14;
 if(!floating&&!(e.slowUntil>t)&&water(e.x,e.y,w)&&!(player&&(e.waterFree||gear(s,'path')))){dx*=.84;dy*=.84}
 const mag=Math.hypot(dx,dy);if(!mag)return false;
 const n=Math.ceil(mag/16),a=Math.atan2(dy,dx);
 const fast=mag>6||e.state==='dash'||e.state==='dive'||e.state==='charge';
 let blocked=false;
 for(let j=0;j<n;j++){
  let x=e.x+dx/n,y=e.y+dy/n;
  function resolve(o,r){
   const px=x-o.x,py=y-o.y,d=Math.sqrt(sq(px,py));
   if(d>=r)return;
   blocked=true;
   const vx=d?px/d:-dx/mag,vy=d?py/d:-dy/mag;
   x=o.x+vx*r;y=o.y+vy*r;
   if(!player&&small(e)&&!fast&&Math.abs(vx*dy/mag-vy*dx/mag)<.2){const sign=e.uid%2?1:-1;x-=sign*vy*mag/n;y+=sign*vx*mag/n}
  }
  if(!player&&fast&&e.traits?.fly&&!stone(e,t)){
   // 飞龙/冠龙低掠（高速俯冲）撞上石化敌人：石像碎裂，来袭飞龙受 12 伤害并眩晕 0.9 秒。
   // 同一对物体 0.4 秒内只结算一次；高飞翼龙只在 fast 俯冲段参与，平地行走不触发。
   for(const p of s.enemies){
    if(p===e||!live(p)||!stone(p,t)||!ground(p))continue;
    const r=body+(p.r||16);
    if(sq(p.x-x,p.y-y)>=r*r)continue;
    if(!(e.stoneBumpId===p.uid&&e.stoneBumpUntil>t)){
     e.stoneBumpId=p.uid;e.stoneBumpUntil=t+.4;
     const f=c.fx('crack',{x:p.x,y:p.y,radius:(p.r||16)+16,shape:'circle',hit:t+.14,color:'#e6dcc4'});
     c.hit(p,p.hp,null,{kind:'飞龙撞石',reason:'飞龙撞碎石像',origin:'hero',actionId:f.actionId});
     const dealt=c.hit(e,12,null,{kind:'撞碎石像',reason:'飞龙撞上石化敌人',origin:'hero',actionId:f.actionId});
     e.stunUntil=Math.max(e.stunUntil||0,t+.9);
     if(dealt)c.log('statueRam',{by:e.uid,statue:p.uid,amount:dealt,origin:e.type});
    }
    resolve(p,r);break
   }
  }
  if(!floating&&!e.boss||e.type==='crown'&&fast){
   for(const o of c.crowd.around(x,y)){
    if(o.broken){
     if(e.type==='wolf'&&o.type==='crack'&&o.origin==='hero'&&near(e,o,o.r+4))e.breachAt=t;
     if(!player&&small(e)&&o.fallUntil>t&&o.stopped!==true&&distanceToLine(e,o,{x:o.x2,y:o.y2})<23){
      o.stopped=true;e.stunUntil=Math.max(e.stunUntil||0,t+.5)
     }
     continue
    }
    const r=body+o.r;
    if(Math.abs(o.x-x)>=r||Math.abs(o.y-y)>=r||sq(o.x-x,o.y-y)>=r*r)continue;
    if(fast&&!player&&(stone(e,t)||e.type==='crown'||e.type==='wolf'||e.traits?.heavy)){
     if(stone(e,t)&&o.type==='crack'&&!(e.bumpId===o.uid&&e.bumpUntil>t)){
      e.bumpId=o.uid;e.bumpUntil=t+.4;breakOne(c,o,a,'hero');
      c.hit(e,6,null,{kind:'撞墙崩角',reason:'石像撞开薄墙',origin:'hero'})
     }else if(o.type==='tree'||o.type==='cart')breakOne(c,o,a,'enemy')
    }
    if(!o.broken)resolve(o,r)
   }
   if(player&&!(m.passUntil>t)||!player&&fast){
    for(const p of s.enemies){
     if(p===e||!live(p)||!stone(p,t)||!ground(p))continue;
     const r=body+(p.r||16);
     if(sq(p.x-x,p.y-y)>=r*r)continue;
     if(player&&small(p)&&!p.traits?.heavy){
      if(m.pushTarget!==p.uid||t>m.pushLast+.09){m.pushTarget=p.uid;m.pushSince=t}
      m.pushLast=t;
      const k=Math.min(1,.25+Math.max(0,t-m.pushSince-.75)*1.6);
      if(!m.pushing){m.pushing=true;move(c,p,dx/n*k,dy/n*k);m.pushing=false}
     }
     resolve(p,r)
    }
   }
  }
  if(c.crowd.has(e)){if(c.crowd.move(e,x,y,fast)){blocked=true;break}}
  else{e.x=cap(x,-1e7,1e7);e.y=cap(y,-1e7,1e7)}
 }
 if(e.type==='wolf'&&e.breachAt&&t-e.breachAt<5&&near(m,e,66))c.record('被借走的路');
 if(blocked&&e.type==='crown'&&fast)e.stunUntil=Math.max(e.stunUntil||0,t+1.4);
 return blocked
}


// Fire ignition spreads through a bounded queue. A spent fuel tile stays in burnt even after its fire expires.
function wind(c,x,y,r,angle=0){
 const {world:w,time:t}=c.s;
 for(const f of w.fires)if(near(f,{x,y},r)){
  if(f.kind==='steam')f.end=Math.min(f.end,t+.1);
  const q=w.fronts.find(z=>z.uid===f.source);if(q)q.dir=Math.round(angle/(Math.PI/4)+8)%8
 }
}
function patch(c,x,y,r,kind,origin,delay,duration,source){
 const s=c.s,w=s.world,t=s.time;
 const f={x,y,r,kind,origin,start:t,hit:t+delay,end:t+delay+sec(s,duration,origin),source,actionId:c.uid()};
 w.fires.push(f);return f
}
function steam(c,x,y){
 const w=c.s.world;
 if(w.fires.some(f=>f.kind==='steam'&&near(f,{x,y},66)&&f.end>now(c)))return;
 patch(c,x,y,44,'steam','water',0,1.4);
 c.fx('steam',{x,y,radius:42,shape:'circle',color:'#acdcf5'})
}
function spreadCell(c,q,x,y){
 const w=c.s.world,key=x+','+y;
 if(q.left<=0||!fuel(x,y,w)||w.burnt[key])return false;
 const f=patch(c,x,y,23,'fire',q.origin,.6,3,q.uid);
 w.burnt[key]=true;f.flame=q.flame||'fire';f.fuel=true;q.left--;return true
}
function heat(s,e,origin){
 const t=s.time;
 if(!stone(e,t)&&!(e.hotUntil>t))return;
 if(e.crackAt||e.coolUntil>t)return;
 if(!(e.hotUntil>t))e.heatStart=t;
 e.heatStart??=t;e.hotUntil=t+2;e.heatOrigin=origin;
 if(origin==='enemy')e.heatBoss=s.enemies.find(z=>z.boss&&live(z)&&near(e,z,760))?.uid
}
function ignite(c,x,y,r=24,origin='hero',flame='fire'){
 const s=c.s,w=s.world,t=s.time;
 if(!Number.isFinite(x+y+r))return;
 for(const e of s.enemies)if(live(e)&&near(e,{x,y},r+(e.r||15)))heat(s,e,origin);
 if(water(x,y,w)){steam(c,x,y);return}
 if(near(w.camp,{x,y},86))return;
 const a=Math.floor(x/cell)*cell+16,b=Math.floor(y/cell)*cell+16,key=a+','+b;
 if(w.fireAt[key]>t||w.burnt[key]||w.fires.length>96)return;
 w.fireAt[key]=t+.55;
 if(fuel(a,b,w)){
  if(w.fronts.some(q=>q.left>0&&q.origin===origin&&near(q,{x,y},100)))return;
  const q={uid:c.uid(),x:a,y:b,origin,flame,left:climate(w,t).rain>.5?5:12,next:t+1.1,dir:Math.floor(c.rand()*8)};
  w.fronts.push(q);spreadCell(c,q,a,b)
 }else{
  // Brief scorch outside vegetation, separate from spreading wildfires.
  if(w.fires.some(f=>f.kind==='fire'&&near(f,{x,y},40)&&f.end>t))return;
  patch(c,x,y,cap(r,18,53),'fire',origin,.6,origin==='hero'?1:1.5).flame=flame
 }
}
function propagate(c){
 const s=c.s,w=s.world,t=s.time;
 for(const f of w.fires)if(f.fuel&&f.end<=t)w.ash.push({x:f.x,y:f.y});
 w.fires=w.fires.filter(f=>f.end>t);
 for(const q of w.fronts)if(q.next<=t&&q.left){
  q.next+=.5;
  const roots=w.fires.filter(f=>f.source===q.uid&&f.hit<=t).reverse();
  let added=false;
  for(const f of roots){
   for(let a=0;a<8;a++){
    const i=(q.dir+a)%8;
    if(spreadCell(c,q,f.x+[32,0,-32,0,32,-32,32,-32][i],f.y+[0,32,0,-32,32,32,-32,-32][i])){added=true;break}
   }
   if(added)break
  }
  if(!added)q.left=0
 }
 w.fronts=w.fronts.filter(q=>q.left>0);
 for(const mirror of s.mirrors||[])if(mirror.end>t){
  const f=w.fires.find(f=>f.kind!=='steam'&&f.end>t&&near(f,mirror,mirror.radius+f.r));
  if(f){f.end=t;mirror.end=t;steam(c,f.x,f.y)}
 }
}
function harm(c,e,n,kind,p){
 const meta={x:p.x,y:p.y,kind,reason:kind,origin:p.origin,ground:true,actionId:p.actionId};
 if(e===hero(c.s)){
  const dealt=c.damage(n,null,meta);
  if(dealt)c.log('hazard',{target:e.uid,cause:p.origin,via:p.kind,amount:dealt,...meta})
 }else c.hit(e,n,null,meta)
}
function burn(c,e){
 const s=c.s,w=s.world,t=s.time,m=hero(s);
 if(!ground(e)||e.groundTick>t||water(e.x,e.y,w))return;
 let fire;
 for(const f of w.fires)if(f.hit<=t&&t<f.end&&f.kind!=='steam'&&near(e,f,f.r)){
  if(f.kind==='lava'){fire=f;break}
  fire=f
 }
 if(!fire)return;
 e.groundTick=t+.5;
 if(e!==m)heat(s,e,fire.origin);
 if(e===m&&(w.safeZone?.end>t&&near(w.safeZone,e,95)))return;
 const lava=fire.kind==='lava',resist=e===m&&m.defId==='kiyohime';
 const base=e===m?(lava?5:2):(lava?9:4);
 harm(c,e,base*(resist?(lava?.4:.2):1),lava?'石像熔地':'地面灼烧',fire)
}
function fall(c,e){
 const s=c.s,t=s.time,m=hero(s);
 if(stone(e,t)&&!e.fallAt&&e.height>4&&!(e.fallLock>t)){
  e.fallAt=t+.5;e.fallLock=t+1.5;e.fallX=e.x;e.fallY=e.y;
  const f=c.fx('fall',{owner:e.uid,x:e.x,y:e.y,radius:68,shape:'circle',danger:true,hit:e.fallAt,end:e.fallAt+.22,color:'#d6d9eb'});
  e.fallFx=f.actionId
 }
 if(!e.fallAt)return;
 if(e.fallAt>t){
  if(e.fallFx){
   const f=s.fx.find(f=>f.actionId===e.fallFx);if(f){f.x=e.x;f.y=e.y}
  }
  return
 }
 const impact={x:e.x,y:e.y};
 c.crowd.altitude(e,0);e.fallAt=0;e.fallLock=t+1.5;e.stunUntil=Math.max(e.stunUntil||0,t+.6);
 let hits=0;
 for(const z of s.enemies)if(z!==e&&small(z)&&live(z)&&ground(z)&&near(impact,z,68)){
  if(c.hit(z,16,null,{kind:'飞龙坠地',origin:'hero',actionId:e.fallFx}))hits++
 }
 if(near(m,impact,68))c.damage(3,null,{kind:'坠地',reason:'停在石化飞龙的落点',origin:'hero',...impact,actionId:e.fallFx});
 if(hits&&water(impact.x,impact.y,s.world))c.record('桥下那声响');
 c.log('fall',{uid:e.uid,hits,...impact})
}
function quench(c,e){
 const s=c.s,t=s.time;
 if(!(e.hotUntil>t)||e.crackAt||!ground(e))return;
 const wet=water(e.x,e.y,s.world);
 const mirror=!wet&&(s.mirrors||[]).find(p=>p.end>t&&near(e,p,p.radius));
 if(!wet&&!mirror&&!(e.iceUntil>t))return;
 if(mirror)mirror.end=t;
 e.crackAt=t+.5;e.coolUntil=t+2;e.hotUntil=0;e.stoneUntil=Math.max(e.stoneUntil||0,t+.51);
 const f=c.fx('crack',{owner:e.uid,x:e.x,y:e.y,radius:132,shape:'circle',hit:e.crackAt,end:e.crackAt+.3,color:'#eaffff'});
 s.world.pending.push({x:e.x,y:e.y,uid:e.uid,origin:e.heatOrigin||'hero',kind:'热裂',at:e.crackAt,boss:e.heatBoss,wet,actionId:f.actionId});
 steam(c,e.x,e.y)
}
function shatter(c){
 const s=c.s,w=s.world,t=s.time;
 for(const p of w.pending)if(p.at<=t){
  for(const e of s.enemies)if(live(e)&&near(e,p,132)){
   const dealt=c.hit(e,e.uid===p.uid?e.hp:25,null,{kind:'热裂',reason:'灼热石像冷却碎裂',origin:p.origin,actionId:p.actionId});
   if(dealt&&p.wet&&e.boss&&e.uid===p.boss)c.record('雾散的时候')
  }
  c.log('shatter',p)
 }
 w.pending=w.pending.filter(p=>p.at>t)
}
function surfaces(c){
 const s=c.s,t=s.time,w=s.world;
 for(const e of s.enemies)if(live(e)){
  if(e.pullX||e.pullY){move(c,e,e.pullX||0,e.pullY||0);e.pullX=e.pullY=0}
  if(e.fallAt||stone(e,t))fall(c,e)
 }
 timber(c);propagate(c);
 for(const e of s.enemies)if(live(e)&&e.hotUntil>t)quench(c,e);
 shatter(c);
 for(const e of s.enemies)if(live(e)){
  if(w.fires.length)burn(c,e);
  if(e.hotUntil>t){
   const d=t-(e.heatStart??t);
   e.heatStage=d>=2.5?2:d>=.8?1:0;
   if(d>=2.5&&!(e.scorchAt>t)){e.scorchAt=t+.5;c.hit(e,4,null,{kind:'石像发白',origin:e.heatOrigin})}
  }else if(e.heatStart!=null){e.heatStage=0;delete e.heatStart}
 }
 burn(c,hero(s))
}
function onDeath(c,e){
 const s=c.s,w=s.world,t=s.time;
 if(e.worldDone)return;e.worldDone=true;
 credit(c,e);
 if(e.hotUntil>t&&!e.crackAt&&!e.boss)quench(c,e);
 if(e.crackAt||e.boss)return;
 if(e.hotUntil>t){
  const f=patch(c,e.x,e.y,52,'lava',e.heatOrigin||e.lastMeta?.origin||'hero',.65,3);
  c.log('melt',{uid:e.uid,x:e.x,y:e.y,actionId:f.actionId,origin:f.origin})
 }else if(stone(e,t))c.fx('crack',{x:e.x,y:e.y,shape:'circle',radius:31,color:'#d6d9eb'})
}


// Rescue notifications only start the deadline after the party arrives.
const encounters={
 cart:['马车卡在沟里',2,'靠近 3 秒或清掉三名车辙追兵'],
 wound:['树下的伤兵',1,'挡在伤兵身前或靠近 4 秒'],
 bridge:['桥两端的人',3,'接近任一桥头，等待守军会合'],
 bell:['钟楼没有响',2,'靠近 3 秒或清掉三名围兵'],
 field:['麦田里的旗',2,'接近断旗或引开两名追兵'],
 road:['道路相逢',2,'经过队伍后击败三名追兵']
};
function spawnRescue(c,index){
 const s=c.s,w=s.world,m=hero(s),t=s.time;
 const choices=[

  ...(w.cells||[]).map(q=>[q.type===1?'field':q.type===0?'wound':'cart',q.post.x-82,q.post.y+80]),['wound',489,382],['field',520,1110],['bridge',915,380],['bridge',1165,380],['bell',2030,666],
  ['cart',1270,668],['cart',1830,1150],['cart',1494,445],['cart',709,875]
 ].filter(([id,x,y])=>!water(x,y,w)&&!w.used.includes(id)&&near(m,{x,y},560)&&!w.objects.some(o=>!o.broken&&near(o,{x,y},o.r+28)));
 const nearby=choices.filter(([,x,y])=>near(m,{x,y},305));
 const pool=nearby.length?nearby:choices;
 let [id,x,y]=pool[Math.floor(c.rand()*pool.length)]||[w.used.includes('road')?'cart':'road',0,0];
 if(!x&&!y)for(let i=0;i<48;i++){
  const a=m.angle+Math.PI*(i*7%12)/6;
  const radius=[230,160,310,380][Math.floor(i/12)]||380; x=cap(m.x+radius*Math.cos(a),-1e7,1e7);y=cap(m.y+radius*Math.sin(a),-1e7,1e7);
  if(!water(x,y,w)&&!w.objects.some(o=>!o.broken&&near(o,{x,y},o.r+48))&&dist(m,{x,y})>100)break
 }
 if(water(x,y,w)||w.objects.some(o=>!o.broken&&near(o,{x,y},o.r+28))){
  const safe=w.zones.filter(o=>dist(o,m)>120).sort((p,q)=>dist(p,m)-dist(q,m))[0];
  x=safe.x;y=safe.y
 }
 const [name,n,note]=encounters[id];
 const r=w.rescue={uid:c.uid(),id,x,y,name,n,note,progress:0,rank:0,start:0,hintUntil:t+2,until:index?228:126,hp:18,hits:0,marks:[],downUntil:0,revive:0,ready:0};
 if(id==='bridge')r.otherX=x===915?1165:915;
 w.used.push(id);msg(s,name+' · '+note);
 c.log('offer',{id,x,y,until:r.until})
}
function arrive(c,z){
 const s=c.s,w=s.world,b=w.camp,t=s.time;
 z.state='home';z.homeAt=t;
 z.x=b.x+Math.cos(z.slot*2.4)*110;z.y=b.y+Math.sin(z.slot*2.4)*92;
 z.baseX=z.x;z.baseY=z.y;
 b.count++;b.lit=b.damage<3;
 const level=b.count>=5?3:b.count>=3?2:1;
 if(level>b.level){
  b.level=level;b.hintUntil=t+2;
  msg(s,['','旧井点灯 · 回井可取补给','帐篷搭好 · 受伤时回井包扎','营地立旗 · 老兵准备支援'][level])
 }
 c.fx('rescue',{x:b.x,y:b.y,shape:'ring',radius:59,color:'#ffd675'});
 c.log('home',{uid:z.uid,count:b.count,level})
}
function complete(c,r){
 const s=c.s,t=s.time,w=s.world,m=hero(s);
 let reward='';
 if(r.id==='cart'){
  if(m.hp<m.maxHp){c.heal(m.maxHp*.12);reward='恢复生命'}
  else{m.shield=(m.shield||0)+12;reward='获得 12 点护盾'}
 }else if(r.id==='wound'){
  let xp=0;
  for(const d of s.drops)if(Math.abs(d.x-m.x)<=(s.viewW||1280)/2&&Math.abs(d.y-m.y)<=(s.viewH||720)/2){
   d.x=m.x;d.y=m.y;xp+=d.xp||0
  }
  reward='收拢视野内经验';c.log('bell',{xp})
 }else if(r.id==='bridge'){
  w.flags.push({x:r.x,y:r.y},{x:r.otherX,y:r.y});
  w.reroll=1;reward='下次可换一项候选'
 }else if(r.id==='bell'){
  if(m.np>=100)w.bank=25;else m.np=Math.min(100,m.np+25);
  w.warnElite=t;reward='钟声带来 25 NP'
 }else if(r.id==='field'){
  c.heal(m.maxHp*.1);w.safeZone={x:r.x,y:r.y,end:t+10};reward='恢复生命，旗边暂时安全'
 }else{w.extraSupply=1;reward='下次多一件补给可选'}
 for(let i=0;i<r.n;i++){
  const slot=w.soldiers.length;
  const follow=i===0&&r.id!=='wound'&&w.soldiers.filter(z=>z.state==='follow'&&z.hp>0).length<2;
  const veteran=i===0&&r.id==='road';
  const z={uid:c.uid(),x:r.x+i*28,y:r.y,slot,hp:32,maxHp:32,xp:veteran?2:0,rank:veteran?1:0,
   state:follow?'follow':'return',rescuedAt:t,location:r.name,injuries:0,events:[],
   jeanneSaved:s.party.some(a=>a.defId==='jeanne'),
   until:t+(follow?22:cap(dist(r,w.camp)/195,2,14)),shotAt:t+.1,lastWave:-1};
  w.soldiers.push(z)
 }
 c.fx('rescue',{x:r.x,y:r.y,shape:'ring',radius:80,color:'#74efc5'});
 c.log('rescue',{id:r.id,count:r.n,reward,x:r.x,y:r.y});msg(s,r.name+' · '+reward);
 w.history.push({id:r.id,x:r.x,y:r.y,at:t,count:r.n,reward});w.rescue=null
}
function credit(c,e){
 const w=c.s.world,r=w.rescue;
 if(!r?.start||!small(e)||e.retired)return;
 if(e.rescueId===r.uid||r.id==='road'&&r.passed&&near(hero(c.s),e,490))r.hits++
}
function rescue(c,dt){
 const {s}=c,w=s.world,t=s.time,m=hero(s);
 if(w.bank&&m.np<100){m.np=Math.min(100,m.np+w.bank);w.bank=0}
 if(w.warnElite&&s.enemies.some(e=>live(e)&&e.elite&&e.spawnedAt>=w.warnElite)){
  w.warnElite=0;msg(s,'钟楼示警 · 精英来袭')
 }
 if(!w.used.length&&t>=60&&t<126)spawnRescue(c,0);
 if(w.used.length<2&&!w.rescue&&t>=180&&t<228)spawnRescue(c,1);
 const r=w.rescue;if(!r)return;
 if(t>=r.until){w.rescue=null;c.log('leave',{id:r.id,active:!!r.start});return}
 const d=Math.min(dist(m,r),r.otherX?Math.hypot(m.x-r.otherX,m.y-r.y):Infinity);
 if(!r.start&&d<=154){
  r.start=t;r.until=t+20;msg(s,r.note);
  c.log('approach',{id:r.id,x:r.x,y:r.y})
 }
 if(!r.start)return;
 if(r.downUntil){
  if(d<64)r.revive+=dt;
  if(r.revive>=1){r.hp=13;r.downUntil=0;r.restored=true;msg(s,'守军重新站了起来')}
  else if(r.downUntil<=t){w.rescue=null;return}
  else{r.progress=r.revive;return}
 }
 let contact=false,shielded=false,drawn=0;
 for(const e of s.enemies)if(live(e)&&small(e)){
  const range=dist(r,e);
  if(r.marks.length<3&&range<370&&e.rescueId!==r.uid&&r.id!=='road'){
   e.rescueId=r.uid;r.marks.push(e.uid)
  }
  if(e.rescueId===r.uid&&range>290&&near(e,m,220))drawn++;
  if(range<39&&ground(e)&&!stone(e,t))contact=true;
  if(r.id==='wound'&&d<128&&range<290&&range>d&&distanceToLine(m,r,e)<36)shielded=true
 }
 if(contact&&!(s.friendlyWard>t)&&t-r.start>=6&&!(r.hurtAt>t)){
  r.hurtAt=t+1;r.hp-=6;
  if(r.hp<=0){
   if(r.restored){w.rescue=null;return}
   r.downUntil=t+6;r.until=Math.max(r.until,r.downUntil);r.progress=0;msg(s,'守军倒地 · 靠近 1 秒救起');return
  }
 }
 if(r.id==='bridge'){
  if(d<=77&&!r.meet)r.meet=t;
  if(r.meet)r.progress=(t-r.meet)/2.2
 }else if(r.id==='field'){
  const burning=w.fires.some(f=>f.kind!=='steam'&&near(f,r,58)&&t>=f.hit&&t<f.end);
  r.progress=d<=65&&!burning?1:(drawn+r.hits)/2
 }else if(r.id==='road'){
  if(d<90)r.passed=true;r.progress=r.passed?r.hits/3:0
 }else{
  if(d<=68)r.ready+=dt;
  r.progress=r.id==='wound'?(shielded?1:r.ready/4):Math.max(r.ready/3,r.hits/3)
 }
 if(r.progress>=1)complete(c,r)
}


function walk(p,x,y,speed,dt){
 const d=Math.hypot(x-p.x,y-p.y),k=Math.min(1,speed*dt/(d||1));
 p.x+=(x-p.x)*k;p.y+=(y-p.y)*k
}
function wound(c,z,amount,e){
 const t=now(c);
 if(z.hurtUntil>t||z.hp<=0||c.s.friendlyWard>t)return;
 const wf=flagShield(c.s,z,e,t);
 if(wf){wf.caught=true;z.hurtUntil=t+1.4;c.log('soldierWard',{uid:z.uid,by:e?.uid||0});return}
 z.hurtUntil=t+1.4;z.hp=Math.max(0,z.hp-amount);z.injuries++;
 if(z.hp<=0){z.state='dead';z.lostAt=t}
 c.log('soldierHit',{uid:z.uid,by:e.uid,hp:z.hp,amount})
}
function promote(c,z){
 const s=c.s;
 if(z.lastWave!==s.window){
  z.lastWave=s.window;z.xp++;
  z.events.push({at:s.time,wave:s.window})
 }
 const rank=z.xp>=4&&(z.helped||z.boss)?2:z.xp>=2?1:0;
 if(rank>z.rank){z.rank=rank;z.events.push({at:s.time,rank});c.log('promote',{uid:z.uid,rank});msg(s,rank===2?'守军升为小队长':'新兵升为老兵')}
}
function aid(c,dt){
 const s=c.s,t=s.time,w=s.world,m=hero(s),b=w.camp;
 let count=0;
 for(const z of w.soldiers){
  if(!z.hp)continue;
  // Monster-style lure steering: guards pull only a bounded subset, never the whole wave.
  let pulled=0;
  for(const e of s.enemies)if(live(e)&&small(e)&&!e.boss&&near(z,e,z.state==='home'?255:320)){
   if(e.guardLure&&e.guardLure!==z.uid&&e.guardLureUntil>t)continue;
   if(e.lureUntil>t&&e.guardLure!==z.uid)continue;
   e.guardLure=z.uid;e.guardLureUntil=t+.35;e.lureX=z.x;e.lureY=z.y;e.lureUntil=Math.max(e.lureUntil||0,t+.3);
   if(++pulled>=1)break
  }
  if(z.state==='breakout'){
   if(t>=z.breakoutUntil||z.hp<=0){
    z.hp=0;z.state='dead';z.lostAt=t;msg(s,'守军断后 · 已牺牲');c.log('soldierSacrifice',{uid:z.uid,x:z.x,y:z.y});continue
   }
   let drag=0;
   for(const e of s.enemies)if(live(e)&&small(e)&&!e.boss&&near(z,e,380)){
    if(e.guardLure&&e.guardLure!==z.uid&&e.guardLureUntil>t)continue;
    if(e.lureUntil>t&&e.guardLure!==z.uid)continue;
    e.guardLure=z.uid;e.guardLureUntil=t+.45;e.lureX=z.x;e.lureY=z.y;e.lureUntil=t+.45;
    if(++drag>=3)break
   }
   walk(z,z.x+Math.cos(z.breakoutAngle||0)*260,z.y+Math.sin(z.breakoutAngle||0)*260,440,dt);
   continue
  }
  // If surrounded, the guard sacrifices itself outward, dragging a few monsters off the party.
  let close=0;
  for(const e of s.enemies)if(live(e)&&small(e)&&!e.boss&&near(z,e,126))close++;
  const breaking=w.soldiers.some(o=>o!==z&&o.state==='breakout'&&o.hp>0);
  if(!z.sacrifice&&close>=6&&!breaking){
   z.sacrifice=true;z.state='breakout';z.breakoutUntil=t+2.2;
   let ax=z.x-m.x,ay=z.y-m.y;if(!Math.hypot(ax,ay)){ax=Math.cos(z.uid||1);ay=Math.sin(z.uid||1)}
   z.breakoutAngle=Math.atan2(ay,ax);msg(s,'守军被围 · 牺牲断后');c.log('soldierBreakout',{uid:z.uid,x:z.x,y:z.y,around:close});continue
  }
  if(z.state==='follow'&&t>=z.until){z.state='return';z.until=t+cap(dist(z,b)/210,2,14)}
  if(z.state==='return'){
   if(t>=z.until||near(z,b,65))arrive(c,z);else walk(z,b.x,b.y,210,dt);
   continue
  }
  if(z.state==='home'){
   // 最新授权：终战首领为 rulerAlter（法夫纳→吉尔→黑贞），小队长只在终战动员。
   if(z.rank===2&&!z.returned&&s.enemies.some(e=>e.type==='rulerAlter'&&live(e))){
    z.state='help';z.returned=true;z.until=t+18;z.x=cap(m.x-90,-1e7,1e7);z.y=cap(m.y+82,-1e7,1e7);
    c.record('不必等我')
   }else if(!(b.defendUntil>t)&&!(t%9<3&&near(z,m,300)))continue
  }
  if(z.state==='help'&&t>=z.until){z.state='home';z.x=z.baseX;z.y=z.baseY;continue}
  if(z.state==='follow'||z.state==='help'){
   const tx=cap(m.x+(count%2?72:-72),-1e7,1e7),ty=cap(m.y+65+Math.floor(count/2)*42,-1e7,1e7);count++;
   if(!near(z,m,610)){z.x=tx;z.y=ty}
   walk(z,tx,ty,319,dt)
  }
  if(z.rank>0){
   if(w.rescue?.start&&w.rescue.downUntil>t&&near(w.rescue,z,150)){w.rescue.revive=1;z.helped=true}
   const friend=w.soldiers.find(p=>p!==z&&p.hp>0&&p.hp<=16&&!p.aided&&near(p,z,150));
   if(friend){friend.hp+=12;friend.aided=true;friend.x=z.x;friend.y=z.y;z.helped=true}
   const danger=s.fx.find(f=>f.danger&&f.hit>t&&f.hit<t+1.1&&near(f,z,(f.radius||65)+50));
   if(danger)walk(z,cap(z.x+(danger.x>z.x?-85:85),-1e7,1e7),z.y,275,dt)
  }
  if(z.shotAt>t)continue;
  z.shotAt=t+.15;
  let target,range=233;
  for(const e of s.enemies)if(live(e)&&near(z,e,range)){
   range=dist(z,e);target=e
  }
  if(!target)continue;
  if(ground(target)&&range<39&&!stone(target,t)&&!(target.stunUntil>t))wound(c,z,target.boss?10:4,target);
  if(!z.hp)continue;
  if(target.boss)z.boss=true;
  if(z.rank===2&&!(w.guardUntil>t)&&!(z.callAt>t)){
   z.callAt=t+18;w.guardUntil=t+4;w.caller=z.uid;msg(s,'小队长号召增援');
   for(const partner of w.soldiers)if(partner!==z&&partner.hp&&partner.state==='home'){
    partner.state='help';partner.until=t+4;partner.x=z.x;partner.y=z.y;break
   }
  }
  z.shotAt=t+(z.rank?1.16:1.48);
  const action=c.fx('guard',{owner:z.uid,target:target.uid,x:z.x,y:z.y,x2:target.x,y2:target.y,shape:'line',width:3,end:t+.18,color:'#8fd0f9'});
  const hit=c.hit(target,3+z.rank*1.8+(w.caller===z.uid&&w.guardUntil>t?3:0),m,{kind:'守军协防',origin:'hero',actionId:action.actionId});
  if(hit)promote(c,z)
 }
}
function camp(c){
 const s=c.s,w=s.world,b=w.camp,t=s.time,m=hero(s),d=dist(m,b);
 if(!b.count){if(d>240)b.left=true;return}
 if(d>=98)b.away=true;
 if(d<98&&b.lit){
  if(b.left)c.record('井边那盏灯');
  if(!b.waterUsed){
   b.waterUsed=true;b.away=false;
   if(m.hp<m.maxHp)c.heal(m.maxHp*.18);else m.shield=(m.shield||0)+12;
   msg(s,'井水补给已领取')
  }else if(b.level>=2&&!b.wrapUsed&&b.away&&m.hp<m.maxHp){
   b.wrapUsed=true;c.heal(m.maxHp*.22);msg(s,'守军为你包扎')
  }
 }
 // 5 人立旗后的“终战支援”跟随实际终战首领：最新顺序为法夫纳→吉尔→黑贞(rulerAlter)。
 // 旧写法 t>=360 会在吉尔尚未倒下时提前派兵，等黑贞真正入场时老兵已回营。
 if(b.level===3&&!b.called&&s.enemies.some(e=>e.type==='rulerAlter'&&live(e))){
  b.called=true;
  for(const z of w.soldiers.filter(z=>z.hp&&z.state==='home').sort((a,b)=>b.rank-a.rank).slice(0,2)){
   z.state='help';z.until=t+26;z.x=m.x;z.y=m.y+95
  }
 }
 if(d<355&&!b.alarmAt&&s.enemies.some(e=>live(e)&&small(e)&&near(b,e,280))){
  b.alarmAt=t;b.defendUntil=t+14;
  b.raids=s.enemies.filter(e=>live(e)&&small(e)&&ground(e)&&near(b,e,450)).slice(0,3).map(e=>e.uid);
  if(!b.raids.length){b.alarmAt=b.defendUntil=0;return}
  msg(s,'井边灯火摇晃 · 守军迎战');
  c.fx('guard',{x:b.x,y:b.y,radius:139,shape:'ring',end:t+2,color:'#f5ac51'})
 }
 if(b.alarmAt&&t>=b.alarmAt+2&&b.defendUntil>t){
  for(const e of s.enemies)if(live(e)&&b.raids.includes(e.uid)){
   const a=b.raids.indexOf(e.uid)*2.1;
   e.lureX=b.x+75*Math.cos(a);e.lureY=b.y+75*Math.sin(a);e.lureUntil=t+.15;
   if(!(s.friendlyWard>t)&&!stone(e,t)&&!(e.stunUntil>t)&&near(b,e,114)&&!e.campHit){
    e.campHit=true;b.damage++;e.lureUntil=0;
    const z=w.soldiers.find(z=>z.hp>0&&z.state==='home');if(z)wound(c,z,6,e);
    if(b.damage>=3){b.lit=false;msg(s,'营地暂时熄灯')}
   }
  }
 }
 if(!b.lit&&b.count&&t>=b.defendUntil&&!s.enemies.some(e=>live(e)&&near(b,e,195))&&w.soldiers.some(z=>z.hp)){
  b.lit=true;b.damage=0;msg(s,'守军修复了营地')
 }
}
function wardHeal(c,dt){
 const s=c.s,t=s.time;
 if(!s.party.some(m=>m.defId==='jeanne'))return;
 for(const z of s.world.soldiers){
  if(!z.hp||z.hp>=z.maxHp)continue;
  if(!flagShield(s,z,null,t))continue;
  z.hp=Math.min(z.maxHp,z.hp+2*dt);z.wardHealedAt=t
 }
}
function step(c,dt){
 const s=c.s,w=s.world,m=hero(s);
 if(!w.zones||!m)return;
 let zone=w.zones[0];for(const z of w.zones)if(near(m,z,dist(zone,m)))zone=z;
 w.region=Wild30.name(w)==='奥尔良'?zone.id:'out';
 surfaces(c);rescue(c,dt);aid(c,dt);wardHeal(c,dt);camp(c)
}

g.O27World={climate,fieldAt,riverWidth,roadAt,init,move,water,fuel,ignite,wind,breakAt,step,onDeath};
})(window);
