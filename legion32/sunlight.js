// Orleans / daylight study. Read only; the same world point always receives
// the same light at a given simulation time, including after a save/restore.
(function(g){
'use strict';
const {sin,cos,min,max,round,floor,ceil,PI}=Math,hash=Wild30.hash;
const clamp=v=>max(0,min(1,v)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const mod=(x,n)=>((x%n)+n)%n;
const W=1024,H=768,scale=3,WR=W*scale,HR=H*scale;
function generator(s){return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function field(step,rng){
 const nx=W/step,ny=H/step,stride=nx+1,vals=new Float32Array(stride*(ny+1));
 for(let j=0;j<ny;j++){
  for(let i=0;i<nx;i++)vals[j*stride+i]=rng()*2-1;
  vals[j*stride+nx]=vals[j*stride]
 }
 vals.set(vals.subarray(0,stride),ny*stride);
 return (x,y)=>{
  const u=x/step,v=y/step,i=floor(u),j=floor(v),p=i+j*stride;
  let dx=u-i,dy=v-j;dx=dx*dx*(3-2*dx);dy=dy*dy*(3-2*dy);
  return (vals[p]*(1-dx)+vals[p+1]*dx)*(1-dy)+(vals[p+stride]*(1-dx)+vals[p+stride+1]*dx)*dy
 }
}
function tex(){
 const z=document.createElement('canvas');z.width=W;z.height=H;
 const ctx=z.getContext('2d'),img=ctx.createImageData(W,H);
 return {a:new Uint32Array(img.data.buffer),seal(){ctx.putImageData(img,0,0);return ctx.createPattern(z,'repeat')}}
}
// Optical thickness is the sum of the depths through a family of lobes.
// Main heads, merging flanks and detached tufts are placed separately.
// A periodic domain warp breaks their silhouettes without adding grain
// to the grass. No pixels are sampled from the game or the reference photos.
function cast(rng){
 const depth=new Float32Array(W*H);
 function lobe(cx,cy,rx,ry,slant,k){
  const X=round(cx),Y=round(cy),dy=ceil(ry),dx=ceil(rx+Math.abs(slant)*ry);
  for(let j=-dy;j<=dy;j++){
   const y=mod(j+Y,H)*W,b=1-(j/ry)**2,offset=slant*j;
   if(b<=0)continue;
   for(let i=-dx;i<=dx;i++){
    const v=b-((i-offset)/rx)**2;
    if(v>0)depth[y+((X+i+W)&(W-1))]+=k*v*(1.75-.75*v)
   }
  }
 }
 for(let j=0;j<5;j++)for(let i=0;i<6;i++){
  const cx=(i+.23+.54*rng()+.38*(j%2))*W/6,cy=(j+.24+.52*rng())*H/5;
  const r=20+40*rng(),f=.63+.32*rng(),k=.69+.46*rng(),slant=-.48+.78*rng();
  const lob=(u,v,size,z)=>lobe(cx+r*(u+v*slant*f),cy+r*v*f,r*size,r*size*f*(.82+.31*rng()),slant,z*k);
  lob(0,0,1,1.13);
  let a=rng()*6.28;
  for(let n=0;n<9;n++){
   const b=a+n*2*PI/9+(.5-rng())*.4,dist=.58+.45*rng(),size=.26+rng()*.5;
   const x=cos(b)*dist,y=sin(b)*dist;
   lob(x,y,size,.42+.54*rng());
   if(rng()>.34)lob(x+size*(rng()-.3),y+size*(rng()-.35),size*.54,.38+.33*rng())
  }
  // A few downwind fragments, with more sky between than inside the parent.
  for(let n=0,nl=1+floor(rng()*3);n<nl;n++){
   const x=(rng()>.24?1:-1)*(1.38+rng()*.8),y=rng()*2.7-1.35,b=.15+.26*rng();
   lob(x,y,b,.37+.5*rng());lob(x+.73*b,y-.4*b,b*.72,.49)
  }
 }
 return depth
}
// Two small, separable, periodic box filters simulate scattered light.
// Keep the tonal depth inside each mass, soften the border of the shadow
// before compositing and do not blur the pixel art beneath it.
function scatter(D,radius){
 const tmp=new Float32Array(W*H),k=1/(2*radius+1);
 for(let y=0;y<H;y++){
  const i=y*W;let s=0;
  for(let x=-radius;x<=radius;x++)s+=D[i+(x&(W-1))];
  for(let x=0;x<W;x++){
   tmp[i+x]=s*k;s+=D[i+((x+radius+1)&(W-1))]-D[i+((x-radius)&(W-1))]
  }
 }
 for(let x=0;x<W;x++){
  let s=0;
  for(let y=-radius;y<=radius;y++)s+=tmp[x+mod(y,H)*W];
  for(let y=0;y<H;y++){
   D[x+y*W]=s*k;s+=tmp[x+(y+radius+1)%H*W]-tmp[x+(y+H-radius)%H*W]
  }
 }
}
let penumbra,daylight,cool;
function prepare(){
 if(penumbra)return;
 const rnd=generator(274391),D=cast(rnd),shade=tex(),light=tex(),sky=tex();
 const [a,b,c,d,e,f,h,i]=[64,64,16,16,8,8,4,2].map(n=>field(n,rnd));
 scatter(D,2);scatter(D,2);
 const amount=new Float32Array(W*H);
 for(let y=0,n=0;y<H;y++)for(let x=0;x<W;x++,n++){
  const A=a(x,y),B=b(x,y),C=c(x,y),E=d(x,y),F=e(x,y),G=f(x,y),J=h(x,y),K=i(x,y);
  const u=x+W+10*A+5.5*C+2.3*F+1.18*J+.53*K,v=y+H+9*B+5.3*E+2.1*G-.86*J+.36*K;
  const lx=floor(u),ly=floor(v),x0=lx&(W-1),x1=(x0+1)&(W-1),y0=(ly%H)*W,y1=(ly%H+1)%H*W,fx=u-lx,fy=v-ly;
  const rho=(D[y0+x0]*(1-fx)+D[y0+x1]*fx)*(1-fy)+(D[y1+x0]*(1-fx)+D[y1+x1]*fx)*fy;
  const tau=rho*(.94+.2*A+.09*E+.08*F);
  amount[n]=.74*(1-Math.exp(-tau*2.14))+.26*smooth(tau/1.72)
 }
 scatter(amount,1);
 for(let y=0,n=0;y<H;y++)for(let x=0;x<W;x++,n++){
  const dim=clamp(amount[n]),lit=1-smooth(dim*1.19);
  const clear=.92+.07*b(x,y)+.04*c(x,y);
  shade.a[n]=(round(103*dim)<<24)|0x00965b37;
  light.a[n]=(round(74*clear*lit)<<24)|0x0044e5fb;
  sky.a[n]=(round(36*dim)<<24)|0x0072441f
 }
 penumbra=shade.seal();daylight=light.seal();cool=sky.seal()
}
function draw(c,v,tex,op,k){
 if(k<.002)return;
 c.globalCompositeOperation=op;c.globalAlpha=clamp(k);
 c.fillStyle=tex;c.fillRect(v.x-1,v.y-1,v.w+2,v.h+2)
}
function ground(c,s,v){
 const air=v.air,t=s.time;
 const k=v.day=clamp(air.day*1.18)*(1-.86*air.rain)*(1-.33*air.fog)*(1-.44*air.dusk)*(v.level??1);
 if(k<.012)return;
 prepare();
 // Move downwind with a slow crosswind component. No camera parallax,
 // snapping to cells or resets at the edge of the original chapter.
 const px=mod(26*t+6*sin(t*.29)+hash(s.seed,7,42)*WR,WR);
 const py=mod(7.2*t+7*sin(t*.23)+hash(s.seed,3,32)*HR,HR);
 const move=new DOMMatrix([scale,0,0,scale,px,py]);
 penumbra.setTransform(move);daylight.setTransform(move);cool.setTransform(move);
 c.save();c.imageSmoothingEnabled=true;
 draw(c,v,daylight,'screen',k*.8);
 draw(c,v,daylight,'lighter',k*.17);
 draw(c,v,penumbra,'multiply',k*.56);
 if(v.x<1280&&v.x+v.w>765&&v.y<715&&v.y+v.h>0){
  c.save();c.clip(v.river);
  c.globalCompositeOperation='screen';c.globalAlpha=.14*k;c.fillStyle='#429bee';c.fillRect(772,0,520,714);
  c.globalAlpha=clamp(k*.81);c.fillStyle='#d2f7ff';
  for(let i=0;i<108;i++){
   const x=903+hash(i,4,234)*291,y=hash(i,7,254)*711;
   const f=sin(2.8*t+i*157+sin(t*1.42+x));
   if(f<.58)continue;
   const X=round(x+5*sin(y+t)),Y=round(y+2*sin(x+t*1.5)),len=round((f-.5)*15);
   c.fillRect(X,Y,len,2);
   if(f>.95){c.fillRect(X+2,Y-2,2,6);c.fillRect(X-5,Y+4,4,1)}
  }
  c.restore()
 }
 c.restore()
}
function bounce(c,s,v){
 const k=v.day;if(k<.012)return;
 c.save();c.imageSmoothingEnabled=true;
 draw(c,v,penumbra,'multiply',k*.55);
 draw(c,v,cool,'source-over',k*.95);
 draw(c,v,daylight,'screen',k*.13);
 c.restore()
}
g.OrleansSun={prepare,ground,bounce}
})(window);
