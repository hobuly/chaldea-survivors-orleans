// The camera selects visible emitters only. Positions and impact times depend
// on the chapter seed, the world lattice and simulation time. All caches live
// outside the save and use no chapter randomness.
(function(g){
'use strict';
const {sin,cos,abs,hypot,min,max,round,floor,ceil,PI}=Math,hash=Wild30.hash;
const frac=v=>v-floor(v),sat=v=>min(1,max(0,v)),smooth=u=>u*u*(3-2*u);
let K,foam,world,terrain,terrainStamp;
const fogTiles=new Map(),wetTiles=new Map(),mistSheets=[],wetRings=[],mistMaps=new WeakMap();
const coords=(x,y)=>x*1048576+y;
function init(kit){K=kit}
function densityAt(x,y){
 if(x>=0&&x<2400&&y>=0&&y<1600){
  const a=((x-472)/517)**2+((y-358)/405)**2;
  return max(0,1.14-a)
 }
 return window.Country32?.canopy(x,y)||0
}
function localWet(x,y,w){
 if(O27World.water(x,y,w))return 1;
 if(x>625&&x<1420&&y>-220&&y<920){
  const z=max(0,min(709,y)),dx=abs(x-1040-55*sin((z-380)/115))-O27World.riverWidth(z,w);
  return sat(1-hypot(max(0,dx),abs(y-z))/284)
 }
 if(w.country)for(const q of Country32.lakes){
  if(x<q.left-330||x>q.right+330||y<q.top-320||y>q.bottom+320)continue;
  const z=max(q.top,min(q.bottom-1,y)),a=Country32.lakeRow(q,z);
  return sat(1-hypot(max(0,a[0]-x,x-a[1]),abs(y-z))/307)
 }
 return 0
}
function repeatNoise(w,h,n,m,seed){
 const a=new Float32Array(n*m);
 for(let i=0;i<a.length;i++)a[i]=hash(seed,i,39287);
 return (x,y)=>{
  const u=x*n/w,v=y*m/h,j=floor(u),k=floor(v);
  const p=(j%n+n)%n,q=(k%m+m)%m,b=(p+1)%n,d=((q+1)%m)*n,z=q*n;
  const i=smooth(u-j),f=smooth(v-k);
  return (a[z+p]*(1-i)+a[z+b]*i)*(1-f)+(a[d+p]*(1-i)+a[d+b]*i)*f
 }
}
// Frayed horizontal wisps with two independently travelling noise octaves.
// Texture is just density. Humidity comes from the local lake and forest masks.
function mistTexture(){
 if(mistSheets.length)return;
 const W=512,H=256;
 const [a,b,d,e,f,q]=[[5,8],[13,18],[29,35],[58,48],[118,84],[8,5]].map(([n,m],i)=>repeatNoise(W,H,n,m,592+i));
 const z=K.surface(W,H),c=z.getContext('2d'),img=c.createImageData(W,H);
 for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k+=4){
  const v=q(x,y),s=y+v*24+b(x,y)*8+3*d(x,y)+1.3*e(x,y),u=x+v*37-d(x,y)*11;
  const n=.52*a(u,s)+.25*b(x,s)+.14*d(x,s)+.07*e(u,s)+.02*f(x,y);
  const l=smooth(sat((n-.22)*1.82));
  img.data[k]=210;img.data[k+1]=232;img.data[k+2]=232;img.data[k+3]=round(235*l)
 }
 c.putImageData(img,0,0);
 const cool=K.surface(W,H),cc=cool.getContext('2d');
 cc.drawImage(z,0,0);cc.globalCompositeOperation='source-in';cc.fillStyle='#6487b2';cc.fillRect(0,0,W,H);
 mistSheets.push(z,cool)
}
// A 384-unit chunk only holds a 64x64 humidity map. The four guard samples
// let bilinear filtering agree with the neighbours even on a subpixel camera.
function humidity(x,y,w){
 const k=coords(x,y);let a=fogTiles.get(k);
 if(a)return a;
 const z=K.surface(66,66),c=z.getContext('2d'),im=c.createImageData(66,66);
 for(let j=-1,i=0;j<=64;j++)for(let n=-1;n<=64;n++,i+=4){
  const u=x*384+(n+.5)*6,v=y*384+(j+.5)*6;
  const wet=localWet(u,v,w),forest=densityAt(u,v);
  const wave=.5+.22*sin(u*.007+v*.018)+.18*cos(v*.031-u*.002)+.10*sin(u*.033+v*.009);
  // A trace of airborne haze in the open field, then a strong increase at
  // water edges and under the canopy. This prevents a flat white full-screen
  // wash while keeping the lake mist visibly grounded.
  const scale=sat(.028+.54*wet+.27*forest+.18*max(0,wave-.42));
  im.data[i]=im.data[i+1]=im.data[i+2]=255;im.data[i+3]=round(255*scale)
 }
 c.putImageData(im,0,0);fogTiles.set(k,z);
 if(fogTiles.size>56)fogTiles.delete(fogTiles.keys().next().value);
 return z
}
function hazeSheet(c,z,amount,x,y,a,b,vx,vy){
 let pattern=mistMaps.get(z);
 if(!pattern){pattern=c.createPattern(z,'repeat');mistMaps.set(z,pattern)}
 pattern.setTransform(new DOMMatrix([a,0,0,b,vx%(z.width*a),vy%(z.height*b)]));
 c.globalAlpha=amount;c.fillStyle=pattern;c.fillRect(x,y,zoutW,zoutH)
}
let zoutW=0,zoutH=0,veils=[null,null];
function fog(c,w,front){
 const {camX,camY,vw,vh,air,low,t}=K;
 const power=air.fog+(front?0:air.rain*.17);
 if(power<.004||low&&front&&air.fog<.1)return;
 mistTexture();
 // An offscreen buffer starts at the nearest world pixel, not a viewport UV.
 const step=low?6:4,x=floor(camX/step)*step-step*2,y=floor(camY/step)*step-step*2;
 const width=ceil(vw/step)+6,height=ceil(vh/step)+6,idx=+front;
 if(!veils[idx]||veils[idx].width!==width||veils[idx].height!==height)veils[idx]=K.surface(width,height);
 const cv=veils[idx],b=cv.getContext('2d');b.save();b.clearRect(0,0,width,height);
 b.scale(1/step,1/step);b.translate(-x,-y);
 zoutW=width*step;zoutH=height*step;
 const speed=front?17.6:8.3,off=hash(w.seed,4,83)*1762,drift=speed*t+3*sin(t*.42)+off;
 const night=smooth(sat(air.night));
 for(let i=0;i<=1;i++){
  const tex=mistSheets[i],a=i?night:1-night;
  if(a<.002)continue;
  hazeSheet(b,tex,a,x,y,front?3.8:3.05,front?2.44:2.12,drift,71*idx+sin(t*.19)*7+speed*t*.11);
  if(!low&&!front)hazeSheet(b,tex,.32*a,x,y,1.7,1.13,t*12.7+off*.3,240+t*1.75);
 }
 b.globalCompositeOperation='destination-in';b.globalAlpha=1;
 // One continuous mask, not a sequence of destination-in operations.
 if(!foam||foam.width!==width||foam.height!==height)foam=K.surface(width,height);
 const f=foam.getContext('2d');f.save();f.clearRect(0,0,width,height);f.scale(1/step,1/step);f.translate(-x,-y);
 for(let j=floor(y/384);j*384<y+zoutH;j++)for(let i=floor(x/384);i*384<x+zoutW;i++)f.drawImage(humidity(i,j,w),1,1,64,64,384*i,384*j,384,384);
 f.restore();b.setTransform(1,0,0,1,0,0);b.drawImage(foam,0,0);b.restore();
 c.save();c.imageSmoothingEnabled=true;c.globalAlpha=sat(power*(front?.14:.44)*(1-air.night*.12));c.drawImage(cv,x,y,zoutW,zoutH);c.restore()
}
function touchesRoad(x,y,w=world){
 if(w?.country&&(x<0||x>=2400||y<0||y>=1600)){
  const p=Country32.planAt(x,y);
  return !!p&&Country32.roadGap(x,y,p.roads,14)<-6
 }
 if(x>=0&&x<2400&&y>=0&&y<1600)return !!terrain&&(terrain[floor(y/2)*1200+floor(x/2)]<23);
 const i=floor(x/800),j=floor(y/800);
 return min(abs(x-i*800-Wild30.lane(y,2+i)),abs(y-j*800-Wild30.lane(x,7+j)))<42
}
function wetGround(c,s){
 const {camX,camY,vw,vh,air,lamps,t,low}=K;
 const power=air.rain;
 if(power<.002)return;
 c.save();
 const w=s.world;
 // Water first collects in compacted ground. Same dents at every time of day.
 for(let j=floor((camY-52)/320);j*320<camY+vh+52;j++)for(let i=floor((camX-84)/320);i*320<camX+vw+84;i++){
  const key=coords(i,j);let a=wetTiles.get(key);
  if(!a){
   a=[];wetTiles.set(key,a);
   for(let n=0;n<28;n++){
    const x=i*320+floor(hash(i*54+n,j,w.seed+77)*320),y=j*320+floor(hash(i,j*829+n,w.seed+578)*320);
    if(!touchesRoad(x,y,w)||O27World.water(x,y,w))continue;
    if(abs(y-1180)<79&&abs(x+1360)<176||abs(y-380)<78&&abs(x-1040)<208)continue;
    if(a.some(p=>abs(p.x-x)<56&&abs(p.y-y)<12))continue;
    const u=hash(x,y,733),sz=9+u*20;
    const lines=[],ry=2+round(u*3),phase=hash(y,x,732)*7;
    for(let d=-ry;d<=ry;d++){
     const span=sz*Math.sqrt(1-d*d/(ry+.6)**2)*(.8+.21*hash(x+d,y,311));
     const offset=3*sin(d*.77+phase)+sin(3*phase)*2*d;
     const left=round(offset-span),right=round(offset+span);
     if(touchesRoad(x+left,y+d*2,w)&&touchesRoad(x+right,y+d*2,w))lines.push([left,d*2,right-left])
    }
    if(lines.length>=3)a.push({x,y,u,sz,lines})
   }
   if(wetTiles.size>62)wetTiles.delete(wetTiles.keys().next().value)
  }
  for(let n=0;n<a.length;n++){
   const {x,y,sz,u,lines}=a[n];
   if(x<camX-55||x>camX+vw+55||y<camY-11||y>camY+vh+11||low&&n%2)continue;
   const v=sin(u*11+t*2.12),len=sz*(.79+.21*power);
   c.globalAlpha=power*(.16+.14*u);
   for(const [dx,dy,span] of lines)K.box(x+dx,y+dy,span,2,dy>2?'#92b9c5':'#375a6d');
   c.globalAlpha=power*(.21+.16*v);
   K.box(x-len*.45+v*2,y+1,len*.75,2,'#c2dee8');K.box(x+len*.35,y-3,len*.27,1,'#d1e9ee');
   K.box(x-len*.66,y+3,len*.29,1,'#bfd5d9')
  }
 }
 // Narrow warm reflections break up across wet stones under the actual lamps.
 if(air.night>.1)for(const l of lamps){
  const x=l.x,y=l.y+(l.house?70:l.bridge?70:90);
  if(x<camX-55||x>camX+vw+55||y<camY-131||y>camY+vh+20)continue;
  for(let i=1;i<16;i++){
   const k=hash(x+i,y,41),f=i/16,yy=y+i*5;
   if(k<.24||!touchesRoad(x,yy,w)&&!O27World.water(x,yy,w))continue;
   c.globalAlpha=power*(1-f)*air.night*(.25+.22*sin(3*t+k*44));K.box(x-12*k+3*sin(k*14+t),yy,k*23,2,'#ffcd83')
  }
 }
 c.restore()
}
// Each emitter describes three successive periods: the descent, impact and
// recovery. Its hash changes only after the final ripple has disappeared.
function rain(c,s,front){
 const {camX:X,camY:Y,vw:W,vh:H,t,low,air}=K,power=air.rain;
 if(power<.001)return;
 const seed=s.world.seed+Number(front)*813,n=front?(low?4:11):(low?11:27),v=front?1.12:1;
 const a=K.air.night,wind=.196+.044*sin(t*.93)+.025*sin(t*1.73);
 const iy=floor((Y-25)/192),ey=floor((Y+H+358)/192),ix=floor((X-34)/192),ex=floor((X+W+132)/192);
 const fall=front?.37:.34,cycle=front?.88:.86;
 c.save();
 for(let layer=0;layer<2;layer++){
  c.beginPath();
  for(let j=iy;j<=ey;j++)for(let i=ix;i<=ex;i++)for(let k=layer;k<n;k+=2){
   const row=i*7919+k,b=j*269-k,u=hash(row,b,seed+3);
   const stamp=t/cycle+u,roundNo=floor(stamp),f=(stamp-roundNo)*cycle;
   if(f>=fall+(front?.022:.387)||hash(row,b,seed+7+roundNo)>.24+.76*power)continue;
   const x=i*192+hash(row,b,seed+roundNo+233)*192,y=j*192+hash(b,row,seed+roundNo+703)*192;
   const slope=wind+.025*(u-.5),amp=(y+t*7)*.013;
   if(f<fall){
    const d=(fall-f)*(620+u*173)*v,xx=x-d*slope,yy=y-d;
    if(xx<X-4||xx>X+W+18||yy<Y-3||yy>Y+H+34)continue;
    const len=(5+u*6+layer*5)*v*(1+.14*sin(amp+2*t));
    c.moveTo(xx,yy);c.lineTo(xx-len*slope,yy-len)
   }else if(!front&&x>=X-14&&x<=X+W+14&&y>=Y-18&&y<=Y+H+18){
    const age=f-fall;
    if(O27World.water(x,y,s.world)){
     if(!low||k%3===0)wetRings.push(x,y,age/.387,u,1)
    }else if(age<.128&&u>.35&&touchesRoad(x,y,s.world))wetRings.push(x,y,age/.128,u,0);
    else if(age<.046&&u>.68)wetRings.push(x,y,age/.046,u,2)
   }
  }
  c.globalAlpha=power*(front?.42:.31)*(layer?.92:.61)*(low?1.23:1);
  c.strokeStyle=a>.45?'#c4d6f7':'#d6f3ff';c.lineWidth=front?(layer?1.32:1.06):(layer?1.07:.84);c.stroke()
 }
 if(!front){
  for(let k=0;k<wetRings.length;k+=5){
   const x=wetRings[k],y=wetRings[k+1],f=wetRings[k+2],u=wetRings[k+3],water=wetRings[k+4];
   if(water===1){
    const r=1+f*(6+7*u);
    c.globalAlpha=power*(1-f)*.69;
    K.oval(x,y,r,r*.42,'#c8ecf6',1.18);
    if(f<.28)K.box(x-1,y-3+f*6,2,3,'#f2ffff')
   }else if(!water){
    c.globalAlpha=power*(1-f)*.66;const d=2+f*5,h=sin(f*PI)*(2+u*3);
    K.box(x-d,y-h,2,2,'#c7e1ed');K.box(x+d,y-h*.72,2,2,'#d4f2ff');K.box(x-2,y,5,1,'#a4c9d7')
   }else{c.globalAlpha=power*.48;K.box(x-1,y-2,2,2,'#c1e5e4')}
  }
  wetRings.length=0
 }
 c.restore()
}
function drip(c,s){
 const {t,camX,camY,vw,vh,houses,air,low}=K;
 if(air.rain<.09||low)return;
 const drop=(x,y,d,z)=>{
  const u=frac(t*(1.1+z*.56)+z*41);
  if(u>.69)return;
  if(u<.57){
   const f=u/.57;
   c.globalAlpha=air.rain*(.45+.17*z);K.box(x+f*4,y+f*f*d,1.6,2+6*f,'#b8e5ee')
  }else{
   const f=(u-.57)/.12;c.globalAlpha=air.rain*(1-f)*.68;
   K.box(x+4-f*6,y+d-3*sin(f*PI),2,2,'#d4efff');K.box(x+4+f*8,y+d-4*sin(f*PI),2,2,'#d4efff')
  }
 };
 c.save();
 for(const o of houses){
  if(o.x<camX-180||o.x>camX+vw+180||o.y<camY||o.y>camY+vh+260)continue;
  for(let k=0;k<5;k++){
   const z=hash(o.x+k,o.y,173),x=o.x+(k%2?-1:1)*(o.style?125:107)+z*15;
   drop(x,o.y-(o.style?130:107),o.style?136:112,z)
  }
 }
 for(const o of s.world.objects)if(o.type==='tree'&&!o.broken&&o.x>camX-145&&o.x<camX+vw+145&&o.y>=camY&&o.y<=camY+vh+164){
  const z=hash(o.x,o.y,s.seed);if(z<.21)continue;
  drop(o.x+(z<.62?-1:1)*(53+z*51),o.y-86-z*34,87+z*34,z)
 }
 c.restore()
}
function breeze(c,s){
 const {camX:x,camY:y,vw:w,vh:h,t,low,air}=K;
 if(low||air.rain>.92)return;
 const amount=(1-air.rain)*(1-.68*air.fog),wind=24*t+sin(t*.89)*7;
 c.save();
 for(let j=floor((y-64)/209);j*209<y+h+72;j++)for(let i=floor((x-wind-90)/267);i*267<x+w-wind+76;i++){
  for(let n=0;n<3;n++){
   const a=hash(i*31+n,j,s.seed+91),b=hash(i,j*11+n,s.seed+910);
   const xx=i*267+a*267+wind+24*sin(a*25+t*.84),yy=j*209+b*209+24*sin(t*.68+a*32);
   if(xx<x-14||xx>x+w+14||yy<y-16||yy>y+h+16)continue;
   const f=sin(a*69+1.7*t+sin(t*.53));if(f<.21)continue;
   c.globalAlpha=amount*(f-.21)*(.42+.54*air.night);
   if(air.night>.45&&f>.72)K.aura(xx,yy,14,'#ffc954',.55);
   K.box(xx,yy,2+(b>.62),2,air.night>.5?'#ffea86':'#fff7c9')
  }
 }
 // Leaves originate from a particular tree, riding a gust into the clearing.
 for(const o of s.world.objects)if(o.type==='tree'&&!o.broken&&o.x>x-306&&o.x<x+w+98&&o.y>y-59&&o.y<y+h+205){
  const z=hash(o.x,o.y,84),u=frac(t*(.11+.066*z)+z*10);
  if(u>.62||z<.26)continue;
  const f=u/.62,a=o.x+z*115-70+f*178+sin(9*f+z)*24,b=o.y-157+f*171+16*cos(f*8+z*19);
  c.globalAlpha=amount*.83*sin(f*PI);
  K.box(a,b,3+3*abs(cos(17*f)),2,o.variant===4?'#d98942':'#b8cf75');
  K.box(a+2,b+2*sin(22*f),3,2,o.variant===4?'#f6af43':'#89ae4f')
 }
 c.restore()
}
function ground(c,s){
 if(s.world!==world||terrain!==terrainStamp){
  world=s.world;terrainStamp=terrain;fogTiles.clear();wetTiles.clear()
 }
 wetGround(c,s);fog(c,s.world,false);rain(c,s,false)
}
function air(c,s){breeze(c,s);fog(c,s.world,true);drip(c,s);rain(c,s,true)}
g.Weather32={init,ground,air,setRoads:r=>terrain=r};
})(window);
