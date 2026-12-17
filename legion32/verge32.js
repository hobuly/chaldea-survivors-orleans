// Shared two-unit pixel treatment for the old town and all country tiles.
// The grass and low planting here are purely surface details.
(function(g){
'use strict';
const h=Wild30.hash,{sin,cos,floor,ceil,round,abs,max,min,sqrt}=Math;
const sat=v=>v<0?0:v>1?1:v,clamp=(v,n)=>v<0?0:v>n?n:v;
const rgb=v=>parseInt('ff'+v.slice(4)+v.slice(2,4)+v.slice(0,2),16)>>>0;
const pal=s=>s.split(' ').map(rgb);
const grass=pal('234f40 2d6445 367a47 438c49 549e49 67ad4d 7abb4f 8cc957 9fd45c b5db67 c8e879 d9ed8a');
const leaves=pal('153e37 194d3e 226345 30734a 408949 5b9c4a 77b749 99c956 bcd86b e0e98a');
const flower=pal('fff5c9 f8faf0 ecbbcf f5e4ef f9bc62 dcb7fc');
const shade=rgb('203d36'),stem=rgb('366640'),sun=rgb('fee28a'),rust=rgb('d78a34');
function mix(a,b,t){
 const k=1-t;
 return (0xff000000|(round((a>>16&255)*k+(b>>16&255)*t)<<16)|(round((a>>8&255)*k+(b>>8&255)*t)<<8)|round((a&255)*k+(b&255)*t))>>>0
}
// Broad patches with tufts along their light boundary. Use the large scale
// values for grouping rather than assigning a new colour to every blade.
function lawn(light,n,small,wood){
 const v=5.65+1.04*light+min(.58,n*.65)+.2*small-1.75*wood;
 return grass[clamp(floor(v),11)]
}
function detail(data,W,H,X,Y,kinds,seed){
 const ox=X/2,oy=Y/2;
 const can=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&!kinds[y*W+x];
 function dot(x,y,col){
  if(can(x,y))data[y*W+x]=col
 }
 function bush(x,y,rad,variant){
  const w=rad*1.43|0;
  for(let j=-3;j<=6;j++)for(let i=-w;i<=w;i++){
   if(i*i/(w*w)+(j-1)**2/24>1||!can(x+i,y+j))continue;
   const p=(y+j)*W+x+i;data[p]=mix(data[p],shade,.42)
  }
  const clouds=3+floor(rad/5);
  for(let k=0;k<clouds;k++){
   const a=h(x+ox,k,seed),b=h(k,y+oy,seed+933);
   const r=round(rad*(.45+.37*a)),cx=x+round((k/(clouds-1)-.5)*rad*1.64),cy=y-round(r*.47+rad*.38*sin(PI*k/(clouds-1)))+round(b*3);
   for(let v=-r;v<r;v++)for(let u=-r;u<=r;u++){
    const px=cx+u,py=cy+v;
    if(!can(px,py))continue;
    const leaf=h(floor((px+ox)/3),floor((py+oy)/2),seed+77);
    const dd=(u*u*.9+v*v*1.53)/(r*r);
    if(dd>.7+.38*leaf+.12*h(px+ox,py+oy,seed))continue;
    const band=-.6*u/r-1.83*v/r;
    let col=floor(3.15+band+2.44*(leaf-.46)+variant);
    if(band>1.28&&leaf>.44)col++;
    if(dd>.6&&v>0)col--;
    data[py*W+px]=leaves[clamp(col,9)]
   }
  }
 }
 const PI=Math.PI;
 // The same overlapping 48-pixel source lattice is evaluated by both tiles.
 for(let by=floor((oy-25)/48);by*48<oy+H+29;by++)for(let bx=floor((ox-28)/48);bx*48<ox+W+28;bx++){
  const wx=bx*48+floor(h(bx,by,seed+401)*48),wy=by*48+floor(h(bx,by,seed+402)*48),x=wx-ox,y=wy-oy;
  const patch=.47+.21*sin(wx*.049+wy*.021)+.21*cos(wy*.065-wx*.016)+.17*sin(wy*.093+wx*.035);
  const r=h(bx,by,seed+11);
  const woodland=Country32.canopy(wx*2,wy*2);
  const shore=!Country32.bankClear(wx*2,wy*2,73);
  const clump=r<.069+.14*woodland+.09*shore;
  if(clump)bush(x,y,10+floor(h(bx,by,seed+937)*9),patch*1.37);
  if(patch<.37||h(by,bx,seed+485)<.53||woodland>.91)continue;
  // Daisies and little sprays of one or two flower colours. Leave quiet
  // ribbons of unflowered turf between groups.
  const k=h(bx,by,seed+1321),col=flower[k<.49?1:k<.71?0:k<.82?2:k<.94?4:5];
  const count=3+floor(h(by,bx,seed+430)*8);
  for(let n=0;n<count;n++){
   const a=h(bx*13+n,by,seed+534)*6.28,len=h(by*17+n,bx,seed+310)*23;
   const p=round(x+cos(a)*len),q=round(y+sin(a)*len*.63);
   if(!can(p,q)||!can(p,q+3))continue;
   const l=h(wx+n,wy,seed+772);
   dot(p,q+2,stem);dot(p+1,q+2,stem);dot(p,q+3,stem);
   dot(p-1,q,col);dot(p+1,q,col);dot(p,q-1,col);dot(p,q+1,col);
   if(l>.55){dot(p-1,q+1,col);dot(p+1,q-1,col)}
   dot(p,q,l>.27?sun:rust)
  }
 }
 for(let j=0;j<H;j+=2)for(let i=0;i<W;i+=2){
  const a=ox+i,b=oy+j,p=h(a,b,seed+11);
  if(p>.27)continue;
  const x=i+(p>.16),y=j+(h(b,a,seed+7)>.5);
  if(!can(x,y))continue;
  const k=y*W+x,col=data[k],lit=(col>>8)&255;
  if(lit<97)continue;
  const u=h(b,a,seed+31);
  const band=sin(a*.029+b*.082)*.35+cos(a*.053-b*.117)*.27+.19*sin(b*.239+a*.07);
  if(u>.33+band*.62&&!(y>=2&&abs(lit-(data[k-2*W]>>8&255))>26))continue;
  const idx=clamp(floor((lit-83)/13),10),q=2+floor(h(a,b,seed+81)*3.9);
  const shift=h(a,b,seed+53)>.42?1:-1;
  const high=grass[clamp(idx+1,11)],low=grass[clamp(idx-2,11)];
  for(let t=0;t<q;t++)dot(x+(t>2?shift:0),y-t,t<q-2?low:high);
  if(q>3){
   dot(x+2,y-1,low);dot(x+2,y-2,high);dot(x+2+shift,y-3,high);
   if(u<.23){dot(x-1,y,low);dot(x-2,y-1,high);dot(x-2,y-2,high)}
  }
 }
}
g.Verge32={lawn,detail};
})(window);
