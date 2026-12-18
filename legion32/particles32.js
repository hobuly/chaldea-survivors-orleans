/* Particles32 | original procedural pixel flames, Canvas 2D. */
(function (root) {
  'use strict';
  const W=84, H=154, X=42, Y=141, R=25, LIMIT=18, COLS=6;
  const floor=Math.floor, min=Math.min, max=Math.max;
  const clamp=(v,l,h)=>max(l,min(v,h));

  const entries=Array.from({length:LIMIT},()=>({key:null}));
  let sheet, image, pixels;
  function init() {
    const c=document.createElement('canvas');
    c.width=W*COLS; c.height=H*Math.ceil(LIMIT/COLS);
    sheet=c.getContext('2d');
    image=sheet.createImageData(W,H);
    pixels=new Uint32Array(image.data.buffer);
  }
  function seedOf(id) {
    let h=2166136261;
    const s=String(id);
    for(let i=0;i<s.length;i++) h=Math.imul(h^s.charCodeAt(i),16777619);
    return h>>>0;
  }
  function rand(n) {
    n=Math.imul(n^(n>>>16),0x7feb352d);
    n=Math.imul(n^(n>>>15),0x846ca68b);
    return ((n^(n>>>16))>>>0)/4294967296;
  }
  // Packed RGBA keys, ordered from transparent halo to white-hot core.
  function ramp(hex) {
    const bytes=new Uint8ClampedArray(hex.length*4);
    hex.forEach((n,i)=>bytes.set([n>>>24,n>>>16&255,n>>>8&255,n&255],i*4));
    return new Uint32Array(bytes.buffer);
  }
  const ramps=[
    ramp([0,0xff581412,0xff52152b,0xf7430f62,0xa33729ff,0xd84a21ff,0xfa731fff,0xffa729ff,0xffdf50ff,0xffed84ff,0x75566829]),
    ramp([0,0xa629dd16,0x9525c342,0x611278ab,0x92103aff,0xb61041ff,0xcb123cff,0xf12139ff,0xff563bff,0xffb876ff,0x56286a50]),
    ramp([0,0xffbc3614,0xffbd262f,0xff9b1066,0xff781af2,0xffb42dff,0xffdc53ff,0xffef8dff,0xffffdcff,0xffffffff,0xb2886324])
  ];
  // A seamless turbulence tile. Octaves share one lookup so cost is bounded.
  const tex=new Float32Array(256*256);
  const smooth=t=>t*t*(3-2*t);
  const unit=v=>clamp(v,0,1);
  function buildNoise(){
    for(let n=8;n<=128;n*=2){
      const points=new Float32Array(n*n);
      for(let k=0;k<points.length;k++)points[k]=rand(k+n*977)*2-1;
      const weight=(8/n)**.82;
      for(let y=0;y<256;y++){
        const v=y*n/256,j=floor(v),j2=(j+1)%n,dy=smooth(v-j);
        for(let x=0;x<256;x++){
          const u=x*n/256,i=floor(u),i2=(i+1)%n,dx=smooth(u-i);
          tex[y*256+x]+=weight*((points[j*n+i]*(1-dx)+points[j*n+i2]*dx)*(1-dy)
                  +(points[j2*n+i]*(1-dx)+points[j2*n+i2]*dx)*dy);
        }
      }
    }
  }
  buildNoise();
  function noise(x,y){
    const u=floor(x),v=floor(y),dx=x-u,dy=y-v;
    const i=u&255,j=(v&255)<<8,m=(u+1)&255,k=(v+1&255)<<8;
    return (tex[j+i]*(1-dx)+tex[j+m]*dx)*(1-dy)+(tex[k+i]*(1-dx)+tex[k+m]*dx)*dy;
  }
  // Fixed low-resolution tiles. A parcel travels up a curling column, sheds
  // a smaller tongue and cools into a larger smoke lobe in the same flow.
  const N=W*H, mass=new Float32Array(N),temp=new Float32Array(N);
  const smokeColors=[
    ramp([0x19172600,0x271d2d00,0x40273300,0x63343900,0x893d3600,0xad382b00,0xc04a2b00,0xf5722600]),
    ramp([0x17142700,0x22152d00,0x35163300,0x49143600,0x5e123800,0x79113200,0xad183700,0xd7203800]),
    ramp([0x201d2b00,0x30263300,0x4e343600,0x76463800,0x9b533100,0xce622200,0xf38a2b00,0xffb73900])
  ];
  function puff(x,y,rx,ry,energy,opacity) {
    if(rx<.4||ry<.4||opacity<.01)return;
    const l=max(0,Math.ceil(x-rx)),r=min(W-1,floor(x+rx));
    const top=max(0,Math.ceil(y-ry)),bottom=min(H-1,floor(y+ry));
    const ix=1/(rx*rx),iy=1/(ry*ry);
    for(let j=top;j<=bottom;j++){
      const v=1-(j-y)*(j-y)*iy;
      for(let i=l,k=j*W+l;i<=r;i++,k++){
        const d=v-(i-x)*(i-x)*ix;
        if(d<=0)continue;
        const m=d*opacity;
        mass[k]=max(mass[k],m)+min(mass[k],m)*.21;
        const heat=energy*(.52+.48*d);
        temp[k]=max(temp[k],heat)+min(temp[k],heat)*.065;
      }
    }
  }
  const sin=Math.sin,cos=Math.cos;
  function flame(seed,t,wind,p,kind,low,life,elapsed,cool) {
    const colors=ramps[kind], smoke=smokeColors[kind];
    const sx=seed&255,sy=seed>>>8&255;
    const strength=(.80+.2*p);
    const h=(kind===2?1.06:1)*strength;
    mass.fill(0);temp.fill(0);pixels.fill(0);
    const pulse=noise(sx+t*7,sy+12*t);
    // Staggered lanes release packets of hot gas. The wake thins at the
    // base first, so the upper lobe detaches instead of shrinking in place.
    const lanes=low?3:5;
    for(let i=0;i<lanes;i++){
      const lane=low?i*2:i, u=(lane-2)*.5;
      const s=seed+lane*191;
      const period=.18+rand(s)*.07;
      const clock=t*(kind===2?1.17:1)/period+rand(s+9);
      const whole=floor(clock), phase=clock-whole;
      const base=X+u*R*(.49-.17*p)+2*(rand(s+1)-.5);
      const center=1-Math.abs(u);
      const lift=(.65+.26*center+.09*rand(s+7))*h;
      const bend=rand(s+4)*6.283;
      const fuel=unit(.70+.47*noise(sx+lane*13,sy+t*14));
      const floorY=Y+rand(s+11)*4-2-2*u*u;
      const footWidth=(low?7.3:5.9)*(.61+.49*fuel+.14*center);
      puff(base+sin(t*5+bend),floorY-2,footWidth*(.32+.58*cool),3.7+2*fuel,(1.04+.19*fuel)*life,cool);
      for(let j=0;j<9;j++) {
        const a=(j+phase)*period;
        if(a>1.74 || a>elapsed+.06)break;
        const k=s+(whole-j)*113;
        const q=a/1.74;
        const rise=(a*57+max(0,a-.32)*23)*lift;
        const gust=noise(sx+a*10,sy+t*12-rise*.14);
        const curl=sin(a*6.4+1.75*gust+bend+t*1.6);
        const cx=base+u*min(8,rise*.31)+rise*wind*(.19+q*.13)
              +(1.2+rise*.095)*curl+gust*(1+rise*.09)+(rand(k+3)-.5)*2.4;
        const cy=floorY-rise;
        const warmth=unit(1-a*(.84+.55*rand(k+2))+.06*pulse);
        const heat=(.04+1.13*warmth)*(.85+.17*fuel+.14*rand(k+4))*life;
        const swelling=.67+.44*rand(k+8)+.16*center;
        const w=footWidth*swelling*(.47+.22*sin(min(1,a/.37)*Math.PI)
                   +.78*unit((a-.44)*2)+.94*q);
        const opacity=unit((1.74-a)*2.12)*unit((1.4-Math.abs(u))*.85+.12)*(.72+.28*fuel)
            *unit(cool+1.2*a)*unit((elapsed-a+.07)*7);
        const size=w*(.6+.4*unit(life+a))*(.55+.45*unit((1.74-a)*2.1))*unit(a*18+.41);
        const stretch=(1.01+warmth*.83)*size;
        puff(cx,cy,size,stretch,heat,opacity);
        if(!low || lane===2){
          const theta=a*4.6+bend+rand(k)*2, radius=size*.94;
          puff(cx+cos(theta)*radius,cy+sin(theta)*radius,size*.62,size*.70,
              (heat+.17*life*sin(Math.PI*unit(a/1.1)))*(.56+.82*rand(k+6)),opacity*.95);
          if(a<1.04)puff(cx-cos(theta)*radius,cy-sin(theta)*radius,size*.48,size*.68,
              heat*.84,opacity*unit((1.04-a)*8));
        }
      }
    }
    let energy=0;
    for(let y=0,k=0;y<H;y++){
      const v=(y*1.31+t*65+sy)&255,edge=unit(y*.17);
      for(let x=0;x<W;x++,k++){
        const d=mass[k];
        if(d<.11)continue;
        const rough=tex[(v<<8)+((x*1.56+sx+t*3)&255)];
        const m=d+.078*rough;
        if(m<.19)continue;
        const heat=temp[k]+rough*.066+.08*(m-.6);
        if(heat>.57){
          const b=heat<.62?4:heat<.73?5:heat<.87?6:heat<1.02?7:heat<1.26?8:9;
          pixels[k]=colors[b];energy+=heat;
        }else{
          const shade=clamp(floor(heat*12.6+.55*rough),0,7);
          const opacity=(.91+.07*unit(heat*2.6))*unit((m-.175)*6)*edge*unit(min(x,W-1-x)*.2);
          pixels[k]=smoke[shade]|(floor(opacity*255)<<24);
        }
      }
    }
    for(let i=0;i<(low?7:19);i++){
      const s=seed+i*173;
      const clock=t*(.81+rand(s)*.83)+rand(s+1), cycle=floor(clock);
      const age=clock-cycle, k=s+cycle*97;
      const rise=(2+age*(28+rand(k+2)*39))*strength;
      const x=Math.round(X+(rand(k+3)-.5)*43+rise*wind*.42+4*noise((s&255)+age*30,sy+age*66));
      const y=Math.round(Y-rise+rand(k+6)*4);
      if(x<1||x>=W-1||y<1||y>=H-1)continue;
      if(age>.88 || temp[y*W+x]>.52 || life<.35 || age>elapsed)continue;
      const c=clamp(floor(4+rand(k+6)*2+(1-age)*4),1,9);
      pixels[y*W+x]=colors[c];
      if(i%3===0 && age<.57)pixels[(y+1)*W+x]=colors[c-1];
    }
    return clamp(energy/395,.18,1.3);
  }
  // One precomputed light map per palette. Local screen blend only.
  let light;
  function makeLight(){
    light=document.createElement('canvas');light.width=288;light.height=96;
    const c=light.getContext('2d'),im=c.createImageData(288,96);
    for(let kind=0;kind<3;kind++)for(let y=0;y<96;y++)for(let x=0;x<96;x++){
      const d=Math.hypot(x-47.5,y-47.5)/48;
      const q=max(0,1-d),i=(y*288+x+kind*96)*4;
      im.data[i]=255;im.data[i+1]=kind===1?19:kind===2?166:91;
      im.data[i+2]=kind===1?83:kind===2?48:12;
      im.data[i+3]=255*q*q*(.95+.18*q);
    }
    c.putImageData(im,0,0);
  }
  // Latest active cardinal neighbour in the same V32 wildfire group.
  function parent(e,emitters) {
    if(e.source==null || !Number.isFinite(e.hit))return null;
    let last=null;
    for(const a of emitters) {
      if(!a || a.source!==e.source || !(a.hit<=e.start) || a.end<=e.start)continue;
      const dx=a.x-e.x,dy=a.y-e.y;
      if(dx*dx+dy*dy===1024 && (!last || last.hit<a.hit))last=a;
    }
    return last;
  }
  // Reusable world-space field for the entire line. Its ground samples are
  // continuous across grid edges. Every sample has its own ignition instant.
  const SIDE=512, count=SIDE*SIDE;
  const density=new Float32Array(count), degrees=new Float32Array(count);
  const pathCells=Array.from({length:LIMIT},()=>({}));
  let pathCanvas, pathImage, pathPixels, pathWidth, pathHeight, left, top;
  function initTrail(){
    const layer=document.createElement('canvas');
    layer.width=layer.height=SIDE;
    pathCanvas=layer.getContext('2d');
    pathImage=pathCanvas.createImageData(SIDE,SIDE);
    pathPixels=new Uint32Array(pathImage.data.buffer);
  }
  function dab(x,y,w,h,heat,d) {
    if(w<=0||h<=0||d<=.025)return;
    x-=left;y-=top;
    const l=max(0,Math.ceil(x-w)),r=min(pathWidth-1,floor(x+w));
    const u=max(0,Math.ceil(y-h)),b=min(pathHeight-1,floor(y+h));
    const ix=1/(w*w),iy=1/(h*h);
    for(let j=u;j<=b;j++){
      const dy=1-(j-y)*(j-y)*iy;
      for(let i=l,k=j*SIDE+l;i<=r;i++,k++){
        const f=dy-(i-x)*(i-x)*ix;
        if(f<=0)continue;
        const m=f*d,energy=heat*(.53+.47*f);
        if(density[k]<m)density[k]=m;
        if(degrees[k]<energy)degrees[k]=energy;
      }
    }
  }
  // Nearby samples share fuel density. Small islands may flare once.
  function quench(x,y,remaining,source){
    if(remaining>=1.57)return 1;
    const broad=noise(x*1.62+source,y*1.68+22);
    const local=noise(x*3.77+12,y*4.08+source);
    const dry=unit(.47+.61*broad+.34*local);
    const until=remaining-.08-dry*1.16;
    const main=smooth(unit((until+.06)/(.17+.15*dry)));
    const gap=until+.23+.12*local;
    const last=unit(1-Math.abs(gap)/.119)*unit((local+.23)*2.2);
    return max(main,.91*last)*unit(remaining*9);
  }
  function strand(x,y,age,remaining,t,wind,seed,low,source,fade){
    if(age<0 || remaining<=0)return;
    const burn=unit(age/.29)*fade;
    const flow=source+(.93*x+.77*y);
    const base=.51+.27*noise(flow*2.1,t*15);
    const fuel=unit(.66+.47*noise(flow*2.35,t*18));
    const head=unit(1-age/.2);
    // Thin bright fuse at grade, followed by lifted, cooler tongues.
    const flicker=noise(flow*3.91,23+t*11);
    const footHeat=(1.36+burn*(flicker*.29-.18))*fade;
    if(fade>.02)dab(x,y,1.96,.97+burn*(base+.59*fuel),footHeat,fade);
    if(fade<.62 && rand(seed+701)>.67){
      const coal=unit(remaining*4)*(.65+.29*sin(t*14+seed));
      dab(x+.5,y,1.18,1.06,.75*coal+.18,coal);
    }
    // Isolated tongues lick the stalks either side of the leading filament.
    if(age>.08 && burn>.03){
      const side=rand(seed+17)>.5?1:-1;
      const reach=(3+rand(seed+85)*8)*unit((age-.08)*2.4);
      const spread=side*reach*(.8+.24*flicker);
      const xw=x+spread*.57, yw=y+spread;
      const fire=unit(.51+noise(flow*4.17+8,t*18)*.61);
      dab(x+spread*.23,y+spread*.42,2+burn*1.7,1.8+burn*1.68,
          fade*(.57+.4*fire),burn*.77);
      dab(xw,yw,1.1+fire*2,.7+fire*2.1,fade*(.53+.51*fire),burn*.82);
      if(seed%3===0){
        dab(xw+wind*1.7,yw-fire*3,1.4,1+fire*3.5,fade*(.42+.43*fire),burn*.73);
      }
    }
    if(head>0)dab(x,y-1,2+head*2,1.4+head*2,1.6*fade,1);
    if(age<.028)return;
    const hot=(.18+.87*fuel)*burn;
    const fireHeight=3+hot*(20+12*noise(flow*2.41,37+14*t));
    for(let j=0;j<5 && fade>.04;j++){
      const q=j/5, rise=q*fireHeight;
      if(rise>age*82)break;
      const swirl=noise(flow*3.2,t*57-rise*1.9);
      const xx=x+rise*(wind*.29+.3*swirl)+sin(t*8+flow*.35-q*5)*q*2;
      const heat=fade*(.91+.23*fuel-q*.70+swirl*.27);
      dab(xx,y-rise-.6,1.62+hot*1.1-q*1.6,1.93+hot*2.0,heat,(.98-q*.33)*fade);
    }
    if(seed%4!==0)return;
    // Smoke grows from the wake. Older puffs travel further, spread and
    // lose opacity at altitude, independent of current flame height.
    const step=low ? .34 : .235,offset=rand(seed),clk=t/step+offset;
    for(let k=0;k<(low?6:9);k++){
      const a=(k+clk-floor(clk))*step;
      if(a>age || a>1.92)break;
      const rnd=seed+floor(clk)-k;
      const z=a*(53+11*rand(rnd+31))+a*a*2.5;
      const u=unit(a/1.92);
      const gust=noise(flow*.44+t*8,t*22-z*.36);
      const dx=z*(wind*(.17+.32*u)+gust*.13)+sin(a*6+flow*.39)*(2+4*u);
      const d=unit((1.92-a)*1.85)*unit((age-a)*10)*(.66+.31*rand(rnd+18))
          *unit(remaining*3)*unit(remaining*1.9+a*.78)*unit(fade+a*.86);
      const sz=(3.4+11*u)*(.82+.4*rand(rnd+5));
      const heat=unit(.87-a*1.19)*(.68+.42*rand(rnd+12))*fade;
      dab(x+dx,y-z,sz,sz*1.36,heat,d);
      if(!low)dab(x+dx+sz*cos(a*5+seed),y-z+sz*.29,sz*.69,sz*.91,heat*1.06,d*.85);
      if(k<5 && rand(rnd+1)<.48)dab(x+dx+sz,y-z-2,1.05,1.75,.94*fade,d);
    }
  }
  function paintTrail(ctx,n,t,wind,low,glow,kind){
    if(!pathCanvas)initTrail();
    const colors=ramps[kind],smoke=smokeColors[kind];
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(let j=0;j<n;j++){
      const o=pathCells[j];
      x0=min(x0,o.x,o.ax);y0=min(y0,o.y,o.ay);
      x1=max(x1,o.x,o.ax);y1=max(y1,o.y,o.ay);
    }
    left=floor(x0-104);top=floor(y0-162);
    pathWidth=min(SIDE,Math.ceil(x1+104-left));pathHeight=min(SIDE,Math.ceil(y1+12-top));
    for(let y=0;y<pathHeight;y++){
      const k=y*SIDE;
      density.fill(0,k,k+pathWidth);degrees.fill(0,k,k+pathWidth);
    }
    const alpha=ctx.globalAlpha,blend=ctx.globalCompositeOperation;
    if(glow){
      if(!light)makeLight();
      ctx.globalCompositeOperation='screen';
    }
    for(let j=0;j<n;j++){
      const o=pathCells[j];
      const segments=max(1,Math.ceil(o.dist/1.45));
      const dx=o.x-o.ax,dy=o.y-o.ay;
      const seed=seedOf(o.source)&65535;
      const start=o.at, stop=o.finish;
      const duration=stop-start;
      for(let i=0;i<=segments;i++){
        const q=i/segments,elapsed=t-start-duration*q;
        if(elapsed<0)break;
        const remain=o.expire+q*(o.end-o.expire)-t;
        if(remain<=0)continue;
        const curve=sin(Math.PI*q)*o.arc;
        const x=o.ax+dx*q-dy*curve, y=o.ay+dy*q+dx*curve+noise((o.ax+dx*q)*2.08,(o.ay+dy*q)*2.04)*1.83;
        const key=o.dist===0?o.seed&~3:o.seed*101+3*segments+i;
        const fade=quench(x,y,remain,seed);
        strand(x,y,elapsed,remain,t,wind,key,low,seed,fade);
        if(glow && i%7===0) {
          ctx.globalAlpha=alpha*(.38+.075*sin(t*7+x*.19))*unit(remain*2.8)*unit(elapsed*10)*(.08+.92*fade);
          ctx.drawImage(light,kind*96,0,96,96,x-33,y-34,66,54);
        }
      }
      // A flare travels with the advancing front, rather than flashing at
      // the next cell centre. Its location is sampled at full render rate.
      if(t>=start&&t<stop){
        const q=unit((t-start)/duration),curve=sin(Math.PI*q)*o.arc;
        const x=o.ax+dx*q-dy*curve,y=o.ay+dy*q+dx*curve;
        dab(x,y-.6,4.6,2.45,1.65,1);
        dab(x-.8,y-2,2.45,3.2,1.33,.93);
        if(glow){
          ctx.globalAlpha=alpha*.82;
          ctx.drawImage(light,kind*96,0,96,96,x-21,y-20,42,36);
        }
      }
    }
    ctx.globalAlpha=alpha;ctx.globalCompositeOperation=blend;
    for(let y=0;y<pathHeight;y++){
      const row=((y+top+floor(t*59))&255)<<8;
      for(let x=0,k=y*SIDE;x<pathWidth;x++,k++){
        const d=density[k];pathPixels[k]=0;
        if(d<.08)continue;
        const rough=tex[row+((left+x*1.3+left*.3)&255)];
        const m=d+rough*.079;if(m<.15)continue;
        const heat=degrees[k]+.07*rough;
        if(heat>.55){
          const color=colors[heat<.66?4:heat<.79?5:heat<.91?6:heat<1.07?7:heat<1.26?8:9];
          pathPixels[k]=(color&0xffffff)|(floor(255*unit((m-.13)*2.1))<<24);
        }else{
          const a=unit((m-.14)*2.8)*(.63+.33*unit(heat*2.8));
          pathPixels[k]=smoke[clamp(floor(heat*12+.9+rough),0,7)]|(floor(a*255)<<24);
        }
      }
    }
    pathCanvas.putImageData(pathImage,0,0,0,0,pathWidth,pathHeight);
    ctx.drawImage(pathCanvas.canvas,0,0,pathWidth,pathHeight,left,top,pathWidth,pathHeight);
  }
  function drawLines(ctx,emitters,view,t,wind,low){
    let count=0,kind=-1,budget=LIMIT;
    let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
    for(const e of emitters){
      if(!e || !Number.isFinite(e.x+e.y+e.start+e.hit+e.end) || e.source==null || !Number.isFinite(e.hit) || t<e.start||t>=e.end)continue;
      const saved=e.parentCell;
      const valid=saved && saved.source===e.source && (saved.x-e.x)**2+(saved.y-e.y)**2===1024;
      const a=e.from || (valid?saved:parent(e,emitters));
      if(!a && t<e.hit)continue;
      const ax=a?a.x:e.x,ay=a?a.y:e.y;
      const k=e.kind==='dragon'?2:e.kind==='black'?1:0;
      const x0=min(e.x,ax),y0=min(e.y,ay),x1=max(e.x,ax),y1=max(e.y,ay);
      if(x1+104<view.camX||x0-104>view.camX+view.vw||y1+12<view.camY||y0-162>view.camY+view.vh)continue;
      if(count && (kind!==k||max(x1,maxX)-min(x0,minX)>300||max(y1,maxY)-min(y0,minY)>330)){
        paintTrail(ctx,count,t,wind,low,view.glow!==false,kind);
        minX=minY=Infinity;maxX=maxY=-Infinity;count=0;
      }
      minX=min(minX,x0);maxX=max(maxX,x1);minY=min(minY,y0);maxY=max(maxY,y1);
      kind=k;
      const o=pathCells[count++];
      o.seed=seedOf(e.id)&65535;o.source=e.source;
      o.x=e.x;o.y=e.y;o.ax=ax;o.ay=ay;o.dist=Math.hypot(e.x-ax,e.y-ay);
      o.end=e.end;
      o.at=a?e.start:e.hit;
      o.finish=a?(e.from?e.hit:e.hit+(e.hit-e.start)*.6):e.hit;
      o.arc=a?(rand(o.seed)-.5)*.19:0;
      o.expire=a?min(a.end,e.end):e.end;
      if(!--budget)break;
    }
    if(count)paintTrail(ctx,count,t,wind,low,view.glow!==false,kind);
    return LIMIT-budget;
  }
  const TAIL=3.2;
  let wisps;
  function buildWisps(){
    wisps=document.createElement('canvas');wisps.width=96;wisps.height=24;
    const c=wisps.getContext('2d'),im=c.createImageData(96,24);
    for(let y=0;y<24;y++)for(let x=0;x<96;x++){
      const dx=x%24-11.5,dy=y-11.5,k=(y*96+x)*4;
      const m=unit(1-(dx*dx+dy*dy)*.009+.21*noise(x*3.4,y*3.4));
      const light=floor(m*3)*16+110;
      im.data[k]=light+13;im.data[k+1]=light+6;im.data[k+2]=light+10;
      im.data[k+3]=floor(255*m);
    }
    c.putImageData(im,0,0);
  }
  function aftermath(ctx,items,t,wind,low,view){
    const alpha=ctx.globalAlpha;
    let used=0;
    for(const e of items){
      if(!e||!Number.isFinite(e.end)||e.kind==='steam'||t<e.hit||t<e.end-1.3||t>=e.end+TAIL)continue;
      if(e.x+120<view.camX||e.x-120>view.camX+view.vw||e.y+15<view.camY||e.y-155>view.camY+view.vh)continue;
      const seed=seedOf(e.id),a=e.from||e.parentCell;
      if(a && rand(seed+372)<.43)continue;
      for(let j=0;j<(low?1:2);j++){
        const s=seed+j*817;
        if(j && rand(s+12)<.83)continue;
        const q=j===0?0:.22+.48*rand(s+2);
        const x=e.x+(a?(a.x-e.x)*q:(rand(s+3)-.5)*e.r*.62);
        const y=e.y+(a?(a.y-e.y)*q:(rand(s+4)-.5)*e.r*.22);
        const end=e.end+(a?(a.end-e.end)*q:0);
        const age=t-end+.28+.63*rand(s+5);
        if(age<0||age>3.85)continue;
        if(!wisps)buildWisps();
        const phase=rand(s+6)*6.28;
        const stop=.82+.68*rand(s+7);
        const step=low ? .14 : .087;
        for(let k=0;k<19;k++){
          const emit=k*step,u=age-emit;
          if(u<0||emit>stop)break;
          if(u>2.17)continue;
          const h=u*(27+11*rand(s+9))+u*u*5;
          const drift=h*wind*(.22+u*.17)+sin(phase+h*.102-t*2.7)*(1.6+u*3.3)
                       +noise(s&255,h*.48-t*17)*(1+u*4);
          const r=(1.6+u*4.1)*(.78+.52*rand(s+k+129));
          const strength=unit((2.17-u)*1.13)*unit(u*6)*unit((stop-emit)*3)
            *unit((end+TAIL-t)*2)*(.65+.35*sin(2*phase+emit*5));
          ctx.globalAlpha=alpha*strength*(low ? .38 : .27);
          ctx.drawImage(wisps,24*(k%4),0,24,24,Math.round(x+drift-r),Math.round(y-h-1.4*r),2*r,3.1*r);
        }
      }
      if(++used>=LIMIT)break;
    }
    ctx.globalAlpha=alpha;
  }
  function draw(ctx,emitters,view) {
    if(!ctx || !view || !Array.isArray(emitters) || !emitters.length)return;
    const low=!!view.low, fps=low?16:30, time=Number(view.time)||0;
    const wind=Math.round(clamp(+view.wind||0,-1,1)*32)/32;
    const cx=+view.camX||0,cy=+view.camY||0,ex=cx+(+view.vw||Infinity),ey=cy+(+view.vh||Infinity);
    let n=0;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    aftermath(ctx,emitters,time,wind,low,view);
    const used=drawLines(ctx,emitters,view,time,wind,low);
    for(let i=0;i<emitters.length && n<LIMIT-used;i++) {
      const e=emitters[i];
      if(!e || (e.source!=null && Number.isFinite(e.start+e.hit+e.end)) || !Number.isFinite(e.x)||!Number.isFinite(e.y)||time>=e.end||time<e.start)continue;
      const r=clamp(+e.r||15,15,110);
      if(e.x+2.5*r<cx||e.x-2.5*r>ex||e.y+1.5*r<cy||e.y-Y*r/R>ey)continue;
      const age=Number.isFinite(e.hit)?time-e.hit:Infinity;
      if(age<0)continue;
      if(!sheet)init();
      // Offset animation ticks per source to smooth peak raster cost.
      const seed=seedOf(e.id),phase=rand(seed),tick=floor(time*fps+phase);
      const open=smooth(unit(age/.55)),cool=Number.isFinite(e.end)?smooth(unit((e.end-time)/.76)):1;
      const life=Math.round(24*(.89+.11*open)*(.16+.84*cool))/24;
      const elapsed=min(2,floor(age*fps)/fps), cooling=Math.round(cool*24)/24;
      const scale=r/R*(.23+.77*open);
      const obj=entries[n],sx=n%COLS*W,sy=floor(n/COLS)*H;
      const kind=e.kind==='dragon'?2:e.kind==='black'?1:0;
      const p=Math.round(clamp(+e.power||0,0,1)*32)/32;
      if(obj.key!==e.id || obj.tick!==tick || obj.low!==low || obj.kind!==kind || obj.wind!==wind || obj.p!==p || obj.life!==life || obj.elapsed!==elapsed || obj.cooling!==cooling) {
        obj.heat=flame(seed,(tick-phase)/fps,wind,p,kind,low,life,elapsed,cooling);
        obj.elapsed=elapsed;obj.cooling=cooling;
        sheet.putImageData(image,sx,sy);
        obj.key=e.id;obj.tick=tick;obj.low=low;obj.kind=kind;obj.wind=wind;obj.p=p;obj.life=life;
      }
      obj.x=e.x-X*scale;obj.y=e.y-Y*scale;obj.scale=scale;obj.alpha=Number.isFinite(e.end)?unit(cool*2+.44*unit((e.end-time)*5)):1;

      n++;
    }
    const alpha=ctx.globalAlpha;
    const blend=ctx.globalCompositeOperation;
    if(n && view.glow!==false){
      if(!light)makeLight();
      ctx.globalCompositeOperation='screen';
      for(let i=0;i<n;i++){
        const o=entries[i],size=R*o.scale;
        ctx.globalAlpha=alpha*min(.95,o.heat*.89)*o.alpha;
        ctx.drawImage(light,o.kind*96,0,96,96,o.x+X*o.scale-size*2.44,o.y+Y*o.scale-size*1.9,size*4.88,size*3.3);
      }
      ctx.globalCompositeOperation=blend;
    }
    for(let i=0;i<n;i++) {
      const o=entries[i];
      ctx.globalAlpha=alpha*o.alpha;
      ctx.drawImage(sheet.canvas,i%COLS*W,floor(i/COLS)*H,W,H,o.x,o.y,W*o.scale,H*o.scale);
    }
    ctx.globalAlpha=alpha;
    ctx.restore();
  }
  // Optional adapter. Pass the same world.fires array used for damage.
  function fromWorld(fires,previous,time){
    const out=[];
    for(const f of fires){
      if(f.kind==='steam')continue;
      out.push({id:f.actionId??f.id??(f.x+','+f.y),x:f.x,y:f.y,r:f.r,
        kind:f.flame||(f.origin==='enemy'?'black':'fire'),power:unit(f.r/92),
        start:f.start,hit:f.hit,end:f.end,source:f.source});
    }
    // Retain the original upstream endpoint until the downstream tail fades.
    // The previous array belongs to the caller, so separate replays never mix.
    for(const e of out){
      if(e.source==null)continue;
      const old=previous && previous.find(p=>p.id===e.id && p.source===e.source &&
        p.hit===e.hit && p.x===e.x && p.y===e.y);
      const a=parent(e,out) || old?.parentCell;
      if(a)e.parentCell={x:a.x,y:a.y,end:a.end,source:a.source};
    }
    if(previous && Number.isFinite(time)){
      for(const old of previous){
        if(old.end<=time && time<old.end+TAIL && !out.some(e=>e.id===old.id))out.push(old);
      }
      out.sort((a,b)=>a.start-b.start);
    }
    return out;
  }
  // Bake a bounded, world-anchored scorch mask once per patch of terrain.
  // Grain, row direction and fuel density vary independently of the fire grid.
  function makeScorch(bounds){
    const x0=floor(bounds.x),y0=floor(bounds.y),w=clamp(Math.ceil(bounds.w),1,512),h=clamp(Math.ceil(bounds.h),1,512);
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d'),im=g.createImageData(w,h),rgb=im.data;
    const start=new Float32Array(w*h).fill(Infinity),width=new Float32Array(w*h);
    const marks=new Uint32Array(w*h),seen=new Set();
    const flecks=new Float32Array(w*h),grainMap=new Float32Array(w*h);
    let used=0,version=0,stamp=-1;
    function add(events){
      for(const e of events){
        if(e.source==null||!Number.isFinite(e.x+e.y+e.hit+e.start))continue;
        const a=e.from||e.parentCell||parent(e,events);
        const ax=a?a.x:e.x,ay=a?a.y:e.y,dx=e.x-ax,dy=e.y-ay;
        const minX=max(0,floor(min(ax,e.x)-x0-37)),maxX=min(w-1,Math.ceil(max(ax,e.x)-x0+37));
        const minY=max(0,floor(min(ay,e.y)-y0-36)),maxY=min(h-1,Math.ceil(max(ay,e.y)-y0+36));
        if(minX>maxX||minY>maxY)continue;
        const key=e.id+'|'+e.hit+'|'+ax+'|'+ay;
        if(seen.has(key))continue;
        seen.add(key);version++;
        const arc=a?(rand(seedOf(e.id)&65535)-.5)*.19:0;
        const end=a&&!e.from?e.hit+(e.hit-e.start)*.6:e.hit;
        const time=a?e.start:e.hit;
        const inv=1/max(1,dx*dx+dy*dy);
        for(let j=minY;j<=maxY;j++)for(let i=minX;i<=maxX;i++){
          const x=x0+i,y=y0+j,k=j*w+i;
          const row=x+y*.33+3*sin(y*.082)+2*sin(x*.16);
          const broad=noise(x*.9,y*.86),straw=noise(row*5.5,y*1.92);
          const grain=rand(Math.imul(x,67291)^Math.imul(y,20899));
          const rx=x-ax+noise(x*1.77+13,y*1.43)*4.9;
          const ry=y-ay+noise(x*1.43,y*1.81-32)*6.9;
          const q=unit((rx*dx+ry*dy)*inv),bend=sin(q*Math.PI)*arc;
          const d=Math.hypot(rx-dx*q+dy*bend,ry-dy*q-dx*bend);
          const radius=clamp((e.r||23)*.76+8.6*broad+6.2*straw+3.7*(grain-.5),6,31);
          const influence=unit(1-d/(radius+6));
          if(influence<=0)continue;
          if(width[k]===0){
            marks[used++]=k;
            grainMap[k]=grain;
            const stalk=rand(Math.imul(floor(row),1331)^Math.imul(floor(y/4),29849));
            flecks[k]=stalk>.91?22+grain*34:stalk>.78?grain*11:grain*12+straw*8+8*broad;
          }
          width[k]=max(width[k],influence);
          start[k]=min(start[k],time+(end-time)*q+.045+Math.max(0,d-2)*(.014+.004*straw)+grain*.06);
        }
      }
    }
    function draw(ctx,t){
      const tick=floor(t*24);
      if(tick!==stamp||version){
        for(let n=0;n<used;n++){
          const k=marks[n],x=x0+k%w,y=y0+floor(k/w),v=width[k],idx=4*k;
          const age=tick/24-start[k];
          if(age<=0){rgb[idx+3]=0;continue}
          const grain=grainMap[k];
          const char=smooth(unit((v-.07)*1.31))*smooth(unit(age*1.8));
          const depth=smooth(unit(v*1.35))*smooth(unit(age*3.9));
          const ember=unit(1-age*.65)*unit(v*3)*(grain>.92?1:.19)*(.7+.3*sin(17*tick/24+x));
          const bit=flecks[k];
          rgb[idx]=123-87*char+bit+154*ember;
          rgb[idx+1]=57-26*char+bit*.85+55*ember;
          rgb[idx+2]=19+char*11+bit*.72+9*ember;
          rgb[idx+3]=255*unit((.53+.16*grain)*depth+.31*unit(v*3.7)*unit(age*2.4));
        }
        stamp=tick;version=0;
        g.putImageData(im,0,0);
      }
      ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(c,x0,y0);ctx.restore();
    }
    // Sample at the plant's foot in world space. Its tip may overlap a
    // completely different patch of soil. Do not crop by the tip's mask.
    function burnAt(x,y,t){
      const i=floor(x)-x0,j=floor(y)-y0;
      if(i<0||j<0||i>=w||j>=h)return 0;
      const k=j*w+i;
      return width[k]*smooth(unit((floor(t*24)/24-start[k])/.46));
    }
    return {add,draw,burnAt};
  }
  root.Particles32={draw,fromWorld,makeScorch,maxEmitters:LIMIT};
})(window);
