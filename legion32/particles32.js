/* Particles32 | original procedural pixel flames, Canvas 2D. */
(function (root) {
  'use strict';
  const W=84, H=100, X=42, Y=87, R=25, LIMIT=18, COLS=6;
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
        const rise=(a*55-a*a*7)*lift;
        const gust=noise(sx+a*10,sy+t*12-rise*.14);
        const curl=sin(a*6.4+1.75*gust+bend+t*1.6);
        const cx=base+u*min(8,rise*.31)+rise*wind*(.27+q*.27)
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
  const sparksRGB=[['#e5470c','#ff9126','#ffe588'],['#bc1149','#ff4250','#ff9964']];
  const trailsPool=Array.from({length:12},()=>({}));
  // The pre-ignition trail stays over the active end of the connection.
  function spark(ctx,a,e,t,wind) {
    const s=seedOf(e.id), age=unit((t-e.start)/(e.hit-e.start));
    const dist=min(a.r-3,32), x=(e.x-a.x)/32,y=(e.y-a.y)/32;
    const colors=sparksRGB[e.kind==='black'?1:0];
    for(let i=0;i<11;i++) {
      const q=age-i*.052;
      if(q<=0)break;
      const v=dist*q,off=(rand(s+i)-.5)*6;
      ctx.fillStyle=colors[i%3];
      ctx.fillRect(Math.round(a.x+x*v+y*off+wind*q),Math.round(a.y+y*v-x*off-4*Math.sin(q*Math.PI)),1.7,1.7);
    }
  }
  function draw(ctx,emitters,view) {
    if(!ctx || !view || !Array.isArray(emitters) || !emitters.length)return;
    const low=!!view.low, fps=low?16:30, time=Number(view.time)||0;
    const wind=Math.round(clamp(+view.wind||0,-1,1)*32)/32;
    const cx=+view.camX||0,cy=+view.camY||0,ex=cx+(+view.vw||Infinity),ey=cy+(+view.vh||Infinity);
    let n=0,trails=0;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    for(let i=0;i<emitters.length && n<LIMIT;i++) {
      const e=emitters[i];
      if(!e || !Number.isFinite(e.x)||!Number.isFinite(e.y)||time>=e.end||time<e.start)continue;
      const r=clamp(+e.r||15,15,110);
      if(e.x+2.5*r<cx||e.x-2.5*r>ex||e.y+1.5*r<cy||e.y-Y*r/R>ey)continue;
      const age=Number.isFinite(e.hit)?time-e.hit:Infinity;
      const a=age<.55?parent(e,emitters):null;
      if(age<0){
        if(trails<12 && a && time<a.end){
          trailsPool[trails].a=a;trailsPool[trails++].e=e;
        }
        continue;
      }
      if(!sheet)init();
      // Offset animation ticks per source to smooth peak raster cost.
      const seed=seedOf(e.id),phase=rand(seed),tick=floor(time*fps+phase);
      const open=smooth(unit(age/.55)),cool=Number.isFinite(e.end)?smooth(unit((e.end-time)/.76)):1;
      const life=Math.round(24*(.89+.11*open)*(.16+.84*cool))/24;
      const elapsed=min(2,floor(age*fps)/fps), cooling=Math.round(cool*24)/24;
      const scale=r/R*(.23+.77*open);
      const ox=a?(a.x-e.x)*(1-open)*.46:0,oy=a?(a.y-e.y)*(1-open)*.46:0;
      const obj=entries[n],sx=n%COLS*W,sy=floor(n/COLS)*H;
      const kind=e.kind==='dragon'?2:e.kind==='black'?1:0;
      const p=Math.round(clamp(+e.power||0,0,1)*32)/32;
      if(obj.key!==e.id || obj.tick!==tick || obj.low!==low || obj.kind!==kind || obj.wind!==wind || obj.p!==p || obj.life!==life || obj.elapsed!==elapsed || obj.cooling!==cooling) {
        obj.heat=flame(seed,(tick-phase)/fps,wind,p,kind,low,life,elapsed,cooling);
        obj.elapsed=elapsed;obj.cooling=cooling;
        sheet.putImageData(image,sx,sy);
        obj.key=e.id;obj.tick=tick;obj.low=low;obj.kind=kind;obj.wind=wind;obj.p=p;obj.life=life;
      }
      obj.x=e.x+ox-X*scale;obj.y=e.y+oy-Y*scale;obj.scale=scale;obj.alpha=Number.isFinite(e.end)?unit(cool*2+.44*unit((e.end-time)*5)):1;
      obj.cx=e.x;obj.cy=e.y;obj.source=e.source;obj.open=open;obj.cool=cool;obj.seed=seed;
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
    // Fill the gaps inside the union of adjacent burning cells with low
    // tongues sampled from the same atlas. Never spread across a break.
    let bridges=0;
    for(let i=0;i<n && bridges<24;i++){
      const a=entries[i];
      if(a.source==null)continue;
      for(let j=0;j<i && bridges<24;j++){
        const b=entries[j],dx=b.cx-a.cx,dy=b.cy-a.cy;
        if(b.source!==a.source || dx*dx+dy*dy!==1024)continue;
        const power=min(a.open,b.open)*min(a.cool,b.cool);
        if(power<=0)continue;
        const off=(rand(a.seed+b.seed)-.5)*7;
        const x=a.cx+dx*.5+off*dy/32,y=a.cy+dy*.5+off*dx/32;
        const w=dy?39:31,h=dy?37:22;
        ctx.globalAlpha=alpha*.89*power;
        ctx.drawImage(sheet.canvas,i%COLS*W,floor(i/COLS)*H,W,H,x-w*.5,y-h*Y/H,w,h);
        bridges++;
      }
    }
    for(let i=0;i<n;i++) {
      const o=entries[i];
      ctx.globalAlpha=alpha*o.alpha;
      ctx.drawImage(sheet.canvas,i%COLS*W,floor(i/COLS)*H,W,H,o.x,o.y,W*o.scale,H*o.scale);
    }
    ctx.globalAlpha=alpha;
    for(let i=0;i<trails;i++)spark(ctx,trailsPool[i].a,trailsPool[i].e,time,wind);
    ctx.restore();
  }
  // Optional adapter. Pass the same world.fires array used for damage.
  function fromWorld(fires){
    const out=[];
    for(const f of fires){
      if(f.kind==='steam')continue;
      out.push({id:f.actionId??f.id??(f.x+','+f.y),x:f.x,y:f.y,r:f.r,
        kind:f.flame||(f.origin==='enemy'?'black':'fire'),power:unit(f.r/92),
        start:f.start,hit:f.hit,end:f.end,source:f.source});
    }
    return out;
  }
  root.Particles32={draw,fromWorld,maxEmitters:LIMIT};
})(window);
