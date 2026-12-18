/* 奥尔良 · V30 美术候选 02 · 表现层（攻击特效 / 地面标记 / 受击痕迹）。
   只读战斗状态与 s.fx 事件，不触发结算，不消耗战斗随机数。
   四拍结构：起手（1–2 帧点光）→ 加速（聚能 / 与行进方向平行的速度线）→ 接触（白芯爆裂）→ 余效（贴地退去）。
   像素纪律：亮度与形变按档跳变；最亮处只有 2–5 个纯白像素；高光是沿边缘移动的 1 像素簇；粒子 1–2 像素、靠变暗消失。 */
(function(){
'use strict';
const {sin,cos,round,abs,min,max,floor,ceil,hypot,atan2,PI}=Math,TAU=PI*2,clamp=(x,l,h)=>min(h,max(l,x)),frac=x=>x-floor(x);
let K=null;

const C=()=>K.c,t=()=>K.t,low=()=>K.low;
const hash=(a,b=0)=>{let h=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};

// 像素动画的"档"：亮度与形变按档跳变，不做平滑渐变（参考 GIF：约 0.64 秒一循环、6 档）。
const q4=x=>clamp(floor(x*4+1e-6)/4,0,1),q6=x=>clamp(floor(x*6+1e-6)/6,0,1);
// 次要元素（粒子、余烬、高光）走 12 档/秒的步进钟；主要几何仍随战斗钟连续推进，暂停即停。
const st=()=>floor(t()*12)/12;

// 每种事件一组色：深 / 主 / 亮芯。亮芯只在接触瞬间出现，深色留给余效。
const PAL={
 chain:['#7a35c4','#e39bff','#fff4ff'],gaze:['#6a2fb0','#c98bff','#f6e6ff'],temple:['#7a1430','#ff5a6e','#ffd9c9'],pegasus:['#5aa8e8','#d6f3ff','#ffffff'],
 light:['#2f7fe6','#ffe9a0','#fffbe6'],wind:['#3d8bdc','#a8dcff','#f2fbff'],
 black:['#2a0a22','#ff2f55','#ffb36b'],court:['#2a0a22','#ff2f55','#ffb36b'],
 sweep:['#c98a2b','#ffe08a','#fffdf0'],flag:['#c98a2b','#ffe08a','#fffdf0'],ward:['#4aa7d8','#bfeaff','#ffffff'],
 star:['#0f8f9c','#7df7ee','#fffbd0'],rune:['#0f8f9c','#7df7ee','#fffbd0'],mirror:['#3f86b8','#a9dcf5','#f1fbff'],dew:['#3f86b8','#a9dcf5','#f1fbff'],
 flame:['#d43a12','#ff9a2e','#fff3a0'],fire:['#c22f0c','#ff8a22','#ffe98a'],
 note:['#a8328a','#ff7fd8','#fff0fb'],concert:['#a8328a','#ff7fd8','#fff0fb'],stage:['#8a2f6f','#ffb3e6','#fff4fb'],
 horse:['#c96a9a','#ffd0e4','#ffffff'],bloom:['#d98bb0','#fff0f6','#ffffff'],
 curse:['#3a0c30','#ff3f6e','#ffd9a0'],curseLine:['#3a0c30','#ff3f6e','#ffd9a0'],curseBurst:['#3a0c30','#ff3f6e','#ffd9a0'],brand:['#5a1420','#ff6a2a','#ffe08a'],
 heal:['#2f9e6b','#7ff5bd','#f2fff8'],bell:['#9a6a1e','#ffd166','#fff6d6'],ascend:['#c98a2b','#ffe08a','#fffdf0'],repel:['#4a8fd0','#bfe6ff','#ffffff'],
 rescue:['#1f9e8a','#74efc5','#eafff6'],crack:['#5a4a3a','#d4c298','#fff6dc'],steam:['#6a9aa8','#c8e6ee','#ffffff'],guard:['#3f7fb8','#8fd0f9','#f2fbff'],order:['#a8481c','#ff9560','#ffe2c0'],
 echo:['#3f7fb8','#b2dfff','#ffffff'],safe:['#3f9e8a','#a3ffcf','#ffffff'],bless:['#c98a2b','#ffe08a','#fffdf0'],bouquet:['#d98bb0','#ffc0ca','#ffffff'],wish:['#2f7fe6','#ffe9a0','#fffbe6']
};
const MODES={
 light:{line:'blade',fan:'blade',ring:'burst'},wind:{line:'wind',fan:'wind',ring:'wind'},
 black:{line:'dark',fan:'dark',ring:'dark',glyph:'orb'},
 sweep:{line:'cloth',fan:'cloth',ring:'cloth'},flag:{ring:'cloth'},
 star:{line:'star',fan:'star',ring:'star',glyph:'small'},rune:{glyph:'rune',ring:'star'},mirror:{glyph:'mirror'},dew:{ring:'area'},
 flame:{line:'flame',fan:'fire',ring:'fire'},fire:{line:'fire',fan:'fire',ring:'fire'},
 note:{line:'note',fan:'note',ring:'burst'},concert:{ring:'beat'},stage:{ring:'stage'},
 horse:{line:'horse'},pegasus:{line:'pegasus'},bloom:{ring:'bloom'},
 curse:{line:'curse',fan:'curse',ring:'stamp'},curseLine:{line:'rift'},curseBurst:{ring:'dark'},brand:{ring:'area'},
 ward:{ring:'hex'},bell:{ring:'bell'},heal:{glyph:'heal'},ascend:{ring:'pillar'},repel:{ring:'burst'},rescue:{ring:'burst'},
 crack:{glyph:'crack'},steam:{glyph:'steam'},guard:{line:'thin',ring:'burst'},order:{line:'order'},echo:{line:'thin'},
 gaze:{glyph:'gaze'},temple:{ring:'area'},court:{ring:'area'},safe:{ring:'area'},bless:{ring:'area'},bouquet:{ring:'area'},wish:{ring:'area'}
};

// ---------- 小部件 ----------
function starPt(x,y,r,col){const c=C();c.fillStyle=col;c.fillRect(round(x-r),round(y)-1,r*2+1,2);c.fillRect(round(x)-1,round(y-r),2,r*2+1);c.fillStyle='#fffdea';c.fillRect(round(x)-1,round(y)-1,3,3)}
function star4(x,y,r,col){const c=C();c.fillStyle=col;for(let i=0;i<r;i++){const k=max(1,round((1-i/r)*r*.24));c.fillRect(round(x+i),round(y-(k>>1)),1,k);c.fillRect(round(x-i-1),round(y-(k>>1)),1,k);c.fillRect(round(x-(k>>1)),round(y+i),k,1);c.fillRect(round(x-(k>>1)),round(y-i-1),k,1)}c.fillStyle='#ffffff';c.fillRect(round(x-2),round(y-2),4,4)}
function star6(x,y,r,col){star4(x,y,r,col);const c=C();c.fillStyle=col;for(let i=0;i<r*.6;i++){const k=max(1,round((1-i/(r*.6))*r*.16));c.fillRect(round(x+i),round(y+i),k,k);c.fillRect(round(x-i-k),round(y+i),k,k);c.fillRect(round(x+i),round(y-i-k),k,k);c.fillRect(round(x-i-k),round(y-i-k),k,k)}}
function note(x,y,pal,i){const c=C(),[deep,tone,core]=pal;c.fillStyle=i%2?core:tone;c.fillRect(round(x)-3,round(y),5,4);c.fillRect(round(x)+1,round(y)-10,2,11);c.fillRect(round(x)+3,round(y)-10,3,3)}
function cross(x,y,r,col){const c=C();c.fillStyle=col;c.fillRect(round(x)-r,round(y)-1,r*2+1,3);c.fillRect(round(x)-1,round(y)-r,3,r*2+1)}
function lily(x,y,r,open,core,tone){const c=C();for(let i=0;i<6;i++){const a=i*TAU/6+.3+open*.4,l=r*(.5+.5*open);c.fillStyle=i%2?core:tone;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+cos(a-.55)*l*.62,y+sin(a-.55)*l*.44,x+cos(a)*l,y+sin(a)*l*.7);c.quadraticCurveTo(x+cos(a+.55)*l*.62,y+sin(a+.55)*l*.44,x,y);c.fill()}c.fillStyle='#ffd166';c.fillRect(round(x)-1,round(y)-1,3,3)}
function bellGlyph(x,y,k,core,tone){const c=C();c.fillStyle=tone;c.beginPath();c.moveTo(x-7*k,y+5*k);c.quadraticCurveTo(x-6*k,y-8*k,x,y-10*k);c.quadraticCurveTo(x+6*k,y-8*k,x+7*k,y+5*k);c.closePath();c.fill();c.fillStyle=core;c.fillRect(round(x-8*k),round(y+5*k),round(16*k),2);c.fillRect(round(x-1),round(y+7*k),3,3)}
// Draw once at native pixel resolution for each of six gallop poses.
const steeds=new Map();
function horseShape(big,u){
 const frame=min(5,floor(u*6)),key=frame+(big?6:0),c=C();
 if(!steeds.has(key)){
  const pic=document.createElement('canvas');pic.width=136;pic.height=100;
  const g=pic.getContext('2d');g.translate(94,65);g.lineJoin='round';
  const ink=big?'#382259':'#623355',shadow=big?'#787aca':'#c17099',half=big?'#c1c8fa':'#faccdf',light='#fff8ef',sun='#ffcb6c',rim=big?'#a9ffff':'#ffeabb';
  const poly=(col,a,border=0)=>{g.fillStyle=col;g.beginPath();g.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.closePath();if(border){g.lineWidth=border;g.strokeStyle=ink;g.stroke()}g.fill()};
  const ph=frame*PI/3,rise=round(3*cos(ph));
  g.translate(0,rise);
  function leg(x,y,right,back){
   const k=right?1:-1,f=cos(ph+(back?1.8:0)),knee=k*(9+5*f),heel=k*(11+12*f),lift=3*sin(ph+(back?1.8:0));
   g.save();g.translate(x,y);
   poly(back?shadow:light,[-5,-4,5,-1,knee+3,7+lift,heel+2,15,heel+3,20,heel-2,19,knee-2,11+lift,-4,4],2);
   poly(back?half:shadow,[-4,-2,knee,10+lift,heel,16,knee-2,10+lift,-4,3]);
   g.fillStyle=sun;g.fillRect(heel-2,15,5,2);g.fillStyle=ink;g.fillRect(heel-2,18,5,3);g.restore()
  }
  leg(-32,-8,false,true);leg(-4,-8,true,true);
  poly(shadow,[-36,-20,-53,-24,-71,-17,-87,-18+rise,-68,-11,-51,-14,-67,-4+rise,-45,-8,-35,-14],2);
  poly(half,[-39,-18,-57,-20,-79,-16+rise,-65,-14,-50,-17,-55,-13]);
  poly(light,[-42,-20,-56,-22,-73,-17,-56,-20]);
  poly(shadow,[-41,-12,-38,-20,-30,-24,-11,-22,1,-36,12,-40,18,-35,15,-23,5,-9,-1,-4,-13,-4,-24,-7,-34,-4],3);
  leg(-34,-9,false,false);leg(-2,-9,true,false);
  poly(half,[-40,-11,-36,-20,-29,-23,-10,-21,4,-37,16,-36,12,-21,3,-9,-7,-6,-23,-12,-31,-9]);
  poly(light,[-39,-13,-36,-20,-30,-22,-15,-19,-7,-21,5,-36,14,-37,10,-26,1,-14,-3,-10,-9,-11,-4,-16,-13,-14,-31,-18]);
  poly(shadow,[14,-36,6,-42,-6,-40,-24,-31,-11,-32,-24,-23,-7,-26,-13,-19,1,-24],1.5);
  poly(rim,[11,-37,1,-39,-16,-33,-4,-34,-12,-28,1,-33,-3,-28]);
  poly(half,[6,-33,8,-45,14,-40,20,-45,19,-37,26,-29,32,-24,30,-19,24,-19,17,-24,11,-23,7,-26],2.5);
  poly(light,[11,-41,14,-38,18,-39,26,-28,30,-24,24,-24,17,-30,12,-27,8,-29]);
  poly(sun,[7,-32,19,-36,24,-30,18,-33,9,-30]);poly(ink,[16,-31,21,-31,18,-28]);
  g.fillStyle=ink;g.fillRect(28,-23,2,1);g.fillStyle=rim;g.fillRect(18,-31,2,1);
  poly(sun,[5,-28,7,-25,1,-14,-6,-8,-3,-14]);
  if(big){
   g.save();g.translate(-9,-18);g.rotate(.15*sin(ph));
   poly(shadow,[0,1,-7,-17,-23,-24,-49,-36,-43,-24,-55,-26,-40,-13,-48,-14,-33,-5,-37,-3,-15,4,-6,6],2);
   for(let i=0;i<6;i++){
    const x=-46+i*3,y=-33+i*6;
    poly(i<3?light:half,[0,0,-9,-14+i*3,x,y,x+6,y+7,-14,-4+i*2]);
    poly(rim,[-7,-7,x,y,x+10,y+4])
   }
   poly(light,[1,1,-8,-12,-23,-17,-18,-9,-26,-12,-16,-4,-20,-5,-12,1]);g.restore()
  }else{poly(sun,[-24,-21,-8,-21,-14,-10,-20,-11],1);poly('#ac4073',[-22,-20,-11,-20,-16,-13])}
  g.fillStyle=sun;g.fillRect(-12,-20,7,7);g.fillStyle=light;g.fillRect(-10,-22,3,11);g.fillRect(-14,-18,11,3);
  steeds.set(key,pic)
 }
 const k=big?1.48:1;c.imageSmoothingEnabled=false;c.drawImage(steeds.get(key),-94*k,-65*k,136*k,100*k)
}

function flameTongue(x,y,dx,dy,len,u,seed,pal){const c=C(),[deep,tone,core]=pal,n=6;for(let i=0;i<n;i++){const f0=i/n,f1=(i+1)/n,w0=sin(f0*PI)*6+1,sz=2+7*sin(f1*PI*.9);c.globalAlpha=min(1,(1-u)*2)*(.5+.5*f1);c.fillStyle=f1<.45?deep:f1<.8?tone:core;c.beginPath();c.moveTo(x+dx*len*f0-dy*w0,y+dy*len*f0+dx*w0*.6);c.lineTo(x+dx*len*f1-dy*sz,y+dy*len*f1+dx*sz*.6);c.lineTo(x+dx*len*f1+dy*sz,y+dy*len*f1-dx*sz*.6);c.lineTo(x+dx*len*f0+dy*w0,y+dy*len*f0-dx*w0*.6);c.closePath();c.fill()}}
function wisp(x,y,ph,deep,tone,core){K.wisp(x,y,ph,deep,tone,core)}

// 接触：四角星按档放大（1–2 帧纯白）→ 放射线 → 飞散碎块，最后收成 2–5 个纯白像素。
function burst(x,y,v,pal,seed=0,sc=1){
 if(v<0||v>=1)return;
 const c=C(),[deep,tone,core]=pal,g=v<.16?1:v<.4?.66:v<.68?.36:.14,R=(4+13*g)*sc;
 star4(x,y,R,core);
 if(v<.16){c.fillStyle='#ffffff';c.fillRect(round(x)-2,round(y)-2,4,4)}
 if(v>.1&&v<.7){
  const n=low()?4:8,L=(v<.4?22:12)*sc,d0=6*sc+3;c.lineWidth=2;
  for(let i=0;i<n;i++){const a=i*TAU/n+hash(i,seed)*.5;c.globalAlpha=v<.4?1:.6;c.strokeStyle=i%2?core:tone;c.beginPath();c.moveTo(x+cos(a)*d0,y+sin(a)*d0);c.lineTo(x+cos(a)*(d0+L),y+sin(a)*(d0+L));c.stroke()}
 }
 if(!low())for(let i=0;i<6;i++){const a=hash(i,seed+5)*TAU,d=(9+24*hash(i,seed+9))*q4(v)*sc;c.globalAlpha=1-v;K.box(x+cos(a)*d,y+sin(a)*d+v*v*12,3,2,i%2?tone:core)}
 c.globalAlpha=1;
}

// ---------- 扇形：弯月 / 布面 / 火 / 音波 / 星弧 / 旗刺 ----------
function slash(o,r,ang,arc,u,pal,mode){
 const c=C(),[deep,tone,core]=pal,sgn=mode==='note'||(o.actionId&1)?1:-1,a0=ang-sgn*arc/2;
 if(mode==='fire'){
  const n=low()?3:5;
  for(let i=0;i<n;i++){const f=(i+.5)/n,a=a0+sgn*arc*f*(.55+.45*min(1,u*3));flameTongue(cos(a)*r*.22,sin(a)*r*.22,cos(a),sin(a),r*(.48+.3*min(1,u*3.2)),u,i+o.actionId,pal)}
  if(!low())for(let i=0;i<7;i++){const a=a0+sgn*arc*hash(i,o.actionId+4),d=r*(.3+.7*hash(i,o.actionId+6)),v=frac(st()*1.5+hash(i,o.actionId+8)),k=q4(v);c.globalAlpha=1-k;K.box(cos(a)*d,sin(a)*d-v*26,2,2,k<.25?core:k<.5?tone:k<.75?deep:'#4a1408')}
  return
 }
 if(mode==='note'){
  for(let i=0;i<3;i++){const q=frac(u*1.25+i/3);if(q>1)continue;c.globalAlpha=(1-q)*.9;c.lineWidth=3.4-2.2*q;c.strokeStyle=i?tone:core;c.beginPath();c.arc(0,0,r*(.3+.7*q),a0,a0+arc);c.stroke()}
  if(!low())for(let i=0;i<4;i++){const a=a0+arc*(i+.5)/4,d=r*(.35+.6*min(1,u*2));note(cos(a)*d,sin(a)*d,pal,i)}
  if(frac(t()*2)<.14)star4(cos(a0+arc)*r,sin(a0+arc)*r,9,core);   // 拍点：弧头闪一颗四角星
  return
 }
 if(mode==='star'){
  const sw=min(1,u/.3),a1=a0+sgn*arc*sw,rr=r*.92;
  c.globalAlpha=.2*(1-u);c.lineWidth=r*.22;c.strokeStyle=tone;c.beginPath();c.arc(0,0,rr-r*.08,a0,a1,sgn<0);c.stroke();
  c.globalAlpha=(1-u)*.95;c.lineWidth=2.2;c.strokeStyle=core;c.beginPath();c.arc(0,0,rr,a0,a1,sgn<0);c.stroke();
  c.lineWidth=1.2;c.strokeStyle=tone;c.beginPath();c.moveTo(0,0);c.lineTo(cos(a0)*rr,sin(a0)*rr);c.moveTo(0,0);c.lineTo(cos(a1)*rr,sin(a1)*rr);c.stroke();
  for(const a of [a0,a1])starPt(cos(a)*rr,sin(a)*rr,5,core);
  if(!low())for(let i=1;i<6;i++){const a=a0+sgn*arc*sw*i/6;starPt(cos(a)*rr,sin(a)*rr,2.5,tone)}
  if(!low())for(let i=0;i<3;i++){const a=a0+sgn*arc*(.15+.3*i),b=a+sgn*1.25;c.globalAlpha=(1-u)*.7;c.lineWidth=1;c.strokeStyle=i%2?core:tone;c.beginPath();c.moveTo(cos(a)*rr*.2,sin(a)*rr*.2);c.lineTo(cos(b)*rr,sin(b)*rr);c.stroke();starPt(cos(b)*rr,sin(b)*rr,4,core)}
  return
 }
 if(mode==='curse'){
  const n=low()?3:5;
  for(let i=0;i<n;i++){const f=(i+.5)/n,a=a0+sgn*arc*f,ext=min(1,u*3.4);c.globalAlpha=(1-u)*.9;c.lineWidth=6;c.strokeStyle=deep;c.beginPath();c.moveTo(cos(a)*18,sin(a)*18);c.lineTo(cos(a)*r*ext,sin(a)*r*ext);c.stroke();c.lineWidth=1.8;c.strokeStyle=tone;c.beginPath();c.moveTo(cos(a)*18,sin(a)*18);c.lineTo(cos(a)*r*ext,sin(a)*r*ext);c.stroke()}
  const ext=min(1,u*3.4);c.globalAlpha=.45*q4(1-u);c.fillStyle='#150613';c.beginPath();c.moveTo(0,0);c.arc(0,0,r*ext,a0,a0+sgn*arc,sgn<0);c.closePath();c.fill();
  if(!low())for(let i=0;i<6;i++){const a=a0+sgn*arc*hash(i,o.actionId+61),v=frac(st()*1.7+hash(i,o.actionId+63)),k=q4(v),d=r*ext*(.3+.7*hash(i,o.actionId+65));c.globalAlpha=1-k;K.box(cos(a)*d,sin(a)*d-v*22,2,2,k<.34?core:k<.67?tone:deep)}
  return
 }
 const sw=min(1,u/.3),a1=a0+sgn*arc*sw,fade=1-u,dark=mode==='dark',cloth=mode==='cloth',rr=r*.97,th=r*(cloth?.27:.2)*(1-u*.45);
 if(sw<.05)return;
 if(u>.18){c.globalAlpha=.2*fade;c.lineWidth=max(5,r*.15);c.strokeStyle=tone;c.beginPath();c.arc(0,0,rr-r*.07,a0,a1,sgn<0);c.stroke()}
 c.beginPath();c.arc(0,0,rr,a0,a1,sgn<0);
 const n=12;for(let i=n;i>=0;i--){const f=i/n,a=a0+(a1-a0)*f,rip=cloth?3*sin(f*15+u*20):0;c.lineTo(cos(a)*(rr-sin(f*PI)*th-rip),sin(a)*(rr-sin(f*PI)*th-rip))}
 c.closePath();
 if(dark){
  c.globalAlpha=.8*fade;c.fillStyle='#150613';c.fill();
  c.globalAlpha=fade;c.lineWidth=2.6;c.strokeStyle=tone;c.beginPath();c.arc(0,0,rr,a0,a1,sgn<0);c.stroke();
  if(!low()){c.lineWidth=1;c.strokeStyle=core;c.setLineDash([4,9]);c.beginPath();c.arc(0,0,rr-4,a0,a1,sgn<0);c.stroke();c.setLineDash([])}
 }else{
  c.globalAlpha=(cloth?.5:.4)*fade;c.fillStyle=cloth?core:tone;c.fill();
  c.globalAlpha=.5*fade;c.lineWidth=cloth?5.5:5;c.strokeStyle=deep;c.beginPath();c.arc(0,0,rr,a0,a1,sgn<0);c.stroke();
  c.globalAlpha=min(1,fade*1.5);c.lineWidth=cloth?3:2.4;c.strokeStyle=core;c.beginPath();c.arc(0,0,rr,a0,a1,sgn<0);c.stroke();
  c.globalAlpha=.55*fade;c.lineWidth=1.2;c.strokeStyle=mode==='wind'?deep:tone;c.beginPath();c.arc(0,0,rr-th*.55,a0+sgn*.08,a1,sgn<0);c.stroke();
 }
 if(sw<1||u<.3)K.glint(cos(a1)*rr,sin(a1)*rr,6+5*fade,core);
 if(!low()&&mode==='wind')for(let i=0;i<4;i++){const v=frac(u*1.8+i*.23);K.box(cos(a1-sgn*v*arc*.5)*(rr-th),sin(a1-sgn*v*arc*.5)*(rr-th),2,2,core)}
  // 起手：刃尖四角星 1–2 帧；加速：刃口三道细弧按档跟进
  if(u<.1)star4(cos(a1)*rr,sin(a1)*rr,8,core);
  if(!low()&&u<.62)for(let i=1;i<=3;i++){if(q4(u/.62)*3+.5<i)continue;c.globalAlpha=.55*(1-u/.62);c.lineWidth=1;c.strokeStyle=i%2?core:tone;c.beginPath();c.arc(0,0,rr-th*(.35*i),a1-sgn*arc*.1*i,a1,sgn<0);c.stroke()}
  // 黑呆：浪过留黑痕，红色碎屑被吸回手边
  if(dark){c.globalAlpha=.4*q4(fade);c.fillStyle='#150613';c.beginPath();c.moveTo(0,0);c.arc(0,0,rr-th*.5,a0,a1,sgn<0);c.closePath();c.fill();if(!low())for(let i=0;i<6;i++){const v=1-frac(u*1.6+i*.17),a=a0+sgn*arc*hash(i,o.actionId+2),d=rr*(.25+.7*v);c.globalAlpha=fade;K.box(cos(a)*d,sin(a)*d,2,2,i%2?core:tone)}}
  // 贞德：布面带一道白边，尾端三缕流苏
  if(cloth){c.globalAlpha=min(1,fade*1.5);c.lineWidth=1.2;c.strokeStyle='#ffffff';c.beginPath();c.arc(0,0,rr+2,a1-sgn*arc*.45,a1,sgn<0);c.stroke();if(!low())for(let i=0;i<3;i++){const a=a0+sgn*(.05+i*.09),l=6+i%2*4;c.globalAlpha=fade;c.strokeStyle=i%2?core:tone;c.lineWidth=1.4;c.beginPath();c.moveTo(cos(a)*(rr-th),sin(a)*(rr-th));c.lineTo(cos(a)*(rr-th-l),sin(a)*(rr-th-l));c.stroke()}}
}

// ---------- 直线：光刃 / 旗光 / 暗浪 / 火舌 / 音符 / 白马 / 杖光 / 旗刺 ----------
function lance(o,len,w,u,pal,mode){
 const c=C(),[deep,tone,core]=pal,lo=low();
 if(mode==='cloth'){
  const e=1-(1-u)*(1-u),head=len*e,hw=w/2,fade=1-u;
  c.globalAlpha=.24*fade;c.fillStyle=tone;c.fillRect(0,-hw,head,hw*2);
  if(!lo){c.globalAlpha=.3*fade;c.strokeStyle=core;c.lineWidth=1;for(let x=14;x<head-6;x+=22){c.beginPath();c.moveTo(x,-hw);c.lineTo(x+3*sin(x*.07),0);c.lineTo(x,hw);c.stroke()}}
  c.globalAlpha=min(1,fade*1.6);c.lineWidth=3;c.strokeStyle=core;c.beginPath();
  for(let y=-hw;y<=hw;y+=6){const x=head+4*sin(y*.09+u*14)+2*sin(y*.23-u*9);y===-hw?c.moveTo(x,y):c.lineTo(x,y)}
  c.stroke();c.lineWidth=1.4;c.strokeStyle=tone;c.beginPath();c.moveTo(head-6,-hw);c.lineTo(head-6,hw);c.stroke();
  c.lineWidth=2;c.strokeStyle=core;c.beginPath();c.moveTo(0,0);c.lineTo(head,0);c.stroke();
  K.glint(head,0,7,core);
  if(!lo)for(let i=0;i<5;i++){const y=(hash(i,o.actionId)-.5)*w,v=frac(u*2.2+i*.21);K.box(head+8+v*24,y+3*sin(i*7),3,2,v<.5?core:tone)}
  return
 }
 if(mode==='dark'&&w<=6&&o.hit>o.start)return windupRay(o,len,w,u,pal);
 if(mode==='dark'){
  const head=len*min(1,u/.2),hw=w/2*(1-u*.35),fade=1-u;
  c.globalAlpha=.72*fade;c.fillStyle='#150613';c.beginPath();c.moveTo(0,-hw*.35);c.lineTo(head,-hw);c.lineTo(head+10,0);c.lineTo(head,hw);c.lineTo(0,hw*.35);c.closePath();c.fill();
  c.globalAlpha=fade;c.lineWidth=2.4;c.strokeStyle=tone;c.beginPath();c.moveTo(0,-hw*.35);c.lineTo(head,-hw);c.lineTo(head+10,0);c.lineTo(head,hw);c.lineTo(0,hw*.35);c.stroke();
  if(!lo){c.lineWidth=1.2;c.strokeStyle=core;c.beginPath();for(let x=10;x<head;x+=17){const y=(hash(x,o.actionId)-.5)*hw*1.5;c.moveTo(x,y);c.lineTo(x+6,y+5*sin(x))}c.stroke();for(let i=0;i<7;i++){const v=frac(u*1.7+i*.137);K.box(head*(1-v),(hash(i,o.actionId+3)-.5)*w,2,2,i%2?core:tone)}}
  // 暗纹：浪头过后贴地留一条按档变暗的黑痕
  if(u>.2){c.globalAlpha=.5*q4(1-u);c.fillStyle='#150613';c.fillRect(0,-hw*.3,head,hw*.6)}
  return
 }
 if(mode==='flame'){
  const bend=(hash(o.actionId,7)-.5)*2,head=u,tail=max(0,u-.45),n=lo?6:12;
  const P=f=>[len*f,bend*26*sin(f*PI)+4*sin(f*17+u*22)];
  for(let i=0;i<n;i++){const f0=tail+(head-tail)*i/n,f1=tail+(head-tail)*(i+1)/n,[x0,y0]=P(f0),[x1,y1]=P(f1),k=(i+1)/n,sz=3+7*k*(1-u*.3);
   c.globalAlpha=min(1,(1-u)*2.2)*(.45+.55*k);c.fillStyle=k<.4?deep:k<.8?tone:core;c.beginPath();c.moveTo(x0,y0-sz*.5);c.lineTo(x1,y1-sz*.7);c.lineTo(x1,y1+sz*.7);c.lineTo(x0,y0+sz*.5);c.closePath();c.fill()}
  const [hx,hy]=P(head);wisp(hx,hy,floor(t()*12)+o.actionId,deep,tone,core);
  c.globalAlpha=1;c.fillStyle='#ffffff';c.fillRect(round(hx)-1,round(hy)-1,3,3);   // 焰心只有 3 个纯白像素
  if(!lo)for(let i=0;i<8;i++){const f=hash(i,o.actionId+41),v=frac(st()*1.4+hash(i,o.actionId+43)),k=q4(v),[ex,ey]=P(tail+(head-tail)*f);c.globalAlpha=1-k;K.box(ex+(hash(i,o.actionId+47)-.5)*10,ey-v*30,2,2,k<.25?core:k<.5?tone:k<.75?deep:'#4a1408')}
  return
 }
 if(mode==='fire'){
  if(w>=190){firePath(len,w,u,o.actionId);return}
  const head=len*min(1,u*6),hw=w/2;
  c.globalAlpha=.5;c.fillStyle='#5a1408';c.fillRect(0,-hw,head,hw*2);
  c.globalAlpha=.3;c.fillStyle=tone;c.fillRect(4,-hw+5,max(0,head-4),hw*2-10);
  c.globalAlpha=.95;c.lineWidth=2;c.strokeStyle=tone;c.setLineDash([7,5]);c.strokeRect(0,-hw,head,hw*2);c.setLineDash([]);
  if(!lo)for(let i=0;i<12;i++){const x=hash(i,o.actionId)*head,y=(hash(i,o.actionId+9)-.5)*w,v=frac(t()*1.6+i*.23);wisp(x,y-v*6,floor(t()*10)+i,deep,tone,core)}
  return
 }
 if(mode==='note'){
  const head=len*min(1,u*1.6),hw=w/2;
  if(w>40){for(let i=0;i<(lo?2:4);i++){const y=(i-(lo?1:2))*(hw*.5);c.globalAlpha=(1-u)*.85;c.lineWidth=2;c.strokeStyle=i%2?core:tone;c.beginPath();for(let x=0;x<=head;x+=8){const yy=y+5*sin(x*.08-u*16+i);x?c.lineTo(x,yy):c.moveTo(x,yy)}c.stroke()}}
  else{c.globalAlpha=(1-u)*.7;c.lineWidth=2;c.strokeStyle=tone;c.beginPath();for(let x=0;x<=head;x+=7){const y=4*sin(x*.1-u*14);x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();note(head,0,pal,o.actionId)}
  // 节拍：每半秒一拍，拍点上的音符跳起一档，头部闪一颗四角星
  const beat=frac(t()*2)<.14;
  if(beat)star4(head,0,9,core);
  if(!lo)for(let i=0;i<3;i++){const x=head*(.3+.3*i),y=(i%2?1:-1)*hw*.5;c.globalAlpha=(1-u)*.9;note(x,y-(beat?3:0),pal,i)}
  return
 }
 if(mode==='horse'||mode==='pegasus'){
  const big=mode==='pegasus',head=len*min(1,u*(big?1.5:2.2)),hw=w/2,trail=min(head,big?260:170);
  c.globalAlpha=(1-u)*.5;c.fillStyle=core;c.beginPath();c.moveTo(head,-hw*.35);c.lineTo(head-trail,-hw*.12);c.lineTo(head-trail,hw*.12);c.lineTo(head,hw*.35);c.closePath();c.fill();
  c.globalAlpha=(1-u)*.3;c.fillStyle=tone;c.fillRect(max(0,head-trail*1.6),-hw*.7,min(head,trail*1.6),hw*1.4);
  if(!lo)for(let i=0;i<9;i++){const v=frac(u*2+i*.11);K.box(head-trail*v*1.3,(hash(i,o.actionId)-.5)*w,3,2,i%2?core:tone)}
  if(!lo)for(let i=0;i<12;i++){const v=frac(st()*1.3+hash(i,o.actionId+51)),k=q4(v);c.globalAlpha=1-k;K.box(head-trail*(.2+v),(hash(i,o.actionId+53)-.5)*w*1.3+v*v*16,3,2,k<.34?'#ffffff':k<.67?core:tone)}   // 花瓣尾迹：按档变暗
  c.save();c.translate(head,0);const a=atan2(o.y2-o.y,o.x2-o.x);c.rotate(-a);c.scale(cos(a)<0?-1:1,1);c.rotate(.34*sin(a));c.globalAlpha=min(1,(1-u)*3);horseShape(big,u);c.restore();
  return
 }
 if(mode==='curse'){
  const head=len*min(1,u*3),fade=1-u;
  c.globalAlpha=.8*fade;c.lineWidth=7;c.strokeStyle=deep;c.beginPath();c.moveTo(0,0);c.lineTo(head,0);c.stroke();
  c.globalAlpha=fade;c.lineWidth=2;c.strokeStyle=tone;c.beginPath();c.moveTo(0,0);c.lineTo(head,0);c.stroke();
  c.fillStyle=deep;c.beginPath();c.moveTo(head,0);c.lineTo(head-15,-8);c.lineTo(head-11,0);c.lineTo(head-15,8);c.closePath();c.fill();
  K.glint(head,0,6,core);
  return
 }
 if(mode==='rift'){
  const head=len*min(1,u*3.2),hw=w/2,fade=1-u;
  c.globalAlpha=.6*fade;c.fillStyle=deep;c.beginPath();c.moveTo(0,0);c.lineTo(head*.5,-hw*.5);c.lineTo(head,0);c.lineTo(head*.5,hw*.5);c.closePath();c.fill();
  c.globalAlpha=fade;c.lineWidth=2;c.strokeStyle=tone;c.beginPath();c.moveTo(0,0);c.lineTo(head*.5,-hw*.5);c.lineTo(head,0);c.lineTo(head*.5,hw*.5);c.closePath();c.stroke();
  c.lineWidth=1.2;c.strokeStyle=core;c.beginPath();c.moveTo(0,0);c.lineTo(head,0);c.stroke();
  return
 }
 if(mode==='order'){c.globalAlpha=(1-u)*.9;c.lineWidth=2;c.strokeStyle=tone;c.setLineDash([6,6]);c.beginPath();c.moveTo(0,0);c.lineTo(len,0);c.stroke();c.setLineDash([]);return}
 if(mode==='star'){
  const head=len*min(1,u*2.6),fade=1-u,hw=w/2;
  if(w>60){c.globalAlpha=.22*fade;c.fillStyle=tone;c.fillRect(0,-hw,head,hw*2);c.globalAlpha=.5*fade;c.lineWidth=1.4;c.strokeStyle=core;c.beginPath();c.moveTo(0,0);c.lineTo(head,0);c.stroke()}
  else{c.globalAlpha=fade;c.lineWidth=min(4,w*.16);c.strokeStyle=tone;c.beginPath();c.moveTo(0,0);c.lineTo(head,0);c.stroke();c.lineWidth=1.4;c.strokeStyle=core;c.beginPath();c.moveTo(0,0);c.lineTo(head,0);c.stroke()}
  starPt(head,0,5+2*sin(t()*20),core);
  if(!lo)for(let i=0;i<5;i++){const v=frac(u*2.4+i*.2);K.box(head*(1-v),(hash(i,o.actionId)-.5)*w*.8,2,2,i%2?core:tone)}
  // 星线：三条细直线在带内交叉，节点是四角星；一点白沿主线跑到头
  if(!lo){c.lineWidth=1;for(let i=0;i<3;i++){const x0=head*(.15+.25*i),x1=min(head,x0+len*.55),s=i%2?1:-1;c.globalAlpha=.55*fade;c.strokeStyle=i%2?core:tone;c.beginPath();c.moveTo(x0,s*hw*.9);c.lineTo(x1,-s*hw*.9);c.stroke();starPt(x1,-s*hw*.9,4,core)}
   c.globalAlpha=fade;K.box(head*frac(u*2.2)-1,-1,3,3,'#ffffff')}
  return
 }
 // blade / wind / thin：光刃伸出 → 收束，余光沿地面退去
 const thin=w<40,ext=min(1,u/(thin?.25:.16)),ret=u<.45?0:(u-.45)/.55,head=len*ext*(1-ret*.5),tail=thin?0:len*ret*.5,hw=w/2*(1-ret*.3),fade=1-ret*.55,vis=min(1,(1-u)*2.8);
 if(mode==='blade'&&thin&&o.end-o.start>=.35)return windupRay(o,len,w,u,pal);
 if(mode==='blade'&&w>=60&&w<180)return excalibur(o,len,w,u,pal,false);
 if(!thin){
  // 光束带：带身用深色、芯用浅色，两侧虚线标出范围与方向。亮场景里靠深色带身与虚线边看清这一击，暗场景里靠亮芯；
  // 整条带在寿命的前六成保持不透明，之后才淡出。
  const g=c.createLinearGradient(0,-hw,0,hw);g.addColorStop(0,deep+'18');g.addColorStop(.18,deep+'70');g.addColorStop(.5,tone+'a0');g.addColorStop(.82,deep+'70');g.addColorStop(1,deep+'18');
  c.globalAlpha=vis;c.fillStyle=g;c.beginPath();c.moveTo(tail,-hw*.25);c.lineTo(min(head,tail+len*.35),-hw);c.lineTo(head,-hw);c.lineTo(head+hw*.5,0);c.lineTo(head,hw);c.lineTo(min(head,tail+len*.35),hw);c.lineTo(tail,hw*.25);c.closePath();c.fill();
  // 范围：虚线边从第一帧起就画出整条带的长度，光刃在带内伸出；带外一圈淡虚线，命中范围一眼可读
  const e=w/2-1;c.fillStyle=core;
  for(let i=0;i<23;i++){const x=(i+u)*len/23;if(x>len)break;c.globalAlpha=vis*(x<=head?.9:.4);c.fillRect(x,-e,len/42,2);c.fillRect(x,e-1,len/42,2)}
  c.globalAlpha=fade;c.lineWidth=max(4,w*.09*(1-u*.6));c.strokeStyle=deep;c.beginPath();c.moveTo(tail,0);c.lineTo(head,0);c.stroke();
 }
 c.globalAlpha=.5*fade;c.lineWidth=(thin?max(2,w*.2):max(3,w*.055))+2.5;c.strokeStyle=deep;c.beginPath();c.moveTo(tail,0);c.lineTo(head,0);c.stroke();
 c.globalAlpha=fade;c.lineWidth=thin?max(2,w*.2):max(3,w*.055);c.strokeStyle=tone;c.beginPath();c.moveTo(tail,0);c.lineTo(head,0);c.stroke();
 c.lineWidth=thin?1:2;c.strokeStyle=core;c.beginPath();c.moveTo(tail,0);c.lineTo(head,0);c.stroke();
 if(mode==='wind'&&!lo){c.globalAlpha=.5*fade;c.lineWidth=1.2;c.strokeStyle=core;for(let i=0;i<4;i++){const y=(i-1.5)*hw*.5;c.beginPath();c.moveTo(tail,y);c.quadraticCurveTo((tail+head)/2,y+6*sin(i+u*9),head,y);c.stroke()}}
 if(!lo&&!thin)for(let i=0;i<(w>150?14:7);i++){const x=tail+hash(i,o.actionId)*(head-tail),y=(hash(i,o.actionId+5)-.5)*w*.9;K.box(x,y,4+i%4*3,1,i%3?core:tone)}
 if(!thin||u<.5)K.glint(head,0,thin?6:9,core);
}

// 阿尔托莉雅宝具：剑尖星闪 → 蓝白粒子沿剑身汇聚 → 剑身按档变宽成白金亮条 → 光束喷出（白芯金边）→ 余效波前扩散、变细、断裂。
// 命中范围仍由整条带的虚线边标出，与普通光刃一致。
// 阿尔托莉雅：贯穿剑光。起手（剑尖星闪、粒子沿剑身汇聚）→ 加速（亮条按档变宽）→ 接触（白芯金边）→ 余效（波前扩散、变细、断裂，火花按档降温）。
// np=true 是宝具光束：起手由前面的细光束承担，这里从脚下金色爆闪、光束喷出开始；np=false 是强化普攻，四拍压在 0.25 秒里。
// 命中范围始终由整条带的虚线边标出，与普通光刃一致。
// 阿尔托莉雅：贯穿剑光。起手（剑尖星闪、粒子沿剑身汇聚）→ 加速（亮条按档变宽）→ 接触（白芯金边）→ 余效（波前扩散、变细、断裂，火花按档降温）。
// np=true 是宝具光束：起手由前面的细光束承担，这里从脚下金色爆闪、光束喷出开始；np=false 是强化普攻，四拍压在 0.25 秒里。
// 命中范围始终由整条带的虚线边标出，与普通光刃一致。
function excalibur(o,len,w,u,pal,np){
 const c=C(),[deep,tone,core]=pal,hw=w/2,lo=low(),seed=o.seed??o.actionId,vis=min(1,(1-u)*2.8);
 const e=hw-1;c.fillStyle=core;
 for(let i=0;i<23;i++){const x=(i+u)*len/23;if(x>len)break;c.globalAlpha=vis*(x<=len*.5?.9:.4);c.fillRect(x,-e,len/42,2);c.fillRect(x,e-1,len/42,2)}
 if(!np&&u<.1){ // 起手：剑尖四角星 1–2 帧，蓝白粒子沿剑身汇聚成柱
  const v=u/.1;star4(8,0,v<.5?9:15,core);c.fillStyle='#ffffff';c.fillRect(6,-2,5,4);
  c.globalAlpha=.9;c.fillStyle=core;c.fillRect(0,-2,len*(.05+.2*v),4);
  if(!lo)for(let i=0;i<10;i++){const g=frac(v*1.5+hash(i,seed+3)),x=len*(.05+.32*hash(i,seed))*(1-g*.5),y=(hash(i,seed+7)-.5)*hw*1.5*(1-g);c.globalAlpha=.95;K.box(x,y,2,2,i%2?core:tone)}
  return
 }
 const ext=min(1,(u-(np?0:.1))/.12),head=len*ext,bw=hw*(.2+.8*q4(ext)),hold=np?.42:.5;
 if(u<hold){ // 加速 → 接触：白金亮条按 4 档变宽；白芯金边；与行进方向平行的速度线
  c.globalAlpha=.18*vis;c.fillStyle=deep;c.fillRect(0,-hw,head,hw*2);
  c.globalAlpha=.38;c.fillStyle=tone;c.fillRect(0,-bw,head,bw*2);
  c.globalAlpha=.4;c.fillStyle=core;c.fillRect(0,-bw*.5,head,bw);
  c.globalAlpha=.5;c.fillStyle=deep;c.fillRect(0,-bw,head,3);c.fillRect(0,bw-3,head,3);
  c.globalAlpha=.95;c.fillStyle='#fffbe6';c.fillRect(0,-bw*.12,head,bw*.24);
  c.globalAlpha=1;c.fillStyle='#ffffff';c.fillRect(0,-1,head,2);
  c.fillStyle='#ffe08a';c.fillRect(0,-bw,head,2);c.fillRect(0,bw-2,head,2);
  if(!lo)for(let i=0;i<12;i++){const y=(hash(i,seed+31)-.5)*bw*1.8,v=frac(u*3+hash(i,seed+33)),x1=head*v,l=16+34*hash(i,seed+35),x0=max(0,x1-l);c.globalAlpha=.85;c.fillStyle=i%2?core:'#ffe08a';c.fillRect(x0,y,x1-x0,1)}
  if(u<.3){const v=1-u/.3;K.aura(0,0,24+22*v,core,.6*v);star6(0,0,9+9*v,core)}   // 脚下金色爆闪
  if(!lo){for(let i=0;i<8;i++){const x=hash(i,seed+41)*head,sg=i%2?1:-1,v=frac(st()*2.2+hash(i,seed+43));c.globalAlpha=1-v;K.box(x,sg*bw-1,3,2,v<.5?core:tone)}   // 沿金边的火花
   for(let i=0;i<3;i++){const x=head*(.2+.3*i),v=frac(st()*1.6+hash(i,seed+47));if(v<.5)starPt(x,(hash(i,seed+49)-.5)*bw,4+v*8,core)}}   // 带内按档闪的四角星
  return
 }
 // 余效：白芯收成断线；波前沿宽度扩散、变细、断裂；火花按档降温
 const out=(u-hold)/(1-hold),k=q4(out),w2=hw*(.22+.78*k),al=1-out;
 c.globalAlpha=.35*al;c.fillStyle=deep;c.fillRect(0,-hw*.35,len,hw*.7);
 c.globalAlpha=.7*al;c.fillStyle=tone;c.fillRect(0,-hw*.12*al,len,hw*.24*al);
 c.lineWidth=max(1,5*al);c.strokeStyle=core;
 for(const sg of [-1,1]){c.globalAlpha=1-out*.6;c.setLineDash([len/22*(1-out*.7),len/40*(1+out*2)]);c.beginPath();c.moveTo(0,sg*w2);c.lineTo(len,sg*w2);c.stroke();c.globalAlpha=(1-out)*.5;c.beginPath();c.moveTo(0,sg*w2*.6);c.lineTo(len,sg*w2*.6);c.stroke()}
 c.setLineDash([]);
 c.globalAlpha=al;c.strokeStyle='#ffffff';c.lineWidth=2;c.setLineDash([len/30*(1-out*.5),len/18*(1+out*3)]);c.beginPath();c.moveTo(0,0);c.lineTo(len,0);c.stroke();c.setLineDash([]);
 if(!lo)for(let i=0;i<14;i++){const x=hash(i,seed+21)*len,sg=i%2?1:-1,d=hw*(.25+.7*hash(i,seed+23))*(.35+k),dx=(hash(i,seed+29)-.5)*34*out;c.globalAlpha=al;K.box(x+dx,sg*d,2,2,k<.34?core:k<.67?tone:deep)}
 c.globalAlpha=1;
}

// 宝具起手：剑尖四角星 1–2 帧 → 蓝白粒子沿剑身汇聚成柱 → 亮条按档变宽（随后由宝具光束接上）
// 宝具起手：剑尖四角星 1–2 帧 → 蓝白粒子沿剑身汇聚成柱 → 亮条按档变宽（随后由宝具光束接上）
function windupRay(o,len,w,u,pal){
 const c=C(),[deep,tone,core]=pal,lo=low(),seed=o.actionId,head=len*min(1,u/.25),hw=2+6*q4(max(0,(u-.3)/.7));
 c.globalAlpha=.9;c.fillStyle=tone;c.fillRect(0,-hw,head,hw*2);
 c.globalAlpha=1;c.fillStyle='#fffbe6';c.fillRect(0,-hw*.4,head,hw*.8);
 star4(8,0,u<.12?16:u<.3?10:6,core);c.fillStyle='#ffffff';c.fillRect(6,-2,5,4);   // 星闪在剑尖（手边），视线不用追到光束尽头
 if(!lo)for(let i=0;i<12;i++){const g=frac(u*2.2+hash(i,seed+3)),x=len*(.04+.5*hash(i,seed))*(1-g*.5),y=(hash(i,seed+7)-.5)*46*(1-g);c.globalAlpha=.95;K.box(x,y,2,2,i%2?core:tone)}
}

// 黑呆宝具：黑芯白点 → 暗条按 4 档变宽 → 白热芯线与红边 → 余效黑痕扩散、碎屑向内回收
// 黑呆宝具：黑芯白点 → 暗条按 4 档变宽 → 白热芯线与红边 → 余效黑痕扩散、芯线断成虚线
// Projected edge marks the hit width, the luminous core stays narrow and frays into moving splinters.
function swordLight(b,len,u){
 const dark=b.kind==='black',c=C(),h=b.w/2,seed=b.seed;
 const ink=dark?'#240c2a':'#3057c4',body=dark?'#9d1242':'#56baff',rim=dark?'#ff395f':'#ffcc42',shine=dark?'#ff9762':'#fff5ae';
 const f=clamp((u-.16)/.84,0,1),fade=(1-f)**1.45,hw=h*(.62+.38*sin(min(1,u/.2)*PI))*(1-f*.84);
 const path=(col,lw,alpha,pt,n=30)=>{c.strokeStyle=col;c.globalAlpha=alpha;c.lineWidth=lw;c.beginPath();for(let i=0;i<=n;i++){let [x,y]=pt(i/n);if(i)c.lineTo(x,y);else c.moveTo(x,y)}c.stroke()};
 c.shadowColor='transparent';
 const g=c.createLinearGradient(0,-h,0,h);
 for(const [q,k] of [[0,'00'],[.18,'42'],[.45,'bb'],[.5,'fa'],[.55,'bb'],[.82,'42'],[1,'00']])g.addColorStop(q,(dark?ink:body)+k);
 c.globalAlpha=fade;c.fillStyle=g;c.fillRect(0,-h,len,2*h);
 for(let side of [-1,1]){
  if(u<.26){
   c.setLineDash([22,8,3,8]);c.lineDashOffset=-u*180;
   path(ink,3,.65*(1-u/.26),v=>[len*v,side*h],1);path(shine,1.5,1-u/.26,v=>[len*v,side*h],1);c.setLineDash([])
  }
  for(let j=0;j<(low()?1:3);j++){
   const points=v=>[v*len,side*hw*(.1+.26*j+.24*sin(v*12-u*12+j*2)+.12*sin(v*26+side*2-u*16)+ (dark?.2*(hash(round(v*42),seed+side+j+floor(u*12))-.5):0))*(.12+.86*sin(v*PI)**.56)];
   path(j?body:ink,j?6:14,.79*fade,points,42);path(j===1?shine:rim,j===2?2:3,fade,points,42)
  }
  if(!low())for(let i=0;i<32;i++){
   const v=frac(hash(i,seed+side)+u*(.6+hash(i,3))),x=len*v,y=side*(h*(.06+.91*hash(i,seed+31))*(.16+.83*sin(v*PI)**.5)),l=7+hash(i,seed)*54;
   c.globalAlpha=(.42+.58*hash(i,seed+8))*fade;c.fillStyle=[rim,shine,body,'#fffcf1'][i%4];
   c.beginPath();c.moveTo(x,y);c.lineTo(max(0,x-l),y+side*(dark?7:2));c.lineTo(x-l*.28,y-3*side);c.fill();
   if(i%8===1)starPt(x,y,3+i%5,shine)
  }
 }
 const axis=v=>[v*len,2*sin(v*19-u*12)*fade];
 if(f<.35){
  const light=fade*(1-f/.35);
  path(ink,hw*.52,.66*light,axis);path(rim,hw*.33,.9*light,axis);path(shine,hw*.17,light,axis);path('#fffefa',4,light,axis)
 }else{
  c.setLineDash([26,39,6,25]);c.lineDashOffset=-u*130;path(shine,3,fade,axis);c.setLineDash([])
 }
 if(u<.43){
  const rad=hw*(1.02-u);c.globalAlpha=fade;star6(0,0,rad*.36,shine);
  for(let i=0;i<2;i++){
   c.beginPath();c.ellipse(14+i*22,0,rad*(.21+i*.08),rad*(1+i*.32),0,0,TAU);c.strokeStyle=i?rim:shine;c.lineWidth=i?1.5:3;c.stroke()
  }
 }
}

const beamMap=new Map();
function beamScan(s){
 for(const o of s.fx){
  if(window.AllFX&&AllFX.shouldSkipStockBeam&&AllFX.shouldSkipStockBeam(o,s))continue;
  if((o.kind!=='light'&&o.kind!=='black')||(o.width||0)<180||!Number.isFinite(o.x2+o.y2)||beamMap.has(o.actionId))continue;
  beamMap.set(o.actionId,{kind:o.kind,x:o.x,y:o.y,x2:o.x2,y2:o.y2,w:o.width,start:o.start,seed:o.actionId});
 }
}
function beams(){
 const c=C(),now=t();
 for(const [id,b] of beamMap){
  const u=(now-b.start)/1.15;
  if(now<b.start-.5||u>=1){beamMap.delete(id);continue}
  if(u<0)continue;
  const dx=b.x2-b.x,dy=b.y2-b.y,len=hypot(dx,dy);
  c.save();c.translate(b.x,b.y);c.rotate(atan2(dy,dx));
  swordLight(b,len,u);
  c.restore();
 }
}

// ---------- 环：冲击 / 节拍 / 舞台 / 百合 / 暗爆 / 护盾 / 火环 / 星爆 ----------
function ring(o,r,u,pal,mode,spell){
 const c=C(),[deep,tone,core]=pal,f=1-u;
 if(mode==='area'||spell&&mode!=='hex'&&mode!=='stage'&&mode!=='beat'){areaRing(o,r,pal);return}
 const e=1-(1-u)*(1-u),rr=r*(.5+.5*e);
 if(mode==='beat'){
  for(let i=0;i<2;i++){const q=clamp(u*1.25-i*.22,0,1);if(q<=0)continue;c.globalAlpha=(1-q)*.9;c.lineWidth=5-3*q;c.strokeStyle=i?core:tone;c.beginPath();c.arc(0,0,r*(.25+.75*(1-(1-q)*(1-q))),0,TAU);c.stroke()}
  if(!low())for(let i=0;i<8;i++){const a=i*TAU/8+u*2;K.box(cos(a)*rr,sin(a)*rr,3,3,i%2?core:tone)}
  return
 }
 if(mode==='stage'){
  const pulse=.5+.5*sin(t()*6);
  c.globalAlpha=.1+.05*pulse;c.fillStyle=tone;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
  c.globalAlpha=.75;c.lineWidth=2;c.strokeStyle=tone;c.setLineDash([10,7]);c.lineDashOffset=-t()*14;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();c.setLineDash([]);
  c.globalAlpha=.35;c.lineWidth=1;c.strokeStyle=core;c.beginPath();c.arc(0,0,r-7,0,TAU);c.stroke();
  if(!low()){c.globalAlpha=.16;c.fillStyle=core;for(let i=0;i<2;i++){const a=t()*(i?-.7:.9)+i*2;c.beginPath();c.moveTo(0,0);c.arc(0,0,r,a-.22,a+.22);c.closePath();c.fill()}}
  return
 }
 if(mode==='bloom'){
  const open=min(1,u/.4);
  c.globalAlpha=f;c.lineWidth=2;c.strokeStyle=tone;c.beginPath();c.arc(0,0,rr,0,TAU);c.stroke();
  lily(0,0,10+12*open,open,core,tone);
  if(!low())for(let i=0;i<6;i++){const a=i*TAU/6+o.actionId,d=rr*(.6+.4*u);K.box(cos(a)*d,sin(a)*d*.6,3,2,i%2?core:tone)}
  return
 }
 if(mode==='dark'){
  // 暗爆：黑芯白点 1–2 帧 → 放射线按档伸出 → 暗环扩散，外环碎成弧线消退
  const g=q4(min(1,u/.3));
  if(u<.5){star4(0,0,5+9*(1-u/.5),core);if(u<.1){c.fillStyle='#ffffff';c.fillRect(-2,-2,4,4)}}
  c.globalAlpha=.7*f;c.lineWidth=9*f+2;c.strokeStyle='#150613';c.beginPath();c.arc(0,0,rr,0,TAU);c.stroke();
  c.globalAlpha=f;c.lineWidth=2.4;c.strokeStyle=tone;c.beginPath();c.arc(0,0,rr,0,TAU);c.stroke();
  for(let i=0;i<(low()?5:9);i++){const a=i*TAU/9+o.actionId*.7,l=rr*(.3+.25*hash(i,o.actionId))*(.4+.6*g);c.lineWidth=1.6;c.strokeStyle=i%2?core:tone;c.beginPath();c.moveTo(cos(a)*rr*.2,sin(a)*rr*.2);c.lineTo(cos(a+.12)*l,sin(a+.12)*l);c.lineTo(cos(a)*rr,sin(a)*rr);c.stroke()}
  if(u>.3){c.globalAlpha=.8*f;c.lineWidth=1.4;c.strokeStyle=core;c.setLineDash([rr*.5,rr*.4]);c.lineDashOffset=u*40;c.beginPath();c.arc(0,0,rr+7,0,TAU);c.stroke();c.setLineDash([])}
  if(!low())K.aura(0,0,rr*.9,tone,.22*f);
  return
 }
 if(mode==='hex'){
  const n=6,rot=t()*.5;
  c.globalAlpha=.16*f+.06;c.fillStyle=tone;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
  for(let k=0;k<2;k++){c.globalAlpha=(k?.5:.95)*(.35+.65*f);c.lineWidth=k?1.2:2.4;c.strokeStyle=k?tone:core;c.beginPath();for(let i=0;i<=n;i++){const a=rot*(k?-1:1)+i*TAU/n+(k?.52:0),q=r*(k?.82:1);i?c.lineTo(cos(a)*q,sin(a)*q):c.moveTo(cos(a)*q,sin(a)*q)}c.stroke()}
  if(!low())for(let i=0;i<n;i++){const a=rot+i*TAU/n;starPt(cos(a)*r,sin(a)*r,4,core)}
  return
 }
 if(mode==='fire'){
  c.globalAlpha=.55*f;c.fillStyle='#5a1408';c.beginPath();c.arc(0,0,rr,0,TAU);c.fill();
  c.globalAlpha=f;c.lineWidth=2.4;c.strokeStyle=tone;c.beginPath();c.arc(0,0,rr,0,TAU);c.stroke();
  if(!low())for(let i=0;i<7;i++){const a=i*TAU/7+o.actionId;wisp(cos(a)*rr,sin(a)*rr,floor(t()*11)+i,deep,tone,core)}
  return
 }
 if(mode==='star'){
  c.globalAlpha=f;c.lineWidth=2;c.strokeStyle=tone;c.beginPath();c.arc(0,0,rr,0,TAU);c.stroke();
  c.lineWidth=1.4;c.strokeStyle=core;for(let k=0;k<2;k++){c.beginPath();for(let i=0;i<3;i++){const a=i*TAU/3+k*TAU/6+o.actionId*.3+t()*.6;a?c.lineTo(cos(a)*rr,sin(a)*rr):c.moveTo(cos(a)*rr,sin(a)*rr)}c.closePath();c.stroke()}
  starPt(0,0,6+6*f,core);
  return
 }
 if(mode==='cloth'){
  c.globalAlpha=f;c.lineWidth=3;c.strokeStyle=core;c.beginPath();for(let a=0;a<=TAU+.05;a+=.12){const q=rr+3*sin(a*9+u*18);a?c.lineTo(cos(a)*q,sin(a)*q):c.moveTo(cos(a)*q,sin(a)*q)}c.stroke();
  c.globalAlpha=.5*f;c.lineWidth=1.3;c.strokeStyle=tone;c.beginPath();c.arc(0,0,rr-7,0,TAU);c.stroke();
  return
 }
 if(mode==='bell'){
  for(let i=0;i<3;i++){const q=clamp(u*1.3-i*.2,0,1);if(q<=0)continue;c.globalAlpha=(1-q)*.85;c.lineWidth=3-i;c.strokeStyle=i%2?core:tone;c.beginPath();c.arc(0,0,r*(.2+.8*q),0,TAU);c.stroke()}
  bellGlyph(0,-6,1+.3*sin(u*20),core,tone);
  return
 }
 if(mode==='pillar'){
  c.globalAlpha=.7*f;c.fillStyle=tone;c.fillRect(-7,0,14,-150*(1-u*.4));c.fillStyle=core;c.fillRect(-3,0,6,-150*(1-u*.4));
  c.globalAlpha=f;c.lineWidth=2;c.strokeStyle=core;c.beginPath();c.arc(0,0,rr,0,TAU);c.stroke();
  return
 }
 if(mode==='stamp'){ // 咒印落在目标上：一圈收拢的印
  // 咒印落印：外环先粗后细按档"扣"入，1–2 帧白环；六芒按档转到位；印心一层一枚钉
  const g=u<.2?1.9:u<.45?1.35:1,R=r*(.5+.5*g),rot=o.actionId*.7+u*1.2;
  if(u<.2){c.globalAlpha=1;c.strokeStyle='#ffffff';c.lineWidth=3;c.beginPath();c.arc(0,0,R,0,TAU);c.stroke()}
  c.globalAlpha=1-u*.7;c.strokeStyle='#2a0c30';c.lineWidth=u<.45?5:3;c.setLineDash([R*1.1,R*.47]);c.lineDashOffset=-rot*R;c.beginPath();c.arc(0,0,R,0,TAU);c.stroke();
  c.strokeStyle=u<.45?core:tone;c.lineWidth=u<.45?2.6:1.8;c.beginPath();c.arc(0,0,R,0,TAU);c.stroke();c.setLineDash([]);
  c.globalAlpha=(1-u)*.9;c.lineWidth=1.4;c.strokeStyle=tone;
  for(let k=0;k<2;k++){c.beginPath();for(let i=0;i<=3;i++){const a=rot+k*TAU/6+i*TAU/3;i?c.lineTo(cos(a)*R*.8,sin(a)*R*.5):c.moveTo(cos(a)*R*.8,sin(a)*R*.5)}c.closePath();c.stroke()}
  const n=o.stacks||1;for(let i=0;i<n;i++){const dx=(i-(n-1)/2)*7;c.globalAlpha=1-u*.5;c.fillStyle='#2a0c30';c.fillRect(round(dx)-3,-5,6,10);c.fillStyle=tone;c.fillRect(round(dx)-2,-3,4,6);c.fillStyle=core;c.fillRect(round(dx)-1,-2,2,4)}
  if(!low())for(let i=0;i<4;i++){const a=i*TAU/4+rot,d=R*(1+.5*u);K.gem(cos(a)*d,sin(a)*d*.62,2.5,4,core)}
  return
 }
 // 冲击波：外缘加色亮带 + 向内渐隐的余波
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.22*f;c.lineWidth=14*f+4;c.strokeStyle=tone;c.beginPath();c.arc(0,0,rr,0,TAU);c.stroke();c.restore();
 if(r>90){const g=c.createRadialGradient(0,0,max(1,rr-46),0,0,rr);g.addColorStop(0,pal[1]+'00');g.addColorStop(1,pal[1]+'55');c.globalAlpha=f;c.fillStyle=g;c.beginPath();c.arc(0,0,rr,0,TAU);c.fill()}
 c.globalAlpha=.5*f;c.lineWidth=5*f+4.5;c.strokeStyle=deep;c.beginPath();c.arc(0,0,rr,0,TAU);c.stroke();
 c.globalAlpha=f;c.lineWidth=5*f+1.5;c.strokeStyle=tone;c.beginPath();c.arc(0,0,rr,0,TAU);c.stroke();
 c.globalAlpha=f*.9;c.lineWidth=1.5;c.strokeStyle=core;c.beginPath();c.arc(0,0,rr-4,0,TAU);c.stroke();
 if(!low())for(let i=0;i<6;i++){const a=i*TAU/6+o.actionId,d=rr*(.7+.5*u);K.box(cos(a)*d,sin(a)*d,3,2,i%2?core:tone)}
 if(u<.4)starPt(0,0,7*(1-u/.4)+2,core);
}

// ---------- 持续地表：边界清楚，快消失时闪烁 ----------
function areaRing(o,r,pal){
 const c=C(),[deep,tone,core]=pal,k=o.kind,rot=t()*.6,left=clamp((o.end-t())/max(.2,o.end-o.start),0,1),blink=left<.25?(.6+.4*sin(t()*18)):1;
 if(k==='temple'||k==='court'||k==='brand'){
  const n=k==='brand'?8:6;
  c.globalAlpha=(k==='brand'?.34:k==='court'?.3:.16)*blink;c.fillStyle=k==='temple'?'#5a0f2a':k==='court'?'#150613':'#5a1408';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
  c.globalAlpha=.9*blink;c.lineWidth=2.4;c.strokeStyle=tone;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
  c.globalAlpha=.5*blink;c.lineWidth=1.2;c.strokeStyle=core;c.setLineDash(k==='brand'?[6,6]:[2,8]);c.beginPath();c.arc(0,0,r-8,rot,r+TAU+rot);c.stroke();c.setLineDash([]);
  if(!low()&&k!=='brand')for(let i=0;i<n;i++){const a=-rot+i*TAU/n;starPt(cos(a)*(r-8),sin(a)*(r-8),3,core)}
  return;
 }
 c.globalAlpha=.1*blink;c.fillStyle=tone;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
 c.globalAlpha=.5*blink;c.lineWidth=4;c.strokeStyle=deep;c.setLineDash([7,7]);c.lineDashOffset=-rot*20;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
 c.globalAlpha=.8*blink;c.lineWidth=1.8;c.strokeStyle=tone;c.setLineDash([7,7]);c.lineDashOffset=-rot*20;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();c.setLineDash([]);
 if(k==='bell'){for(let i=0;i<12;i++){const a=i*TAU/12+rot*.3;K.box(cos(a)*(r-6),sin(a)*(r-6),2,2,core)}bellGlyph(0,-4,1,core,tone)}
 else if(k==='wind'&&!low()){c.globalAlpha=.4;c.lineWidth=1.4;c.strokeStyle=core;for(let i=0;i<3;i++){const a=rot*3+i*TAU/3;c.beginPath();c.arc(0,0,r*(.4+.2*i),a,a+1.1);c.stroke()}}
 else if(k==='dew')starPt(0,-4,4+sin(t()*5),core);
 else if(k==='bless'||k==='safe')cross(0,-3,4,core);
 else if(k==='bouquet')lily(0,-3,7,.8,core,tone);
 else if(k==='wish')starPt(0,-3,5,core);
}

// ---------- 圆：阵 / 镜 / 石化 / 回复 / 地裂 ----------
function glyph(o,r,u,pal,mode,spell){
 const c=C(),[deep,tone,core]=pal,f=1-u;
 if(r<39&&!spell){
  if(mode==='star'||mode==='small'){starPt(0,-8,5+5*f,core);if(!low())for(let i=0;i<4;i++){const a=i*TAU/4+o.actionId,d=r*(.5+.6*u);K.box(cos(a)*d,sin(a)*d-8,2,2,tone)}return}
  if(mode==='crack'){c.globalAlpha=f;c.lineWidth=2;c.strokeStyle='#2a1c22';c.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6+o.actionId;c.moveTo(0,0);c.lineTo(cos(a+.2)*r*.5,sin(a+.2)*r*.4);c.lineTo(cos(a)*r,sin(a)*r*.8)}c.stroke();c.lineWidth=1;c.strokeStyle=tone;c.beginPath();c.arc(0,0,r*(.4+.6*u),0,TAU);c.stroke();return}
  if(mode==='heal'){c.globalAlpha=f;c.lineWidth=2;c.strokeStyle=tone;c.beginPath();c.arc(0,0,r*(.5+.5*u),0,TAU);c.stroke();if(!low())for(let i=0;i<6;i++){const a=i*TAU/6+o.actionId,v=frac(u*1.5+i*.17);K.box(cos(a)*r*.6,sin(a)*r*.4-v*46,3,3,i%2?core:tone)}cross(0,-18-u*30,5,core);return}
  if(mode==='gaze'){const k=q4(u);c.globalAlpha=.9*(1-u*.5);c.lineWidth=2;c.strokeStyle=tone;c.beginPath();c.arc(0,-r*.5,r*(1.3-.6*k),0,TAU);c.stroke();if(!low())for(let i=0;i<5;i++){const a=i*TAU/5+o.actionId;K.gem(cos(a)*r*(1.1-.5*k),-r*.5+sin(a)*r*(1.1-.5*k),2.5,4,i%2?core:tone)}
   if(u<.3){c.globalAlpha=1;c.fillStyle='#ffffff';c.fillRect(-2,round(-r*.5)-1,4,3);c.fillStyle=deep;c.fillRect(-1,round(-r*.5),2,1);star4(0,-r*.5,u<.15?9:5,core)}   // 魔眼：白底一点瞳
   return}
  if(!low())K.bloomHit(0,-15,u,tone,o.actionId);else K.gem(0,-14,9,15,tone);
  return;
 }
 if(mode==='rune'){
  const p=q6(min(1,u/.5)),rot=o.actionId*.4;
  c.globalAlpha=.4+.6*f;c.lineWidth=1.8;c.strokeStyle=tone;c.beginPath();c.arc(0,0,r,0,TAU*p);c.stroke();
  c.strokeStyle=core;c.lineWidth=1.3;c.beginPath();for(let i=0;i<=3;i++){const a=rot+i*TAU/3*p;a?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)}c.stroke();
  for(let i=0;i<6;i++){const a=rot+i*TAU/6;starPt(cos(a)*r,sin(a)*r,3,core)}
  if(u<.5){const a=TAU*p;c.fillStyle='#ffffff';c.fillRect(round(cos(a)*r)-1,round(sin(a)*r)-1,3,3)}   // 画到哪儿，哪儿有一点白
  return;
 }
 if(mode==='mirror'){
  c.globalAlpha=.22;c.fillStyle=tone;c.beginPath();c.ellipse(0,0,r,r*.55,0,0,TAU);c.fill();
  c.globalAlpha=.8;c.lineWidth=1.6;c.strokeStyle=core;c.beginPath();c.ellipse(0,0,r,r*.55,0,0,TAU);c.stroke();
  if(!low())for(let i=0;i<2;i++){const q=frac(t()*.7+i*.5);c.globalAlpha=.6*(1-q);c.beginPath();c.ellipse(0,0,r*q,r*.55*q,0,0,TAU);c.stroke()}
  if(!low()){const g=frac(st()*.9),x=(g*2-1)*r*.92,hh=r*.55*Math.sqrt(max(0,1-x*x/(r*r)));c.globalAlpha=.9*(1-g);c.strokeStyle='#ffffff';c.lineWidth=1;c.beginPath();c.moveTo(x,-hh*.8);c.lineTo(x,hh*.8);c.stroke()}   // 镜面扫过一道 1 像素高光
  return;
 }
 if(mode==='orb'){
  c.globalAlpha=.5;c.fillStyle='#150613';c.beginPath();c.arc(0,0,r*(.5+.2*sin(t()*9)),0,TAU);c.fill();
  c.lineWidth=2;c.strokeStyle=tone;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
  if(!low()){const q=frac(t()*1.4);for(let i=0;i<10;i++){const a=i*TAU/10+t(),d=r*(1-q);K.box(cos(a)*d,sin(a)*d,3,3,i%2?core:tone)}}
  return;
 }
 if(mode==='steam'){c.globalAlpha=.35*f;c.fillStyle=tone;c.beginPath();c.arc(0,-10*u,r*.8,0,TAU);c.fill();return}
 K.sigil(o,r,u,tone);
}

// ---------- 事件分发：地面层（环/圆）与轨迹层（线/扇）分开画 ----------
const tails=new Map();let lastWorld=null,lastClock=-1;
function beginFrame(s){
 if(lastWorld!==s.world||t()<lastClock){
  tails.clear();beamMap.clear();stoneSeen.clear();shards.length=0;FLORA.world=null
 }
 lastWorld=s.world;lastClock=t()
}
// Ribbon of fire. Only the live cast owns the two range edges.
function firePath(len,w,u,seed){
 const c=C(),h=w/2,p=1-u,a=min(1,p*3);
 c.globalAlpha=.27*a;c.fillStyle='#8e262c';c.fillRect(0,-h,len,w);
 for(let side of [-1,1]){
  c.globalAlpha=.9*a;c.fillStyle='#812039';c.fillRect(0,side*h-2,len,4);
  c.fillStyle='#ffbf4b';c.fillRect(0,side*h-1,len,2);
  for(let j=0;j<(low()?1:3);j++){
   const y=x=>side*(h*(.57-j*.17)+(15+j*5)*sin(x*.019-u*7+j*.72));
   for(let layer=0;layer<3;layer++){
    c.lineWidth=[22,12,3][layer]*(1-j*.21);c.strokeStyle=['#ac2336','#ff7220','#fff59c'][layer];
    c.globalAlpha=(layer===0?.53:.9)*a;c.beginPath();
    for(let x=0;x<=len;x+=6)x?c.lineTo(x,y(x)):c.moveTo(x,y(x));c.stroke()
   }
   if(!low())for(let i=0;i<10;i++){const x=len*frac(hash(i,seed+j)+u*.42);c.fillStyle=i%3?'#ffb936':'#fff9c7';c.fillRect(x,y(x)-side*10,4+hash(j,i)*11,3)}
  }
 }
 if(!low())for(let i=0;i<14;i++)wisp(len*hash(i,seed+3),w*(hash(i,seed+7)-.5),floor(t()*14)+i,...PAL.fire)
}
function starward(r,u){
 const c=C(),fade=min(1,(1-u)*6);
 c.globalAlpha=.11*fade;c.fillStyle='#46d6ee';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
 c.strokeStyle='#c5fff5';c.lineWidth=2;c.globalAlpha=.87*fade;c.stroke();
 for(let j=0;j<(low()?1:2);j++){
  c.save();c.rotate(u*(j?-1:1)*1.7+.2);c.beginPath();const rr=r*(1-j*.15);
  for(let i=0;i<=8;i++){const a=i*TAU*3/8;xline(i,cos(a)*rr,sin(a)*rr)}
  function xline(i,x,y){if(i)c.lineTo(x,y);else c.moveTo(x,y)}
  c.lineWidth=j?1:1.8;c.strokeStyle=j?'#ffdf88':'#78fff9';c.globalAlpha=fade*(j?.44:.68);c.stroke();
  for(let i=0;i<8;i++){const a=i*TAU/8,x=cos(a)*rr,y=sin(a)*rr;c.globalAlpha=fade;starPt(x,y,4+(i+floor(u*12))%3,j?'#ffe598':'#bdffff')}
  c.restore()
 }
}
function embers(s){
 const now=t(),c=C();
 if(low()){tails.clear();return}
 for(const o of s.fx){
  if(window.AllFX&&AllFX.skipEmberTail&&AllFX.skipEmberTail(o,s))continue;
  if(o.danger||o.start>now||o.hit>=o.end||tails.has(o.actionId))continue;
  const k=o.kind,d=o.shape==='line'?(k==='fire'&&o.width>=190?.45:k==='pegasus'&&o.width>=95?.37:0):
     o.shape==='ring'?(k==='bloom'&&o.radius>=450?.45:k==='concert'&&o.radius>=400?.36:k==='curseBurst'&&o.radius===198?.32:0):0;
  if(d)tails.set(o.actionId,{...o,d})
 }
 for(const [id,o] of tails){
  if(window.AllFX&&AllFX.skipEmberTail&&AllFX.skipEmberTail(o,s)){tails.delete(id);continue}
  const u=(now-o.end)/o.d;
  if(u>=1){tails.delete(id);continue}
  if(u<-.35)continue;
  const k=o.kind,v=max(0,u),r=o.radius,fade=min(1,1+u/.35)*(1-v)**.8,pal=PAL[k];
  c.save();c.translate(o.x,o.y);c.shadowColor='transparent';
  if(o.shape==='line'){
   const len=hypot(o.x2-o.x,o.y2-o.y),fire=k==='fire';
   c.rotate(atan2(o.y2-o.y,o.x2-o.x));
   for(let i=0;i<48;i++){
    const x=len*hash(i,id),y=o.width*(hash(i,id+91)-.5)*.88,step=hash(i,id+3);
    c.globalAlpha=fade*(.5+.5*step);
    c.save();c.translate(x,y);c.rotate(-atan2(o.y2-o.y,o.x2-o.x));
    if(fire){
     const h=round((10+step*27)*(1-v)),dy=-round(v*step*30);
     c.fillStyle=v<.52?'#ff7322':'#bd3837';c.fillRect(0,dy-h,4,h);
     c.fillStyle=v<.48?'#fff493':'#ffb338';c.fillRect(1,dy-h-4,2,5);c.fillRect(-4,dy-h-8,2,2)
    }else{
     c.translate(sin(i+v*4)*7,v*(15+step*17));c.rotate(i+v*2);
     if(i%4===0)starPt(0,0,4,pal[1]);else{c.fillStyle='#bdb4ff';c.fillRect(-4,0,9,3);c.fillStyle='#eeffff';c.fillRect(-5,-1,8,2);c.fillRect(-1,-3,6,2)}
    }
    c.restore()
   }
  }else for(let i=0;i<32;i++){
   const a=TAU*(i+hash(i,id)*.55)/32,rad=r*(.32+.64*hash(i,id+2)),x=cos(a)*rad,y=sin(a)*rad;
   c.globalAlpha=fade*(.65+.35*hash(i,id));
   if(k==='bloom'){
    if(i%4===0)lily(x,y-v*9,12,1-v,'#ffeff3','#ff9ac6');
    else{c.save();c.translate(x+sin(v*5+i)*9,y+v*22);c.rotate(i+v*3);c.fillStyle='#f594b5';c.fillRect(-4,-2,8,5);c.fillStyle='#fff7ed';c.fillRect(-2,-3,6,3);c.restore()}
   }else if(k==='concert'){
    if(i%3===0)note(x,y-v*24,pal,i);else{c.fillStyle=i%2?'#ff8ee0':'#8df5ff';c.fillRect(x,y-22*v,3,3+13*(1-v)*hash(i,id))}
   }else{
    c.save();c.translate(x,y-25*v);c.rotate(a+v*2);c.fillStyle='#36102d';c.fillRect(-2,-5,5,10);c.fillStyle=i%2?pal[1]:pal[2];c.fillRect(1,-5,2,7);c.restore()
   }
  }
  c.restore()
 }
}
// Seven streams converge above the boss, below danger geometry and the leader's foot marker.
function confluence(s){
 const b=s.enemies.find(e=>e.type==='rulerAlter'&&e.hp>0&&!e.retired&&e.absorbAt!=null);
 if(!b)return;
 const age=t()-b.absorbAt;if(age<0||age>2.3)return;
 const c=C(),v=min(1,age/1.8),fade=min(1,(2.3-age)*2),y=b.y-129;
 c.save();c.translate(b.x,y);
 for(let i=0;i<7;i++){
  const angle=i*TAU/7+.3,dist=250+65*sin(i*5);
  const p=s.world.leylines?.[i]||(s.cameraFocus?{x:b.x+cos(angle)*dist,y:b.y+sin(angle)*dist}:null);if(!p)continue;
  const dx=p.x-b.x,dy=p.y-y,h=hypot(dx,dy)||1;
  const pos=f=>[dx*f+dy/h*sin(f*PI)*27,dy*f-(dx/h*27+30)*sin(f*PI)];
  if(!b.empowered){
   const f=1-frac(v*2.2+i*.39),[x,z]=pos(f);
   c.beginPath();c.moveTo(x,z);for(let j=1;j<=7;j++)c.lineTo(...pos(min(1,f+j*.019)));
   c.globalAlpha=.85;c.lineWidth=5;c.strokeStyle='#400d33';c.stroke();c.lineWidth=2;c.strokeStyle='#ff9358';c.stroke();starPt(x,z,5,'#ffe7a2')
  }
  const a=i*TAU/7-PI/2+v*.4,d=19+19*(1-v)+(b.empowered?(age-1.8)*64:0);
  c.save();c.translate(cos(a)*d,sin(a)*d);c.rotate(a+PI/4);
  c.globalAlpha=fade;c.fillStyle='#32122b';c.fillRect(-6,-6,12,12);c.fillStyle=v*7>=i+1?'#ffe595':'#be264b';c.fillRect(-4,-4,8,8);c.fillStyle='#fff4dd';c.fillRect(-2,-2,3,3);c.restore()
 }
 c.globalAlpha=fade;star4(0,0,b.empowered?16:6+v*6,'#ffb861');c.restore()
}

// Read-only visual reduction. A break always resolves in the combat clock.
// A cluster shares one rim. Each statue still has its own debris, position and age.
const crystalTiles=new Map(), fronts=new WeakMap();
let batched=false,frontList=[],denseStone=false,hitCount=0;
function crystalTile(type,phase,variety){
 const code=type*2048+phase*8+variety;
 let tile=crystalTiles.get(code);if(tile)return tile;
 tile=K.surface(96,134);const g=tile.getContext('2d');
 g.translate(48,99);g.imageSmoothingEnabled=false;
 const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(round(x),round(y),w,h)};
 const seed=variety*11+13;
 function star(x,y,r,col){rect(x-1,y-r,3,2*r+1,col);rect(x-r,y-1,2*r+1,3,col);rect(x-2,y-2,5,5,'#fffef7')}
 if(type===0){
  g.lineJoin='bevel';g.beginPath();
  for(let j=0;j<[2,4,5][phase];j++){
   let x=round(hash(j,seed)*15)-8,y=round(-16-hash(j,seed+2)*34),k=j%2?-1:1;
   g.moveTo(x,y);g.lineTo(x+3*k,y-5);g.lineTo(x-2*k,y-8);g.lineTo(x+7*k,y-18)
  }
  g.strokeStyle='#30233f';g.lineWidth=3;g.stroke();g.translate(1,-1);g.lineWidth=1.25;g.strokeStyle='#e5dbfa';g.stroke();
  if(phase<2)star(-2,-60,phase===0?8:4,'#bf8cff')
 }else if(type===3){
  const r=23-phase*2;
  g.beginPath();g.ellipse(0,-10,r,r*.44,0,0,TAU);
  g.strokeStyle='#55276e';g.lineWidth=4;g.stroke();g.lineWidth=2;g.strokeStyle='#ecbaff';g.stroke();
  if(phase<3)star(0,-18,7-phase*2,'#f7ddff')
 }else{
  const u=phase/15,big=type===1,fade=min(1,(1-u)*4);
  if(big&&phase<3){
   const r=phase*6+8;
   g.beginPath();
   for(let k=0;k<6;k++){
    const a=k*TAU/6+seed,l=r*(.94+hash(k,seed)),x=cos(a)*l,y=sin(a)*l;
    g.moveTo(0,-37);g.lineTo(.57*x,-37+.45*y);g.lineTo(.5*x+3,-37+.55*y);g.lineTo(x,-37+y)
   }
   g.strokeStyle='#412655';g.lineWidth=3;g.stroke();g.strokeStyle='#f5daff';g.lineWidth=1.3;g.stroke();
   star(0,-37,12-3*phase,'#d995ff')
  }
  g.globalAlpha=fade;
  for(let i=0;i<(big?9:5);i++){
   const a=(hash(i,seed+1)-.5)*2,dy=hash(i,seed+2),size=i<3&&big?4+floor(hash(i,seed+4)*4):2;
   const x=a*(6+(big?32:19)*u),y=-(14+dy*45)*(1-u*u)-(big?20:4)*4*u*(1-u)+u*u*12;
   rect(x-1,y-1,size+2,size+2,'#342344');
   rect(x,y,size,size,u<.32?'#d1bce8':u<.68?'#a299b9':'#716987');
   if(i<4){rect(x,y,2,2,u<.42?'white':'#ddcdec');rect(x+1,y+size-1,size-1,1,'#645185')}
  }
 }
 crystalTiles.set(code,tile);return tile
}
function crystalStamp(type,phase,seed,x,y,h=80){
 const c=C(),tile=crystalTile(type,phase,seed&3);
 if(h===80)c.drawImage(tile,round(x)-48,round(y)-99);
 else{const scale=h/80;c.drawImage(tile,round(x-48*scale),round(y-99*scale),round(96*scale),round(134*scale))}
}
function makeFront(all){
 // Only the exposed edges of occupied cells launch a broad wave.
 const cells=new Map(),edges=[],unit=58;
 for(const z of all){
  const x=floor(z.x/unit),y=floor(z.y/unit),id=x*1000000+y;
  let b=cells.get(id);if(!b)cells.set(id,b={x:0,y:0,n:0,id});
  b.x+=z.x;b.y+=z.y;b.n++
 }
 for(const b of cells.values()){
  b.x/=b.n;b.y/=b.n;
  for(let j=0;j<8;j++){
   const a=j*PI/4,dx=round(cos(a)),dy=round(sin(a));
   if(cells.has(b.id+dx*1000000+dy))continue;
   if(dx&&dy&&(cells.has(b.id+dx*1000000)||cells.has(b.id+dy)))continue;
   edges.push([b.x,b.y,cos(a),sin(a),hash(j,b.id)])
  }
 }
 return {edges,cells,start:all[0].start,end:all[0].end,n:all.length}
}
function paintFront(front,now){
 const u=clamp((now-front.start)/(front.end-front.start),0,1),c=C();
 if(u>=1)return;
 const r=21+65*(1-(1-u)**2),fade=min(1,(1-u)*3);
 c.save();c.globalAlpha=.86*fade;c.beginPath();
 for(const [x,y,dx,dy,h] of front.edges){
  const q=r*(.91+.10*h),l=11+.28*q,px=round(x+dx*q),py=round(y+dy*q);
  c.moveTo(px+dy*l-5*dx,py-dx*l-5*dy);c.lineTo(px,py);
  c.lineTo(px-dy*l*.44-dx*3,py+dx*l*.44-dy*3);c.lineTo(px-dy*l-dx*4,py+dx*l-dy*4)
 }
 c.lineJoin='bevel';c.lineWidth=8-3*u;c.strokeStyle='#421e62';c.stroke();
 c.strokeStyle='#b776fb';c.lineWidth=5-3*u;c.stroke();
 c.strokeStyle='#f9dcff';c.lineWidth=2;c.stroke();
 if(!low()){
  for(const [x,y,dx,dy,h] of front.edges){
   const d=r+7+14*h;
   K.box(x+dx*d,y+dy*d,3,3,h>.58?'#fffbd9':'#d79dff')
  }
  if(u<.42){
   c.globalAlpha=(.42-u)*.68;
   let j=0;for(const b of front.cells.values())if(j++%3===0)K.aura(b.x,b.y-22,64,'#a459df',.6,.74)
  }
 }
 c.restore()
}
function collectCrystals(s){
 const now=t(),waves=new Map();
 frontList.length=0;hitCount=0;
 let n=0;for(const e of s.enemies)if(e.stoneUntil>now)n++;
 denseStone=n>8;
 let hot=0;
 for(const z of s.fx)if((z.kind==='gaze'||z.kind==='crack')&&z.start<=now&&now<z.end){
  hot++;
  if(z.kind!=='gaze'||z.shape!=='ring'||z.radius!==86)continue;
  let all=waves.get(z.start);if(!all)waves.set(z.start,all=[]);all.push(z)
 }
 batched=hot>8;
 for(const all of waves.values())if(all.length>5){
  let front=fronts.get(all[0]);if(!front||front.n!==all.length)fronts.set(all[0],front=makeFront(all));
  frontList.push(front)
 }
}
function batchedRing(z){
 return z.kind==='gaze'&&z.shape==='ring'&&z.radius===86&&frontList.some(q=>q.start===z.start)
}

function pass(s,strike){
 if(!strike){beginFrame(s);collectCrystals(s);for(const front of frontList)paintFront(front,t())}
 const c=C();
 for(const o of s.fx){
  const k=o.kind;if(o.danger||k==='chain'||k==='residue')continue;
  if(batchedRing(o))continue;
  if(batched&&o.shape==='circle'&&(k==='gaze'||k==='crack'&&o.radius===31)){
   if(!strike&&k==='gaze'&&o.start<=t()&&o.end>t())crystalStamp(3,min(5,floor(6*(t()-o.start)/(o.end-o.start))),0,o.x,o.y);
   continue
  }
  const {x,y}=o;if(t()<o.start||o.end<=t()||!Number.isFinite(x+y))continue;
  if(window.AllFX&&AllFX.claim(c,o,t(),low(),s,!!strike))continue;
  if((k==='light'||k==='black')&&(o.width||0)>=180&&Number.isFinite(o.x2+o.y2))continue;   // 宝具光束：交给 beams()
  const dx=(o.x2??x)-x,dy=(o.y2??y)-y,L=hypot(dx,dy),shape=o.shape||(L?'line':'circle');
  if(strike!==(shape==='line'||shape==='beam'||shape==='band'||shape==='fan'||shape==='cone'))continue;
  const den=max(.001,o.end-o.start),u=clamp((t()-o.start)/den,0,1),pal=PAL[k]||['#5b7fa8','#b2dfff','#ffffff'],mode=MODES[k]||{};
  const r=max(2,o.radius||20),w=max(2,o.width||8),ang=L?atan2(dy,dx):(o.angle||0),spell=o.end-o.start>.8;
  c.save();c.translate(x,y);
  if(strike&&!low()){
   // 底辉：轨迹下面垫一层同色宽光，亮芯更跳，寿命与轨迹一致。深色一层用普通混合，亮场景里也看得见；浅色一层用加色。
   const reach=(L||o.length||r)*min(1,u/.2)*(1-max(0,u-.45)/.55*.5),a0=(o.angle??ang)-(o.arc||PI/2)/2,a1=(o.angle??ang)+(o.arc||PI/2)/2,isLine=shape==='line'||shape==='beam'||shape==='band';
   c.save();if(isLine)c.rotate(ang);c.globalAlpha=.2*(1-u);c.strokeStyle=pal[0];c.lineCap='round';c.lineWidth=isLine?max(12,w*.56):max(12,r*.18);c.beginPath();
   if(isLine){c.moveTo(0,0);c.lineTo(reach,0)}else c.arc(0,0,r*.9,a0,a1);
   c.stroke();c.restore();
   c.save();if(isLine)c.rotate(ang);c.globalCompositeOperation='lighter';c.globalAlpha=.14*(1-u);c.strokeStyle=pal[1];c.lineCap='round';c.lineWidth=isLine?max(10,w*.5):max(10,r*.16);c.beginPath();
   if(isLine){c.moveTo(0,0);c.lineTo(reach,0)}else c.arc(0,0,r*.9,a0,a1);
   c.stroke();c.restore();
  }
  if(shape==='ring'&&(k==='bloom'&&r>=450||k==='concert'&&r>=400||k==='curseBurst'&&r===198)){
   const beat=k==='concert',rose=k==='bloom',charge=o.hit===o.end;
   const N=low()?8:beat?40:rose?18:12;
   for(let i=0;i<N;i++){
    const a=i*TAU/N+o.actionId*.12,dist=charge?r*(1-.65*u):r*(.22+.75*(1-(1-u)**3))*(.72+.24*hash(i,o.actionId));
    c.save();c.translate(dist*cos(a),dist*sin(a));c.globalAlpha=.95*(1-u**3);
    if(rose){
     lily(0,0,12+6*hash(i,o.actionId),min(1,u*4),'#ffece1','#ff7aaa');starPt(0,0,5,'#fff8ab')
    }else if(beat){
     if(i%4===0)note(0,0,pal,i);else{c.rotate(a);c.fillStyle=i%2?'#6af8ff':'#ff86d6';c.fillRect(-8,0,8+23*hash(i,o.actionId),4);c.fillStyle='#fffcdb';c.fillRect(-8,0,8,3)}
    }else{
     c.rotate(a);c.fillStyle='#360e34';c.beginPath();c.moveTo(-28,0);c.lineTo(0,-7);c.lineTo(14,0);c.lineTo(0,7);c.fill();c.fillStyle='#ff6944';c.fillRect(-15,-2,22,4);c.fillStyle='#fff4b8';c.fillRect(0,-2,5,4)
    }
    c.restore()
   }
   if(charge){c.restore();continue}
  }
  if(k==='ward'&&spell&&r===112){const m=s.party[0];c.translate(m.x-x,m.y-y);starward(r,u);c.restore();continue}
  if(k==='ward'&&spell){const m=s.party[0];c.translate(m.x-x,m.y-y);ring(o,r,u,pal,'hex',spell);c.restore();continue}
  if(shape==='line'||shape==='beam'||shape==='band'){c.rotate(ang);lance(o,L||o.length||r,w,u,pal,mode.line||'blade')}
  else if(shape==='fan'||shape==='cone')slash(o,r,o.angle??ang,o.arc||PI/2,u,pal,mode.fan||'blade');
  else if(shape==='ring')ring(o,r,u,pal,mode.ring||'burst',spell);
  else glyph(o,r,u,pal,mode.glyph||'',spell);
  c.restore();
 }
 if(strike){beamScan(s);beams();embers(s)}
 c.shadowColor='rgba(0,0,0,0)';c.shadowOffsetX=0;c.shadowOffsetY=0;
}

// ---------- 美杜莎：链条 ----------
// ---------- 美杜莎：链条 ----------
// 链节传力：力从手沿链节一节一节传到钩尖。伸出时跟着链头走；到位那一档垂度收掉并闪一帧 1 像素白线；之后每 0.22 秒再传一次。
// 钩尖接触：四角星按档放大 → 放射线 → 碎块（美杜莎宝具的命中段）。
function chains(s){
 const c=C(),now=t(),pal=PAL.chain;
 for(const o of s.fx){
  if(o.kind!=='chain'||now<o.start||o.end<=now||!Number.isFinite(o.x2+o.y2))continue;
  const [x,y]=K.hand(s,o),e=s.enemies.find(z=>z.uid===o.target),xx=e?.x??o.x2,yy=(e?.y??o.y2)-(e?.height||0)-26;if(!Number.isFinite(xx+yy))continue;
  const den=max(.001,o.end-o.start),u=clamp((now-o.start)/den,0,1),thin=o.width<=4;
  const q=thin?1:clamp((o.hit-o.start)/den,0,1),release=max(q,.4),k=thin?1:u<q?u/q:u<=release?1:(1-u)/(1-release);
  const dx=(xx-x)*k,dy=(yy-y)*k,len=hypot(dx,dy);if(len<6)continue;
  const a=atan2(dy,dx),n=max(2,ceil(len/9)),ext=!thin&&u<q,hold=!thin&&u>=q?clamp((now-o.hit)/max(.001,o.end-o.hit),0,1):0;
  const sag=thin?10+4*sin(now*5+o.actionId):ext?10*(1-k*.5):(hold<.2?0:(hold-.2)/.8*16),fade=thin?1:u>release?(1-u)/(1-release):1;
  const run=ext?k:clamp((u-q)/max(.001,.4-q),0,1);   // 传力的位置（0→1 沿链）：伸出时跟着链头，到位后从手一节一节亮到钩尖
  c.save();c.translate(x,y);
  if(!thin){
   c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.28*fade;c.lineWidth=11;c.strokeStyle=pal[1];c.lineCap='round';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(dx*.5,dy*.5+sag*1.3,dx,dy);c.stroke();c.restore();
   c.globalAlpha=.42*fade;c.lineWidth=6;c.strokeStyle='#24123c';c.lineCap='round';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(dx*.5,dy*.5+sag*1.3,dx,dy);c.stroke();c.globalAlpha=.5*fade;c.lineWidth=2;c.strokeStyle=pal[1];c.stroke();c.lineCap='butt';
  }else{c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.2;c.lineWidth=7;c.strokeStyle=pal[1];c.lineCap='round';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(dx*.5,dy*.5+sag*2,dx,dy);c.stroke();c.restore()}
  for(let j=0;j<n;j++){
   const f=(j+.5)/n,px=dx*f,py=dy*f+sag*sin(f*PI),wave=sin(f*9-now*26)*1.6*(thin?1:ext?1:.35);
   const lit=!thin&&abs(f-run)<.11,done=!thin&&f<run;   // 传到的链节发亮并涨大一档，传过的保持带电
   c.save();c.translate(px,py+wave);c.rotate(a+(j%2?.5:-.5)*.6);if(lit)c.scale(1.3,1.3);
   c.globalAlpha=fade;c.lineWidth=lit?5:4.2;c.strokeStyle='#2b2140';c.beginPath();c.ellipse(0,0,5.4,j%2?1.9:3.1,0,0,TAU);c.stroke();
   c.lineWidth=lit?2.6:2.1;c.strokeStyle=lit?pal[2]:done?(j%2?pal[1]:'#d9c2f2'):(j%2?'#8f88a8':'#b9b3cc');c.stroke();
   if(lit){c.fillStyle='#ffffff';c.fillRect(-1,-1,2,2)}
   c.restore();
  }
  if(!thin&&!low())for(let i=0;i<4;i++){const f=run-i*.05;if(f<0||f>1)continue;const py=dy*f+sag*sin(f*PI);K.box(dx*f-2,py-2,i?3:4,i?3:4,i?pal[1]:'#fff7ff');if(!i)K.aura(dx*f,py,11,pal[1],.5)}
  if(!thin&&!ext&&hold<.06){c.globalAlpha=.9;c.strokeStyle='#ffffff';c.lineWidth=1;c.beginPath();c.moveTo(0,0);c.lineTo(dx,dy);c.stroke();c.globalAlpha=1}
  c.save();c.translate(dx,dy);c.rotate(a);c.globalAlpha=fade;c.fillStyle=pal[2];c.beginPath();c.moveTo(10,0);c.lineTo(-5,-6);c.lineTo(-1,0);c.lineTo(-5,6);c.closePath();c.fill();c.strokeStyle=pal[0];c.lineWidth=1.2;c.stroke();c.restore();
  if(!thin)burst(dx,dy,hold,pal,o.actionId,1);
  if(!thin)K.aura(0,0,22,pal[1],.35*fade);
  c.restore();
 }
}

// ---------- 受击：接触点的命中痕迹 ----------
// ---------- 受击：接触点的命中痕迹 ----------
function hits(s,visible){
 const now=t(),c=C();
 for(const e of s.enemies){
  if(!(e.hitAt>0)||now-e.hitAt>.26||!visible(e))continue;
  const src=s.party.find(m=>m.uid===e.lastMeta?.by);if(!src)continue;
  const pal=K.sparks[src.defId];if(!pal)continue;
  const age=now-e.hitAt,u=age/.26,f=1-u,kind=e.lastMeta.kind,ang=atan2(e.y-src.y,e.x-src.x);
  c.save();c.translate(e.x,e.y-(e.height||0)-28);
  if(low()||++hitCount>10){K.gem(0,0,5,8,pal[1]);c.restore();continue}
  burst(0,0,age/.2,pal,e.uid,1);
  if(age<.12){ // 碎屑：沿来向反方向崩出的三道短线
   for(let i=0;i<3;i++){const b=ang+PI+(hash(i,e.uid+11)-.5)*1.5,d0=9+6*u,d1=d0+5+12*(1-u)*hash(i,e.uid+17);c.globalAlpha=f;c.strokeStyle=i?pal[1]:pal[2];c.lineWidth=2;c.beginPath();c.moveTo(cos(b)*d0,sin(b)*d0);c.lineTo(cos(b)*d1,sin(b)*d1);c.stroke()}
   c.globalAlpha=1}
  if(kind==='chain'||kind==='gaze'){c.globalAlpha=f;c.lineWidth=2;c.strokeStyle=pal[1];c.beginPath();c.ellipse(0,0,13+9*u,9+6*u,0,0,TAU);c.stroke()}
  else if(kind==='light'||kind==='black'||kind==='curse'||kind==='wind'){c.rotate(ang+.9);c.globalAlpha=f;c.lineWidth=kind==='black'?4:3;c.strokeStyle=kind==='black'?'#150613':pal[2];c.beginPath();c.moveTo(-17,0);c.lineTo(17,0);c.stroke();c.lineWidth=1.4;c.strokeStyle=pal[1];c.beginPath();c.moveTo(-22,0);c.lineTo(22,0);c.stroke()}
  else if(kind==='flame'||kind==='fire'||kind==='burn')wisp(0,4,floor(now*12)+e.uid,pal[0],pal[1],pal[2]);
  else if(kind==='note'||kind==='concert')note(0,-6-u*10,pal,e.uid);
  else if(kind==='horse'||kind==='pegasus'||kind==='bloom'){c.globalAlpha=f;c.lineWidth=2;c.strokeStyle=pal[2];c.beginPath();c.ellipse(0,12,10+14*u,4+5*u,0,0,TAU);c.stroke()}
  else if(kind==='star'||kind==='rune')star6(0,0,8+6*u,pal[2]);
  else if(kind==='sweep'){c.rotate(ang);c.globalAlpha=f;c.lineWidth=3;c.strokeStyle=pal[2];c.beginPath();c.arc(0,0,16,-.9,.9);c.stroke()}
  else K.gem(0,0,4+4*f,7+4*f,pal[2],true);
  for(let i=0;i<4;i++){const a=ang+(hash(i,e.uid)-.5)*1.6,d=(10+16*hash(i,e.uid+3))*u;K.box(cos(a)*d,sin(a)*d,2,2,i%2?pal[2]:pal[1])}
  c.restore();
 }
}

// ---------- 美杜莎：石化 → 碎裂 / 蜕壳（只读表现；碎块随战斗钟推进，不触发结算） ----------
const stoneSeen=new Map(),shards=[];
function stone(s,visible){
 const c=C(),now=t(),here=new Set(s.enemies);
 for(const e of s.enemies){
  const on=e.stoneUntil>now,h=e.boss?150:e.elite?120:80;
  let rec=stoneSeen.get(e);
  if(!rec){if(!on)continue;rec={on:false,at:0,dead:false,x:0,y:0,h:80,w:20,seed:0};stoneSeen.set(e,rec)}
  if(on){rec.x=e.x;rec.y=e.y-(e.height||0);rec.h=h;rec.w=e.boss?46:e.elite?32:20;rec.seed=e.uid|0}
  if(on&&!rec.on){rec.on=true;rec.at=now;rec.dead=false}
  if(!on&&rec.on){rec.on=false;rec.at=now;if(visible(e))shards.push({kind:'shed',x:e.x,y:e.y-(e.height||0),h,w:e.boss?46:e.elite?32:20,at:now,seed:e.uid|0})}
  if(on&&e.hp<=0&&!rec.dead){rec.dead=true;if(visible(e))shards.push({kind:'break',x:e.x,y:e.y-(e.height||0),h,w:e.boss?46:e.elite?32:20,at:now,seed:e.uid|0})}
  if(!on||!visible(e)||low())continue;
  if(denseStone){
   const age=now-rec.at;
   crystalStamp(0,age<.1?0:age<.3?1:2,rec.seed,rec.x,rec.y,rec.h);
   continue
  }
  // 石化中：裂纹按档蔓延（0.1 秒 2 道、0.3 秒 4 道、之后 6 道），起始两帧头顶一点魔眼青光
  const age=now-rec.at,n=age<.1?2:age<.3?4:6;
  c.save();c.translate(round(e.x),round(e.y-(e.height||0)));
  for(let i=0;i<n;i++){const a=-PI/2+(hash(i,e.uid+3)-.5)*2.4,y0=-h*(.25+.6*hash(i,e.uid+5)),l=h*(.16+.14*hash(i,e.uid+7));
   c.globalAlpha=.85;c.strokeStyle='#1d1728';c.lineWidth=2;c.beginPath();c.moveTo(0,y0);c.lineTo(cos(a)*l*.6,y0+sin(a)*l*.6);c.lineTo(cos(a+.5)*l,y0+sin(a+.5)*l);c.stroke();
   c.strokeStyle='#e2d8ff';c.lineWidth=1;c.beginPath();c.moveTo(1,y0-1);c.lineTo(cos(a)*l*.6+1,y0+sin(a)*l*.6-1);c.stroke()}
  if(age<.18){K.box(-2,round(-h*.92)-2,4,4,'#ffffff');star4(0,-h*.92,age<.09?10:6,'#c98bff')}
  c.restore();
 }
 // 石化中被击碎（当帧已从战场移除）：在最后位置碎裂；只读表现，不写回战斗状态
 for(const [e,rec] of stoneSeen)if(!here.has(e)){if(rec.on&&visible({x:rec.x,y:rec.y}))shards.push({kind:'break',x:rec.x,y:rec.y,h:rec.h,w:rec.w,at:now,seed:rec.seed});stoneSeen.delete(e)}
 c.globalAlpha=1;
 for(let i=shards.length-1;i>=0;i--){
  const z=shards[i],brk=z.kind!=='shed',v=(now-z.at)/(brk?.62:.4);if(v>=1){shards.splice(i,1);continue}
  if(shards.length>5||batched){crystalStamp(brk?1:2,min(15,floor(v*16)),z.seed,z.x,z.y,z.h);continue}
  const k=q4(v),col=k<.34?'#d6d0e2':k<.67?'#8f88a8':'#4a4458';
  c.save();c.translate(z.x,z.y);
  if(brk){
   if(v<.1){ // 裂开的一两帧：白芯 + 八道锯齿裂纹（1 像素暗线，亮边只留第一段）
    star4(0,-z.h*.5,8+v*60,'#f6e6ff');
    for(let j=0;j<8;j++){const a=j*TAU/8+z.seed,l=z.h*(.3+.2*hash(j,z.seed)),a2=a+(hash(j,z.seed+3)-.5)*.9,px=cos(a)*l*.55,py=-z.h*.5+sin(a)*l*.45;
     c.strokeStyle='#1d1728';c.lineWidth=1;c.beginPath();c.moveTo(0,-z.h*.5);c.lineTo(px,py);c.lineTo(px+cos(a2)*l*.45,py+sin(a2)*l*.36);c.stroke();
     c.strokeStyle='#e2d8ff';c.beginPath();c.moveTo(1,-z.h*.5-1);c.lineTo(px+1,py-1);c.stroke()}
   }
   // 碎块：4 块大的（带 1 像素暗底）加碎屑，按档变暗（浅灰 → 灰紫 → 暗紫），落地后消失
   const n=low()?4:8;
   for(let j=0;j<n+4;j++){
    const big=j<4,a=-PI*.9+hash(j,z.seed+1)*PI*1.8,d=(z.w*.5+26*hash(j,z.seed+2))*(.22+.78*k)*(big?1.15:1),yy=-z.h*(.2+.7*hash(j,z.seed+3))+sin(a)*d*.5+k*k*46,xx=cos(a)*d,sz=big?5+floor(hash(j,z.seed+4)*4):2+floor(hash(j,z.seed+4)*2);
    c.globalAlpha=v<.75?1:1-(v-.75)/.25;c.fillStyle=col;c.fillRect(round(xx-sz/2),round(yy-sz/2),sz,sz);
    if(big){c.fillStyle='#2b2140';c.fillRect(round(xx-sz/2),round(yy+sz/2)-1,sz,1);if(k<.34){c.fillStyle='#ffffff';c.fillRect(round(xx-sz/2),round(yy-sz/2),2,1)}}
   }
   c.globalAlpha=(1-k)*.7;c.lineWidth=2;c.strokeStyle=col;c.beginPath();c.ellipse(0,0,z.w*.6+k*30,6+k*9,0,0,TAU);c.stroke();
  }else{
   // 蜕壳：石化结束、敌人还活着 —— 石壳裂开，灰屑向外剥落，颜色回来；没有白芯
   if(v<.12){c.fillStyle='#ffffff';c.fillRect(-1,round(-z.h*.5)-1,2,2);
    for(let j=0;j<4;j++){const a=j*TAU/4+z.seed+.4,l=z.h*.22,px=cos(a)*l*.6,py=-z.h*.5+sin(a)*l*.5;c.strokeStyle='#1d1728';c.lineWidth=1;c.beginPath();c.moveTo(0,-z.h*.5);c.lineTo(px,py);c.lineTo(px+cos(a+.7)*l*.5,py+sin(a+.7)*l*.4);c.stroke()}}
   const n=low()?4:8;
   for(let j=0;j<n;j++){
    const sg=hash(j,z.seed+6)<.5?-1:1,xx=(hash(j,z.seed+1)-.5)*z.w*.8+sg*(6+10*hash(j,z.seed+2))*k,yy=-z.h*(.2+.7*hash(j,z.seed+3))+k*k*(18+14*hash(j,z.seed+7)),sz=2+floor(hash(j,z.seed+4)*2);
    c.globalAlpha=v<.7?1:1-(v-.7)/.3;c.fillStyle=col;c.fillRect(round(xx-sz/2),round(yy-sz/2),sz,sz);
    if(k<.34){c.fillStyle='#ffffff';c.fillRect(round(xx-sz/2),round(yy-sz/2),1,1)}
   }
  }
  c.restore();
 }
 c.globalAlpha=1;
}

// ---------- 黑贞：咒印（贴目标）+ 走位圈 ----------
// 咒印：外环先粗后细按档"扣"入目标，之后碎成四段弧线旋转；印心一层一枚钉，新加的一枚闪两帧白；走出圈外的进度条保持原样。
const pinSeen=new WeakMap();
function pins(s){
 const c=C(),p=s.party[0],now=t();
 for(const m of s.party)if(m.defId==='jalter')for(const z of m.jmarks||[]){
  const e=s.enemies.find(q=>q.uid===z.uid),x=round(e?.x??z.x),y=round((e?.y??z.y)-(e?.height||0)-(e?.boss?82:51));
  const f=min(1,hypot(p.x-z.origin.x,p.y-z.origin.y)/z.threshold),left=clamp((z.end-now)/2.4,0,1);
  let rec=pinSeen.get(z);if(!rec){rec={at:now,stacks:z.stacks,flash:-9};pinSeen.set(z,rec)}
  if(z.stacks>rec.stacks){rec.stacks=z.stacks;rec.flash=now}
  if(!low()){c.save();c.translate(z.origin.x,z.origin.y);c.globalAlpha=.45;c.lineWidth=1.4;c.strokeStyle='#ff6caa';c.setLineDash([5,7]);c.beginPath();c.arc(0,0,z.threshold,0,TAU);c.stroke();c.setLineDash([]);c.restore()}
  c.save();c.translate(x,y);
  const age=now-rec.at,g=age<.05?2.2:age<.1?1.5:age<.16?1.12:1,R=13*g,rot=now*(.8+z.stacks*.5);
  c.globalAlpha=age<.16?1:.85;
  if(age<.05){c.strokeStyle='#ffffff';c.lineWidth=3;c.beginPath();c.arc(0,0,R,0,TAU);c.stroke()}
  c.strokeStyle='#2a0c30';c.lineWidth=age<.1?4:3;c.setLineDash([R*1.1,R*.47]);c.lineDashOffset=-rot*R;c.beginPath();c.arc(0,0,R,0,TAU);c.stroke();
  c.strokeStyle=age<.16?'#ffd9a0':'#ff4f86';c.lineWidth=age<.1?2.4:1.6;c.beginPath();c.arc(0,0,R,0,TAU);c.stroke();c.setLineDash([]);
  for(let i=0;i<z.stacks;i++){const dx=9*(i-(z.stacks-1)/2),hot=i===z.stacks-1&&now-rec.flash<.1;
   c.fillStyle='#2a0c30';c.beginPath();c.moveTo(dx,-9);c.lineTo(dx+6,-3);c.lineTo(dx+6,6);c.lineTo(dx,9);c.lineTo(dx-6,6);c.lineTo(dx-6,-3);c.closePath();c.fill();
   c.fillStyle=hot?'#ffffff':'#ff4f86';c.beginPath();c.moveTo(dx,-5);c.lineTo(dx+3,-1);c.lineTo(dx+3,4);c.lineTo(dx,6);c.lineTo(dx-3,4);c.lineTo(dx-3,-1);c.closePath();c.fill();
   K.box(dx-1,-3,2,5,hot?'#ffffff':'#fff0e0')}
  if(!low())for(let i=0;i<z.stacks;i++){const a=rot*1.7+i*TAU/3,v=frac(now*1.3+i*.37);wisp(cos(a)*R,sin(a)*R*.5-v*8,floor(now*10)+i,'#3a0c30','#ff3f6e','#ffd9a0')}
  K.box(-9,11,18,3,'#2a0c30');K.box(-9,11,18*f,3,f>=1?'#fff0e0':'#ff9cc4');
  if(left<.3)K.box(-9,15,18*left,1,'#ffd27a');
  c.restore();
 }
}

// ---------- 地面标记：黑呆暗纹 / 术呆星阵 / 伊丽莎白舞台 / 玛丽百合与马道 ----------
const seenAt=new WeakMap();
function decals(s,visible){
 const c=C(),now=t();
 for(const m of s.party){
  if(m.defId==='alter')for(const z of m.marks||[]){
   if(z.used||!visible(z,60))continue;
   const left=clamp((z.end-now)/max(.1,z.end-z.born),0,1),pulse=.5+.5*sin(now*7+z.x);
   c.save();c.translate(z.x,z.y);
   c.globalAlpha=.55;c.fillStyle='#150613';c.beginPath();c.ellipse(0,0,17+z.n*3,11+z.n*2,0,0,TAU);c.fill();
   c.globalAlpha=.9;c.lineWidth=1.6;c.strokeStyle=left<.25&&pulse>.5?'#ffb36b':'#ff2f55';c.beginPath();c.ellipse(0,0,17+z.n*3,11+z.n*2,0,0,TAU);c.stroke();
   c.lineWidth=1.2;c.strokeStyle='#ff2f55';c.beginPath();for(let i=0;i<4+z.n;i++){const a=i*TAU/(4+z.n)+z.x;c.moveTo(0,0);c.lineTo(cos(a)*13,sin(a)*8)}c.stroke();
   c.globalAlpha=.5+.5*left;K.aura(0,0,9+z.n*3,'#ff2f55',.5+.3*pulse);c.fillStyle='#ffd9a0';c.fillRect(-2,-2,4,4);
   for(let i=0;i<z.n;i++)K.box(-z.n*3+i*6-1,-15,3,3,'#ffd9a0');
   if(!low())for(let i=0;i<5;i++){const v=1-frac(st()*1.2+i*.2+z.x),a=i*TAU/5+z.x,d=(17+z.n*3)*(.3+.9*v);c.globalAlpha=(1-v)*.9;K.box(cos(a)*d,sin(a)*d*.62,2,2,i%2?'#ffd9a0':'#ff2f55')}   // 暗纹把碎屑吸回来
   c.restore();
  }
  if(m.defId==='castoria'&&m.rune){
   const z=m.rune,rot=floor(now*8)/8*.7;
   c.save();c.translate(z.x,z.y);c.globalAlpha=.75;c.lineWidth=1.5;c.strokeStyle='#7df7ee';c.beginPath();c.ellipse(0,0,27,19,0,0,TAU);c.stroke();
   c.lineWidth=1;c.strokeStyle='#fffbd0';c.beginPath();for(let i=0;i<3;i++){const a=rot+i*TAU/3;a?c.lineTo(cos(a)*24,sin(a)*17):c.moveTo(cos(a)*24,sin(a)*17)}c.closePath();c.stroke();
   for(let i=0;i<6;i++){const a=rot+i*TAU/6;starPt(cos(a)*27,sin(a)*19,2.5,'#fffbd0')}
   {const a=rot*2.3;c.globalAlpha=1;c.fillStyle='#ffffff';c.fillRect(round(cos(a)*27)-1,round(sin(a)*19)-1,3,3)}
   c.restore();
   if(!low()){const [sx,sy]=K.hand(s,{owner:m.uid,x:m.x,y:m.y});c.globalAlpha=.3;c.lineWidth=1;c.strokeStyle='#7df7ee';c.setLineDash([3,6]);c.beginPath();c.moveTo(sx,sy);c.lineTo(z.x,z.y);c.stroke();c.setLineDash([]);c.globalAlpha=1}
  }
  if(m.defId==='elizabeth'&&m.show){
   const z=m.show,live=now>=z.live;
   c.save();c.translate(m.x,m.y);
   c.globalAlpha=live?.09:.05;c.fillStyle='#ff7fd8';c.beginPath();c.arc(0,0,z.r,0,TAU);c.fill();
   c.globalAlpha=live?.8:.5;c.lineWidth=2;c.strokeStyle=live?'#ffb3e6':'#ff7fd8';c.setLineDash(live?[10,7]:[4,8]);c.lineDashOffset=-now*14;c.beginPath();c.arc(0,0,z.r,0,TAU);c.stroke();c.setLineDash([]);
   if(live&&!low()){c.globalAlpha=.14;c.fillStyle='#fff0fb';for(let i=0;i<2;i++){const a=now*(i?-.7:.9)+i*2;c.beginPath();c.moveTo(0,0);c.arc(0,0,z.r,a-.2,a+.2);c.closePath();c.fill()}
    const bt=floor(now*2);for(let i=0;i<16;i++){const a=i*TAU/16+bt*.1,h=5+11*hash(i,bt);c.globalAlpha=.8;c.fillStyle=i%2?'#fff0fb':'#ff7fd8';c.fillRect(round(cos(a)*(z.r-8))-1,round(sin(a)*(z.r-8))-1,3,3);c.fillRect(round(cos(a)*(z.r-8-h))-1,round(sin(a)*(z.r-8-h))-1,2,2)}}   // 舞台边缘的音柱跟着拍子跳
   c.restore();
   if(!low())for(const e of s.enemies)if(e.audience>0&&e.showId===z.id&&visible(e)){c.globalAlpha=.5+.4*e.audience;c.fillStyle='#fff0fb';c.fillRect(round(e.x)-1,round(e.y-(e.height||0))-6,2,2);c.globalAlpha=1}
   c.globalAlpha=1;K.label(live?'准备开唱':'观众 '+z.count,m.x,m.y-142,14,'#ffd7fa');
  }
  if(m.defId==='marie'){
   for(const z of m.roads||[]){
    if(!seenAt.has(z))seenAt.set(z,now);
    const age=now-seenAt.get(z);if(age>3.5)continue;
    c.globalAlpha=.4*(1-age/3.5);c.lineWidth=2;c.strokeStyle='#ffffff';c.setLineDash([2,7]);c.beginPath();c.moveTo(z.a.x,z.a.y);c.lineTo(z.b.x,z.b.y);c.stroke();c.setLineDash([]);
   }
   c.globalAlpha=1;
   for(const z of m.lilies||[]){lily(z.x,z.y,9,q4(.85+.25*sin(now*3)),'#ffffff','#ffc0ca');for(let i=0;i<(z.uses||1);i++)K.box(z.x-5+i*6,z.y+11,3,2,'#fff1db');if(!low())for(let i=0;i<4;i++){const v=frac(st()*.8+i*.25+z.x),k=q4(v);c.globalAlpha=1-k;K.box(z.x+(hash(i,z.x+i)-.5)*26,z.y-4-v*22,3,2,k<.5?'#ffffff':'#ffc0ca')}}
   c.globalAlpha=1;
  }
 }
}

// ---------- 贞德：旗与护线（布面长度 = 剩余时间） ----------
function flag(m,s){
 const c=C();
 for(const v of [m.flag,m.fixed]){
  if(!v||v.end<=t())continue;
  const remain=clamp((v.end-t())/max(.1,v.end-v.at),0,1),hw=v.width/2,[sx,sy]=K.hand(s,{owner:m.uid,x:v.x,y:v.y});
  if(!seenAt.has(v))seenAt.set(v,{at:t(),caught:0});
  const rec=seenAt.get(v);if(v.caught&&!rec.caught)rec.caught=t();
  const flash=v.caught?clamp(1-(t()-rec.caught)/.3,0,1):0,len=24+56*remain;
  c.save();c.translate(v.x,v.y);c.rotate(v.angle);
  c.globalAlpha=.34+.5*flash;c.fillStyle=flash>.3?'#ffffff':'#fff3c4';c.beginPath();c.moveTo(0,-hw);
  for(let y=-hw;y<=hw;y+=8)c.lineTo(-len+4*sin(y*.08+t()*9)+3*sin(y*.19-t()*6),y);
  c.closePath();c.fill();
  if(!low()){c.globalAlpha=.3;c.strokeStyle='#c98a2b';c.lineWidth=1;for(let y=-hw+12;y<hw;y+=24){c.beginPath();c.moveTo(0,y);c.lineTo(-len+3*sin(y*.2+t()*7),y);c.stroke()}}
  c.globalAlpha=.95;c.lineWidth=3;c.strokeStyle=flash>.3?'#ffffff':'#ffe08a';c.beginPath();c.moveTo(0,-hw);c.lineTo(0,hw);c.stroke();
  c.lineWidth=1.2;c.strokeStyle='#fffdf0';c.beginPath();c.moveTo(-4,-hw);c.lineTo(-4,hw);c.stroke();
  if(!low())for(let k=-1;k<=1;k++)starPt(-len*.45,k*hw*.5,4,'#fffdf0');
  if(!low()){const g=frac(st()*1.1);c.globalAlpha=1;c.fillStyle='#ffffff';c.fillRect(round(-len*g)-1,round(-hw)-1,3,2)}   // 旗面上沿跑过一点白
  c.restore();
  c.globalAlpha=.7;c.lineWidth=2;c.strokeStyle='#ffe08a';c.beginPath();c.moveTo(sx,sy);c.lineTo(v.x,v.y);c.stroke();c.globalAlpha=1;
  if(flash>0){c.save();c.translate(v.x,v.y);c.rotate(v.angle);c.globalAlpha=flash;c.lineWidth=2;c.strokeStyle='#ffffff';c.beginPath();c.arc(0,0,10+50*(1-flash),-1.2,1.2);c.stroke();c.restore()}
 }
}

// ---------- 地面闪光：只给大招式，只在起手到命中的短时间里 ----------
function lights(s){
 if(low())return;
 const now=t();
 for(const o of s.fx){
  if(o.danger||now<o.start||o.end<=now||o.end-o.start>1.2||batchedRing(o))continue;
  const pal=PAL[o.kind];if(!pal)continue;
  const L=hypot((o.x2??o.x)-o.x,(o.y2??o.y)-o.y),big=max(o.radius||0,(o.width||0)*.5,L*.35);
  if(big<70)continue;
  const den=max(.001,o.end-o.start),u=(now-o.start)/den,ht=clamp(((o.hit>o.start?o.hit:o.start)-o.start)/den,.08,.6);
  const f=u<ht?.25+.45*u/ht:max(0,1-(u-ht)/.5);
  if(f<.04)continue;
  const ex=(o.x2??o.x)-o.x,ey=(o.y2??o.y)-o.y;
  K.aura(o.x+ex*.5,o.y+ey*.5,big*1.2,pal[1],.3*f,.6);
  if(L>260)for(const q of [.2,.8])K.aura(o.x+ex*q,o.y+ey*q,big*.8,pal[1],.2*f,.6);
 }
}

// ---------- 树冠漏光：与地面光斑同源，角色走过时在身上滑过 ----------
function dapples(s){
 if(low())return;
 const clear=K.clear;if(!(clear>.05))return;
 const c=C(),ang=cos(t()/480*TAU),dx=ang<0?-1:1,wn=K.wind;
 for(const m of s.party)for(const o of s.world.objects){
  if(o.type!=='tree'||o.broken||abs(o.x-m.x)>240||abs(o.y-m.y)>160)continue;
  const len=48+111*abs(ang);
  for(let k=18;k<41;k++){
   const fx=o.x+sin(o.x+41*k)*114+len*dx+4*sin(wn*1.8+k),fy=o.y+42+cos(k*79+o.y)*50;
   if(abs(fx-m.x)<17&&abs(fy-m.y)<62){c.globalAlpha=min(.6,clear*.55);K.box(m.x+(fx-m.x)*.55-3,m.y-46+(fy-m.y)*.34,7,3,'#fff3a0');K.box(m.x+(fx-m.x)*.55+3,m.y-52+(fy-m.y)*.34,4,2,'#fff8c8')}
  }
 }
 c.globalAlpha=1;
}

// ---------- 地标：麦田外的风车（随风转动）、东墙外的教堂剪影（随天色变化） ----------
const LANDMARKS=[{kind:'mill',x:-120,y:1400,k:1.12},{kind:'church',x:2800,y:1110,w:720,h:270,sort:905}];
const mixHex=(a,b,k)=>{const pa=parseInt(a.slice(1),16),pb=parseInt(b.slice(1),16),ch=s=>round(((pa>>s)&255)*(1-k)+((pb>>s)&255)*k);return '#'+((1<<24)|(ch(16)<<16)|(ch(8)<<8)|ch(0)).toString(16).slice(1)};
const churchCache=new Map;
function church(o){
 const c=C(),now=t(),dusk=K.dusk,night=K.night,key=round(dusk*3)+'/'+round(night*3);
 let img=churchCache.get(key);
 if(!img){
  img=K.surface(480,180);const g=img.getContext('2d');
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(K.A.church_far,0,0,480,180);
  g.globalCompositeOperation='source-atop';g.fillStyle=mixHex(mixHex('#b4c4cf','#4a2630',dusk),'#131c44',night);g.globalAlpha=.6;g.fillRect(0,0,480,180); // 白昼退成远景浅灰蓝，黄昏暗红，入夜藏青
  churchCache.set(key,img);if(churchCache.size>24)churchCache.delete(churchCache.keys().next().value);
 }
 c.save();c.globalAlpha=.92;c.drawImage(img,o.x-o.w/2,o.y-o.h,o.w,o.h);c.restore();
 const sx=o.w/960,sy=o.h/360,X=px=>o.x-o.w/2+px*sx,Y=py=>o.y-o.h+py*sy;
 if(night>.2){
  const wins=[[122,264,10,36],[193,264,10,36],[352,264,10,36],[383,264,10,36],[503,260,16,20],[655,268,10,30],[702,268,10,30],[808,262,12,40]];
  for(let i=0;i<wins.length;i++){const [px,py,w,h]=wins[i],fl=.7+.3*sin(now*2.3+i*1.9);c.globalAlpha=min(1,night*1.2)*fl;K.box(X(px),Y(py),max(2,w*sx),h*sy,'#ffcf7a');if(i%3===0)K.aura(X(px+w/2),Y(py+h/2),16,'#ff9a3c',.3*night*fl)}
  c.globalAlpha=1;starPt(X(272),Y(44),3,'#ffe9b0');
 }
}
function mill(o,s,cover){
 const c=C(),now=t(),k=o.k||1,night=K.night;
 c.save();c.translate(o.x,o.y);c.scale(k,k);
 c.save();c.rotate(atan2(.46,cos(now/480*TAU)));K.shadePool(64,2,150,32,'#0d182cc9');c.restore();
 c.globalAlpha=max(.42,cover(s,o.x,o.y,84,300)); // 被挡住时也保留可读的轮廓
 // 塔身：石砌，左亮右暗，每 12 行一道砌缝，底部压一圈深色，外加一圈深色轮廓
 for(let j=0;j<170;j+=2){
  const w=43-13*j/170,course=j%12===0;
  K.box(-w-1,j-170,w*2+2,2,'#3a2f33');
  K.box(-w,j-170,w*1.15,2,course?'#a89a84':'#c2b49a');
  K.box(w*.15,j-170,w*.85,2,course?'#6f6258':'#85776a');
  if(!course&&j>150)K.box(-w,j-170,w*2,2,'#6a5d55');
 }
 for(let i=0;i<46;i++){const yy=-floor(hash(i,o.x)*150)-10,w=43-13*(-yy/170);K.box(-w+4+hash(i,7)*(w*1.1),yy,3+floor(hash(i,3)*4),1,'#9c8f7c')}
 K.box(-13,-40,26,40,'#2a2024');K.box(-10,-36,20,36,'#5b4038');K.box(-10,-36,20,3,'#7d6f62');K.box(5,-20,2,3,'#e7c66b');
 K.box(-9,-100,18,22,'#2a2024');K.box(-6,-97,12,16,night>.4?'#ffcf6b':'#46545e');K.box(-1,-97,1,16,'#2a2024');
 K.box(-42,-174,84,8,'#2a2024');K.box(-41,-173,82,6,'#6a4a3a');K.box(-41,-173,82,2,'#9a7656');
 for(let j=0;j<34;j+=2){const w=31-j*.8;K.box(-w-1,j-208,w*2+2,2,'#2a2024');K.box(-w,j-207,w*1.2,2,'#7a4a40');K.box(w*.2,j-207,w*.8,2,'#553230')}
 if(night>.4)K.aura(0,-89,30,'#ffb347',.5*night);
 // 风叶：木框 + 帆布，16 档转动
 const rot=round(now*1.1/(TAU/16))*(TAU/16)+.2;
 c.save();c.translate(0,-178);
 for(let i=0;i<4;i++){
  c.save();c.rotate(rot+i*TAU/4);
  K.box(-3,-106,6,106,'#2a1c1c');K.box(-2,-104,4,104,'#5a4030');
  K.box(2,-101,17,76,'#2a1c1c');K.box(3,-100,15,74,'#dccfb2');K.box(3,-100,15,3,'#f0e6cc');K.box(3,-29,15,3,'#b3a588');
  for(let y=-88;y<-30;y+=12)K.box(3,y,15,1,'#a89878');
  K.box(10,-100,1,74,'#a89878');
  c.restore();
 }
 K.box(-6,-6,12,12,'#2a1c1c');K.box(-4,-4,8,8,'#c9a15a');K.box(-2,-2,4,4,'#f0d890');
 c.restore();c.restore();
}
function landmark(o,s,cover){if(o.kind==='mill')mill(o,s,cover);else church(o)}

// ---------- 时段调色：黄昏西暖东紫；夜间整体压成藏青（月光侧稍亮），再用暖光图把灯下的地面与人物照回来 ----------
let lm,lg;
function lightBlob(x,y,rx,ry,rgb,a){
 if(a<=.01||x+rx<K.camX||x-rx>K.camX+K.vw||y+ry<K.camY||y-ry>K.camY+K.vh)return;
 lg.save();lg.translate(x,y);lg.scale(rx,ry);
 const g=lg.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,'rgba('+rgb+','+a+')');g.addColorStop(.3,'rgba('+rgb+','+(a*.72)+')');g.addColorStop(.68,'rgba('+rgb+','+(a*.24)+')');g.addColorStop(1,'rgba('+rgb+',0)');
 lg.fillStyle=g;lg.fillRect(-1,-1,2,2);lg.restore()
}
function relight(s,visible,strength){
 // 低分辨率光照图：黑底暖光，加色叠回画面，地表纹理与人物轮廓都保留。
 const w=max(2,ceil(K.vw/4)),h=max(2,ceil(K.vh/4));
 if(!lm||lm.width!==w||lm.height!==h){lm=K.surface(w,h);lg=lm.getContext('2d')}
 lg.setTransform(1,0,0,1,0,0);lg.globalCompositeOperation='source-over';lg.globalAlpha=1;lg.fillStyle='#000';lg.fillRect(0,0,w,h);
 lg.setTransform(.25,0,0,.25,-K.camX*.25,-K.camY*.25);lg.globalCompositeOperation='lighter';
 const fl=.92+.08*sin(K.wind*4.2);
 for(const q of K.lamps){
  if(!visible(q,300))continue;
  const gy=q.y+(q.house?70:q.bridge?70:90),r=q.house?112:150;
  const flame=q.house?fl:fl*K.lamplight;
  lightBlob(q.x,gy,r,r*.6,'255,150,62',.5*flame);lightBlob(q.x,q.y,r*.42,r*.5,'255,176,84',.42*flame);
 }
 for(const hs of K.houses)if(visible(hs,300))for(const [dx,dy] of hs.style?[[8,-177],[-61,-71],[-126,-102]]:[[-61,-70],[67,-70],[-14,-183],[30,-183]])lightBlob(hs.x+dx,hs.y+dy,30,34,'255,170,70',.4);
 const m=s.party[0];if(visible(m,200))lightBlob(m.x,m.y-14,104,58,'255,206,150',.2);
 const c=C();c.save();c.imageSmoothingEnabled=true;c.globalCompositeOperation='lighter';c.globalAlpha=strength*.69;c.drawImage(lm,K.camX,K.camY,K.vw,K.vh);c.restore();
 // 窗内灯火：合成之后补一点加色暖光，窗格保持亮黄而不是发红
 if(K.night>.1)for(const hs of K.houses)if(visible(hs,300))for(const [dx,dy] of hs.style?[[8,-177],[-61,-71],[-126,-102]]:[[-61,-70],[67,-70],[-14,-183],[30,-183]])K.aura(hs.x+dx,hs.y+dy,22,'#ffc66e',.36*K.night);
}
function grade(s,visible){
 const c=C(),x=K.camX,y=K.camY,w=K.vw,h=K.vh,d=K.dusk,n=K.night;
 if(d>.02){const g=c.createLinearGradient(x,y,x+w,y+h*.6);g.addColorStop(0,'rgba(255,150,60,'+(.2*d)+')');g.addColorStop(.55,'rgba(255,120,60,'+(.05*d)+')');g.addColorStop(1,'rgba(70,40,120,'+(.15*d)+')');c.fillStyle=g;c.fillRect(x,y,w+1,h+1)}
 const k=max(n,d*.42);if(k<.03)return;
 if(n>.02){

  c.save();c.globalAlpha=.30*n;c.fillStyle='#071338';c.fillRect(x,y,w+1,h+1);c.restore();
  const g2=c.createLinearGradient(x,y,x+w,y+h);g2.addColorStop(0,'rgba(110,150,255,'+(.06*n)+')');g2.addColorStop(.5,'rgba(20,30,80,0)');g2.addColorStop(1,'rgba(4,6,24,'+(.2*n)+')');c.fillStyle=g2;c.fillRect(x,y,w+1,h+1)
 }
 relight(s,visible,k)
}

// ---------- 灯光染到角色与物件上：夜里靠近灯的精灵被暖光提亮 ----------
function lightOver(s,visible){
 if(low())return;
 const k=max(K.night,K.dusk*.4)*(1-K.air.rain*.3);if(k<.05)return;
 for(const q of K.lamps)if(visible(q,120)){
  const y=q.y+(q.house?44:66),r=q.house?74:98;
  const power=k*(q.house?1:K.lamplight);
  K.aura(q.x,y,r,'#ff9a3c',.2*power,.8);K.aura(q.x,y,r*.34,'#ffd27a',.2*power,.8);
 }
 const m=s.party[0];if(visible(m,80))K.aura(m.x,m.y-40,64,'#ffcf8a',.09*k,.9);
}

// ---------- 水面碎闪：横向短划顺风右移，夜里偏冷白 ----------
function glints(){
 if(low())return;
 if(low()||K.camX+K.vw<760||K.camX>1340||K.camY>740||K.camY+K.vh<0)return;
 const c=C(),now=t(),n=K.night,rain=K.air.rain;
 // 夜里：桥灯与岸边灯火在水里拉成竖向碎光（每行一条短横，随风错位）
 if(n>.25)for(const q of K.lamps){
  const yy=q.y+(q.house?70:q.bridge?70:90);if(q.x<770||q.x>1320||yy>735||!K.water(q.x,yy+26))continue;
  for(let k=0;k<30;k++){
   const y=yy+18+k*5+2*sin(k*.7+now*2),w=max(2,13-k*.34+3*sin(k*1.7+now*5)),x=q.x+2.5*sin(k*.9+now*3.1);
   if(!K.water(x,y))continue;
   const a=(1-k/30)*(.3+.3*sin(k*2.3+now*4.1))*min(1,(n-.25)*2.2)*(q.house?1:K.lamplight);if(a<.03)continue;
   c.globalAlpha=a;K.box(x-w/2,y,w,2,k<8?'#ffe2a0':'#ffb45e');
  }
 }
 for(let i=0;i<54;i++){
  const y=hash(i,3)*700,x=910+frac(hash(i,7)+now*.022*(1+hash(i,11)))*260;
  if(!K.water(x,y))continue;
  const a=sin(now*2.1+i*1.7);if(a<.5)continue;
  c.globalAlpha=min(1,(a-.5)*1.5)*(1-rain*.6);K.box(x,y,4+floor(hash(i,13)*8),1,n>.5?'#cfe4ff':'#f2fff8');
 }
 c.globalAlpha=1;
}

// ---------- 角色常驻特效：每人一种环绕光点 + 出手闪光 + 充能脚环 ----------
const MOTES={medusa:'link',marie:'petal',kiyohime:'ember',jeanne:'cross',jalter:'ember',elizabeth:'note',castoria:'star',artoria:'spark',alter:'spark'};
function mote(kind,x,y,pal,i,sz){
 const c=C(),[deep,tone,core]=pal,X=round(x),Y=round(y);
 if(kind==='link'){c.lineWidth=1.6;c.strokeStyle=i%2?core:tone;c.beginPath();c.ellipse(X,Y,sz*1.4,sz*.7,i,0,TAU);c.stroke()}
 else if(kind==='petal'){c.fillStyle=i%2?core:tone;c.fillRect(X-1,Y-1,3,2);c.fillStyle='#ffffff';c.fillRect(X,Y-2,1,1)}
 else if(kind==='ember'){c.fillStyle=deep;c.fillRect(X-1,Y-2,3,4);c.fillStyle=tone;c.fillRect(X-1,Y-1,2,3);c.fillStyle=core;c.fillRect(X-1,Y,1,2)}
 else if(kind==='cross'){c.fillStyle=i%2?core:tone;c.fillRect(X-2,Y,5,1);c.fillRect(X,Y-2,1,5)}
 else if(kind==='note')note(X,Y,pal,i)
 else if(kind==='star')starPt(X,Y,sz,core)
 else{c.fillStyle=i%3?core:tone;c.fillRect(X-1,Y-1,2,2);if(i%3===0){c.fillStyle=tone;c.fillRect(X-3,Y,7,1);c.fillRect(X,Y-3,1,7)}}
}
const SWING={artoria:1,alter:1,jeanne:1,kiyohime:1,marie:1,elizabeth:1,jalter:1};
// 出手月牙：沿瞄准方向扫过，亮芯在刃尖，深色加色拖尾，带几粒飞散光点
function swing(x,y,a,k,pal,big){
 // k: 1→0（约 0.4 秒）；前 0.1 秒扫出，之后整体淡出
 const c=C(),[deep,tone,core]=pal,R=(big?80:64)+12*(1-k),arc=big?2.0:1.6,p0=min(1,(1-k)/.25),p=p0<.34?.34:p0<.67?.67:1,n=low()?6:14,a0=a-arc/2,a1=a0+arc*p,fade=q4(k<.6?1:k/.6);   // 扫出按 3 档扣到位
 c.save();c.translate(x,y);
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.26*fade;c.lineWidth=(big?12:9)*fade+2;c.strokeStyle=tone;c.beginPath();c.arc(0,0,R,a0+(a1-a0)*.3,a1);c.stroke();c.restore();
 for(let i=0;i<n;i++){
  const f0=i/n,f1=(i+1)/n,A0=a0+(a1-a0)*f0,A1=a0+(a1-a0)*f1;
  const w=1+8*f1*f1*fade;
  c.beginPath();c.arc(0,0,R,A0,A1);
  // 深色垫底：亮底（麦田、石路）上也能读出弧线
  if(f1>.25){c.globalAlpha=.5*fade*f1;c.lineWidth=w+3;c.strokeStyle=deep;c.stroke()}
  c.globalAlpha=fade*(.05+.95*f1*f1*f1);c.lineWidth=w;c.strokeStyle=f1>.78?core:f1>.45?tone:deep;c.stroke();
 }
 c.globalAlpha=fade;c.lineWidth=1.5;c.strokeStyle='#ffffff';c.beginPath();c.arc(0,0,R+3,a0+(a1-a0)*.6,a1);c.stroke();
 const hx=cos(a1)*R,hy=sin(a1)*R;
 star4(hx,hy,5+5*fade,core);
 if(!low())for(let i=0;i<8;i++){const b=a0+(a1-a0)*(.25+.75*hash(i,3)),d=R+8+30*(1-k)*hash(i,5);K.box(cos(b)*d,sin(b)*d*.9,2,2,i%2?core:tone)}
 c.globalAlpha=1;c.restore();
}
// 宝具法阵：外环 + 六角 + 三角，白芯在身前，只在宝具出手的半秒里出现
function sigilBurst(x,y,k,pal){
 const c=C(),[deep,tone,core]=pal,q=k>.75?1:k>.5?.66:k>.25?.33:0,R=34+30*(1-q),rot=(1-k)*1.4;   // 法阵按 4 档收拢
 if(k>.85){c.save();c.translate(x,y);c.globalAlpha=1;c.lineWidth=3;c.strokeStyle='#ffffff';c.beginPath();c.arc(0,0,R,0,TAU);c.stroke();c.restore()}
 // 亮度克制：法阵是线框 + 小白芯，不把人物盖住
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter';c.globalAlpha=.13*k;c.fillStyle=tone;c.beginPath();c.arc(0,0,R,0,TAU);c.fill();c.restore();
 c.save();c.translate(x,y);
 c.globalAlpha=k;c.lineWidth=2.4;c.strokeStyle=core;c.beginPath();c.arc(0,0,R,0,TAU);c.stroke();
 c.lineWidth=1.3;c.strokeStyle=tone;c.beginPath();for(let i=0;i<=6;i++){const a=rot+i*TAU/6;i?c.lineTo(cos(a)*R*.86,sin(a)*R*.86):c.moveTo(cos(a)*R*.86,sin(a)*R*.86)}c.stroke();
 c.beginPath();for(let i=0;i<=3;i++){const a=-rot+i*TAU/3;i?c.lineTo(cos(a)*R,sin(a)*R):c.moveTo(cos(a)*R,sin(a)*R)}c.closePath();c.stroke();
 for(let i=0;i<6;i++){const a=rot+i*TAU/6;starPt(cos(a)*R,sin(a)*R,3,core)}
 K.aura(0,0,R*.5,pal[1],.3*k);star6(0,0,7+6*k,core);
 c.restore();
}
function hero(m,s,front){
 const pal=K.sparks[m.defId];if(!pal||m.state==='down')return;
 const c=C(),tick=floor(t()*10+.0001),ang=tick*TAU/6.4+(m.uid||0)*.9,kind=MOTES[m.defId]||'spark';
 const charged=clamp((m.np||0)/100,0,1),burst=clamp(1-(t()-(m.npAt??-5))/.65,0,1),act=clamp(1-(t()-(m.actionAt??-5))/.4,0,1);
 const x=round(m.x),y=round(m.y);
 if(!front&&!low()){
  if(m.defId==='jeanne'){c.globalAlpha=.8;c.lineWidth=1.6;c.strokeStyle=pal[1];c.beginPath();c.ellipse(x,y-101,17,6,0,0,TAU);c.stroke();c.lineWidth=1;c.strokeStyle=pal[2];c.setLineDash([3,5]);c.lineDashOffset=tick;c.beginPath();c.ellipse(x,y-101,23,8,0,0,TAU);c.stroke();c.setLineDash([]);c.globalAlpha=1}
  else if(m.defId==='castoria'){c.globalAlpha=.55;c.lineWidth=1.2;c.strokeStyle=pal[1];c.beginPath();for(let i=0;i<=3;i++){const a=ang*.3+i*TAU/3;i?c.lineTo(x+cos(a)*31,y-52+sin(a)*31):c.moveTo(x+cos(a)*31,y-52+sin(a)*31)}c.stroke();c.globalAlpha=1}
 }
 const n=low()?0:6+(charged>.99?3:0),cy=y-44;
 for(let i=0;i<n;i++){
  const a=ang*(kind==='ember'?.7:.33)+i*TAU/n,rx=34+6*sin(i*2.1),ry=13+5*cos(i*1.3),lift=kind==='ember'?frac(tick*.11+i*.37)*44:0;
  if((sin(a)>0)!==front)continue;
  c.globalAlpha=.6+.4*sin(tick*.9+i*1.7);mote(kind,x+cos(a)*rx,cy+sin(a)*ry-lift,pal,i,3);
 }
 c.globalAlpha=1;
 if(!front)return;
 if(act>0||burst>0){
  const [hx,hy]=K.hand(s,{owner:m.uid,x:m.x,y:m.y}),U=K.UNIT,lx=x+(hx-m.x)/U,ly=y+(hy-m.y)/U,k=max(act,burst);
  K.aura(lx,ly,12+14*k,pal[1],.5*k);star4(lx,ly,4+6*k,pal[2]);
  if(!low())for(let i=0;i<4;i++){const a=ang*1.7+i*TAU/4,d=8+16*(1-k);K.box(lx+cos(a)*d,ly+sin(a)*d,2,2,i%2?pal[2]:pal[1])}
 }
 // 出手：沿瞄准方向的月牙（美杜莎用锁链、术呆用杖光，不画月牙）；宝具：身周法阵与白芯
 if(act>0&&SWING[m.defId]&&!(window.AllFX&&AllFX.suppressSwing&&AllFX.suppressSwing(m,s,t())))swing(x,y-46,m.aimAngle||0,act,pal,m.actionKind==='np');
 if(burst>0)sigilBurst(x,y-50,burst,pal);
 if(charged>.99&&!low()){c.globalAlpha=.5+.3*sin(tick*.7);c.lineWidth=1.4;c.strokeStyle=pal[1];c.setLineDash([5,6]);c.lineDashOffset=-tick*2;c.beginPath();c.ellipse(x,y+1,31,10,0,0,TAU);c.stroke();c.setLineDash([]);c.globalAlpha=1}
}

// ---------- 草木层：按行排序绘制。草叶随风、随人倒伏；麦子有高度，会遮住角色的下半身 ----------
// 行高 6：同一行的草 / 麦共用一个排序键；行底在角色脚下之南的行画在角色前面，于是麦子遮住腿和腰。
// 踩踏用一张 20 像素的世界网格记录"被压程度 + 方向"，离开后约一秒回弹；全部只读战斗状态。
const ROW=6,CELL=20,GW=200,GH=160;let GX0=0,GY0=0;
const FLORA={world:null,rows:[],press:null,dir:null,lastT:-1,count:0};
function buildFlora(s){
 const w=s.world,f=FLORA,reset=f.world!==w;
 if(!reset&&f.block===w.block)return;
 if(reset){f.world=w;f.tiles=new Map();f.lastT=-1;f.press=null}
 f.block=w.block;
 function rowsFor(tile){
 const map=new Map;
 const add=(x,y,isWheat,sz,v,green=false)=>{
  const k=floor(y/ROW);let r=map.get(k);if(!r){r={y:(k+1)*ROW,g:[],w:[]};map.set(k,r)}
  (isWheat?r.w:r.g).push([x,y,sz,v,green])
 };
 if(!tile)for(const [x,y,h,sz,v] of K.meadow){
  if(h)add(x,y,true,22+hash(x,y)*14,hash(y,x)); // 麦秆高度取 22–36，高过角色的腰
  else for(let k=0;k<2;k++){const jx=round(x+(hash(x*7+k*31,y)-.5)*30),jy=round(y+(hash(y*5+k*17,x)-.5)*16);if(!K.water(jx,jy))add(jx,jy,false,4+hash(jx,jy)*8,hash(jy,jx))}
 }
 // 外野区块里的椭圆麦田（与贴图同一公式）
 if(tile?.country)Land32.stalks(Country32.tile(w,tile.i,tile.j),add);
 else if(tile){const z=tile;
  for(let gy=460;gy<780;gy+=7)for(let gx=0;gx<340;gx+=9){
   const tx=gx/2+hash(gx+z.x,gy+z.y)*4,ty=gy/2+hash(gy+z.y,gx+z.x)*3;
   if(((tx-86+15*sin(ty*.03))/77)**2+((ty-310)/74)**2<.9&&((tx+ty*.23)%21)>2.5)add(round(z.x+tx*2),round(z.y+ty*2),true,24+hash(gx+z.x,gy+z.y)*12,hash(gy,gx+z.x+z.y));
  }
 }
 const rows=[...map.values()].sort((a,b)=>a.y-b.y);
 for(const r of rows){r.g.sort((a,b)=>a[0]-b[0]);r.w.sort((a,b)=>a[0]-b[0])}
 return rows
 }
 if(reset)f.center=rowsFor(null);
 const tiles=new Map();
 for(const z of w.cells||[])if(z.country?Country32.planAt(z.x,z.y).farms.length:z.type===1)tiles.set(z.key,f.tiles.get(z.key)||rowsFor(z));
 f.tiles=tiles;
 f.rows=f.center.concat(...tiles.values()).sort((a,b)=>a.y-b.y);
 f.count=f.rows.reduce((n,r)=>n+r.g.length+r.w.length,0);
 // Shift the footprint grid by whole cells, preserving the overlapping world coordinates.
 const m=s.party[0],x=floor(m.x/800)*800-1600,y=floor(m.y/800)*800-1200;
 if(f.press&&x===GX0&&y===GY0)return;
 const p=new Float32Array(GW*GH),d=new Float32Array(GW*GH*2);
 if(f.press){
  const dx=(x-GX0)/CELL,dy=(y-GY0)/CELL,l=max(0,-dx),n=GW-abs(dx);
  if(n>0)for(let j=max(0,-dy);j<min(GH,GH-dy);j++){
   const to=j*GW+l,from=to+dy*GW+dx;
   p.set(f.press.subarray(from,from+n),to);
   d.set(f.dir.subarray(from*2,(from+n)*2),to*2)
  }
 }
 GX0=x;GY0=y;f.press=p;f.dir=d;
}
function stamp(x,y,k){
 const P=FLORA.press,D=FLORA.dir,cx=floor((x-GX0)/CELL),cy=floor((y-GY0)/CELL);
 for(let j=-2;j<=2;j++){const yy=cy+j;if(yy<0||yy>=GH)continue;
  for(let i=-2;i<=2;i++){const xx=cx+i;if(xx<0||xx>=GW)continue;
   const px=GX0+(xx+.5)*CELL,py=GY0+(yy+.5)*CELL,d=hypot(px-x,py-y);if(d>48)continue;
   const v=clamp(1-d/48,0,1)*k,id=yy*GW+xx;if(v>P[id]){P[id]=v;D[id*2]=(px-x)/(d||1);D[id*2+1]=(py-y)/(d||1)}
  }}
}
function trample(s,visible){
 const P=FLORA.press,now=t(),dt=clamp(now-FLORA.lastT,0,.1);FLORA.lastT=now;
 if(dt>0){
  const dec=Math.exp(-dt/1.5),x0=clamp(floor((K.camX-60-GX0)/CELL),0,GW-1),x1=clamp(ceil((K.camX+K.vw+60-GX0)/CELL),0,GW-1),y0=clamp(floor((K.camY-60-GY0)/CELL),0,GH-1),y1=clamp(ceil((K.camY+K.vh+60-GY0)/CELL),0,GH-1);
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)P[j*GW+i]*=dec;
 }
 for(const m of s.party)if(m.state!=='down')stamp(m.x,m.y,1);
 for(const e of s.enemies)if(visible(e,50))stamp(e.x,e.y,e.boss?1.5:.85);
 for(const z of s.world.soldiers)if(z.hp>0&&z.state!=='dead')stamp(z.x,z.y,.8);
 const r=s.world.rescue;if(r)stamp(r.x,r.y,.8);
}
const lower=(a,x)=>{let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m][0]<x)lo=m+1;else hi=m}return lo};
function floraRows(s,visible){
 if(low())return [];
 buildFlora(s);trample(s,visible);
 const y0=K.camY-8,y1=K.camY+K.vh+44,out=[];
 for(const r of FLORA.rows){if(r.y<y0)continue;if(r.y>y1)break;out.push(r)}
 return out;
}
function floraRow(r){
 const c=C(),now=t(),wind=K.wind,rain=K.air.rain,n=K.night,d=K.dusk,lo=low();
 const x0=K.camX-24,x1=K.camX+K.vw+24,P=FLORA.press,D=FLORA.dir,amp=lo?0:1+rain*.7;
 const sunDx=cos(now/480*TAU)<0?-1:1;
 // 颜色随天色：白昼金黄，黄昏偏橙，夜里麦穗留一线月光
 // 麦色随天色连续过渡：白昼金黄，黄昏偏橙，入夜只剩一线月光；不做硬切换，免得整片麦田在某个时刻突然变色
 const stem=mixHex(mixHex('#7a5522','#7a4a22',d),'#1f2740',n),ear=mixHex(mixHex('#d9a23a','#e89a3a',d),'#2f3857',n),tip=mixHex(mixHex('#ffe38a','#ffcf78',d),'#3f4a6c',n),earHi=mixHex('#f2c456','#434f78',n),tipHi=mixHex('#fff3b0','#7b88b4',n),hiThr=.45+.37*n;
 // 草叶始终用白昼的绿色，跟着整屏调色走；入夜后整体减淡并入地面，不留满地亮斑
 const gDark='#2f6a45',gMid='#7cba55',gTip='#d9ec8c';
 const youngStem=mixHex('#686527','#1f2740',n),youngEar=mixHex('#b5b54a','#2f3857',n),youngTip=mixHex('#e1da89','#575f7c',n);
 for(let i=lower(r.w,x0),e=r.w.length;i<e;i++){  if(i%2)continue;
  const q=r.w[i],x=q[0];if(x>x1)break;
  const y=q[1],h=q[2],v=q[3],id=clamp(floor((y-GY0)/CELL),0,GH-1)*GW+clamp(floor((x-GX0)/CELL),0,GW-1),p=P[id];
  // 麦浪：慢而宽的涌浪 + 快而细的涟漪，都顺风向右；浪头处麦穗提亮
  const ph=x*.021-wind*.95+y*.008+v*.5,sw=sin(ph)*3.4+sin(ph*.53+y*.01+1.3)*2.4;
  const dx=(sw+sin(wind*2.7-x*.026+y*.01)*1.2)*amp+p*D[id*2]*13,hh=round(h*(1-.42*p)*(1-rain*.1)),h2=round(hh*.5),hi=sin(ph)>hiThr;
  c.fillStyle=q[4]?youngStem:stem;c.fillRect(x,y-h2,2,h2);c.fillRect(round(x+dx*.5),y-hh,2,hh-h2);
  // 穗头：下半在秆顶，上半顺风偏 1 像素（垂穗），受光一侧留一条亮边
  const ex=round(x+dx),ey=y-hh;
  c.fillStyle=q[4]?youngEar:hi?earHi:ear;c.fillRect(ex-1,ey-1,3,8);c.fillRect(ex,ey-4,3,4);
  c.fillStyle=q[4]?youngTip:hi?tipHi:tip;c.fillRect(ex+(sunDx>0?1:0),ey-6,2,5);
 }
 c.globalAlpha=1-n*.55;
 for(let i=lower(r.g,x0),e=r.g.length;i<e;i++){  if((i%3)!==1)continue;
  const q=r.g[i],x=q[0];if(x>x1)break;
  const y=q[1],sz=q[2],v=q[3],id=clamp(floor((y-GY0)/CELL),0,GH-1)*GW+clamp(floor((x-GX0)/CELL),0,GW-1),p=P[id];
  const ph=x*.03-wind*1.3+y*.02+v*2,dx=(sin(ph)*1.7+sin(wind*2.7-x*.026+y*.01)*1.1)*amp+p*D[id*2]*8,h=round(sz*(1-.5*p)),h2=round(h*.5);
  c.fillStyle=gDark;c.fillRect(x,y-h2,2,h2);c.fillStyle=gMid;c.fillRect(round(x+dx*.5),y-h,2,h-h2+1);
  if(v>.9){c.fillStyle=gTip;c.fillRect(round(x+dx),y-h-2,2,2)}
 }
 c.globalAlpha=1;
}
// 麦田里的碎屑：角色与怪走过时带起的麦壳，顺风飘起
function chaff(s,visible){
 if(low())return;
 const c=C(),now=t(),k=floor(now*9),age=frac(now*9),col=K.night>.5?'#c9d4f2':'#ffe38a';
 const one=(e,id)=>{if(!K.field(e.x,e.y)||hash(id,k)>.55)return;const px=e.x+(hash(id,k+7)-.5)*30-6*age,py=e.y-6-hash(id,k+3)*20-age*16;c.globalAlpha=(1-age)*.9;K.box(px,py,2,2,col)};
 for(const m of s.party)if(m.moving&&m.state!=='down'&&visible(m,40))one(m,m.uid||1);
 for(const e of s.enemies)if(visible(e,40))one(e,e.uid||2);
 c.globalAlpha=1;
}
// 云影与云隙光：整屏明暗顺风缓慢移动，画在草木与人物之上、危险层之下；阴雨夜不出。
function clouds(){
 const sun=K.clear;if(low()||sun<.08)return;
 const c=C(),now=t();
 c.save();
 for(let i=0;i<6;i++){
  const x=K.camX*.8+((now*13+i*533)%3200)-700,y=K.camY*.9+150+(i*337)%820;
  c.save();c.translate(x,y);c.rotate(-.75);K.shadePool(0,0,520,150,'#0c1a3866');c.restore();
  c.save();c.translate(x+340,y+200);c.rotate(-.75);K.shadePool(0,0,420,120,'#ffe9a01c');c.restore();
 }
 c.restore();
}

function init(kit){K=kit}
window.Art30={init,effects:s=>pass(s,false),strikes:s=>pass(s,true),chains,pins,hits,stone,shards,confluence,decals,flag,lights,dapples,landmark,landmarks:LANDMARKS,grade,lightOver,glints,hero,floraRows,floraRow,chaff,clouds,flora:FLORA,PAL};
})();
