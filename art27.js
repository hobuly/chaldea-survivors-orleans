(function(){
'use strict';
const TAU=Math.PI*2,{sin,cos,round,abs,min,max,floor}=Math,clamp=(x,l,h)=>min(h,max(l,x));
const A={},pictures=['orleans','dead_tree','dragon','stone_wall','cart_wreck','banner_torn','column_ruin','ruin_arch','brazier','church_far'];
const ready=Promise.all([...pictures.map(n=>{let p=A[n]=new Image;p.src=asset27('assets/'+n+'.png');return p.decode()}),CS.Motion23.ready]);
const cuts=[[19,25,482,461],[517,66,491,406],[1026,65,493,390],[16,547,405,430],[495,529,489,421],[1015,547,503,434]];
let c,land,wref,low,t,debug,camX,camY,vw,vh,zoom;
const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))};
function oval(x,y,w,h,col,edge=0){c.beginPath();c.ellipse(x,y,max(0,w),max(0,h),0,0,TAU);if(edge){c.strokeStyle=col;c.lineWidth=edge;c.stroke()}else{c.fillStyle=col;c.fill()}}
function path(pts,color,width=1,fill=false){c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);if(fill){c.fillStyle=color;c.fill()}else{c.lineWidth=width;c.strokeStyle=color;c.stroke()}}
function label(s,x,y,size,color='#fff8dc'){c.font='bold '+size+'px "Microsoft YaHei",sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#0d1729cf';c.strokeText(s,x,y);c.fillStyle=color;c.fillText(s,x,y)}
function star(x,y,r,color){box(x-r,y-1,2*r+1,2,color);box(x-1,y-r,2,r*2+1,color);box(x-2,y-2,5,5,'#fff7db')}
function art(n,x,y,w,h){if(typeof n==='number')c.drawImage(A.orleans,...cuts[n],round(x-w/2),round(y-h),w,h);else c.drawImage(A[n],round(x-w/2),round(y-h),w,h)}
function terrain(s){
 const prev=c;land=document.createElement('canvas');land.width=1200;land.height=800;c=land.getContext('2d');c.imageSmoothingEnabled=false;wref=s.world;
 let seed=599,r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const grass=['#3b593f','#496641','#526f44','#587745','#637d47','#70864e'];
 for(let y=0;y<800;y+=3)for(let x=0;x<1200;x+=3){
  let k=clamp(floor(2.2+sin(x/43)*.73+cos(y/29)*.65+sin((x+y)/65)*.7+sin(x/9+y/11)*.48+r()*1.4),0,5);
  box(x,y,3,3,grass[k])
 }
 for(let j=0;j<18000;j++){let x=r()*1200,y=r()*800;box(x,y,3+r()*4,1,j%2?'#abcdef16':'#19374732');if(j%5===0){box(x+1,y-1,1,2,'#b6cc7260');box(x+3,y-2,1,3,'#c4da6a60')}}
 for(let [x,y,w,h] of [[238,555,170,112],[820,120,138,63],[655,710,196,91]]){
  for(let u=-w;u<w;u+=37)for(let v=-h;v<h;v+=23)if(r()>.13)art(1,x+u+r()*9,y+v,54,39)
 }
 for(let [x,y] of [[1118,450],[948,640],[887,557],[1130,259],[830,650],[1063,385],[355,107],[750,69],[120,703]]){
  art(2,x,y,96,73);box(x-50,y-2,90,2,'#34251940')
 }
 for(let j=0;j<280;j++){const x=80+r()*245,y=68+r()*242;oval(x,y,13,7,'#1a34345c');for(let k=0;k<4;k++){const v=18-k*3;path([x-v,y-k*7,x,y-k*7-23,x+v,y-k*7],['#1b3c37','#285141','#366346','#547747'][k],0,true)}}
 const zones=s.world.zones,roads=s.world.roads;
 for(let edge=1;edge>=0;edge--)for(let [p,q] of roads){
  const a=zones.find(z=>z.id===p),b=zones.find(z=>z.id===q);if(!a||!b)continue;
  for(let i=0;i<=100;i++){let j=i*.01,x=(a.x*(1-j)+b.x*j)/2+sin(j*6.28)*12,y=(a.y*(1-j)+b.y*j)/2+sin(j*3.14)*15;
   if(edge){oval(x,y,34+r()*3,32+r()*2,'#8a754f');continue}oval(x,y,31,29,'#9c845a');
   for(let k=0;k<16;k++)box(x+r()*66-33,y+r()*63-32,r()*5+1,1,r()>.5?'#735d41aa':'#e5ca8366')
  }
 }
 for(let [p,q] of roads){
  let a=zones.find(z=>z.id===p),b=zones.find(z=>z.id===q);
  for(let i=0;i<480;i++){let j=r(),x=(a.x*(1-j)+b.x*j)/2+sin(j*6.28)*12,y=(a.y*(1-j)+b.y*j)/2+sin(j*3.14)*15;
   box(x+r()*52-26,y+r()*50-25,r()*5+1,1,r()>.5?'#735d41aa':'#e5ca8366')}
 }
 for(const [x,y] of [[132,178],[290,132],[970,736],[903,507],[1093,620],[847,580],[816,302],[408,605],[210,319],[93,686]])art(0,x,y,106,97);
 for(let y=0;y<=358;y+=2)for(let x=396;x<=641;x+=2){
  if(O27World.water(x*2,y*2,s.world)){
   let m=abs(x-520-27.5*sin((y-190)/57.5));box(x,y,2,2,m>51?'#7cac91':m>43?'#589b99':'#388292');
   if(r()<.055)box(x,y,r()*7+1,1,'#a8eee455')
  }
 }
 for(let y=159;y<=220;y+=6)for(let x=438-(y%12);x<610;x+=18){box(x,y,18,6,'#544940');box(x,y,17,5,r()>.4?'#a19885':'#857e71');box(x,y,17,1,'#b7b29a')}
 for(let y of [157,224])for(let x=432;x<=610;x+=17){box(x,y,16,6,'#353442');box(x,y-2,16,5,'#948777');box(x,y-2,16,1,'#dcceab')}
 for(let x of [437,604])for(let y of [157,224]){box(x-5,y-9,10,15,'#443947');box(x-4,y-10,8,12,'#b3aba1');box(x-6,y-12,12,4,'#e2d39f')}
 for(let j=0;j<2000;j++){let x=r()*1200,y=r()*800;if(!O27World.water(x*2,y*2,s.world)){box(x,y,2,2,j%3?'#2b443e4a':'#dcc59547');if(j%6===0)box(x,y-1,2,1,'#ffe7b47a')}}
 box(0,0,1200,800,'#101c3342');c=prev
}
function well(w){
 const x=1136,y=824,l=w.camp.level;
 c.save();c.translate(x,y);oval(0,1,53,15,'#1725376b');
 oval(0,-4,36,15,'#403943');box(-35,-24,70,20,'#73685b');
 for(let i=0;i<3;i++)for(let j=-2;j<=2;j++)box(j*13-6+(i%2)*3,-21+6*i,12,5,(j+i)%2?'#9b9285':'#bca984');
 oval(0,-23,36,13,'#d7c6a6');oval(0,-23,26,8,'#283748');oval(0,-21,21,5,'#42738a');
 for(let i of [-28,24]){box(i,-72,6,48,'#53382e');box(i,-72,2,47,'#b6824e')}
 box(-26,-57,51,5,'#472f23');box(1,-54,2,31,'#c99860');
 path([-44,-67,0,-89,44,-67,44,-62,-44,-62], '#33293a',0,true);
 for(let j=0;j<4;j++){let v=9+j*10;box(-v,-85+j*5,v*2,5,j%2?'#994c34':'#c67343');box(-v,-85+j*5,v*2,1,'#ffc06b')}
 if(l>=1){box(48,-47,3,44,'#412a2a');box(45,-48,10,14,w.camp.lit?'#ffb344':'#322c33');if(w.camp.lit)star(50,-41,9,'#ffda75')}
 if(l>=2){path([-116,6,-87,-46,-56,6],'#dfcc93',0,true);path([-96,6,-87,-26,-77,6],'#604249',0,true)}
 if(l>=3){box(78,-97,4,96,'#764237');path([80,-94,124,-88,115,-75,126,-67,80,-71],'#3a6bbb',0,true);star(98,-80,6,'#fff8ad')}
 if(w.camp.defendUntil>t)label('营地受袭',0,-102,16,'#ff886c');
 c.restore()
}
function prop(o,m){
 let {x,y,r,type:k}=o;
 c.save();c.translate(x,y);
 if(o.broken){
  if(k==='tree'){c.rotate(o.angle||0);box(-7,-8,75,16,'#51382c');box(-6,-7,73,5,'#9a6d46');box(62,-6,6,12,'#d2ab73')}
  else for(let i=0;i<9;i++){box(sin(i*8)*r,cos(i*3)*13,10+i%4,7,i%2?'#7f735e':'#4f4844')}
 }else{
  if(abs(m.x-x)<r+26&&m.y<y+16&&m.y>y-170)c.globalAlpha=.38;
  oval(0,2,r+8,9,'#11241f60');
  if(k==='tree'){
   art('dead_tree',0,0,92,125);for(let i=0;i<15;i++){let x=36*sin(i*18),y=-88+21*cos(i*7);for(let b=0;b<8;b++){let v=8+Math.round(sin(b*.44)*6)*3;box(x-v,y+b*6-24,2*v,7,['#618149','#557844','#3d663c','#39603e','#31583a','#294e38','#244535','#1b3f34'][b]);if(b<4)box(x-v+3+(i*3+b*7)%13,y+b*6-25,7,4,b<1?'#97ac5e':'#678d46')}}
  }else if(k==='cart')art('cart_wreck',0,0,98,74);
  else if(k==='tower')art(2,0,0,150,119);
  else if(k==='crack')path([-r,-1,-5,4,1,-6,11,3,r,-7],'#473934',5);
  else{let v=max(25,r);box(-v,-29,v*2,33,'#403940');for(let j=0;j<3;j++)for(let u=0;u<4;u++){box(-v+u*v/2,-31+j*10,v/2-1,9,(u+j)%2?'#999280':'#81776b');box(-v+u*v/2,-31+j*10,v/2,2,'#dac49a')}}
 }
 c.restore()
}
const enemies={skSword:'剑骷髅',skBow:'弓骷髅',zombie:'中世兵僵尸',wolf:'狼人',wyvernLow:'双足飞龙',wyvernFear:'恐惧飞龙',wyvernDemon:'恶魔飞龙',shade:'影从者',banner:'缺旗手',crown:'焦冠幼龙',alpha:'逆风领狼',bell:'断钟守卫',fafnir:'邪龙 · 法夫纳',rulerAlter:'龙之魔女 · 贞德〔Alter〕',gillesCaster:'螺湮城教本 · 吉尔'};
function creature(e,s){
 const k=e.type,u=e.uid*3+t*10,stone=e.stoneUntil>t,fly=e.height||0,flash=t-e.hitAt,face=cos(e.angle||0)<0?-1:1,sz=e.boss?1.5:e.elite?1.24:1;
 const walk=stone||e.stunUntil>t||/wind|warn|hold|recover/.test(e.state)?0:1;
 let x=round(e.x),y=round(e.y),a=walk*sin(u),flying=k.includes('wyvern')||k==='crown',dy=flying?fly+sin(u*.55)*3*walk:abs(a)*3;
 oval(x,y+1,e.boss?61:e.elite?31:19,6,'#10212ab3');
 c.save();c.translate(x,round(y-dy));c.scale(face*sz,sz);
 if(walk&&!flying)c.rotate(a*.036);
 if(flash>=0&&flash<.115)c.filter=flash<.05?'brightness(3)':'sepia(1) saturate(6) hue-rotate(-45deg)';
 else if(stone)c.filter='grayscale(1) contrast(1.4)';
 else if(k==='zombie')c.filter='hue-rotate(72deg) brightness(.82)';
 else if(k==='wyvernFear')c.filter='hue-rotate(46deg)';
 else if(k==='shade')c.filter='brightness(.72) hue-rotate(-45deg)';
 if(k==='fafnir'){const m=s.party[0];if(abs(m.x-e.x)<163&&m.y<e.y+1&&m.y>e.y-223)c.globalAlpha=.55;art('dragon',0,10,247,170)}
 else if(k==='rulerAlter'){c.scale(face,1);CS.Motion23.stamp(c,'jalter',CS.Motion23.pose(s,{...e,defId:'jalter'}),0,0);if(e.empowered)star(0,-145,7,'#ff8040')}
 else if(k==='shade'){
  CS.Motion23.stamp(c,k==='shade'?'alter':'jeanne',CS.Motion23.run(k==='shade'?'alter':'jeanne',1,floor(t*9)%8),0,0);c.filter='none';star(17,-84,5,'#ff4a4a');
 }else if(k==='gillesCaster'){
  path([-26,-3,-12,-64,-22,-81,0,-104,22,-81,12,-64,26,-3,0,-10],'#221937',0,true);
  for(let i=-1;i<=1;i++)path([i*20,-6,i*9,-54,i*11,-66],'#7d5177',4);
  box(-10,-84,22,17,'#0c1024');box(-5,-80,4,3,'#ffd78d');box(5,-80,4,3,'#ffd78d');box(2,-53,34,19,'#f4ce8a');box(18,-53,2,19,'#854946');
  for(let i=0;i<3;i++)box(5,-50+i*5,10,1,'#533154')
 }else if(k==='wolf'||k==='alpha'){
  let fur=k==='wolf'?'#605466':'#ad7950';
  for(let i of [-1,1]){box(i*12-5+3*a,-21,7,19,'#392f43');box(i*12-6+3*a,-4,12,4,'#27202f')}
  path([-12,-31,-37,-44,-30,-30,-14,-20,-15,-10,8,-13,20,-24,34,-28,23,-37,20,-54,13,-46,3,-54,2,-40], '#291f34',0,true);
  path([-17,-29,-12,-14,8,-16,18,-25,29,-29,18,-35,16,-47,11,-40,6,-47,4,-36],fur,0,true);box(14,-36,6,3,'#ffb649');box(20,-29,7,3,'#e7c6a5')
 }else if(flying){
  const red=k==='crown'||k==='wyvernDemon';
  art(red?5:4,0,5,red?107:83,red?92:72);
  if(k==='crown'){path([16,-58,17,-72,24,-64,29,-77,34,-63,42,-70,39,-55],'#ffbf49',0,true);star(27,-64,5,'#fff6b9')}
 }else{
  art(3,0,2,60,66);
  if(k==='skBow'){c.strokeStyle='#ffc865';c.lineWidth=3;c.beginPath();c.arc(18,-29,26,-1.28,1.28);c.stroke();box(25,-53,2,51,'#f4e5bc')}
  if(k==='banner'){box(-19,-94,3,86,'#603334');path([-17,-94,-59,-101,-49,-86,-60,-70,-17,-65],'#ac2635',0,true);box(-37,-91,4,19,'#f1be85')}
  if(k==='bell'){box(-3,-86,10,10,'#ecc573');box(-16,-78,36,17,'#b2874c');box(-21,-63,46,6,'#e5c37d')}
 }
 c.restore();
 const h=e.boss?155:e.elite?104:72;
 if(e.wing){star(x,y-h-fly,7,'#ff9f45');box(x-22,y-h-fly-14,44,4,'#391e35');box(x-22,y-h-fly-14,44*e.hp/e.maxHp,3,'#ff8a51')}
 if(e.elite&&!e.boss){box(x-31,y-h-fly-10,62,6,'#1d1728');box(x-30,y-h-fly-9,60*clamp(e.hp/e.maxHp,0,1),4,'#ffb250');label(enemies[k],x,y-h-fly-15,13)}
 if(stone&&e.hotUntil>t)label('灼热',x,y-h-fly-2,13,e.hotUntil>t?'#ffbf6b':'#e2d8ff');
 else if(stone){path([x-5,y-h-fly-3,x,y-h-fly-11,x+5,y-h-fly-3,x,y-h-fly+3],'#d6beff',0,true)}
 else if(e.fearUntil>t||e.audience>0||e.lureUntil>t)label(e.fearUntil>t?'!!':'!',x,y-h-fly,20,'#ffb8ed');
 if(debug)oval(x,y,e.r||16,e.r||16,'#ff95a2',1)
}
function soldier(m){
 c.save();c.translate(round(m.x),round(m.y));oval(0,1,12,4,'#08152499');box(-7,-15,5,14,'#332c38');box(3,-15,5,14,'#332c38');
 box(-10,-29,20,20,'#294984');box(-8,-38,16,12,'#ce9776');box(-9,-43,18,8,'#909fb3');box(-11,-36,22,3,'#c5d8e2');box(-4,-32,2,2,'#231527');box(3,-32,2,2,'#231527');box(-14,-23,11,15,'#b2d0ed');box(-12,-21,7,10,'#184395');for(let i=0;i<m.rank;i++)star(i*10-4,-49,4,'#ffca59');c.restore()
}
function character(m,i,s){
 const M=CS.Motion23,p=M.pose(s.phase==='dead'?{...s,downElapsed23:.36}:s,m),x=round(m.x),y=round(m.y);
 M.shadow(c,s,m);
 if(!i)oval(x,y,29,10,'#ffdf8c',1.7);
 c.save();if(p.pulse)c.filter='brightness('+(low?1.45:2.25)+') saturate(.52)';
 M.stamp(c,m.defId,p,x,y);c.restore();
 if(m.defId==='medusa'&&m.unsealed&&!p.pulse&&!['back','combat'].includes(p.tag)&&!(p.tag==='diag'&&p.n>=8)){
  let d=p.flip?-1:1,front=p.tag==='front'||p.tag==='idle',side=p.tag==='side',h=front?119:side?119:118;
  let xx=x+d*(front?0:side?18:13),yy=y-h;
  if(p.tag==='idle')yy+=1;
  if(front){box(xx-5,yy-1,11,3,'#ffdbbd');box(xx-4,yy,3,2,'#c991ff');box(xx+2,yy,3,2,'#c991ff')}
  else box(xx-2,yy,4,2,'#ecd9ff')
 }
 for(const v of [m.flag,m.fixed])if(v?.end>t){
  let w=v.width/2;
  if(v===m.flag){let [sx,sy]=hand(s,{owner:m.uid});path([sx,sy,v.x,v.y],'#ffda7e87',2)}
  c.save();c.translate(v.x,v.y);c.rotate(v.angle);
  box(-2,-w,5,w*2,v.caught?'#fff5d6':'#ffcf62');box(0,-w,2,w*2,'#fffddf');
  let remain=clamp((v.end-t)/Math.max(.1,v.end-v.at),0,1);
  box(-6,-w*remain,2,w*2*remain,'#fff7b5');
  for(let k=-1;k<=1;k++)star(0,w*k,6,'#ffefbc');
  path([5,-10,16,0,5,10],'#ffe093',2);c.restore()
 }
 if(t-m.npAt<.44&&!low){
  const u=(t-m.npAt)/.44;c.save();c.globalAlpha=1-u;
  for(let j=0;j<8;j++){const a=j*TAU/8+u*.42;star(x+cos(a)*(32+30*u),y-45+sin(a)*25-u*44,3+j%3,'#fff0ab')}c.restore()
 }
 let n=m.stars||m.petals||0;if(n)for(let k=0;k<min(n,7);k++){let a=t*1.7+k*TAU/n;star(x+cos(a)*35,y-62+sin(a)*14,4,m.stars?'#92ffff':'#ffadc6')}
 if(m.shield>0||m.invUntil>t)oval(x,y-55,43,65,'#a9edff99',2);
 for(let k=0;k<m.asc;k++)box(x-9+k*7,y+13,4,3,'#ffdd85');
 if(debug)label(m.defId+' '+p.tag+' '+p.n,x,y-154,12)
}
function hand(s,o){
 let m=s.party.find(z=>z.uid===o.owner);if(!m)return [o.x,o.y];
 let p=CS.Motion23.pose(s,m),f=p.n%8,d=p.flip?-1:1,pt;
 if(m.defId==='medusa'){
  if(p.tag==='diag')pt=(p.n<8?[[27,-82],[24,-84],[26,-89],[28,-90],[26,-83],[24,-84],[26,-88],[28,-88]]:[[27,-82],[25,-91],[28,-91],[26,-90],[27,-85],[25,-90],[28,-91],[26,-87]])[f];
  if(p.tag==='side')pt=[19,-88];if(p.tag==='front'||p.tag==='back')pt=[14*(o.x2<m.x?-1:1),-79];
  if(p.tag==='idle')pt=[3,-58];if(p.tag==='combat')pt=[6,-70];
  pt=CS.Motion23.grip27(m.defId,p,pt||[20,-80]);
 }else pt=p.tag==='vertical'?[p.n<8?-15:18,-66]:[3,-61];
 return [m.x+d*pt[0],m.y+pt[1]]
}
const colors={gaze:'#e399ff',pegasus:'#c398ff',chain:'#f6bfff',light:'#ffdf86',black:'#fa506c',flame:'#ff8e40',concert:'#ff80cd',flag:'#ffd45f',sweep:'#ffdf8b',ward:'#82e7ff',star:'#8df6ff',rune:'#5ae6d4',note:'#ff8bca',horse:'#f4f7ff',bloom:'#ffc0ca',heal:'#6cfab9',ascend:'#ffda85',repel:'#a0e3ff'};
function chain(o,s,u,col){
 let [x,y]=hand(s,o),e=s.enemies.find(z=>z.uid===o.target),xx=e?.x??o.x2,yy=(e?.y??o.y2)-(e?.height||0)-26;if(!Number.isFinite(xx+yy))return;
 const q=clamp((o.hit-o.start)/(o.end-o.start),.12,.84),k=o.width<=4?1:u<q?u/q:u<.37?1:(1-u)/.63;
 let dx=(xx-x)*k,dy=(yy-y)*k,len=Math.hypot(dx,dy),n=Math.ceil(len/10),a=Math.atan2(dy,dx),sag=8+sin(u*Math.PI)*7;
 c.save();c.translate(x,y);for(let j=0;j<n;j++){
  const f=(j+.5)/n;c.save();c.translate(dx*f,dy*f+sag*sin(f*Math.PI));c.rotate(a);oval(0,0,5,j%2?1:2.4,'#392c52',3.6);oval(0,0,5,j%2?1:2.4,j%2?'#dda1ff':'#fff3ff',1.8);c.restore()
 }star(dx,dy,6,col);c.restore()
}
function effect(o,s){
 const {kind:k,x,y}=o;if(t<o.start||o.end<=t||!Number.isFinite(x+y))return;
 const den=max(.001,o.end-o.start),u=clamp((t-o.start)/den,0,1),danger=!!o.danger,warn=danger&&t<o.hit,q=warn?clamp((t-o.start)/max(.001,o.hit-o.start),0,1):1;
 const col=danger?(k==='poison'?'#ca84ff':k==='ink'?'#f5a2ed':'#ff7555'):o.color||colors[k]||'#b2dfff',r=max(2,o.radius||20),w=max(2,o.width||8),dx=(o.x2??x)-x,dy=(o.y2??y)-y,L=Math.hypot(dx,dy),ang=o.angle??Math.atan2(dy,dx);
 if(k==='chain'&&Number.isFinite(o.x2+o.y2))return chain(o,s,u,col);
 if(k==='residue')return;
 if(k==='ward'&&o.end-o.start>1){const m=s.party[0];oval(m.x,m.y,o.radius,o.radius,'#b7ecff8c',2);return}
 let shape=o.shape||(L?'line':'circle');
 c.save();c.translate(x,y);c.globalAlpha=danger?(warn?.92:.82):min(1,(1-u)*2.8)*(low?.68:.93);
 if(shape==='line'||shape==='beam'||shape==='band'){
  c.rotate(L?Math.atan2(dy,dx):ang);const len=L||o.length||r;
  if(danger){
   box(0,-w/2,len,w,'#c52f3338');box(0,-w/2,len*q,w,'#f9503540');
   for(let sign of [-1,1]){box(0,sign*w*.5-2,len,5,'#642635');box(0,sign*w*.5-1,len,2,warn?'#ffba71':'#fff3af')}
   for(let j=22;j<len-5;j+=54)path([j-7,-5,j,0,j-7,5],'#ffe69f',2)
  }else{
   box(0,-w*.5,len,w,k==='black'?'#300f3180':'#d0edff25');let f=min(1,u*4);
   for(let side of [-1,1]){let h=side*w/2;box(0,h,len,1.8,col);if(!low)path([0,0,len*.34,h*.7,len*f,0],col,2)}
   if(!low){box(0,-3,len*f,6,col);box(0,-1,len*f,2,'#fffde3');star(len*f,0,8,col)}
   if(k==='pegasus'||k==='light'||k==='black'){
    for(let d of [-1,1])for(let n=0;n<3;n++){
     let xx=len*min(1,u*2)-n*12;path([xx-50,0,xx-28,d*w*.25,xx-68,d*w*.46,xx-24,d*w*.38,xx,0],n===0?'#fff4cf':col,2)
    }
   }else if(k==='flame'||k==='fire'){
    for(let j=0;j<6;j++){let h=len*u-8*j;box(h,-6+j,12-j,12-2*j,j%2?'#ff8939':'#ffe9a6')}
   }else if(k==='horse'&&w>10){
    c.save();c.translate(len*u,0);if(cos(ang)<0)c.scale(1,-1);
    path([-65,-24,-32,-27,-8,-25,1,-44,16,-51,14,-44,28,-30,14,-29,8,-19,3,-10,21,3,14,5,-7,-6,-28,-7,-39,5,-50,7,-39,-10,-41,-21],'#fff9e8',0,true);
    path([-42,-20,-50,-28,-72,-21,-58,-20,-68,-11],'#e9d8ec',0,true);c.restore()
   }
  }
 }else if(danger&&shape==='ring'&&o.gap){
  c.rotate(ang);let a=o.gap/2,b=TAU-a,inner=o.inner||1;
  c.beginPath();c.arc(0,0,r,a,b);c.arc(0,0,inner,b,a,true);c.closePath();
  c.fillStyle='#9f282a33';c.fill();c.strokeStyle='#501624';c.lineWidth=5;c.stroke();c.strokeStyle=col;c.lineWidth=2.6;c.stroke();
  if(warn){c.beginPath();c.arc(0,0,r-(r-inner)*q,a,b);c.strokeStyle='#ffda82';c.lineWidth=2;c.stroke()}
  for(let u of [a,b]){star(r*cos(u),r*sin(u),7,'#b4ffe3');star(inner*cos(u),inner*sin(u),4,'#b4ffe3')}
  for(let l of [inner+24,inner+42])path([l-9,-8,l,0,l-9,8],'#b6ffda',3)
 }else if(shape==='fan'||shape==='cone'){
  c.rotate(ang);const a=(o.arc||Math.PI*.5)/2;
  function wedge(rad){c.beginPath();c.moveTo(0,0);c.arc(0,0,rad,-a,a);c.closePath()}
  wedge(r);c.fillStyle=danger?'#c42d3040':k==='gaze'?'#b765e21b':'#fccc4820';c.fill();c.lineWidth=danger?2.5:1.6;c.strokeStyle=col;c.stroke();
  if(danger||!low){wedge(r*(danger?q:min(1,.5+u)));c.strokeStyle=danger?'#ffe1a5':'#fff2be9c';c.stroke()}
 }else{
  const rr=danger?r:r*(.73+.27*min(1,u*4));
  if(danger){
   if(k==='poison'||k==='ink'){
    oval(0,0,r,r,k==='ink'?'#25122ab6':'#79369b80');oval(0,0,r,r,'#22172f',5);
    c.setLineDash([5,6]);oval(0,0,r,r,col,3);c.setLineDash([]);
    if(warn)oval(0,0,r*(1-q),r*(1-q),'#fff3ef',2);
    if(k==='ink')label(String(o.order||'墨'),0,5,18,'#fff6fc');
    c.restore();return
   }
   oval(0,0,r,r,'#a8203038');oval(0,0,r,r,'#652235',5);oval(0,0,r,r,col,2.5);
   oval(0,0,r*(1-q),r*(1-q),'#ffe6a9',2);for(let a=0;a<6.28;a+=Math.PI/4)box(cos(a)*r-2,sin(a)*r-2,4,4,'#ffe8b4')
  }else{
   oval(0,0,rr,rr,col,1.7);if(!low){
    oval(0,0,rr*.94,rr*.94,'#ffeec187',1);
    for(let i=0;i<6;i++){let a=i*TAU/6+u*.5;star(cos(a)*rr,sin(a)*rr,r>100?5:3,col)}
   }
  }
 }
 if(!danger&&!low&&u<.62){for(let j=0;j<6;j++){let a=j*2.4+o.start*5,d=u*min(r,100);box(d*cos(a),d*sin(a)-8,3,3,col)}}
 c.restore()
}
function indicators(m,s){
 if(m.unsealed){
  const rr=m.eyeRange??(m.cards.medusa_10?520:260),a=(m.eyeArc??(m.cards.medusa_11?Math.PI:Math.PI/2))/2;
  for(const z of [m,...m.gazes.filter(z=>z.end>t)]){
   c.save();c.translate(z.x,z.y);c.rotate(z===m?m.eyeAngle??m.angle:z.angle);
   c.beginPath();c.moveTo(0,0);c.arc(0,0,rr,-a,a);c.closePath();c.fillStyle='#d7aaff0e';c.fill();
   c.strokeStyle='#e3b7ff78';c.lineWidth=1.6;c.stroke();
   for(let sign of [-1,1])star(rr*cos(a),sign*rr*sin(a),4,'#ebb1fa');
   c.restore()
  }
 }
 if(m.defId==='artoria'){
  const p=s.party[0],near=s.enemies.filter(e=>Math.hypot(e.x-p.x,e.y-p.y)<200);
  if(near.length>=4){
   let best=-Infinity,angle=0;
   for(let j=0;j<16;j++){let a=j*TAU/16,x=p.x+112*cos(a),y=p.y+112*sin(a);
    let d=Math.min(x,y,2400-x,1600-y,...near.map(e=>Math.hypot(e.x-x,e.y-y)-e.r));
    if(d>best){best=d;angle=a}}
   if(best>32){c.save();c.translate(p.x,p.y);c.rotate(angle);for(let d of [58,68])path([d,-8,d+9,0,d,8],'#ffe68f',2);c.restore()}
  }
 }
 if(m.rune){const z=m.rune;oval(z.x,z.y,27,19,'#8beeed',2);star(z.x,z.y,9,'#c6f7ff')}
 if(m.show){const z=m.show;oval(m.x,m.y,z.r,z.r,t<z.live?'#ffbed7a3':'#ff84d4c7',1.5);label(t<z.live?'准备开唱':'观众 '+z.count,m.x,m.y-142,14,'#ffd7fa')}
 for(const z of m.marks)if(z.end>t&&!z.used){oval(z.x,z.y,23,18,'#44102bb0');oval(z.x,z.y,23,18,'#ff477c',1.5);star(z.x,z.y,6,'#ff4470')}
 for(const z of m.lilies)star(z.x,z.y,9,'#fff1db');
 if(m.path?.end>t){const z=m.path;path([z.a.x,z.a.y,z.b.x,z.b.y],'#ffda7730',m.defId==='artoria'?184:142)}
}
function render(canvas,s,options={}){
 c=canvas.getContext('2d');c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;t=s.time;low=options.low;debug=options.debug;
 if(wref!==s.world)terrain(s);
 const m=s.party[0],w=s.world;
 zoom=max(canvas.width/1640,canvas.height/930,min(canvas.width/1190,canvas.height/685));vw=canvas.width/zoom;vh=canvas.height/zoom;
 const follow=s.cameraFocus||m;camX=clamp(round(follow.x-vw/2),0,2400-vw);camY=clamp(round(follow.y-vh/2),0,1600-vh);
 c.save();c.scale(zoom,zoom);c.translate(-camX,-camY);c.drawImage(land,0,0,2400,1600);
 const visible=(o,r=180)=>o.x>camX-r&&o.x<camX+vw+r&&o.y>camY-r&&o.y<camY+vh+r;
 if(w.camp.lit){oval(1200,860,98,98,'#9ef0db47',1.5);if(!w.camp.waterUsed)star(1214,844,5,'#a6ffcf')}
 if(!low)for(let i=0;i<80;i++){let x=1040+90*sin(i*6.99),y=(i*49+t*12)%704;if(O27World.water(x,y,w))box(x,y,10,2,'#a4ebf0a1')}
 for(let o of w.ash)if(visible(o))oval(o.x,o.y,24,16,'#241c2994');
 for(let o of w.fires)if(visible(o)){
  const mist=o.kind==='steam',h=o.r;
  if(t<o.hit){oval(o.x,o.y,h,h,'#fbaf62',2);oval(o.x,o.y,h*clamp((o.hit-t)/.65,0,1),h*clamp((o.hit-t)/.65,0,1),'#ffe1a5',1);continue}
  oval(o.x,o.y,h,h,mist?'#b4e9ef33':'#a6382480');oval(o.x,o.y,h,h,mist?'#b8d4d7':'#ff873d',2);
  if(!mist)for(let k=0;k<12;k++){const a=k*TAU/12;box(o.x+h*cos(a),o.y+h*sin(a),4,4,'#ffce69')}
  if(!low)for(let i=1;i<9;i++){let x=o.x+h*.85*cos(i*6.98),y=o.y+h*.75*sin(9*i)-(t*30+i*21)%22;box(x,y,6,9,mist?'#c8e6ee80':'#f5953c');box(x+1,y+5,4,5,mist?'#edf8ff80':'#ffef9f')}
 }
 for(let o of s.drops)if(visible(o,20)){
  path([o.x,o.y-11,o.x+5,o.y-5,o.x,o.y+1,o.x-5,o.y-5],'#19495a',0,true);path([o.x,o.y-9,o.x+3,o.y-5,o.x,o.y,o.x-3,o.y-5],'#68efdc',0,true);box(o.x-1,o.y-7,2,2,'white')
 }
 for(const f of w.flags||[]){box(f.x-2,f.y-45,4,46,'#543d2e');path([f.x,f.y-46,f.x+26,f.y-39,f.x,f.y-30],'#9cf2d3',0,true)}
 if(w.safeZone?.end>t){const z=w.safeZone;oval(z.x,z.y,95,95,'#a3ffcf29');oval(z.x,z.y,95,95,'#92f4cf',2)}
 let r=w.rescue;
 if(r){const down=r.downUntil>t,rr=down?64:r.id==='bridge'?77:r.id==='road'?90:r.id==='field'?65:68;
  oval(r.x,r.y,rr,rr,down?'#ff9669':'#6bf4eb',2);
  if(r.otherX){oval(r.otherX,r.y,rr,rr,'#6bf4eb',2);star(r.otherX,r.y,10,'#8afae2')}
  label((down?'扶起守军':r.name)+' · '+Math.ceil((down?r.downUntil:r.until)-t)+'s',r.x,r.y-rr-15,16,down?'#ffb899':'#bafdfa');box(r.x-45,r.y+37,90,6,'#172639');box(r.x-45,r.y+37,90*r.progress,6,'#98ffe4');soldier(r)}
 for(const a of s.party)indicators(a,s);
 for(let o of s.fx)if(!o.danger&&o.kind!=='chain')effect(o,s);
 const drawables=[];
 for(let o of w.objects)if(visible(o))drawables.push([o.y,0,o]);
 for(let e of s.enemies)if(visible(e))drawables.push([e.y,1,e]);
 for(let z of w.soldiers)if(z.hp>0&&z.state!=='dead'&&visible(z))drawables.push([z.y,2,z]);
 drawables.push([824,3,w]);
 for(let i=s.party.length-1;i>=0;i--)drawables.push([s.party[i].y,4,s.party[i],i]);
 drawables.sort((a,b)=>a[0]-b[0]);
 for(let [,kind,o,i] of drawables){
  if(!kind)prop(o,m);else if(kind===1)creature(o,s);else if(kind===2)soldier(o);else if(kind===3){c.save();if(abs(m.x-1136)<50&&abs(m.y-824)<105)c.globalAlpha=.53;well(o);c.restore()}else character(o,i,s)
 }
 for(let o of s.fx)if(o.kind==='chain'||o.danger)effect(o,s);
 if(r?.start)for(let e of s.enemies)if(e.rescueId===r.uid){const y=e.y-(e.height||0)-78;path([e.x-7,y-4,e.x,y+3,e.x+7,y-4],'#a3ffef',3)}
 if(!low)for(let e of s.enemies)if(e.hitAt&&t-e.hitAt<.14){let dist=(t-e.hitAt)*63;star(e.x+dist,e.y-(e.height||0)-28-dist,6,'#ffc181')}
 if(s.phase==='dead'&&s.damageLog.length){const a=s.damageLog.at(-1);oval(a.x,a.y,40,40,'#ff7757',4)}
 oval(m.x,m.y,6,6,'#0b1223');oval(m.x,m.y,4,4,'#fff4ac');
 for(let target of [r,w.camp.hintUntil>t?w.camp:null,...s.enemies.filter(e=>e.boss)])if(target&&!visible(target,-44)){
  const angle=Math.atan2(target.y-m.y,target.x-m.x),dx=cos(angle),dy=sin(angle),k=min((vw/2-72)/(abs(dx)||.001),(vh/2-90)/(abs(dy)||.001));
  let x=clamp(m.x+k*dx,camX+72,camX+vw-72),y=clamp(m.y+k*dy,camY+125,camY+vh-60);
  c.save();c.translate(x,y);c.rotate(angle);path([18,0,-8,-9,-3,0,-8,9],target.boss?'#ff965a':'#8ef6ed',0,true);c.restore();
  label(target.boss?'首领':target===r?'救援':'营地',x,y-18,15)
 }
 c.restore()
}
function preview(canvas,id,time){
 c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,canvas.width,canvas.height);
 c.save();c.translate(112,163);
 for(let r of [70,63,44])oval(0,0,r,r*.23,'#73eaf688',1.2);
 for(let i=0;i<8;i++){let a=time*.5+i*Math.PI/4;star(68*cos(a),16*sin(a),i%2?2:4,'#ffda80')}
 let m={x:0,y:0,defId:id,phase23:time*1.5%1,moving:true,dir23:1};
 CS.Motion23.shadow(c,{},m);CS.Motion23.draw(c,{time},m);c.restore()
}
window.Art27={ready,render,preview,enemies};
})();

