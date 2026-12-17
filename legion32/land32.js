// Reuses the existing countryside palettes, plant tufts, reeds, lamp posts and bridge.
// Each sector is a 400x400 two-unit pixel map. Coordinates always refer to the world,
// including noise, trampling, ripples and the overlap along each shared bank.
(function(g){
'use strict';
const C=g.Country32,{abs,round,sin,cos,floor,ceil,min,max,sqrt}=Math;
const hash=g.Wild30.hash,clamp=(n,l,h)=>n<l?l:n>h?h:n;
const colors=s=>s.split(' ').map(v=>parseInt('ff'+v.slice(4)+v.slice(2,4)+v.slice(0,2),16)>>>0);
const greens=colors('24543f 2b6141 336f44 3d7d46 488b47 559c48 69ae4b 80bf51 9bce5b b8db6b');
const dirt=colors('6b5246 7d614d 917255 a5845e b89768 cba974 dcbb83 e4c58c');
const crops=[colors('7a5628 94682b b47c2c cf9332 e5ab3f f5c352 ffdc78'),
 colors('64622e 827531 978637 b5a745 c7b94c d6ca69 e1da89'),
 colors('72582c 896639 986f37 ac8845 bb984d d2af6b ddc48a')];
const shore=colors('203e58 264b61 295a70 326c7e 437c85 518f8d 719e91 97afa0');
const rock=colors('293d3a 394e41 576044 737453 8f8a61 b29e70 d3bb84');
const cache=new Map(),bankArt=new WeakMap();
let K;
function noise(X,Y,s,seed){
 const x0=floor(X/s),y0=floor(Y/s),n=ceil(800/s)+3,grid=new Float32Array(n*n);
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++)grid[k++]=hash(x0+i,y0+j,seed+s)*2-1;
 const xx=new Float32Array(400),yy=new Float32Array(400);
 for(let i=0;i<400;i++){xx[i]=(X+2*i)/s-x0;yy[i]=(Y+2*i)/s-y0}
 return (x,y)=>{
  const u=xx[x],v=yy[y],p=u|0,q=v|0,a=u-p,b=v-q,i=q*n+p;
  return (grid[i]*(1-a)+grid[i+1]*a)*(1-b)+(grid[i+n]*(1-a)+grid[i+n+1]*a)*b
 }
}
// Rasterize short segments once. The same curved route centreline is used in all
// three views and for excluding tree trunks from the carriageways.
function roadMask(p){
 const dist=new Int16Array(400*400);dist.fill(120);
 for(const e of p.roads){
  const r=e.width+41,l=max(0,ceil((e.x0-p.x-r)*.5)),b=min(399,floor((e.x1-p.x+r)*.5));
  const a=max(0,ceil((e.y0-p.y-r)*.5)),h=min(399,floor((e.y1-p.y+r)*.5));
  for(let j=a;j<=h;j++){
   const v=p.y+2*j-e.y;
   for(let i=l,t=j*400+i;i<=b;i++,t++){
    const u=p.x+2*i-e.x,z=clamp((u*e.dx+v*e.dy)*e.inv,0,1);
    const w=u-z*e.dx,d=v-z*e.dy,m=round(sqrt(w*w+d*d)-e.width);
    if(m<dist[t])dist[t]=m
   }
  }
 }
 return dist
}
function blend(a,b,t){
 const s=1-t;
 return (0xff000000|(round((a>>16&255)*s+(b>>16&255)*t)<<16)|(round((a>>8&255)*s+(b>>8&255)*t)<<8)|round((a&255)*s+(b&255)*t))>>>0
}
function edgeMix(p,data,land){
 if(!land||p.i< -1||p.i>3||p.j< -1||p.j>2)return;
 const n=80;
 for(let a=0;a<400;a++)for(let d=0;d<n;d++){
  const w=(1-d/n)**2*.92,k=floor(d/2);
  const put=(i,x,y,along,hi)=>{
   const t=w*clamp(1-max(-along,along-hi)/n,0,1)**2;if(!t)return;
   data[i]=blend(data[i],land[clamp(y,0,799)*1200+clamp(x,0,1199)],t)
  };
  const x=p.x/2+a,y=p.y/2+a;
  if(p.i===-1)put(a*400+399-d,k,y,y,799);
  if(p.i===3)put(a*400+d,1199-k,y,y,799);
  if(p.j===-1)put((399-d)*400+a,x,k,x,1199);
  if(p.j===2)put(d*400+a,x,799-k,x,1199)
 }
}
function paint(p,w,land){
 const key=w.seed+'/'+p.key;
 let img=cache.get(key);if(img){cache.delete(key);cache.set(key,img);return img}
 const {x:X,y:Y}=p,seed=w.seed;
 img=K.surface(400,400);
 const c=img.getContext('2d'),pix=c.createImageData(400,400),data=new Uint32Array(pix.data.buffer);
 const [grain,clump,patch,hill]=[8,32,80,200].map(k=>noise(X,Y,k,seed));
 const roads=roadMask(p),kinds=new Uint8Array(160000);
 const woods=p.forest,fort=X<-2400&&X>=-4800&&Y>=0&&Y<=2400;
 // Four samples per grove are enough to shade the ground under the canopies.
 const cover=new Float32Array(21*21);
 if(woods.length)for(let j=0;j<=20;j++)for(let i=0;i<=20;i++)cover[j*21+i]=C.canopy(X+i*40,Y+j*40);
 for(let j=0,t=0;j<400;j++){
  const y=Y+2*j,fy=j/20,jj=floor(fy),v=fy-jj;
  const shorelines=p.lakes.map(l=>C.lakeRow(l,y)).filter(Boolean);
  const lake=shorelines[0];
  for(let i=0;i<400;i++,t++){
   const x=X+2*i,a=grain(i,j),b=clump(i,j),d=patch(i,j),e=hill(i,j),r=hash(x,y,seed);
   const k=.93*a+1.12*b+1.46*d+1.96*e+.66*r;
   if(lake){
    const depth=min(x-lake[0],lake[1]-x);
    if(depth>=0&&x<lake[1]){
     const stripe=hash(x>>5,y>>2,seed+51);
     data[t]=shore[clamp(floor(5.75-min(1,depth/94)*4.2+.6*d+.45*b+.59*stripe+.24*a),0,7)];
     if(depth<=2||depth<=10&&r>.88)data[t]=shore[r>.4?6:7];
     kinds[t]=6;continue
    }
    if(depth>-17+6*b+7*a){data[t]=rock[clamp(floor(2.1+k*.4+r*2+depth*.12),0,6)];kinds[t]=5;continue}
   }
   const gap=roads[t]+7*b+4*a+7*d;
   if(gap<r*4||roads[t]<-19){
    const rut=abs(gap+21)<2.3&&e>-.41;
    data[t]=dirt[clamp(floor(3.6+k*.58-(gap>0?.8:0)-(rut?1.2:0)),0,7)];
    kinds[t]=4;continue
   }
   const code=p.farms.length&&roads[t]>12?C.cropAt(x,y,p.farms):0;
   if(code){
    const c=floor((code-1)/3);
    data[t]=crops[c][clamp(floor(2.48+((code-1)%3)*.65+k*.77+.24*sin(x*.34+y*.04)),0,6)];
    kinds[t]=c+1;continue
   }
   let dark=0;
   if(woods.length){
    const u=i/20,ii=floor(u),f=u-ii,z=jj*21+ii;
    dark=(cover[z]*(1-f)+cover[z+1]*f)*(1-v)+(cover[z+21]*(1-f)+cover[z+22]*f)*v
   }
   let col=Verge32.lawn(.58*a+.86*b+1.42*d+1.76*e,r-.3,b,dark);
   if(fort){
    const h=((x+3700)/961)**2+((y-1780)/790)**2;
    if(h<1.24)col=blend(col,rock[clamp(floor(2.1+k*.54),0,6)],clamp(1.34-h+.19*b+.18*d,0,1)*.84)
   }
   data[t]=col
  }
 }
 edgeMix(p,data,land);Verge32.detail(data,400,400,X,Y,kinds,seed);c.putImageData(pix,0,0);
 const rect=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(round(x),round(y),round(a),round(b))};
 // World-anchored tufts. The neighbouring sector paints the same top
 // pixels of each tuft at its lower edge, so furrows never have a straight seam.
 for(let j=0;j<412;j+=3)for(let i=0;i<400;i+=3){
  const ix=i+floor(hash(i+X,j+Y,seed+13)*3),iy=j+floor(hash(j+Y,i+X,seed+14)*3);
  if(ix>=400)continue;
  const x=X+ix*2,y=Y+iy*2,r=hash(x,y,seed+77);
  let code=0;
  if(iy<400)code=kinds[iy*400+ix];
  else if(p.farms.length){
   const a=C.cropAt(x,y,p.farms);
   if(a&&C.roadGap(x,y,p.roads,26)>12)code=ceil(a/3)
  }
  if(code>=4||iy>=400&&(!code||C.wet(x,y)))continue;
  if(code){
   const k=code===3?1+3*r:4+5*r;
   rect(ix,iy-k,1,k,code===2?'#686527':'#8a5a26');
   rect(ix,iy-k,1,code===3?1:3,code===2?'#d2c672':code===3?'#dcb571':r>.56?'#f7c75c':'#e0a843');
   if(r>.81&&code<3)rect(ix+1,iy-k-1,1,2,code===1?'#ffe48c':'#e1da89');
  }
 }
 cache.set(key,img);if(cache.size>22)cache.delete(cache.keys().next().value);
 return img
}
function bankData(l){
 let p=bankArt.get(l);if(p)return p;
 const path=new Path2D(),tips=[],ripples=[],edge=[];
 for(let y=l.top,i=0;y<l.bottom;y+=2,i++){
  const [a,b]=l.rows[i];
  if(l.span&&abs(y-l.y)<66)continue;
  path.rect(a,y,b-a,2);
  for(let j=0;j<2;j++){
   const x=j?b:a,r=hash(i,j,249);
   if(r<.18)tips.push([x+(j?1:-1)*(4+hash(i,j,4)*14),y,10+hash(i,j,13)*25]);
   if(r>.6)edge.push([x+(j?1:-1)*6,y,2+floor(hash(i,j,7)*7)]);
  }
  const n=ceil((b-a)/550);
  for(let j=0;j<n;j++){
   const r=hash(i,j,89);
   if(r<.58)ripples.push([a+(b-a)*hash(i,j,18),y,r*15,6+hash(i,j,77)*24])
  }
 }
 p={path,tips,edge,ripples};bankArt.set(l,p);return p
}
function water(s,visible){
 const {c,camX,camY,vw,vh,wind,low}=K;
 for(const l of C.lakes){
  if(l.right+70<camX||l.left-70>camX+vw||l.top>camY+vh+60||l.bottom<camY)continue;
  const bank=bankData(l);
  c.save();c.clip(bank.path);
  // Preserve the original foot reflection scale on the new shallow lake.
  if(!low){
   for(const o of s.world.objects)if(o.type==='tree'&&!o.broken&&visible(o,210)&&o.y<l.bottom&&o.y>l.top-230){
    c.save();c.globalAlpha=.29;c.translate(o.x,o.y);c.scale(1,-.72);K.canopy(o);c.restore()
   }
   for(const m of s.party)if(visible(m)&&!C.bankClear(m.x,m.y,104)){
    c.save();c.globalAlpha=.51;c.translate(round(m.x),round(m.y));c.scale(K.UNIT,-.78*K.UNIT);
    CS.Motion23.stamp(c,m.defId,CS.Motion23.pose(s,m),0,0);c.restore()
   }
  }
  for(let k=0;k<bank.ripples.length;k+=low?3:1){
   const [x,y,a,r]=bank.ripples[k];if(x<camX-48||x>camX+vw+48||y<camY-4||y>camY+vh)continue;
   const v=sin(wind*1.85+a+y*.054);
   if(v<.21)continue;
   const xx=x+8*sin(wind*1.32+a);
   K.box(xx,y,r*v,2,v>.96?'#c6f7fde0':v>.8?'#8fd5ea91':'#83dacc56');
   if(v>.987&&!low){K.box(xx+4,y-2,2,6,'#dcffffda');K.box(xx-6,y+4,6,1,'#97dfefaa')}
  }
  for(const m of s.party)if(C.wet(m.x,m.y)){
   for(let i=0;i<3;i++){
    const u=(s.time*1.2+i/3)%1,v=m.moving?u*61:0;c.globalAlpha=.7*(1-u);
    K.oval(m.x-v*cos(m.angle),m.y-v*sin(m.angle),43*u+5,22*u+3,'#bcf6f5',2)
   }
  }
  c.restore();
  for(const [x,y,a] of bank.edge)if(x>camX-10&&x<camX+vw&&y>camY-3&&y<camY+vh+3){
   K.box(x-3,y,a+3,4,'#343d44');K.box(x-3,y-2,a+2,3,'#718579')
  }
  for(const [x,y,h] of bank.tips)if(x>camX-12&&x<camX+vw+9&&y>camY-4&&y<camY+vh+38){
   const v=round(sin(wind*2+y*.01)*3);
   for(let i=-1;i<2;i++){K.box(x+i*3,y-h*.55,2,h*.55,'#244237');K.box(x+i*3+v*.5,y-h,2,h*.55,i?'#648259':'#819153')}
   K.box(x+v*.5,y-h-5,3,7,'#d89241')
  }
  if(l.span&&visible(l,222)){
   c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
   c.drawImage(K.A.bridge,465,205,606,250,l.x-l.span/2,l.y-78,l.span,158);c.restore()
  }
 }
}
function stalks(p,add){
 if(!p.farms.length)return;
 for(let gy=0;gy<800;gy+=10)for(let gx=0;gx<800;gx+=10){
  const x=p.x+gx+floor(hash(p.x+gx,p.y+gy,651)*10),y=p.y+gy+floor(hash(p.y+gy,p.x+gx,931)*10);
  const k=C.cropAt(x,y,p.farms);
  if(!k||k>6||C.roadGap(x,y,p.roads,24)<14)continue;
  add(x,y,true,(k<=3?23:18)+hash(x,y,512)*13,hash(y,x,551),k>3)
 }
}
g.Land32={init:k=>K=k,paint,water,stalks};
})(window);
