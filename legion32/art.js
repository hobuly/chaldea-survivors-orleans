(function(){
'use strict';
const TAU=Math.PI*2,{sin,cos,round,abs,min,max,floor}=Math,clamp=(x,l,h)=>min(h,max(l,x));
const A={},pictures=['bestiary','bridge','village','props','orleans','dead_tree','dragon','stone_wall','cart_wreck','banner_torn','column_ruin','ruin_arch','brazier','church_far'];
const ready=Promise.all([OrleansBoot.bind(A,pictures,'assets/'),CS.Motion23.ready]);
const cuts=[[19,25,482,461],[517,66,491,406],[1026,65,493,390],[16,547,405,430],[495,529,489,421],[1015,547,503,434]];
let c,land,wref,low,t,debug,camX,camY,vw,vh,zoom;
const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))};
function oval(x,y,w,h,col,edge=0){c.beginPath();c.ellipse(x,y,max(0,w),max(0,h),0,0,TAU);if(edge){c.strokeStyle=col;c.lineWidth=edge;c.stroke()}else{c.fillStyle=col;c.fill()}}
function path(pts,color,width=1,fill=false){c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);if(fill){c.fillStyle=color;c.fill()}else{c.lineWidth=width;c.strokeStyle=color;c.stroke()}}
function label(s,x,y,size,color='#fff8dc'){c.font='bold '+size+'px "Microsoft YaHei",sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#0d1729cf';c.strokeText(s,x,y);c.fillStyle=color;c.fillText(s,x,y)}
function star(x,y,r,color){box(x-r,y-1,2*r+1,2,color);box(x-1,y-r,2,r*2+1,color);box(x-2,y-2,5,5,'#fff7db')}
function art(n,x,y,w,h){if(typeof n==='number')c.drawImage(A.orleans,...cuts[n],round(x-w/2),round(y-h),w,h);else c.drawImage(A[n],round(x-w/2),round(y-h),w,h)}
// Draw the landscape on a 2-world-unit grid. All ambient motions sample the chapter clock.
let air,meadow=[],reeds=[],lamps=[],houses=[],foam=[],riverMask,waterLine,riverView,wind=0,dusk=0,night=0,shade,shadeKey='',rseed;
const roll=()=>((rseed=(Math.imul(rseed,1664525)+1013904223)>>>0)/4294967296);
function surface(w,h){const z=document.createElement('canvas');z.width=w;z.height=h;return z}
function scratch(z,fn){let old=c;c=z.getContext('2d');c.save();c.imageSmoothingEnabled=false;fn();c.restore();c=old;return z}
function stampOval(x,y,w,h,col){for(let j=-h;j<=h;j++){const a=round(w*Math.sqrt(1-j*j/h/h));box(x-a,y+j,a*2,1,col)}}
function beam(x,y,bx,by,size,col){
 const n=Math.ceil(max(abs(bx-x),abs(by-y)));for(let i=0;i<=n;i++)box(x+(bx-x)*i/n,y+(by-y)*i/n,size,size,col)
}
const shades32=new Map();
function shadePool(x,y,w,h,col){
 if(!(w>0&&h>0&&c.globalAlpha>.002))return;
 let img=shades32.get(col);
 if(!img){
  img=surface(96,96);const q=img.getContext('2d');
  const g=q.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
  q.fillStyle=g;q.fillRect(0,0,96,96);shades32.set(col,img)
 }
 c.drawImage(img,x-w,y-h,2*w,2*h)
}

// Each cached prop is sampled once on a fixed, world-space pixel grid.
const UNIT=CS.Motion23.worldScale,tiles=[];
const frames=[
 [89,39,382,453,276,326],[538,66,444,427,316,312],[1131,16,286,477,192,342],
 [32,533,503,441,288,253],[575,540,414,438,232,249],[1090,575,330,405,109,134],
 [189,17,154,483,42,127],[527,103,450,374,104,84],[1142,35,242,453,38,73],
 [84,577,366,384,60,68],[574,574,385,393,62,68],[1044,523,440,476,154,168],
 [42,623,438,320,89,64],[505,548,508,392,194,151],[1050,659,447,280,53,32],
 [5,103,507,318,86,52],[580,8,328,472,47,68],[1063,3,463,479,65,69],[84,502,356,510,48,72],[513,484,391,531,79,110],[934,481,600,536,198,178]
];
// Small, reusable sprite variants. Never filter the entire combat surface per soldier.
const statusTiles=new Map();
function moduleAt(i,x,y,width=frames[i][4],height=frames[i][5],filter=''){
 let tile=tiles[i];
 if(!tile){
  const [sx,sy,sw,sh,w,h]=frames[i];
  tile=tiles[i]=scratch(surface(round(w*(i>=15?1.15:.84)),round(h*(i>=15?1.15:.84))),()=>{
   c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
   c.drawImage(i<6?A.village:i<12?A.props:i<15?A.bridge:A.bestiary,sx,sy,sw,sh,0,0,c.canvas.width,c.canvas.height);
  });
 }
 if(filter){
  const key=i+filter;
  if(!statusTiles.has(key))statusTiles.set(key,scratch(surface(tile.width,tile.height),()=>{
    c.filter=filter;c.drawImage(tile,0,0);
    if(!('filter' in CanvasRenderingContext2D.prototype)){
     c.globalCompositeOperation='source-atop';box(0,0,tile.width,tile.height,filter.startsWith('gray')?'#9997bca8':filter.startsWith('sepia')?'#ff4434a8':'#fffdf5c7')
    }
  }));
  tile=statusTiles.get(key)
 }
 c.drawImage(tile,round(x-width/2),round(y-height),width,height)
}
function cover(s,x,y,hw,h){
 const behind=q=>abs(q.x-x)<hw+19&&q.y<=y+1&&q.y>y-h+2;
 if(s.party.some(behind))return .19;
 if(s.world.rescue&&behind(s.world.rescue)||s.enemies.some(q=>q.boss&&behind(q)))return .28;
 if(s.enemies.some(behind)||s.world.soldiers.some(behind))return .55;
 return 1
}
const cache30=new Map;
// 主地表像素副本：在 terrain() 里生成时留存，不回读画布（画过贴图的画布在 file:// 下会被标记跨源）。
let landPix=null;
function outside(z,w){
 if(z.country)return Land32.paint(Country32.tile(w,z.i,z.j),w,landPix);
 let key=w.seed+'_'+z.key,img=cache30.get(key);
 if(img){cache30.delete(key);cache30.set(key,img);return img}
 const {x:X,y:Y,i,j,type}=z,h=Wild30.hash,l=Wild30.lane;
 img=surface(400,400);
 scratch(img,()=>{
  const grass=['#24543f','#2b6141','#336f44','#3d7d46','#488b47','#559c48','#69ae4b','#80bf51','#9bce5b','#b8db6b'];
  const soil=['#6b5246','#7d614d','#917255','#a5845e','#b89768','#cba974','#dcbb83'];
  const wheat=['#7a5a2a','#96692a','#b47c2c','#cf9332','#e5ab3f','#f5c352','#ffdc78'];
  const tint=a=>a.map(s=>parseInt('ff'+s.slice(5)+s.slice(3,5)+s.slice(1,3),16)>>>0),g=tint(grass),b=tint(soil),f=tint(wheat);
  const pix=c.createImageData(400,400),arr=new Uint32Array(pix.data.buffer);
  function noise(step){
   const n=Math.ceil(400/step)+2,u=new Float32Array(n*n);
   for(let a=0;a<n*n;a++)u[a]=h(floor(X/(2*step))+a%n,floor(Y/(2*step))+floor(a/n),w.seed+step)*2-1;
   return (x,y)=>{let a=x/step,b=y/step,p=floor(a),q=floor(b),k=p+q*n;a-=p;b-=q;return (u[k]*(1-a)+u[k+1]*a)*(1-b)+(u[k+n]*(1-a)+u[k+n+1]*a)*b}
  }
  const [grain,clump,patch,hill]=[4,16,40,100].map(noise);
  const row=Array.from({length:400},(_,x)=>l(X+x*2,7+j)/2);
  for(let y=0;y<400;y++){
   let col=l(Y+2*y,2+i)/2;
   for(let x=0;x<400;x++){
    let a=grain(x,y),p=clump(x,y),v=patch(x,y),d=hill(x,y),r=h(X+x,Y+y,w.seed);
    let lt=.9*a+1.2*p+1.55*v+1.9*d+r*.7;
    let gap=min(abs(x-col),abs(y-row[x]))+p*4+a*3+v*4;
    if(z.house&&y>126&&y<row[x]+3)gap=min(gap,abs(x-(z.house.x-X)/2)+15+p*2);
    const wheatField=type===1&&(((x-86+15*sin(y*.03))/77)**2+((y-310)/74)**2<1+.24*p)&&((x+y*.23)%21>2);
    arr[y*400+x]=gap<25+r*3?b[clamp(floor(3.5+lt*.58-(abs(gap-15)<1?1.3:0)),0,6)]:
       wheatField?f[clamp(floor(3.3+lt+.9*sin(x*.27+y*.06)),0,6)]:g[clamp(floor(3.8+lt+(type===2?.65*min(x,y,400-x,400-y,48)/48:0)),0,9)]
   }
  }
  // 城郊接缝：靠主图的一侧向主地表镜像取色，色调与道路自然接上。
  const L=landPix,R=88;
  if(X<2400+2*R&&X+800>-2*R&&Y<1600+2*R&&Y+800>-2*R)for(let y=0;y<400;y++){
   const ly=clamp(floor((Y+2*y)/2),0,799);
   for(let d=0;d<R;d++){
    const edge=(1-d/R)**2*.9,q=floor(d/2);
    const mixAt=(n,lx,lyy,along,limit)=>{
     // Only sample the original land along an actual shared edge. Fade around its four corners.
     const wgt=edge*clamp(1-max(-along,along-limit,0)/R,0,1)**2;
     if(!wgt)return;const src=L[lyy*1200+lx],dst=arr[n];arr[n]=(0xff000000|(round(((src>>16)&255)*wgt+((dst>>16)&255)*(1-wgt))<<16)|(round(((src>>8)&255)*wgt+((dst>>8)&255)*(1-wgt))<<8)|round((src&255)*wgt+(dst&255)*(1-wgt)))>>>0};
    if(i===-1)mixAt(y*400+399-d,q,ly,Y/2+y,799);
    if(i===3)mixAt(y*400+d,1199-q,ly,Y/2+y,799);
    const lx=clamp(floor((X+2*y)/2),0,1199);
    if(j===-1)mixAt((399-d)*400+y,lx,q,X/2+y,1199);
    if(j===2)mixAt(d*400+y,lx,799-q,X/2+y,1199);
   }
  }
  c.putImageData(pix,0,0);
  for(let a=0;a<5400;a++){
   let x=floor(h(a,X,w.seed+Y)*400),y=floor(h(Y,a,w.seed+X)*400),r=h(x,y,w.seed);
   if(min(abs(x-l(Y+y*2,2+i)/2),abs(y-row[x]))<28)continue;
   let straw=type===1&&((x-86+15*sin(y*.03))/77)**2+((y-310)/74)**2<.93;
   let hh=straw?5+r*4:1+r*4;
   box(x,y-hh,1,hh,straw?'#915b21':'#2d664270');box(x+1,y-hh,1,straw?3:2,straw?'#ffcd57':r>.94?'#fff0a0':'#c9e27a8a');
   if(!straw&&r>.97){box(x-2,y,3,2,'#2a5a40');box(x-2,y,2,1,'#fff3b0')}
  }
 });
 cache30.set(key,img);if(cache30.size>24)cache30.delete(cache30.keys().next().value);
 return img
}
function glow30(w,visible){
 const sun=air.day*(1-air.rain*.83)*(1-air.fog*.5),angle=cos(t/480*TAU),dx=angle<0?-1:1;
 if(!low){
  const clear=sun*(.78+dusk*.38);
  for(let x=floor((camX-460)/523);x<=(camX+vw+460)/523;x++)
   for(let y=floor((camY-280)/441);y<=(camY+vh+280)/441;y++){
    let u=Wild30.hash(x,y,w.seed);
    let px=x*523+u*329+40*sin(t*.16+u*21),py=y*441+113+u*145;
    c.save();c.globalAlpha=clear;c.translate(px,py);c.rotate(dx*.54);shadePool(0,0,431,173,'#ffdf7549');
    shadePool(70,9,197,81,'#fff19c30');c.restore();
   }
  for(let o of w.objects)if(o.type==='tree'&&!o.broken&&visible(o,430)){
   c.save();c.translate(o.x,o.y);c.globalAlpha=clear;
   const len=48+111*abs(angle);
   shadePool(dx*len,42,125,58,'#143a3099');
   for(let k=0;k<41;k++){
    const a=sin(o.x+41*k)*114+len*dx+4*sin(wind*1.8+k),b=42+cos(k*79+o.y)*50;
    if(k<18)shadePool(a,b,23+k,13,'#17402f66');
    else {box(a,b,5+k%11,3,'#ffec8e66');box(a+6,b-3,4,3,'#fff8b642')}
   }
   c.restore()
  }
 }
 for(const q of lamps)if((q.house||lamplight>0)&&visible(q,250)){
  const x=q.x,y=q.y+(q.house?70:q.bridge?70:90),power=(.05*air.day+night*.68+.19*dusk+.13*air.rain)*(q.house?1:lamplight);
  c.save();c.globalAlpha=min(1,power*(1+.04*sin(wind*4+x)));
  if(q.house){
   c.save();c.translate(x,y);c.rotate(-.16);
   for(let k=0;k<32;k++){
    const u=k/32;c.globalAlpha=power*.36*(1-u);
    box(-13-18*u,k*3,26+36*u,3,'#ffbe59')
   }
   c.restore()
  }
  aura(x,y+14,q.house?112:150,'#ff9634',.36,.55);aura(x,y+6,70,'#ffba50',.3,.45);
  for(let k=0;k<32;k++){
   let px=x+sin(k*51+x)*k*2.55,py=y+cos(k*11+y)*k*1.07;
   box(px,py,3+8*air.rain,2,air.rain>.4?'#ffdd887a':'#ffd48366')
  }
  c.restore()
 }
 if(camX<1280&&camX+vw>780&&camY<730&&camY+vh>0){
  c.save();c.clip(riverMask);
  for(let k=max(0,floor(camY/4.7)-1);k<min(152,(camY+vh)/4.7+1);k++){
   let y=k*4.7,x=1033+41*sin(y*.01)+sin(k*35)*55+18*sin(wind*1.9+k);
   box(x,y,6+16*(.5+.5*cos(k*5+wind*2)),2,night>.5?'#8edefb8a':dusk>.3?'#ffdb81ae':'#d4ffef99')
  }
  c.restore()
 }
}

let blended30;
function fringe30(){
 blended30=surface(1200,800);
 scratch(blended30,()=>{
  c.drawImage(land,0,0);c.globalCompositeOperation='destination-out';
  for(let i=0;i<1200;i++)for(let k=0;k<4;k++){
   if(k>=2&&i>=800)continue;
   const u=(k<2&&i>411&&i<615&&k===0)?4:24+6*sin(i*.053)+9*cos(i*.083);
   for(let j=0;j<u;j+=2){
    let a=clamp(1-j/u+(Wild30.hash(i,j,k)-.5)*.46,0,1);
    c.globalAlpha=a;
    if(k<=1)box(i,k?798-j:j,1,2,'black');else box(k===2?j:1198-j,i,2,1,'black')
   }
  }
 })
}
let baseLights;
function terrain(s){
 const w=wref=s.world;land=surface(1200,800);rseed=(67949^s.seed^1217)>>>0;meadow=[];lamps=[];houses=[];reeds=[];foam=[];shadeKey='';
 houses=w.buildings||[];
 const W=1200,H=800,road=new Uint8Array(W*H);road.fill(200);
 for(let [a,b] of w.roads){
  for(let j=0;j<=220;j++){
    const [xx,yy]=O27World.roadAt(a,b,j/220,w),x=round(xx/2),y=round(yy/2);
    const bias=a==="forest"&&b==="camp"?11:0;
    for(let v=-52;v<=52;v++)for(let u=-52;u<=52;u++){if(x+u<0||x+u>=W)continue;let at=(y+v)*W+x+u,d=bias?(Math.sqrt(u*u+v*v)+bias)**2:u*u+v*v;if(d<road[at]*road[at])road[at]=round(Math.sqrt(d))}
  }
 }
 for(const lane of w.lanes||[])for(let i=1;i<lane.length;i++){
  const outer=lane[0][0]===0||lane[0][0]===2400||lane[0][1]===0||lane[0][1]===1600;
  const a=lane[i-1],b=lane[i];
  for(let k=0;k<=12;k++){
   const x=round((a[0]+(b[0]-a[0])*k/12)/2),y=round((a[1]+(b[1]-a[1])*k/12)/2);
   for(let j=-20;j<=20;j++)for(let l=-20;l<=20;l++){
    if(x+l<0||x+l>=W||y+j<0||y+j>=H)continue;const idx=(y+j)*W+x+l;road[idx]=min(road[idx],round(Math.sqrt(j*j+l*l))+(outer?min(10,i):12))
   }
  }
 }
 Weather32.setRoads(road);
 const bank=w.weather==='昨夜下雨'?77:w.weather==='旱天'?41.5:57.5;
 waterLine=y=>520+27.5*sin((y-190)/57.5);
 riverMask=new Path2D();riverView=surface(256,360);
 scratch(land,()=>{
 const g=['#24543f','#2d6642','#387846','#458a47','#559c48','#69ae4b','#80bf51','#9bce5b','#b8db6b'];
 const mud=['#6b5246','#7d614d','#917255','#a5845e','#b89768','#cba974','#dcbb83'];
 const field=['#5e4a2c','#765a2e','#8f6c31','#a88035','#c0943a','#d6a842','#e9bd50','#f8d266'];
 const G=c.createImageData(W,H),data=new Uint32Array(G.data.buffer),color=hex=>parseInt('ff'+hex.slice(5,7)+hex.slice(3,5)+hex.slice(1,3),16)>>>0;
 const grass=g.map(color),soil=mud.map(color),hay=field.map(color);
 const patches=[4,12,28,77,166].map(step=>{
   let len=Math.ceil(W/step)+2,buf=Float32Array.from({length:len*(Math.ceil(H/step)+2)},()=>roll()*2-1);
   return (x,y)=>{let u=x/step,v=y/step,a=floor(u),b=floor(v),n=b*len+a;u-=a;v-=b;return (buf[n]*(1-u)+buf[n+1]*u)*(1-v)+(buf[n+len]*(1-u)+buf[n+len+1]*u)*v}
 });
 const [small,tuft,mid,large,cloud]=patches;
 const coverType=new Uint8Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const n=y*W+x,h=small(x,y),u=tuft(x,y),v=mid(x,y),a=large(x,y),b=cloud(x,y),d=road[n]+6*u+3*h+8*v;
  const light=(.7*h+1.1*u+1.3*v+1.9*a+1.8*b+roll()*.48);
  const strip=O27World.fieldAt(x*2,y*2,w);
  let k=w.country?Verge32.lawn(.52*h+.8*u+1.16*v+1.48*a+1.14*b,.17,u,max(0,1-((x-226)/254)**2-((y-191)/216)**2)):grass[clamp(floor(3.6+light),0,8)];
  if(road[n]<14||d<25+roll()*3){
   coverType[n]=4;
   let tire=abs(d-16)<1.6&&a>-.5;
   k=soil[clamp(floor(3.6+light*.59-(d>26?1:0)-(tire?1:0)),0,6)]
  }else if(strip&&d>29){k=hay[clamp(floor(1.2+strip*.7+light),0,6)];coverType[n]=1}
  else if(d>37&&d<93&&roll()<.057||d>=93&&roll()<.025)meadow.push([x*2,y*2,false,3+roll()*7,roll()]);
  if(strip&&d>29&&roll()<.23)meadow.push([x*2,y*2,true,8+roll()*11,roll()]);
  data[n]=k
 }
 if(w.country)Verge32.detail(data,W,H,0,0,coverType,w.seed);
 c.putImageData(G,0,0);landPix=data.slice();
 for(let i=0;i<18000;i++){
  let x=floor(roll()*1200),y=floor(roll()*800),d=road[y*1200+x];
  // Keep the old seed sequence for vegetation and reeds when skipping a road.
  if(d<26){if(roll()<.4)roll();continue}
  if(roll()<.82)continue;
  for(let j=0;j<3;j++){let u=x+roll()*5,h=roll()*4;box(u,y-h,1,h,'#2d66427a');box(u+1,y-h-1,1,2,roll()>.06?'#d4e88680':'#fff3a8')}
 }
 for(let [x,y,h,v] of meadow)if(h){box(x/2,y/2-v/2,1,v/2,'#8a5a26');box(x/2,y/2-v/2,1,3,'#e0a843')}
 meadow=meadow.filter((a,i)=>(a[2]?i%7===0:i%3===0)&&!(a[1]<730&&abs(a[0]-waterLine(a[1]/2)*2)<bank*2+9));
 for(let j=0;j<(w.country?0:225);j++){
  let x=round(roll()*1200),y=round(roll()*800);
  if(road[y*1200+x]<47||x>407&&x<630&&y<367||O27World.fieldAt(x*2,y*2,w))continue;
  let h=14+roll()*25;
  stampOval(x,y,h,h*.42|0,'#17402f66');for(let i=0;i<68;i++){
   let a=roll()*TAU,r=roll()*h,xx=x+cos(a)*r,yy=y+sin(a)*r*.44,z=roll()*5;
   box(xx,yy-z,5,z+2,g[floor(roll()*3)]);box(xx,yy-z,4,2,g[3+floor(roll()*3)]);if(i%6===0)box(xx+1,yy-z-2,1,2,i%12?'#ffd166':'#fff1c2')
  }
 }
 for(let y=0;y<355;y++){
  if(y>=157&&y<223||y===0)continue;
  const bank=O27World.riverWidth(y*2,w)/2,x=waterLine(y),l=round(x-bank),r=round(x+bank);
  riverMask.rect(l*2,y*2,(r-l)*2,2);
  box(l-5,y,r-l+10,1,'#152434');box(l,y,r-l,1,'#427278');
  let depth=clamp(round((355-y)*.28),0,min(14,bank-1));
  for(let k=0;k<depth;k++)box(l+k,y,r-l-2*k,1,['#467779','#3b6f79','#315e70','#29576c','#255069','#204665','#1d405b'][min(6,k>>1)]);
  if(depth>5)box(l+depth,y,r-l-2*depth,1,['#1d405b','#224961','#295371'][clamp(floor(1.5+mid(x,y)*1.6),0,2)]);
  for(let j of [l,r]){if(roll()<.45){let xx=j+roll()*8-5;box(xx,y,3,2,'#343d44');box(xx,y-1,3,1,'#718579')}
   if(roll()<.22)reeds.push({x:j*2+roll()*15-7,y:y*2,h:roll()*18+12})}
  for(let j=0;j<2;j++)foam.push([l*2+roll()*bank*4,y*2,roll()*12,roll()*12+3]);
 }
 const end=round(bank+29),left=520-end,right=520+end;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.drawImage(A.bridge,465,205,606,250,left,151,end*2,79);
 c.restore();
 for(let x of [left+6,right-6])for(let y of [157,222])lamps.push({x:x*2,y:y*2-70,bridge:true});
 for(let [x,y] of [[1338,981],[1003,875],[1500,1088],[1950,1292],[365,664],[1465,316],[1965,558],[2248,711],[542,302]])lamps.push({x,y:y-90});
 for(let h of houses){
  shadePool(h.x/2+10,h.y/2-3,92,27,'#081523e6');
  for(let dx of [-65,65])lamps.push({x:h.x+dx,y:h.y-70,house:true})
 }
 });
}
const glows=new Map;
function aura(x,y,r,col,a=.5,ratio=1){
 let img=glows.get(col);if(!img){img=surface(96,96);scratch(img,()=>{
  let g=c.createRadialGradient(48,48,0,48,48,48);
  for(let [f,p] of [[0,'ff'],[.11,'ac'],[.36,'52'],[.72,'17'],[1,'00']])g.addColorStop(f,col+p);
  c.fillStyle=g;c.fillRect(0,0,96,96)
 });glows.set(col,img)}
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=a;c.drawImage(img,round(x-r),round(y-r*ratio),r*2,2*r*ratio);c.restore()
}
let lamplight=0;
function phase(time){
 // One readable change of light through the chapter, with a warm return at dawn.
 dusk=air.dusk;night=air.night;wind=floor(time*12)/12;
 // Use the sun's elevation even in rain. The lanterns fade through
 // twilight, reaching their original brightness at sunset.
 const u=clamp((night-.12)/.38,0,1);lamplight=u*u*(3-2*u);
}
function grassMotion(visible){
 c.save();c.globalAlpha=1-night*.62; // 夜里草叶并入地面，不留满地亮斑
 for(let [x,y,h,sz,v] of meadow){
  if(x<camX-22||x>camX+vw+22||y<camY-10||y>camY+vh+23)continue;
  const wave=sin(x*.012-wind*2.1+y*.006+v*.56),gust=sin(x*.026+y*.01-wind*2.7);
  let dx=round((wave+1.1)*1.65+gust*1.3),k=round(sz+2*gust);
  if(h){
   box(x,y-k*.46,2,k*.46,'#805026');box(x+dx*.5,y-k*.76,2,k*.36,'#a47935');
   box(x+dx,y-k,3,6,wave>0?'#e89e42':'#c7802b');
   box(x+dx+1,y-k,2,3,wave>.63?'#ffe293':'#edb64f')
  }else{
   box(x,y-k/2,2,k/2,'#1e3837');box(x+dx*.5,y-k,2,k*.5, v>.86?'#b99a57':wave>.47?'#7e995e':'#536d4c');
   if(v>.963)box(x+dx*.5-1,y-k-1,4,2,'#ffd78b')
  }
 }
 c.restore()
}
function canopy(o){
 const i=o.variant||(o.uid%4===0?4:3),k=.88+abs((o.uid*3)%7)*.023;
 c.save();c.scale(k,k);c.transform(1,0,-.022-.012*sin(wind*1.3+o.x*.01)-.007*sin(wind*2.9+o.x),1,0,0);
 moduleAt(i,0,5);
 if(!low)for(let j=0;j<6;j++){
  const a=wind*.27+j/6+o.x*.32,f=frac(a);
  const x=sin(31*j+o.x)*74+24*f+8*sin(11*f),y=-144+f*151;
  if(f>.11&&f<.9)box(x,y,3,2,i===4?'#ffad53bb':'#c6dc86a0');
 }
 c.restore()
}
function smoke(x,y,seed){
 const step=floor(t*11)/11;
 for(let i=0;i<23;i++){
  let a=(step*.27+seed+i/23)%1,r=3+8*a;
  c.save();c.globalAlpha*=.31*(1-a);box(x+31*a+8*sin(6*a+seed+step)+cos(i)*5,y-a*76,r*1.45,r,'#abb1bb');c.restore()
 }
}
// The original atlas includes a burning wick. A small glass inset covers
// only the luminous panes, leaving the iron, finial and masonry untouched.
let dayGlass;
function unlitGlass(){
 if(dayGlass)return dayGlass;
 return dayGlass=scratch(surface(22,20),()=>{
  for(let y=0;y<20;y++){
   const inset=y<3?0:y<11?1:2;
   box(inset,y,22-inset*2,1,y<2||y>=18?'#453338':'#342d37');
   if(y<2||y>=18)continue;
   box(2+inset,y,3,1,y<9?'#637989':'#445864');
   box(16-inset,y,4,1,y<9?'#5a6973':'#3e4955');
   box(7,y,8,1,y<4?'#667686':y<10?'#718d9c':y<16?'#536772':'#3a485b');
  }
  box(6,2,1,16,'#73583e');box(15,2,1,16,'#2f2734');
  box(7,4,2,5,'#a7c7cf');box(9,4,2,2,'#c0d2cf');box(11,13,3,1,'#718c93');
  for(let i=0;i<8;i++){
   const d=round(i*.46);
   for(let y of [2+i,17-i]){
    box(7+d,y,1,1,'#4c4143');box(14-d,y,1,1,'#4c4143');
    box(3+round(i*.26),y,1,1,'#463b3c');box(18-round(i*.26),y,1,1,'#463b3c')
   }
  }
  box(10,13,2,4,'#aa9d80');box(10,12,1,1,'#3d3234');
  box(9,17,4,1,'#372d35')
 })
}
function lightPost(x,y,id,bridge=false){
 const w=bridge?33:42,h=bridge?101:127,left=round(x-w/2),top=round(y+(bridge?70:90)-h);
 moduleAt(6,x,y+(bridge?70:90),w,h);
 if(lamplight<1){
  c.save();c.globalAlpha*=1-lamplight;
  c.drawImage(unlitGlass(),left+round(w*.26),top+round(h*.24),round(w*.52),round(h*.158));c.restore()
 }
 if(!lamplight)return;
 c.save();c.globalAlpha*=lamplight;
 const pulse=sin(id+wind*4.1)+sin(2*id+wind*8.3);
 aura(x,y,53+pulse*3,'#ff8831',.45+.055*pulse);aura(x,y,18,'#ffcb4e',.46,1.3);
 if(!low)for(let i=0;i<3;i++){const q=frac(wind*.55+i*.333+sin(id));box(x+sin(i*11+wind+q)*9+q*11,y-8-34*q,2,2,q<.65?'#ffbd64':'#e8904e55')}
 c.restore()
}
function hamlet(h){
 const {x,y,style:i}=h;c.save();c.translate(x,y);
 if(!low)smoke(i?99:87,i?-303:-320,x);
 moduleAt(i,0,6);
 for(const [dx,dy] of i?[[8,-177],[-61,-71],[-126,-102]]:[[-61,-70],[67,-70],[-14,-183],[30,-183]]){
  aura(dx,dy,32,'#ff992d',(.23+.07*sin(wind*3+x+dx))*min(1,night+dusk*.7+air.rain*.3))
 }
 c.restore()
}
function river(s,visible){
 if(camX>1320||camX+vw<775||camY>740||camY+vh<0)return;
 c.save();c.clip(riverMask);
 // Mirrored poses are reflected around their own foot, then broken into flowing scanlines.
 scratch(riverView,()=>{
  c.clearRect(0,0,256,360);c.scale(.5,.5);c.translate(-780,0);
  for(let l of lamps)if(l.bridge&&l.y>330){
   const yy=l.y+70;
   let xx=l.x+9;box(xx-7,yy+20,14,24,'#493839');box(xx-4,yy+29,8,15,'#506571');
   if(lamplight){c.save();c.globalAlpha=lamplight;box(xx-4,yy+29,8,15,'#ffc95a');aura(xx,yy+32,44,'#ffb542',.64,1.35);c.restore()}
  }
  for(let o of s.world.objects)if(!o.out&&o.type==='tree'&&o.x>762&&o.x<1300&&o.y<721&&!o.broken){
   c.save();c.translate(o.x,o.y);c.scale(1,-.76);canopy(o);c.restore()
  }
  for(let m of s.party)if(m.x>715&&m.x<1370&&m.y<735){
   c.save();c.translate(round(m.x),round(m.y));c.scale(UNIT,-.78*UNIT);
   CS.Motion23.stamp(c,m.defId,CS.Motion23.pose(s,m),0,0);c.restore()
  }
  if(!low)for(const e of s.enemies)if(e.x>770&&e.x<1320&&e.y<700&&e.y>camY-85&&visible(e,10)){
   c.save();c.translate(0,e.y*1.77);c.scale(1,-.77);creature(e,s,true);c.restore()
  }
 });
 c.globalAlpha=.65;for(let i=max(0,2*floor(camY/4)-2);i<min(355,(camY+vh)/2+1);i+=2){
  const d=round(2*sin(wind*4+i*.55)+2*sin(wind*2+i*.11)+sin(i*23+wind*7));
  c.drawImage(riverView,0,i,256,2,780+2*d,i*2,512,4)
 }
 c.globalAlpha=1;
 for(let [x,y,k,w] of foam){if(y<camY-5||y>camY+vh)continue;const v=sin(wind*1.9+k+y*.1);if(v>.12)box(x+v*4,y,round(w*v),2,v>.97?'#b8f5dfd4':v>.77?'#94daca97':'#83dacc55')}
 for(let a of s.party)if(O27World.water(a.x,a.y,s.world)){
  for(let i=0;i<3;i++){
   let u=(t*1.2+i/3)%1;c.globalAlpha=.7*(1-u);let v=a.moving?u*61:0;
   oval(a.x-v*cos(a.angle),a.y-v*sin(a.angle),u*43+5,u*22+3,'#bcf6f5',2)
  }
 }
 c.restore();
 for(let {x,y,h} of reeds){if(y<camY-3||y>camY+vh+40)continue;
  const v=round(sin(wind*2+y*.01)*3);
  for(let j=0;j<3;j++){box(x-2+j*3,y-h*.55,2,h*.55,'#244237');box(x-2+j*3+v*.5,y-h,2,h*.55,j?'#648259':'#819153')}
  box(x+v*.5,y-h-5,3,7,'#d89241')
 }
}
function atanSun(t){return Math.atan2(.46,cos(t/480*TAU))}
function weather(s,visible){
 let w=s.world,hero=s.party[0];
 // Warm sunlight and cool shadows vary independently from the friendly and hostile FX.
 // 草与麦改由 Art30 的草木层按行排序绘制（见 drawables 的 kind 9），这里不再画贴地草。
 river(s,visible);
 if(w.country)Land32.water(s,visible);
 for(let o of w.objects)if(!o.broken&&!o.fixture&&visible(o,365)){
  let r=o.type==='tree'?109:o.type==='tower'?107:o.type==='cart'?50:26;
  if(o.type!=='crack'){
   c.save();c.translate(o.x,o.y);c.rotate(atanSun(t));shadePool(r*.72,0,r*(1.12+dusk*.89),r*.49,'#143a30a6');c.restore()
  }
 }
 // 云影改到草木与人物之后统一画（Art30.clouds），这样云影会连人带草一起压暗。
 c.fillStyle='rgba(18,24,62,'+(.035+night*.4+air.rain*.095)+')';c.fillRect(camX,camY,vw+2,vh+2);
 if(!low){
  for(let i=0;i<4;i++){
   let x=(i*589+wind*4)%2480,y=i*183+155;
   c.save();c.translate(x,y);c.rotate(-.67);c.globalAlpha=.72*dusk;shadePool(0,0,735,217,'#ff9d3433');c.restore()
  }
 }
 for(let q of lamps)if((q.house||lamplight>0)&&visible(q,165)){
  const intensity=(.045+.035*sin(wind*4.2+q.x)+.26*night+.08*air.rain)*(q.house?1:lamplight);
  aura(q.x,q.y+39,q.house?92:124,'#ff923c',intensity,.67);

 }
 for(let m of s.party){
  if(night>.08)aura(m.x,m.y-10,m===hero?99:69,'#fdb66e',(m===hero?.13:.065)*night,.62);
  if(!low&&m.moving&&!O27World.water(m.x,m.y,w)){
   for(let j=0;j<8;j++){let v=frac(t*2.42+j*.19),q=8+v*42,x=m.x-q*cos(m.angle)+sin(j*5)*8,y=m.y-q*sin(m.angle)-v*13;
    box(x,y,2+(j%3),2,air.rain>.28?(v<.38?'#c2e5eda4':'#96c7d14c'):v<.33?'#ffda9785':v<.6?'#e3b07168':'#c3915b32')
   }
  }
 }
}
function sky(s){
 Weather32.air(c,s);
 const key=round(vw)+'/'+round(vh);
 if(shadeKey!==key){shadeKey=key;shade=surface(512,288);
  scratch(shade,()=>{c.scale(1,288/512);let g=c.createRadialGradient(256,256,86,256,256,353);g.addColorStop(0,'#0d102000');g.addColorStop(.7,'#10132130');g.addColorStop(1,'#080e235c');c.fillStyle=g;c.fillRect(0,0,512,512)})
 }
 c.globalAlpha=1-air.day*.55;c.drawImage(shade,camX,camY,vw,vh);c.globalAlpha=1
}
function turret(o){
 moduleAt(2,0,5);
 aura(0,-165,37,'#ffa351',.21+.05*sin(wind*3));
}
function pennant(x,y){
 box(x,y-91,3,91,'#372f33');box(x,y-95,5,6,'#ffd279');
 for(let i=0;i<20;i++){
  const dy=round(3*sin(i*.37-3*wind)),h=21-floor(i/3);
  box(x+3+i*2,y-90+dy,2,h,'#24558d');box(x+3+i*2,y-90+dy,2,2,'#e6b256');
  if(i>3&&i<11)box(x+3+i*2,y-82+dy-(i===7?5:0),2,i===7?12:3,'#fff4c0')
 }
}

const sparks={jalter:['#871537','#f44364','#ffda9e'],
 medusa:['#8c42ca','#e699ff','#fff3ff'],jeanne:['#e08f33','#ffda80','#fffbe6'],
 artoria:['#1456bf','#66ceff','#fff7ca'],alter:['#ae0b49','#ff4762','#ffd784'],
 castoria:['#1198a2','#6dfff3','#fffbc1'],kiyohime:['#db451d','#ff9935','#fff595'],
 elizabeth:['#aa368f','#ff76dc','#f8f4ff'],marie:['#d96a9e','#ffaacb','#fff6db']
};
const frac=x=>x-floor(x);
function shard(x,y,d,r,col){
 const a=cos(d),b=sin(d);
 for(let j=0;j<r;j+=2){let k=j>r*.59?2:3;box(x+a*j,y+b*j,k,k,col)}
}
function gem(x,y,w,h,col,fill=false){
 path([x-w,y,x,y-h,x+w,y,x,y+h,x-w,y],col,1.5,fill)
}
function glint(x,y,v,col){
 aura(x,y,4*v,col,.34);
 for(let sign of [-1,1]){
  box(x-1,y+sign*v*.73,2,v*.48,col);box(x+sign*v*.61,y-1,v*.42,2,col)
 }
 box(x-v/2,y-1,v,2,col);box(x-1,y-v*.6,2,v*1.3,'#fffde7');box(x-2,y-2,4,4,'#fffdea')
}
function dustArc(r,a,b,col,k=1,seed=0){
 for(let j=0,n=min(160,max(9,round(abs(b-a)*r/3)));j<n;j++){
  const f=j/n,z=a+(b-a)*f,len=r+sin(j*15.7+seed)*k;
  if(sin(j*4.35+seed*2)>-.71)box(cos(z)*len,sin(z)*len,2,2,col)
 }
}
// The same foot pivot is used for both forms. The boss never runs on a timer.
function blackFlag(m,p,front,boss=false){
 const elapsed=t-(m.npAt??-10),burst=elapsed>=0&&elapsed<.55,lit=m.empowered;
 const step=floor(t*10),move=m.moving,side=p.flip?-1:1;
 c.save();c.scale(side,1);
 const shade=boss?'#e73538':'#aa325e',mid=boss?'#ff8736':'#ff5081',hi=boss?'#fff3ac':'#f7bcff';
 if(!front){
  if(!low)aura(-17,-44,64,boss?'#f33617':'#c02d78',lit?.53:.23,.76);
  if(boss){
   oval(0,0,38,9,'#301430cf');oval(0,0,35,8,'#ff6039',1.5);
   for(let j=0;j<3;j++)path([-8+8*j,-157-4*(j%2),-4+8*j,-150,8*j-8,-144,8*j-12,-150,8*j-8,-157-4*(j%2)],j===1?'#ffe9ad':'#ff6039',1.6,true)
  }
  if(lit){
   for(let s of [-1,1]){
    c.save();c.scale(s,1);
    const h=round(3*sin(step*.44));
    const pts=[15,-56,28,-78,45,-91,54,-116+h,56,-99+h,86,-127+h,77,-107+h,73,-86,65,-91,59,-87,55,-72,47,-79,40,-74,35,-60,26,-66,17,-42];
    path(pts,'#210e24e0',0,true);path(pts,'#a93748',1.4);
    for(let j=0;j<3;j++){
     const tx=73-j*19,ty=-86+j*13;
     path([18,-56,49,-89,tx,ty,tx+2,ty-11,51,-94],'#701035',0,true);
     path([49,-91,tx,ty],j===1?'#f3753e':'#aa3c40',1.2);box(tx-1,ty,2,2,'#ff9d42')
    }
    path([16,-53,31,-77,46,-89,86,-127+h],'#ff6630',2);
    for(let j=0;j<7;j++){let f=frac(step/11+j*.153);box(33+49*f,-78-41*f+3*sin(f*16),2,2,j%2?hi:mid)}
    c.restore()
   }
  }
 }
 const count=low?4:boss?23:14;
 for(let i=0;i<count;i++){
  const f=frac(step/(8+i%4)+i*.618),a=i*2.39+step*.12;
  if((cos(a)>0)!==front)continue;
  const x=(i%3===0?1:-1)*(18+sin(i*31)*12+f*26)-(move?12*f:0),y=-5-f*(i%2?47:78)+sin(a)*4;
  if(front&&abs(x)<19)continue;
  c.globalAlpha=.9*sin(f*3.14);
  box(x,y,3,3,shade);box(x+1,y+1,2,1,f<.4?hi:mid);box(x+sin(a)*3,y-3,1,2,mid);
  if(i%4===0)box(x+3,y-5,1,1,hi)
 }
 c.globalAlpha=1;
 if(front&&!low){
  for(let j=0;j<2;j++)for(let i=0;i<18;i++){
   let u=frac(i/18+step/15+j*.46),a=u*TAU;
   if(sin(a)<0||i%6===0)continue;
   let x=cos(a)*(28+j*6)-(move?8:0),y=-5+sin(a)*4-j*4;
   box(x,y,2,1,i%4?mid:hi)
  }
  if(burst||lit)for(let i=0;i<5;i++){let a=i*TAU/5+t*4;wisp(cos(a)*39,-10+sin(a)*8,step+i,shade,mid,hi)}
 }
 c.restore()
}
function dragonWitch(e,s){
 let absorb=e.absorbAt!=null&&!e.empowered;
 let p=e.moving?CS.Motion23.run('jalter',e.dir23||0,floor((e.phase23||0)*8)):absorb?{tag:'combat',n:13,flip:cos(e.angle)<0}:{tag:'idle',n:floor(t*6)%4,flip:cos(e.angle)<0};
 c.save();c.translate(round(e.x),round(e.y));let k=e.empowered?1.19:1.06;c.scale(k,k);
 blackFlag(e,p,false,true);
 c.save();if(t-e.hitAt<.08)c.filter='brightness(1.95)';else if(e.empowered)c.filter='saturate(1.65) brightness(1.13)';
 CS.Motion23.stamp(c,'jalter',p,0,0);c.restore();
 blackFlag(e,p,true,true);c.restore()
}
function veinField(s){
 const b=s.enemies.find(e=>e.type==='rulerAlter'&&e.hp>0&&!e.retired);
 if(!b)return;
 const pull=b.absorbAt!=null&&!b.empowered,raw=b.empowered?1:pull?clamp((t-b.absorbAt)/1.8,0,1):0,stage=Math.floor(raw*4+1e-6)/4;   // 灵脉按 4 档抽干，不做平滑渐变
 const since=b.absorbAt==null?9:t-b.absorbAt,burst=b.empowered&&since<2.35;   // 吸满的一瞬：放射线 + 白芯
 c.save();c.fillStyle='rgba(78,7,43,'+(.08+stage*.21)+')';c.fillRect(camX,camY,vw+1,vh+1);
 if(!low){
  for(let i=0;i<98;i++){
   const f=frac(i*.618+t*(.036+.01*(i%4))),x=(i*317.34)%2460+f*134,y=1640-1680*f;
   if(x>camX-4&&x<camX+vw+4&&y>camY-5&&y<camY+vh+5){box(x,y,2,4,'#ff9244ba');box(x+1,y+3,2,2,'#ffd686')}
  }
 }
 if(!pull&&(!b.empowered||since>3.2)){c.restore();return}
 c.translate(b.x,b.y);
 for(let j=0;j<7;j++){
  const p=s.world.leylines?.[j],a=p?Math.atan2(p.y-b.y,p.x-b.x):j*TAU/7+.3;
  c.save();c.rotate(a);
  const L=p?Math.hypot(p.x-b.x,p.y-b.y):250+sin(j*5)*65,curve=f=>(sin(f*17+j)*11+cos(f*9)*13)*sin(Math.PI*f);
  if(pull){aura(L,0,36*(1-stage*.6),'#e04452',.64*(1-stage));glint(L,0,7*(1-stage*.7),'#ffc68a')}
  else if(p?.spent)oval(L,0,7,7,'#5c2038ab',2);
  for(let i=0;i<17;i++){
   let f=i/17,h=(i+1)/17;
   path([L*f,curve(f),L*h,curve(h)],b.empowered?'#b721462d':'#481738b0',4);
   if(!low||pull)path([L*f,curve(f),L*h,curve(h)],b.empowered?'#fa695339':'#ed675d9e',1.5+stage*1.5);
  }
  if(pull)for(let i=0;i<4;i++){
   // 灵脉里的能量包：从灵脉点流向首领，带三粒按档变暗的尾迹
   let f=1-frac(raw*2.2+i/4+j*.39);const x=f*L,y=curve(f);
   if(!low)aura(x,y,22,'#ff6741',.7);
   box(x,y,7,3,'#ffeeb9');box(x+9,y,4,2,'#ff7142');
   if(!low)for(let k=1;k<=3;k++){const g=f+k*.045;if(g>1)continue;box(g*L,curve(g),3,2,k===1?'#ffb36b':k===2?'#ff7142':'#b72146')}
  }
  if(b.empowered&&!low)for(let i=0;i<3;i++){const f=frac(since*.5+i/3+j*.21),x=f*L,y=curve(f);box(x,y,3,3,'#fa6953');box(x-5,y,2,2,'#b72146')}   // 强化后：灵脉反过来向外脉动
  c.restore();
 }
 if(pull){oval(0,0,155-120*stage,48-36*stage,'#ff9953',2);aura(0,-42,118,'#fa5b2a',stage*.47)}
 if(burst){
  // 吸满：黑芯白点 → 十二道放射线按档伸出 → 碎成弧线的外环
  const v=clamp((since-1.8)/.55,0,1),g=Math.floor(v*3+1e-6)/3;
  for(let i=0;i<12;i++){const a=i*TAU/12+.2,l=(60+150*g)*(i%2?1:.7);path([cos(a)*26,sin(a)*10,cos(a)*l,sin(a)*l*.42],i%2?'#ffd9a0':'#ff5a3c',i%2?1.6:2.4)}
  oval(0,0,60+130*g,24+52*g,'#ffb36b',2);if(v<.2){oval(0,0,34,13,'#ffffff',3);box(-3,-44,6,6,'#ffffff')}
  c.globalAlpha=1-v;oval(0,0,90+170*g,36+68*g,'#ffd9a0',1.4);c.globalAlpha=1;
 }
 c.restore()
}
function cursePins(s){
 for(let m of s.party)if(m.defId==='jalter')for(let z of m.jmarks||[]){
  let e=s.enemies.find(q=>q.uid===z.uid),x=round(e?.x??z.x),y=round((e?.y??z.y)-(e?.height||0)-(e?.boss?82:51));
  let f=min(1,Math.hypot(s.party[0].x-z.origin.x,s.party[0].y-z.origin.y)/z.threshold);
  c.save();c.translate(x,y);for(let i=0;i<z.stacks;i++){let dx=8*(i-(z.stacks-1)/2);gem(dx,0,4,7,'#361632',true);gem(dx,0,2.7,5,'#ff6caa',true);box(dx,-3,1,4,'#fff4e0')}
  box(-8,8,16,2,'#411232');box(-8,8,16*f,2,'#ffd2e9');c.restore()
 }
}

function spriteFx(m,pose,front=false){
 if(m.state==='down'||pose.pulse||!sparks[m.defId])return;
 const id=m.defId,[deep,tone,core]=sparks[id],tick=floor(t*10+.0001),angle=tick*TAU/6.4+(m.uid||0)*.9,side=pose.flip?-1:1;
 const charged=clamp((m.np||0)/100,0,1),burst=clamp(1-(t-(m.npAt??-5))/.65,0,1);
 let action=clamp(1-(t-(m.actionAt??-5))/.4,0,1),moving=m.moving||false;
 const pulse=.5+.5*cos(angle),strong=charged*.42+burst*.78+action*.4;
 c.save();c.translate(round(m.x),round(m.y));c.scale(side,1);
 if(!front){
  if(!low)aura(0,-49,60+burst*51,deep,.13+strong*.21,.96);
  if(burst>0&&!low){aura(0,-6,135*burst,tone,.26,.28);aura(0,-69,43,tone,.39,1.7)}
 }
 if(id==='jalter'){blackFlag(m,pose,front);c.restore();return}
 if(id==='medusa'){
  for(let j=0;j<2;j++){
   if(j===+front)continue;
   let b=angle*.5+j*Math.PI;
   for(let l=0;l<19;l++){
    const f=l/19,a=b+f*1.65,x=cos(a)*(30+f*17)-(moving?12:2),y=-47+sin(a)*12+f*41;
    if(l%4===0&&l>5)continue;
    box(x,y,l<8?3:2,2,l<2?core:l<11?tone:deep);
    if(l===0)gem(x,y,3,5,tone)
   }
  }
  if(front&&m.unsealed&&pose.tag!=='back'&&pose.tag!=='combat'&&!(pose.tag==='diag'&&pose.n>=8)){
   const xx=pose.tag==='front'?0:pose.tag==='diag'?13:pose.tag==='idle'?5:16;
   aura(xx,-118,14,tone,.27+.18*pulse,.56);if(pulse>.73)box(xx-5,-119,10,1,'#f6d7ff')
  }
 }else if(id==='jeanne'||id==='castoria'){
  const flag=id==='jeanne';
  if(!front){
   const x=flag?-22:-14,y=flag?-80:-77;
   c.save();c.translate(x,y);c.globalAlpha=low?.3:.87;
   for(let j=0;j<3;j++){
    dustArc(26+j*4+3*pulse,angle*.22+j*2.1,angle*.22+j*2.1+1.7,j===0?tone:j===1?deep:tone,.8,j);
    if(j===2||flag&&j>0)continue;c.rotate(.61+angle*.08);gem(0,0,15+j*6,18+j*6,tone)
   }
   c.restore()
  }else{
   let x=flag?-32:31,y=-72+4*sin(angle*.5);
   if(flag){box(x-1,y-9,2,18,tone);box(x-5,y-4,10,2,core)}
   else{gem(x,y,5,9,deep,true);gem(x,y,4,8,tone);gem(x,y,9+4*pulse,9+4*pulse,tone);glint(x,y,4+pulse*3,tone)}
  }
 }else if(id==='artoria'||id==='alter'){
  if(!front){
   if(pose.tag==='side'||(pose.tag==='diag'&&pose.n<8)){
    const ax=pose.tag==='side'?-17:-16,ay=-51+sin(pose.n*.785)*3;
    for(let n=0;n<19;n++){
     const v=n/19,x=ax-v*49,y=ay+v*32;
     box(x,y+3*sin(v*8+angle),3,2,n%4?tone:core);
     if(n%3===0)box(x,y+6+5*sin(v*12+angle),2,2,deep)
    }
    if(!low)aura(ax-27,ay+18,31,deep,.42,.53)
   }
   for(let n=0;n<2;n++){
    for(let j=1;j<17;j++){
     const x=-(j*3+12)-n*5,y=-16-9*n-12*sin(angle*.5+j*.19+n*.27)+5*sin(j*.33+angle);
     if(j>8&&sin(3*j+angle)<.04)continue;
     box(x,y,3+j%3,2,j<5?core:j<10?tone:deep)
    }
   }
  }else{
   for(let j=0;j<13;j++){
    let k=frac(tick*.103+j*.417),x=(j%2?1:-1)*(24+sin(j*34)*9+k*20),y=-8-k*39;
    if(k>.83)continue;box(x,y,2,3,k<.3?core:tone)
   }
  }
 }else if(id==='kiyohime'){
  for(let i=0;i<3;i++){
   let z=i*TAU/3+angle*.49,xx=cos(z)*42-4,yy=-49+sin(z)*25;
   if((sin(z)>0)!==front)continue;
   wisp(xx,yy,angle+i,deep,tone,core)
  }
 }else if(id==='elizabeth'){
  for(let j=0;j<4;j++){
   if(j%2!==+front)continue;
   let f=frac(tick/13+j*.25),x=sin(j*7+angle*.29)*13+(j%2?34:-42),y=-24-f*87;
   c.globalAlpha=.42+.57*sin(f*Math.PI);box(x,y,6,4,tone);box(x+4,y-10,2,12,tone);box(x+5,y-10,5,2,core)
  }
 }else if(id==='marie'){
  for(let i=0;i<13;i++){
   let p=frac(tick*.066+i*.193),a=angle*.19+i*3.73;
   if((sin(a)>0)!==front)continue;
   const x=cos(a)*(28+14*p),y=-21-85*p+5*sin(a);
   box(x,y,4,3,i%2?core:tone);box(x+sin(a)*3,y-2,3,2,i%2?tone:core)
  }
 }
 // A compact carrier pass keeps the reference GIF's brightest pixels on the
 // weapon or hand. It is deliberately crisp and local, so the ambient aura
 // does not wash out the sprite silhouette.
 if(front&&!low){
  const tag=pose.tag, n=pose.n%8, q=.55+.45*pulse;
  if(id==='artoria'||id==='alter'){
   // Avoid a stray edge in front of the head; blade trails are drawn behind the sprite.
  }else if(id==='medusa'){
   const bx=tag==='side'?19:tag==='diag'?24:tag==='front'?10:14,by=tag==='idle'?-58:-80;
   for(let j=0;j<4;j++){
    const f=(j+1)/5,xx=bx+side*(j*7+sin(angle+j)*2),yy=by-j*5;
    box(xx,yy,3,2,j%2?tone:core);if(j===3)glint(xx+1,yy,3+q,tone);
   }
  }else if(id==='jeanne'){
   const fx=-32,fy=-72+4*sin(angle*.5);
   box(fx-1,fy-11,2,22,deep);box(fx-7,fy-5,14,2,tone);box(fx-4,fy-8,8,1,core);
   if(n===2||n===6){box(fx+8,fy-7,3,2,core);box(fx+11,fy-9,2,2,tone)}
  }else if(id==='castoria'){
   const gx=31,gy=-77+4*sin(angle*.5);
   gem(gx,gy,8+2*q,12+2*q,deep,true);gem(gx,gy,6+q,10+q,tone);
   box(gx-1,gy-6,2,12,core);box(gx-6,gy-1,12,2,core);glint(gx,gy,4+q,tone);
  }else if(id==='kiyohime'){
   for(let j=0;j<4;j++){
    const a=angle*.7+j*1.47,xx=cos(a)*(23+j*5)-4,yy=-48+sin(a)*(15+j*3);
    box(xx,yy,3+j%2,2,j%2?tone:core);if(j===1)box(xx+3,yy-3,2,3,deep);
   }
  }else if(id==='elizabeth'){
   const ex=34,ey=-50;
   box(ex,ey,3,10,tone);box(ex+3,ey-3,5,3,core);box(ex+8,ey,2,2,tone);
   box(ex-8,ey+14,5,2,deep);box(ex-6,ey+10,2,9,core);
  }else if(id==='marie'){
   for(let j=0;j<3;j++){
    const a=angle*.31+j*2.1,px=cos(a)*(23+j*5),py=-45+sin(a)*14-j*10;
    gem(px,py,3+q,4+q,j%2?tone:core);
   }
  }
 }
 if(!low){
  for(let n=0;n<7;n++){
   let a=angle*.23+n*2.3,progress=frac(tick*.078+n*.178);
   if((sin(a)>0)!==front)continue;
   let x=(n%2?-1:1)*(23+14*progress+sin(a)*7)-(moving?progress*21:0),y=-8-progress*101;
   if(n===3&&pulse>.42)glint(x,y,4,tone);else if(n%3)box(x,y,2,2,progress<.55?core:tone)
  }
 }
 c.restore()
}
function wisp(x,y,phase,deep,tone,core){
 aura(x,y-6,22,tone,.4);
 for(let j=0;j<8;j++){
  const v=round(sin(phase+j*.77)*j*.62),r=5-floor(j*.6);
  box(x+v-r,y-j*2,r*2,3,j>4?deep:tone);if(j<4)box(x-2+v,y-j*2,4,3,core)
 }
}
function bloomHit(x,y,u,color,seed){
 c.save();c.translate(x,y);c.globalAlpha*=min(1,(1-u)*2);
 aura(0,0,38*(1-u)+16,color,.51);
 for(let j=0;j<8;j++){
  let a=seed+j*2.39,d=(13+4*(j%4))*Math.sqrt(u);
  shard(cos(a)*d,sin(a)*d,a,(1-u)*(j%2?13:7),j%2?color:'#fffce3')
 }
 if(u<.5)glint(0,0,10-u*12,color);
 c.restore()
}
function magicLine(o,len,w,u,col){
 const k=o.kind,lite=k==='light',dark=k==='black',flame=k==='flame'||k==='fire',wing=k==='pegasus',beamy=w>80,big=w>120,spell=dark||lite||wing||flame;
 const shine=lite?'#fffbd0':dark?'#ff4068':wing?'#ecd4ff':flame?'#ffbe51':col;
 const deep=lite?'#318eff':dark?'#840f57':wing?'#9044e1':flame?'#ff4a14':col;
 const f=flame&&k==='flame'?u:min(1,.16+u*3.5);
 if(!low){
  c.save();c.globalAlpha*=.68;
  if(beamy)for(let i=0;i<len;i+=55)aura(i,0,97,deep,.2,w/153);
  else aura(len*f,0,39,col,.5);
  c.restore()
 }
 if(flame&&k==='flame'){
  for(let i=0;i<12;i++){const p=max(0,u-i*.013),y=sin(p*13+o.actionId)*6;box(p*len,y,5,4,i<5?shine:deep)}
  wisp(len*u,0,floor(t*12)+o.actionId,deep,shine,'#fffbd5');return
 }
 if(k==='note'||k==='star'){
  for(let j=0;j<len;j+=5){
   let y=sin(j*.091-u*8)*5*sin(j/len*Math.PI);
   box(j,y,4,2,col);if(j%25===0)box(j,y+8,2,2,'#fffcdb')
  }
  let x=len*min(1,u*1.45);gem(x,0,6,9,col,true);glint(x,0,7,col);return
 }
 if(beamy){
  path([0,-w*.27,len*.35,-w*.49,len,-w*.5,len,w*.5,len*.35,w*.45,0,w*.24],dark?'#220d31a8':lite?'#8dd6ff25':'#d6afef1a',0,true);
  for(let sign of [-1,1]){
   let h=w*sign*.48;
   for(let i=0;i<23;i++){let x=(i+u)*len/23;box(x,h*(.95+.05*sin(i)),len/42,2,shine)}
  }
 }
 if(!low)for(let i=0;i<(big?65:15);i++){
  let x=frac(i*.618+u*.57)*len,y=sin(i*17.3)*w*.43;
  if(x>len*f)continue;
  box(x,y,4+i%5*3,2,i%3===0?'#ffffcc':i%2?deep:shine)
 }
 let width=beamy?max(4,round(w*.11*(1-u))):3;
 box(0,-width,len*f,width*2,dark?'#40102f':deep);box(0,-width*.55,len*f,width*1.1,shine);box(0,-1,len*f,2,dark?'#250c2f':'#fffee8');
 if(!low)glint(len*f,0,8,shine);
 if(spell&&beamy)for(let sign of [-1,1])for(let j=0;j<4;j++){
  let x=len*min(1,u*1.7)-j*16,hh=sign*w*.115*(j+1);
  path([x-66,hh*.16,x-138,hh,x-70,hh*.69,x-15,hh*.18,x,0],j%2?shine:deep,2)
 }
 if(k==='horse'&&w>10){
  c.save();c.translate(len*u,0);if(cos(o.angle||0)<0)c.scale(1,-1);
  path([-65,-24,-32,-27,-8,-25,1,-44,16,-51,14,-44,28,-30,14,-29,8,-19,3,-10,21,3,14,5,-7,-6,-28,-7,-39,5,-50,7,-39,-10,-41,-21],'#fff9e8',0,true);
  path([-42,-20,-50,-28,-72,-21,-58,-20,-68,-11],'#e9d8ec',0,true);c.restore()
 }
}
function sigil(o,r,u,col){
 let cycle=floor(t*10)*TAU/6.4,age=t-o.start,shine=.5+.5*cos(cycle+o.actionId),k=o.kind,spell=o.end-o.start>.8;
 const med=k==='temple'||k==='gaze',shield=k==='ward'||k==='flag'||k==='guard'||k==='star'||k==='rune';
 if(r<39&&!spell){
  if(!low)bloomHit(0,-15,u,col,o.actionId);
  else gem(0,-14,9,15,col);return
 }
 const n=r>130?9:6;
 c.save();c.globalAlpha*=spell?.7:1;
 if(!low&&r<174)aura(0,0,r*.87,col,.08+.06*shine);
 for(let j=0;j<n;j++){
  const a=j*TAU/n+age*(spell?.21:1.5),v=TAU/n*(spell?.83:.61);
  c.beginPath();c.arc(0,0,r,a,a+v);c.strokeStyle=col;c.lineWidth=1.6;c.stroke();
  if(!low){dustArc(r*.953,a+.06,a+v*.69,med?'#c490ff':col,1.2,j);
   let x=r*cos(a),y=r*sin(a);
   if(j%3===1)glint(x,y,4+shine*3,col);else gem(x,y,3,5,col)
  }
 }
 if(!low&&(shield||med)){
  const rad=min(r*.49,30+12*shine);
  c.rotate(cycle*.14);gem(0,0,rad,rad,col);c.rotate(.785);gem(0,0,rad*.8,rad*.8,col);
  gem(0,0,5,7,'#ffffeb',true)
 }
 c.restore()
}

function well(w){
 const x=1120,y=824,l=w.camp.level;
 c.save();c.translate(x,y);oval(0,1,53,15,'#1725376b');
 moduleAt(5,0,5);
 for(let i=0;i<4;i++)box(-15+i*7,-34+sin(wind*2.1+i*6.53),6,1,'#83c7c1')
 // The camp can be active in the scene viewer before its lamp is built.
 // The supply marker stays independent of this physical light.
 if(l>=1){
  box(48,-47,3,44,'#412a2a');box(45,-48,10,14,'#322c33');
  if(w.camp.lit&&lamplight>0){
   c.save();c.globalAlpha*=lamplight;
   aura(50,-41,145,'#ffa332',.55+sin(wind*3)*.1);
   box(45,-48,10,14,'#ffb344');star(50,-41,9,'#ffda75');c.restore()
  }
 }
 if(l>=2)moduleAt(11,-128,0);
 if(l>=3)pennant(78,0);
 if(w.camp.defendUntil>t)label('营地受袭',0,-149,16,'#ff886c');
 c.restore()
}
function prop(o,m,s){
 let {x,y,r,type:k}=o;
 c.save();c.translate(x,y);
 if(o.broken){
  if(k==='tree'){c.rotate(o.angle||0);box(-7,-8,75,16,'#51382c');box(-6,-7,73,5,'#9a6d46');box(62,-6,6,12,'#d2ab73')}
  else for(let i=0;i<9;i++){box(sin(i*8)*r,cos(i*3)*13,10+i%4,7,i%2?'#7f735e':'#4f4844')}
 }else{
  c.globalAlpha=cover(s,x,y,k==='tree'?127:k==='tower'?93:r,k==='tree'?260:k==='tower'?340:70);
  oval(0,2,r+8,9,'#11241f60');
  if(k==='tree'){
   canopy(o);
  }else if(k==='cart')moduleAt(7,0,6);
  else if(k==='tower')turret(o);
  else{if(o.axis==='v'){
    const next=s.world.objects.some(z=>!z.broken&&z.axis==='v'&&z.x===x&&z.y===y+55);
    moduleAt(k==='crack'?10:9,0,12,57,93);
    const bottom=next?12:-50;
    for(let j=-81;j<bottom;j+=11){
     box(-28,j,56,11,'#413e49');box(-26,j,52,10,'#8a8080');box(-24,j,48,9,'#a29a91');
     box(-25,j,49,1,'#c4b5a5');box(-19,j,1,10,'#534c50');box(19,j,1,10,'#534c50');
     box(j%2?-6:8,j,1,10,'#736562');box(-27,j,3,9,'#c6b6a4');box(24,j,3,10,'#675e5b');
       for(let kk=0;kk<21;kk++){const v=Wild30.hash(x+kk,j+y,83);box(-26+v*49,j+kk%9,1+kk%4,2,kk%3?'#39283f44':'#fff3c444')}
       box(-26,j,12,11,'#15182c44');box(17,j,10,11,'#201d3888');box(22,j,2,11,'#948770');
       if(j%2){box(-17,j+3,5,2,'#5d703e');box(-9,j+7,5,3,'#786832')}
    }
    if(k==='crack')path([-8,-75,3,-62,-5,-53,5,-37,-8,-28,4,-11,0,4],'#482f37',3);
   }else moduleAt(k==='crack'?10:9,0,4,61,83);if(k==='crack'){box(5,-40,2,5,'#ffce86');box(1,-33,2,4,'#f4b464')}}
 }
 c.restore()
}
const enemies={skSword:'剑骷髅',skBow:'弓骷髅',zombie:'中世兵僵尸',wolf:'狼人',wyvernLow:'双足飞龙',wyvernFear:'恐惧飞龙',wyvernDemon:'恶魔飞龙',shade:'影从者',banner:'缺旗手',crown:'焦冠幼龙',alpha:'逆风领狼',bell:'断钟守卫',fafnir:'邪龙 · 法夫纳',rulerAlter:'龙之魔女 · 贞德〔Alter〕',gillesCaster:'螺湮城教本 · 吉尔'};
function dustArcAt(x,y,r){c.save();c.translate(x,y);c.scale(1,.28);dustArc(r,t*2,t*2+4.2,'#d3bcff');c.restore()}
const enemySize=k=>k==='wolf'?1:k.startsWith('wyvern')?1.16:1.13;
function marks31(e){
 if(e.role==='spear'){
  path([3,-19,37,-70],'#271f2a',5);path([3,-19,37,-70],'#dcb573',2);
  path([34,-71,43,-79,39,-65,33,-65],'#e6f6ff',0,true);box(32,-66,5,4,'#b72133')
 }else if(e.role==='shield'){
  path([5,-39,23,-43,32,-36,29,-15,17,-8,6,-18],'#22192c',0,true);
  path([7,-37,22,-40,29,-34,27,-17,17,-11,9,-19],'#c9985e',0,true);
  path([10,-34,22,-37,26,-32,24,-19,17,-15,12,-21],'#3a5066',0,true);
  box(17,-35,3,17,'#ecce86');box(13,-29,12,3,'#ecce86')
 }else if(e.type==='zombie'&&e.rush>t){
  path([-10,-53,-29,-51],'#e0412b',2);box(-4,-54,7,3,'#ffcf50')
 }
}
function rank31(e,x,y){
 const elite=e.grade===2;
 y+=6;
 path([x-9,y-4,x,y+2,x+9,y-4],'#271625',5);
 path([x-8,y-5,x,y,x+8,y-5],elite?'#ffe287':'#ff7951',2.5);
 if(elite){path([x-10,y-12,x-5,y-8,x,y-14,x+5,y-8,x+10,y-12,x+8,y-6,x,y-3,x-8,y-6],'#ffd45e',0,true);box(x-2,y-9,4,4,'#ff413a')}
}
function chargeTrail(e){
 if(!(t-e.trailAt<.26))return;
 if(e.ghosts&&!low)for(const q of e.ghosts)if(t-q.t<.22){
  c.save();c.globalAlpha=.46*(1-(t-q.t)/.22);CS.Motion23.stamp(c,'jalter',CS.Motion23.run('jalter',q.dir||0,q.n),q.x,q.y);c.restore()
 }
 const k=e.type==='fafnir',a=e.trailDir,u=(t-e.trailAt)/.26;
 c.save();c.translate(e.trailX,e.trailY);c.rotate(a);
 for(let j=0;j<(low?3:8);j++){
  const x=-12-j*14,y=((j*13)%7-3)*(k?12:8);
  c.globalAlpha=(1-u)*.62;
  path([x,y,x-34,y+4,x-61,y+6],k?'#ff9139':'#cf1650',6);
  path([x,y,x-35,y+3],k?'#ffe39b':'#ffab69',2)
 }
 c.restore()
}
function blood31(m){
 const u=(t-m.bloodAt)/.37,v=(t-m.shieldFlash)/.25;
 if(v>=0&&v<1){
  c.save();c.globalAlpha=1-v;oval(m.x,m.y-44,37+6*v,57+4*v,'#a5fcff',3);
  for(let j=0;j<6;j++)star(m.x+38*cos(j*TAU/6),m.y-44+55*sin(j*TAU/6),4,'#ebffff');
  c.restore()
 }
 if(!(u>=0&&u<1))return;
 const a=m.bloodDir,x=m.bloodX+cos(a)*15,y=m.bloodY-48+sin(a)*14;
 c.save();c.globalAlpha=min(1,(1-u)*3);
 for(let j=0;j<(low?7:17);j++){
  const angle=a+sin(j*8.37)*1.16,reach=8+(18+(j*19)%57)*(1-(1-u)**2);
  const px=round(x+reach*cos(angle)),py=round(y+.66*reach*sin(angle)-u*(28+j%6*5)+u*u*69);
  const w=2+j%4;
  box(px-1,py-1,w+2,w+2,'#430b25');box(px,py,w,w,j%2?'#ff3042':'#c71135');
  if(j%3===0)box(px,py,2,2,'#ffad8d')
 }
 if(u<.26){path([x-13,y+9,x+11,y-13],'#ba1037',6);path([x-11,y+8,x+9,y-11],'#fff5d8',2)}
 c.restore()
}

function creature(e,s,mirror=false){
 if(!mirror&&e.boss)chargeTrail(e);
 if(e.type==='rulerAlter')return dragonWitch(e,s);
 const k=e.type,u=e.uid*3+t*10,stone=e.stoneUntil>t,fly=e.height||0,flash=t-e.hitAt,face=cos(e.angle||0)<0?-1:1,sz=k==="shade"?.88:e.boss?(k==="fafnir"?1.35:1.16):e.elite?1.28:e.squad&&k.startsWith("sk")?1:enemySize(k);
 const walk=stone||e.stunUntil>t||/wind|warn|hold|recover/.test(e.state)?0:1;
 let x=round(e.x),y=round(e.y),a=walk*sin(u),flying=k.includes('wyvern')||k==='crown',dy=flying?fly+sin(u*.55)*3*walk:abs(a)*3;
 oval(x,y+1,e.boss?61:e.elite?31:18,6,'#143a3080');
 c.save();c.translate(x,round(y-dy));c.scale(face*sz,sz);
 if(walk&&!flying)c.rotate(a*.036);
 let tint='';
 if(flash>=0&&flash<.115)tint=flash<.05?'brightness(3)':'sepia(1) saturate(6) hue-rotate(-45deg)';
 else if(stone)tint='grayscale(1) contrast(1.4)';
 else if(k==='alpha')tint='sepia(.72) saturate(1.7)';
 else if(k==='wyvernFear')tint='hue-rotate(46deg)';
 else if(k==='shade')tint='brightness(.72) hue-rotate(-45deg)';
 if(tint&&(flying||k==='shade'))c.filter=tint;
 if(k==='fafnir'){const m=s.party[0];if(abs(m.x-e.x)<163&&m.y<e.y+1&&m.y>e.y-223)c.globalAlpha=.55;moduleAt(20,0,9,undefined,undefined,tint)}
 else if(k==='rulerAlter'||k==='shade'){
  CS.Motion23.stamp(c,k==='shade'?'alter':'jeanne',CS.Motion23.run(k==='shade'?'alter':'jeanne',1,floor(t*9)%8),0,0);c.filter='none';star(17,-84,5,'#ff4a4a');
 }else if(k==='gillesCaster'){
  moduleAt(19,0,2,undefined,undefined,tint);aura(15,-72,21,'#ffb33f',.28+.14*sin(t*5));
 }else if(k==='wolf'||k==='alpha'){
  moduleAt(15,0,2,undefined,undefined,tint);
 }else if(flying){
  const red=k==='crown'||k==='wyvernDemon';
  art(red?5:4,0,5,red?107:83,red?92:72);
  if(k==='crown'){path([16,-58,17,-72,24,-64,29,-77,34,-63,42,-70,39,-55],'#ffbf49',0,true);star(27,-64,5,'#fff6b9')}
 }else{
  moduleAt(k==='skBow'?17:k==='zombie'?18:16,0,2,undefined,undefined,tint);
  if(e.squad){c.save();if(e.role==='shield'||e.role==='spear')c.scale(-1,1);marks31(e);c.restore()}
  if(k==='banner'){box(-19,-94,3,86,'#603334');path([-17,-94,-59,-101,-49,-86,-60,-70,-17,-65],'#ac2635',0,true);box(-37,-91,4,19,'#f1be85')}
  if(k==='bell'){box(-3,-86,10,10,'#ecc573');box(-16,-78,36,17,'#b2874c');box(-21,-63,46,6,'#e5c37d')}
 }
 c.restore();
 if(mirror)return;const h=e.boss?155:e.elite?125:83;
 if(e.wing){star(x,y-h-fly,7,'#ff9f45');box(x-22,y-h-fly-14,44,4,'#391e35');box(x-22,y-h-fly-14,44*e.hp/e.maxHp,3,'#ff8a51')}
 if(e.grade)rank31(e,x,y-fly-h);
 if(e.elite&&!e.boss&&!e.grade){box(x-31,y-h-fly-10,62,6,'#1d1728');box(x-30,y-h-fly-9,60*clamp(e.hp/e.maxHp,0,1),4,'#ffb250');label(enemies[k],x,y-h-fly-15,13)}
 if(stone&&!low&&(!e.squad||e.grade===2)){aura(x,y-h*.46-fly,42,'#804aba',.19);dustArcAt(x,y,22)}
 if(stone&&e.hotUntil>t)label('灼热',x,y-h-fly-2,13,e.hotUntil>t?'#ffbf6b':'#e2d8ff');
 else if(stone){path([x-5,y-h-fly-3,x,y-h-fly-11,x+5,y-h-fly-3,x,y-h-fly+3],'#d6beff',0,true)}
 else if(e.fearUntil>t||e.audience>0||e.lureUntil>t)label(e.fearUntil>t?'!!':'!',x,y-h-fly,20,'#ffb8ed');
 if(debug)oval(x,y,e.r||16,e.r||16,'#ff95a2',1)
}
function soldier(m){
 c.save();c.translate(round(m.x),round(m.y));oval(0,1,15,5,'#143a3070');
 moduleAt(8,0,0);for(let i=0;i<m.rank;i++)star(i*10-4,-78,4,'#ffca59');c.restore()
}
function character(m,i,s){
 const M=CS.Motion23,p=M.pose(s.phase==='dead'?{...s,downElapsed23:.36}:s,m),x=round(m.x),y=round(m.y);
 c.save();c.translate(x,y);c.scale(UNIT,UNIT);c.translate(-x,-y);
 M.shadow(c,s,m);spriteFx(m,p,false);Art30.hero(m,s,false);
 if(!i&&night>.3)oval(x,y,24,8,'#ffdf8c93',1.2);
 c.save();if(p.pulse)c.filter='brightness('+(low?1.45:2.25)+') saturate(.52)';
 M.stamp(c,m.defId,p,x,y);c.restore();spriteFx(m,p,true);Art30.hero(m,s,true);
 if(m.defId==='medusa'&&m.unsealed&&!p.pulse&&!['back','combat'].includes(p.tag)&&!(p.tag==='diag'&&p.n>=8)){
  let d=p.flip?-1:1,front=p.tag==='front'||p.tag==='idle',side=p.tag==='side',h=front?119:side?119:118;
  let xx=x+d*(front?0:side?18:13),yy=y-h;
  if(p.tag==='idle')yy+=1;
  if(front){box(xx-5,yy-1,11,3,'#ffdbbd');box(xx-4,yy,3,2,'#c991ff');box(xx+2,yy,3,2,'#c991ff')}
  else box(xx-2,yy,4,2,'#ecd9ff')
 }
 c.restore();
 Art30.flag(m,s);
 if(t-m.npAt<.44&&!low){
  const u=(t-m.npAt)/.44;c.save();c.globalAlpha=1-u;
  for(let j=0;j<8;j++){const a=j*TAU/8+u*.42;star(x+cos(a)*(32+30*u),y-45+sin(a)*25-u*44,3+j%3,'#fff0ab')}c.restore()
 }
 let n=m.stars||m.petals||0;if(n)for(let k=0;k<min(n,7);k++){let a=t*1.7+k*TAU/n;star(x+cos(a)*35,y-62+sin(a)*14,4,m.stars?'#92ffff':'#ffadc6')}
 if(m.shield>0||m.invUntil>t)oval(x,y-43,34,52,'#a9edff99',2);
 for(let k=0;k<m.asc;k++)box(x-9+k*7,y+13,4,3,'#ffdd85');
 if(debug)label(m.defId+' '+p.tag+' '+p.n,x,y-120,12)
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
 return [m.x+d*pt[0]*UNIT,m.y+pt[1]*UNIT]
}
const colors={curse:'#e44d99',curseLine:'#ed559b',curseBurst:'#e14f89',gaze:'#e399ff',pegasus:'#c398ff',chain:'#f6bfff',light:'#ffdf86',black:'#fa506c',flame:'#ff8e40',concert:'#ff80cd',flag:'#ffd45f',sweep:'#ffdf8b',ward:'#82e7ff',star:'#8df6ff',rune:'#5ae6d4',note:'#ff8bca',horse:'#f4f7ff',bloom:'#ffc0ca',heal:'#6cfab9',ascend:'#ffda85',repel:'#a0e3ff'};
function chain(o,s,u,col){
 let [x,y]=hand(s,o),e=s.enemies.find(z=>z.uid===o.target),xx=e?.x??o.x2,yy=(e?.y??o.y2)-(e?.height||0)-26;if(!Number.isFinite(xx+yy))return;
 const q=clamp((o.hit-o.start)/(o.end-o.start),.12,.84),k=o.width<=4?1:u<q?u/q:u<.37?1:(1-u)/.63;
 let dx=(xx-x)*k,dy=(yy-y)*k,len=Math.hypot(dx,dy),n=Math.ceil(len/10),a=Math.atan2(dy,dx),sag=8+sin(u*Math.PI)*7;
 c.save();c.translate(x,y);for(let j=0;j<n;j++){
  const f=(j+.5)/n;c.save();c.translate(dx*f,dy*f+sag*sin(f*Math.PI));c.rotate(a);oval(0,0,5,j%2?1:2.4,'#392c52',3.6);oval(0,0,5,j%2?1:2.4,j%2?'#dda1ff':'#fff3ff',1.8);c.restore()
 }if(!low){
  for(let i=0;i<6;i++){let f=frac(i*.174+t*2.7),v=f*dy+sag*sin(f*Math.PI);if(!i)glint(dx*f,v,7,'#ec96ff');else box(dx*f,v+5*sin(i*8+wind),2,2,col)}
  aura(0,0,28,col,.41);aura(dx,dy,24,col,.52)
 }gem(dx,dy,5,8,'#f4d9ff',true);c.restore()
}
function effect(o,s){
 const {kind:k,x,y}=o;if(t<o.start||o.end<=t||!Number.isFinite(x+y))return;
 const den=max(.001,o.end-o.start),u=clamp((t-o.start)/den,0,1),danger=!!o.danger,warn=danger&&t<o.hit,q=warn?clamp((t-o.start)/max(.001,o.hit-o.start),0,1):1;
 const col=danger?(k==='poison'?'#ca84ff':k==='ink'?'#f5a2ed':'#ff7555'):o.color||colors[k]||'#b2dfff',r=max(2,o.radius||20),w=max(2,o.width||8),dx=(o.x2??x)-x,dy=(o.y2??y)-y,L=Math.hypot(dx,dy),ang=o.angle??Math.atan2(dy,dx);
 if(k==='chain'&&Number.isFinite(o.x2+o.y2))return chain(o,s,u,col);
 if(k==='residue')return;
 if(k==='ward'&&o.end-o.start>1){const m=s.party[0];c.save();c.translate(m.x,m.y);sigil(o,o.radius,u,'#b7ecff');c.restore();return}
 let shape=o.shape||(L?'line':'circle');
 c.save();c.translate(x,y);c.globalAlpha=danger?(warn?.92:.82):min(1,(1-u)*2.8)*(low?.68:.93);
 if(shape==='line'||shape==='beam'||shape==='band'){
  c.rotate(L?Math.atan2(dy,dx):ang);const len=L||o.length||r;
  if(danger){
   box(0,-w/2,len,w,'#c52f3338');box(0,-w/2,len*q,w,'#f9503540');
   for(let sign of [-1,1]){box(0,sign*w*.5-2,len,5,'#642635');box(0,sign*w*.5-1,len,2,warn?'#ffba71':'#fff3af')}
   for(let j=22;j<len-5;j+=54)path([j-7,-5,j,0,j-7,5],'#ffe69f',2)
  }else{
   magicLine(o,len,w,u,col);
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
  if(!danger&&!low){
   const aa=-a+2*a*min(1,u*1.7);
   for(let i=0;i<4;i++)dustArc(r-i*3,max(-a,aa-a*.8),aa,i===1?'#fff9db':col,1.4,i);
   glint(r*cos(aa),r*sin(aa),8,col)
  }
  if(danger){wedge(r*(danger?q:min(1,.5+u)));c.strokeStyle=danger?'#ffe1a5':'#fff2be9c';c.stroke()}
 }else{
  const rr=danger?r:r*(.73+.27*min(1,u*4));
  if(danger){
   if(k==='arrow'&&warn&&Number.isFinite(o.fromX)){
    const ax=(o.fromX-x)*(1-q),ay=(o.fromY-y)*(1-q)-396*q*(1-q);
    c.save();c.translate(round(ax),round(ay));c.rotate(Math.atan2(y-o.fromY+396*(2*q-1),x-o.fromX));
    box(-29,-2,30,4,'#4b1f32');box(-28,-1,27,2,'#ffb24b');
    path([-7,-4,2,0,-7,4],'#fff5c2',0,true);c.restore()
   }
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
   if(k==='curseBurst'){
    c.save();c.globalAlpha*=.75;
    for(let i=0;i<9;i++){
     let a=i*TAU/9,h=(1-u)*(i%2?28:42),x=rr*.72*cos(a),y=rr*.72*sin(a);
     path([x-6,y,x+3,y-h,x+6,y,x,y+2],'#59123aad',0,true);box(x,y-h,2,5,'#ff91b7')
    }
    c.restore()
   }
   sigil(o,rr,u,col);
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
   c.strokeStyle=z===m?'#e3b7ff90':'#d7a0fe43';c.lineWidth=1.4;c.stroke();
   if(!low&&z===m){let theta=-a+2*a*frac(t*.72);dustArc(rr-5,max(-a,theta-.3),theta,'#f3cbff',2.4,t*5);
   for(let j=0;j<11;j++){let b=-a+2*a*j/10;box(rr*cos(b),rr*sin(b),2,3,'#f7d5ff')}}

   for(let sign of [-1,1])star(rr*cos(a),sign*rr*sin(a),4,'#ebb1fa');
   c.restore()
  }
 }
 if(m.defId==='artoria'){
  const p=s.party[0],near=s.enemies.filter(e=>Math.hypot(e.x-p.x,e.y-p.y)<200);
  if(near.length>=4){
   let best=-Infinity,angle=0;
   for(let j=0;j<16;j++){let a=j*TAU/16,x=p.x+112*cos(a),y=p.y+112*sin(a);
    let d=Math.min(...near.map(e=>Math.hypot(e.x-x,e.y-y)-e.r));
    if(d>best){best=d;angle=a}}
   if(best>32){c.save();c.translate(p.x,p.y);c.rotate(angle);for(let d of [58,68])path([d,-8,d+9,0,d,8],'#ffe68f',2);c.restore()}
  }
 }
 // 星阵 / 舞台 / 暗纹 / 百合等地面标记改由 Art30.decals 统一绘制。
 if(m.path?.end>t){const z=m.path;path([z.a.x,z.a.y,z.b.x,z.b.y],'#ffda771d',m.defId==='artoria'?184:142)}
}
let xpShard;
// Ground fire uses the passed side32fx v5 (continuous lines, scorch, after-smoke).
// w.fires stays the damage source; v5 state is render-only and never written back.
// Skill anchors come from the locked attack geometry, never from the current boss.
const view32={};
let fireLast32=[],fireWorld32=null,burnChunks32=new Map(),fireS32=null;
function fireReset32(s){
 if(fireWorld32===s.world)return;
 fireWorld32=s.world;fireLast32=[];burnChunks32.clear();
}
function burnAt32(x,y,time){
 const rec=burnChunks32.get(floor(x/512)+','+floor(y/512));
 return rec?rec.burn.burnAt(x,y,time):0;
}
function burnPalette32(kind){
 if(kind==='black')return {char:'#2c2130',rim:'#a88abd',hot:'#f5e9ff',ember:'#cba0de'};
 if(kind==='dragon')return {char:'#392019',rim:'#d8a987',hot:'#fff2de',ember:'#dfae7f'};
 return {char:'#332019',rim:'#dea36d',hot:'#fff0cf',ember:'#e99d5f'};
}
// Wildfire is an irregular expanding burn ring, not a trail/rod. Pure render: no state writes.
function drawBurnBloom32(s,ems,now,isLow){
 const groups=new Map();
 for(const e of ems){
  if(e.source==null)continue;
  let g=groups.get(e.source);
  if(!g){g={x:e.x,y:e.y,start:e.start,end:e.end,kind:e.kind};groups.set(e.source,g)}
  else{if(e.start<g.start){g.x=e.x;g.y=e.y;g.start=e.start}g.end=Math.max(g.end,e.end);if(e.kind==='dragon')g.kind='dragon'}
 }
 let drawn=0;const cap=isLow?4:8;
 for(const [id,g] of groups){
  if(drawn>=cap)break;
  if(!(g.start<=now)||now>g.end+0.9)continue;
  if(g.x<camX-130||g.x>camX+vw+130||g.y<camY-130||g.y>camY+vh+130)continue;
  const age=now-g.start,R=Math.min(92,14+9*age),life=now<=g.end?1:clamp(1-(now-g.end)/.9,0,1);
  const fade=clamp(life*(.55+.45*clamp(age/.6,0,1)),0,1),p=burnPalette32(g.kind);
  const idn=Math.abs(Math.floor(Number(id)||0)),seed=Wild30.hash(g.x*.17,g.y*.13,idn+17);
  const N=isLow?22:40,rad=a=>R*(1+.28*sin(a*2+seed*5)+.16*sin(a*3+now*.7+seed*2)+.10*sin(a*7-now*1.3+seed*4)+.06*sin(a*11+seed*7));
  c.save();c.globalAlpha=fade*.34;c.fillStyle=p.char;c.beginPath();
  for(let i=0;i<N;i++){const a=i/N*TAU,rr=rad(a)*.86,x=g.x+cos(a)*rr,y=g.y+sin(a)*rr*.84;i?c.lineTo(x,y):c.moveTo(x,y)}
  c.closePath();c.fill();c.restore();
  c.save();c.globalAlpha=fade*.82;
  for(let i=0;i<N;i++){
   const a=i/N*TAU,rr=rad(a),gap=Wild30.hash(i*3.1+idn,g.start*7+seed,seed*13+5);
   if(gap<.26)continue;
   const px=Math.round(g.x+cos(a)*rr),py=Math.round(g.y+sin(a)*rr*.84);
   box(px-1,py-1,gap>.62?3:2,2,gap>.8?p.hot:(gap>.45?p.rim:p.ember));
  }
  // Scattered interior embers, not a second target ring.
  if(!isLow)for(let i=0;i<9;i++){
   const a=Wild30.hash(i+idn,seed,now*.8+3)*TAU,rr=R*(.22+.48*Wild30.hash(i+3,seed+1,g.start*5));
   box(g.x+cos(a)*rr,g.y+sin(a)*rr*.84,2,2,i%3?p.ember:p.hot);
  }
  const tongues=isLow?5:8;
  for(let j=0;j<tongues;j++){
   const a=j/tongues*TAU+seed*2.1+.12*sin(now*.8+j),rr=rad(a)*.86;
   const f=.65+.35*sin(now*3.2+j*2.1+seed*9),hh=Math.max(2,Math.round((6+8*f)*(isLow?.6:1)*(.55+.45*clamp(now-g.start,.2,1))));
   const x=Math.round(g.x+cos(a)*rr),y=Math.round(g.y+sin(a)*rr*.84);
   box(x-1,y-hh,2,hh,p.ember);if(f>.6)box(x,y-hh-1,2,2,p.hot);
  }
  const n=isLow?4:8;
  for(let i=0;i<n;i++){
   const h1=Wild30.hash(i+idn*7,g.start*5,31),h2=Wild30.hash(i*3+2,idn,g.start*9+11),a=h1*TAU;
   if(Wild30.hash(i,g.start*13,now*1.7)>.92)continue;
   const rr=rad(a)*(.95+h2*.22*Math.min(1,age/2));
   box(g.x+cos(a)*rr+sin(now*.9+i+seed)*6*Math.min(1,age)-1,g.y+sin(a)*rr*.84-Math.min(26,h2*20*age)-1,2,2,p.ember);
  }
  c.restore();
  drawn++;
 }
}
function firePass(s,visible){
 fireReset32(s);fireS32=s;
 const fires=s.world.fires;
 if(window.Particles32&&Particles32.fromWorld){
  // Feed w.fires every frame, including the empty array, so v5 keeps its 3.2 s tail.
  fireLast32=Particles32.fromWorld(fires,fireLast32,t);
  if(fireLast32.length&&Particles32.makeScorch){
   const touched=new Set();
   for(const e of fireLast32){
    if(e.source==null||!Number.isFinite(e.x+e.y))continue;
    for(let cy=floor((e.y-40)/512);cy<=floor((e.y+40)/512);cy++)for(let cx=floor((e.x-40)/512);cx<=floor((e.x+40)/512);cx++){
     const key=cx+','+cy;
     if(!burnChunks32.has(key))burnChunks32.set(key,{x:cx*512,y:cy*512,burn:Particles32.makeScorch({x:cx*512,y:cy*512,w:512,h:512})});
     touched.add(key);
    }
   }
   for(const key of touched)burnChunks32.get(key).burn.add(fireLast32);
  }
  for(const rec of burnChunks32.values())if(rec.x+512>camX&&rec.x<camX+vw&&rec.y+512>camY&&rec.y<camY+vh)rec.burn.draw(c,t);
 }
 // v5 filters steam; the ground wash for quenched patches stays on the stock path.
 for(const o of fires)if(o.kind==='steam'&&t<o.end&&visible(o,o.r+4)){
  oval(o.x,o.y,o.r,o.r,'#b4e9ef33');oval(o.x,o.y,o.r,o.r,'#b8d4d7',2);
  if(!low)for(let j=0;j<6;j++)box(o.x+sin(o.x+j*9)*o.r*.6,o.y-frac(t*.94+j*.17)*38,6,8,'#ddf5fe70');
 }
 drawBurnBloom32(s,fireLast32,t,low);
 if(!window.Particles32||!Particles32.draw||!fireLast32.length)return;
 const front=s.world.fronts.find(f=>f.left>0&&visible(f,400));
 const drift=front&&Number.isFinite(front.dir)?.5*cos(front.dir*TAU/8):.35*sin(t*.48+s.seed%19);
 Object.assign(view32,{time:t,low,wind:clamp(drift+.12*sin(t*1.31),-1,1),camX,camY,vw,vh,glow:!low});
 // Drop the source link only for this draw call: each cell gets a flame, but Particles32 no longer stitches a straight trail across cells.
 const flameView=fireLast32.map(e=>e.source==null?e:Object.assign({},e,{source:null,parentCell:null,from:null}));
 Particles32.draw(c,flameView,view32);
}
function fireEdges(s,visible){
 for(const o of s.world.fires){
  if(o.kind==='steam'||t>=o.end||!visible(o,o.r+4))continue;
  const r=o.r,wait=o.hit>t;
  if(wait){
   oval(o.x,o.y,r,r,'#501526d9',4);oval(o.x,o.y,r,r,'#ffb865',2);
   const h=r*clamp((o.hit-t)/.6,0,1);if(h>0)oval(o.x,o.y,h,h,'#fff3b5',1.5);
  }else{
   // Live fire: 1.5px dashed danger radius only; the bright orange glow ring is gone.
   c.save();c.setLineDash([4,7]);c.lineDashOffset=-t*7;c.strokeStyle='#ffc07a8c';c.lineWidth=1.5;
   c.beginPath();c.arc(o.x,o.y,r,0,TAU);c.stroke();c.restore();
  }
 }
}
function render(canvas,s,options={}){
 if(options.classic&&s.cameraFocus&&!options.overview)return window.Art27.render(canvas,s,options);
 c=canvas.getContext('2d');c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;t=s.time;low=options.low;debug=options.debug;
 air=O27World.climate(s.world,options.skyTime??(options.studyDay?123:t));
 if(options.skyPreview){
  const v=options.skyPreview;
  air.rain=v.rain;air.fog=v.fog;air.sky=v.rain>.5?'阵雨':v.fog>.5?'薄雾':'晴朗'
 }
 phase(t);if(wref!==s.world){terrain(s);fringe30();baseLights=lamps.slice()}lamps=baseLights.slice();houses=s.world.buildings.slice();
 const m=s.party[0],w=s.world;
 if(options.overview&&w.country&&window.Atlas32)return Atlas32.render(c,s,options,land);
 zoom=Wild30.zoom(canvas.width,canvas.height);vw=canvas.width/zoom;vh=canvas.height/zoom;
 const follow=s.cameraFocus||m;camX=round(follow.x-vw/2);camY=round(follow.y-vh/2);
 const impact=options.walk||options.overview?null:window.Impact32?.prepare(s,low,camX,camY,vw,vh);
 if(impact){camX+=impact.x;camY+=impact.y}
 c.save();
 if(options.overview){
  const pad=options.clean?0:Math.min(canvas.height*.14,74*canvas.width/1280);
  zoom=min((canvas.width-2*pad*.3)/2400,(canvas.height-2*pad)/1600);vw=2400;vh=1600;camX=camY=0;
  box(0,0,canvas.width,canvas.height,'#081628');c.translate(round((canvas.width-2400*zoom)/2),round((canvas.height-1600*zoom)/2));
  c.scale(zoom,zoom);c.beginPath();c.rect(0,0,vw,vh);c.clip()
 }else{c.scale(zoom,zoom);c.translate(-camX,-camY)}
 if(options.overview)c.drawImage(land,0,0,2400,1600);
 const visible=(o,r=180)=>o.x>camX-r&&o.x<camX+vw+r&&o.y>camY-r&&o.y<camY+vh+r;
 if(!options.overview){
  // Opaque backing for the translucent inner corners of the old-town fringe.
  // The previous frame must never become part of the current terrain.
  if(w.country&&camX<2400&&camY<1600&&camX+vw>=0&&camY+vh>=0)c.drawImage(land,0,0,2400,1600);
  for(let z of w.cells||[]){
   if(!visible({x:z.x+400,y:z.y+400},810))continue;
   // 主图内部区块由主地表覆盖，不画外野贴图；只有外围区块需要。
   if(!(z.i>=0&&z.i<=2&&z.j>=0&&z.j<=1)&&visible({x:z.x+400,y:z.y+400},497)){
    const tex=outside(z,w);c.imageSmoothingEnabled=true;
    if(z.country){
     // Snap the two *shared* edges to the same destination pixel. Fractional
     // canvas transforms otherwise leave a hairline of last frame at every seam.
     const a=round((z.x-camX)*zoom),b=round((z.y-camY)*zoom);
     const dx=round((z.x+800-camX)*zoom)-a,dy=round((z.y+800-camY)*zoom)-b;
     c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(tex,a,b,dx,dy);c.restore()
    }
    else c.drawImage(tex,z.x-2,z.y-2,804,804);
    c.imageSmoothingEnabled=false;
   }
   if(z.lamp)lamps.push(z.lamp);
   if(z.country){
    const p=Country32.tile(w,z.i,z.j);
    lamps.push(...p.lamps);
    for(const h of p.homes){houses.push(h);for(const dx of [-65,65])lamps.push({x:h.x+dx,y:h.y-70,house:true})}
   }
   if(z.house){houses.push(z.house);for(let dx of [-65,65])lamps.push({x:z.house.x+dx,y:z.house.y-70,house:true})}
  }
  // 边缘垫条：外野贴图靠边 46 列按 2 倍等比镜像铺到主图碎边下，已向主地表取色；四周多画 2 个单位互相搭接。
  c.imageSmoothingEnabled=true;
  for(const z of w.cells||[]){
   if((z.i>=0&&z.i<=2&&z.j>=0&&z.j<=1)||!visible({x:z.x+400,y:z.y+400},498))continue;
   if(!(z.j>=0&&z.j<2&&(z.i===-1||z.i===3)||z.i>=0&&z.i<3&&(z.j===-1||z.j===2)))continue;
   const tex=outside(z,w);
   if(z.i===-1&&z.j>=0&&z.j<2){c.save();c.translate(94,0);c.scale(-1,1);c.drawImage(tex,354,0,46,400,-2,z.y,96,800);c.restore()}
   if(z.i===3&&z.j>=0&&z.j<2){c.save();c.translate(4706,0);c.scale(-1,1);c.drawImage(tex,0,0,46,400,2306,z.y,96,800);c.restore()}
   if(z.j===-1&&z.i>=0&&z.i<3){c.save();c.translate(0,94);c.scale(1,-1);c.drawImage(tex,0,354,400,46,z.x,-2,800,96);c.restore()}
   if(z.j===2&&z.i>=0&&z.i<3){c.save();c.translate(0,3106);c.scale(1,-1);c.drawImage(tex,0,0,400,46,z.x,1506,800,96);c.restore()}
  }
  c.imageSmoothingEnabled=false;

 }
 if(!options.overview&&camX<2400&&camY<1600&&camX+vw>=0&&camY+vh>=0){c.imageSmoothingEnabled=true;c.drawImage(blended30,0,0,2400,1600);c.imageSmoothingEnabled=false}
 if(w.camp.lit){oval(1200,860,98,98,'#9ef0db47',1.5);if(!w.camp.waterUsed)star(1214,844,5,'#a6ffcf')}
 weather(s,visible);Art30.glints(s);glow30(w,visible);
 const sunlight=options.sunlight!==false&&window.OrleansSun,view={x:camX,y:camY,w:vw,h:vh,air,river:riverMask};
 if(sunlight)sunlight.ground(c,s,view);
 Weather32.ground(c,s);
 veinField(s);
 for(let o of w.ash)if(visible(o)){
  for(let i=0;i<11;i++){
   let v=sin(i*2.4+o.x*.19+o.y),q=cos(i*3.9+o.x*.73);
   box(o.x-14+v*13,o.y-6+q*15,19+9*q,7+3*v,i%2?'#33202c63':'#21172869');
   box(o.x+v*18,o.y+q*17,4,2,i===2?'#f8783f':'#846456')
  }
 }
 firePass(s,visible);
 for(let o of s.drops)if(visible(o,20)){
  if(!xpShard){
   xpShard=surface(12,14);
   scratch(xpShard,()=>{path([6,1,11,7,6,13,1,7],'#19495a',0,true);path([6,3,9,7,6,12,3,7],'#68efdc',0,true);box(5,5,2,2,'white')})
  }
  c.drawImage(xpShard,round(o.x)-6,round(o.y)-12)
 }
 for(const f of w.flags||[])pennant(f.x,f.y);
 if(w.safeZone?.end>t){const z=w.safeZone;oval(z.x,z.y,95,95,'#a3ffcf29');oval(z.x,z.y,95,95,'#92f4cf',2)}
 let r=w.rescue;
 if(r){const down=r.downUntil>t,rr=down?64:r.id==='bridge'?77:r.id==='road'?90:r.id==='field'?65:68;
  oval(r.x,r.y,rr,rr,down?'#ff9669':'#6bf4eb',2);
  if(r.otherX){oval(r.otherX,r.y,rr,rr,'#6bf4eb',2);star(r.otherX,r.y,10,'#8afae2')}
  label((down?'扶起守军':r.name)+' · '+Math.ceil((down?r.downUntil:r.until)-t)+'s',r.x,r.y-rr-15,16,down?'#ffb899':'#bafdfa');box(r.x-45,r.y+37,90,6,'#172639');box(r.x-45,r.y+37,90*r.progress,6,'#98ffe4');soldier(r)}
 Art30.decals(s,visible);
 if(window.AllFXField)window.AllFXField.draw(c,s,{time:t,low,visible});
 if(window.AllFX&&AllFX.drawEnemyBoss)AllFX.drawEnemyBoss(c,s,t,low,{x:camX,y:camY,w:vw,h:vh});
 for(const a of s.party)indicators(a,s);
 Art30.effects(s);Art30.lights(s);
 const drawables=[];
 if(w.country)for(const z of w.cells||[])if(z.country){
  const p=Country32.tile(w,z.i,z.j);
  for(const o of p.mills)if(visible(o,405))drawables.push([o.y,8,o])
 }
 for(let z of w.cells||[])for(let o of z.props)if(visible(o,195))drawables.push([o.y,7,o]);
 for(const [x,y,i] of [[1456,1175,13],[356,1206,12],[610,1412,12],[1381,769,14],[1600,775,14],[2246,1410,14],[1072,827,14],[138,821,14],[247,526,14],[322,736,14],[1586,1517,14],[968,1271,14],[1820,820,14],[1925,828,14],[860,973,14],[2104,389,14]]){
  if(visible({x,y},200))drawables.push([y,7,{x,y,i}])
 }
 for(const h of houses)if(visible(h,341))drawables.push([h.y,5,h]);
 for(const l of lamps)if(!l.house&&visible(l,157))drawables.push([l.y+(l.bridge?70:90),6,l]);
 for(let o of w.objects)if(!o.fixture&&visible(o,350))drawables.push([o.y,0,o]);
 for(const o of Art30.landmarks)if(visible(o,620))drawables.push([o.sort??o.y,8,o]);
 for(const row of Art30.floraRows(s,visible))drawables.push([row.y,9,row]);
 for(let e of s.enemies)if(visible(e))drawables.push([e.y,1,e]);
 if(impact)for(const r of impact.corpse)drawables.push([r.y,10,r]);
 for(let z of w.soldiers)if(z.hp>0&&z.state!=='dead'&&visible(z))drawables.push([z.y,2,z]);
 if(visible(w.camp,308))drawables.push([824,3,w]);
 for(let i=s.party.length-1;i>=0;i--)drawables.push([s.party[i].y,4,s.party[i],i]);
 drawables.sort((a,b)=>a[0]-b[0]);
 for(let [,kind,o,i] of drawables){

  if(kind===7){c.save();const [,,, ,wi,he]=frames[o.i];c.globalAlpha=cover(s,o.x,o.y,wi/2,he);moduleAt(o.i,o.x,o.y);c.restore()}
  else if(kind===5){c.save();c.globalAlpha=cover(s,o.x,o.y,123,327);hamlet(o);c.restore()}
  else if(kind===6){c.save();c.globalAlpha=cover(s,o.x,o.y+(o.bridge?70:90),17,125);lightPost(o.x,o.y,o.x+o.y,o.bridge);c.restore()}
  else if(!kind)prop(o,m,s);
  else if(kind===1){
   const occludes=!o.boss&&o.y>=m.y&&o.y-m.y<96+(o.height||0)&&abs(o.x-m.x)<58;
   if(occludes){c.save();c.globalAlpha=.30}
   const impactPose=impact?.pose.get(o);
   if(impactPose){c.save();Impact32.react(c,impactPose,t,impact.motion)}
   creature(o,s);
   if(impactPose)c.restore();
   if(occludes)c.restore()
  }
  else if(kind===10){
   const age=t-o.t;
   c.save();
   c.globalAlpha=.75*(1-clamp((age-.027)/.12,0,1));
   if(impact.motion)Impact32.react(c,o,t,true);
   else c.translate(o.x-o.target.x,o.y-o.target.y);
   creature(o.target,s,true);
   c.restore()
  }
  else if(kind===2)soldier(o);
  else if(kind===3){c.save();c.globalAlpha=min(cover(s,1120,824,52,135),o.camp.level>=2?cover(s,992,824,75,165):1);well(o);c.restore()}
  else if(kind===8)Art30.landmark(o,s,cover);
  else if(kind===9)Art30.floraRow(o,s);
  else if(!i&&impact?.lean){
   // Plant the feet, transfer the swing to the torso; beam release kicks back.
   c.save();c.translate(o.x,o.y);c.transform(1,0,-impact.lean,1,0,0);c.translate(-o.x,-o.y);
   character(o,i,s);c.restore()
  }else character(o,i,s);

 }
 Art30.chaff(s,visible);Art30.dapples(s);Art30.lightOver(s,visible);
 if(sunlight)sunlight.bounce(c,s,view);

c.save();box(camX,camY,vw+1,vh+1,'rgba(8,18,68,'+(night*.16+air.rain*.045)+')');box(camX,camY,vw+1,vh+1,'rgba(254,129,44,'+(dusk*.13)+')');c.restore();Art30.grade(s,visible);
 if(night>.12)for(const q of lamps)if(visible(q,120))aura(q.x,q.y,q.house?67:85,'#ff9833',night*(q.house?.23:.33*lamplight));
 if(window.AllFXAfterglow&&AllFXAfterglow.draw)AllFXAfterglow.draw(c,s,t,low,{camX:camX,camY:camY,vw:vw,vh:vh});
 Art30.strikes(s);
 sky(s);Art30.pins(s);Art30.chains(s);
 if(r?.start)for(let e of s.enemies)if(e.rescueId===r.uid){const y=e.y-(e.height||0)-78;path([e.x-7,y-4,e.x,y+3,e.x+7,y-4],'#a3ffef',3)}
 if(!impact)Art30.hits(s,visible);Art30.stone(s,visible);Art30.confluence(s);blood31(m);
 fireEdges(s,visible);
 for(let o of s.fx)if(o.danger){if(window.AllFX&&AllFX.claimDanger&&AllFX.claimDanger(c,o,s,t,low))continue;effect(o,s)}
 for(const e of s.enemies)if(e.vulnerableUntil>t&&visible(e)){
  const r=e.r+21+3*sin(t*12),x=e.x,y=e.y-15;
  for(const j of [-1,1]){
   const p=[x+j*r,y-11,x+j*(r-12),y,x+j*r,y+11];
   path(p,'#123342',7);path(p,'#8fffe5',3)
  }
  const ratio=(e.vulnerableUntil-t)/(e.vulnerableUntil-e.exposedAt);
  box(x-31,y+28,62,6,'#0a2732');box(x-29,y+29,58*ratio,4,'#99fcea')
 }
 if(s.phase==='victory'){
  const last=s.log.findLast(z=>z.kind==='kill'&&z.type==='rulerAlter');
  if(last){const u=options.fall??.65;c.save();c.translate(round(last.x),round(last.y));c.scale(1.19,1.19);
   c.globalAlpha=clamp(1.5-u*1.8,.33,1);
   CS.Motion23.stamp(c,'jalter',{tag:'combat',n:u<.09?12:u<.19?13:u<.32?14:15,flip:last.x>m.x},0,0);
   c.restore()
  }
 }
 if(s.phase==='dead'&&s.damageLog.length){const a=s.damageLog.at(-1);oval(a.x,a.y,40,40,'#ff7757',4)}
 oval(m.x,m.y,6,6,'#0b1223');oval(m.x,m.y,4,4,'#fff4ac');
 for(let target of [r,w.camp.hintUntil>t||!options.overview&&!options.walk&&!s.cameraFocus&&Math.hypot(m.x-1200,m.y-860)>1000?w.camp:null,...s.enemies.filter(e=>e.boss)])if(target&&!visible(target,-44)){
  const angle=Math.atan2(target.y-m.y,target.x-m.x),dx=cos(angle),dy=sin(angle),k=min((vw/2-72)/(abs(dx)||.001),(vh/2-90)/(abs(dy)||.001));
  let x=clamp(m.x+k*dx,camX+72,camX+vw-72),y=clamp(m.y+k*dy,camY+125,camY+vh-60);
  c.save();c.translate(x,y);c.rotate(angle);path([18,0,-8,-9,-3,0,-8,9],target.boss?'#ff965a':'#8ef6ed',0,true);c.restore();
  label(target.boss?'首领':target===r?'救援':'营地 · '+Math.round(Math.hypot(m.x-1200,m.y-860)/m.speed)+'秒',x,y-18,15)
 }
 if(impact)Impact32.draw(c,impact,t,low,sparks);
 if(window.AllFXFeedback&&AllFXFeedback.drawWorld)AllFXFeedback.drawWorld(c,s,t,low,{camX:camX,camY:camY,vw:vw,vh:vh,impact});
 c.restore()
 if(window.AllFXFeedback&&AllFXFeedback.drawOverlay)AllFXFeedback.drawOverlay(c,s,t,low,{});
}
function preview(canvas,id,time){
 c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,canvas.width,canvas.height);
 c.save();c.translate(112,163);
 for(let r of [70,63,44])oval(0,0,r,r*.23,'#73eaf688',1.2);
 for(let i=0;i<4;i++){let a=time*.5+i*Math.PI/2;box(68*cos(a),16*sin(a),2,2,'#ffda80')}
 let m={x:0,y:0,defId:id,phase23:time*1.5%1,moving:true,dir23:1};if(id==='jalter'){m.dir23=[0,1,2,3,4,5,6,7][Math.floor(time*.75)%8];m.moving=time%12<10.66}
 let pose=CS.Motion23.pose({time},m);t=time;wind=floor(t*12)/12;CS.Motion23.shadow(c,{},m);spriteFx(m,pose,false);CS.Motion23.draw(c,{time},m);spriteFx(m,pose,true);c.restore()
}
// 表现层工具包：c / t / low 用取值器，其余直接给函数。
if(window.Art30)Art30.init({get c(){return c},get t(){return t},get low(){return low},get wind(){return wind},get dusk(){return dusk},get night(){return night},get air(){return air},get clear(){return air.day*(1-air.rain*.83)*(1-air.fog*.5)*(.78+dusk*.38)},get camX(){return camX},get camY(){return camY},get vw(){return vw},get vh(){return vh},get lamps(){return lamps},get houses(){return houses},get meadow(){return meadow},field:(x,y)=>O27World.fieldAt(x,y,wref),
 water:(x,y)=>O27World.water(x,y,wref),get lamplight(){return lamplight},UNIT,
 box,aura,gem,glint,wisp,bloomHit,sigil,hand,sparks,label,shadePool,surface,A});
Weather32.init({get t(){return t},get low(){return low},get camX(){return camX},get camY(){return camY},get vw(){return vw},get vh(){return vh},get air(){return air},get houses(){return houses},get lamps(){return lamps},box,oval,aura,surface});
if(window.Land32)Land32.init({get c(){return c},get wind(){return wind},get low(){return low},get camX(){return camX},get camY(){return camY},get vw(){return vw},get vh(){return vh},UNIT,box,oval,surface,canopy,A});
if(window.Atlas32)Atlas32.init({surface,box,A,moduleAt,hamlet,prop,scratch,landmark:Art30.landmark,get air(){return air},get night(){return night},get dusk(){return dusk}});
window.Art={ready,render,preview,enemies};
})();
