// Selected V8 draws only. Retain V6 matching rules and all other draws.
(function(live){
 const chosen=new Set(["alter.black.npWindup","alter.black.fan"]),picked=Object.create(null);
 const scope={AllFX:{register:r=>{if(chosen.has(r.id))picked[r.id]=r.draw}},SaberDSH:live.SaberDSH};
 (function(window){
 // V8.1 • Finishing pass. Paint at two world units per texel, never write to the simulation.
(function(root){
'use strict';
const A=root.AllFX,register=A.register, handlers=Object.create(null);
const {PI,cos,sin,pow,abs,min,max,floor,round,hypot}=Math,T=PI*2;
const sat=x=>max(0,min(1,x)),sm=x=>sat(x)**2*(3-2*sat(x)),frac=x=>x-floor(x),rand=i=>frac(sin(319.7*i+34)*43871);
let buf;
function pixel(paint){
 return function(ctx,f,u,low,s,e){
  const L=hypot((f.x2??f.x)-f.x,(f.y2??f.y)-f.y),R=f.radius||1,W=f.width||1;
  const pad=L?max(108,W*.72):min(680,R*1.38+60);
  const w=Math.ceil((pad+(L||pad)+48)/2),h=Math.ceil(pad);
  if(!buf)buf=document.createElement('canvas');
  if(buf.width<w||buf.height<h){buf.width=max(w,buf.width);buf.height=max(h,buf.height)}
  const g=buf.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);
  const X=round(pad/2),Y=floor(h/2);g.translate(X,Y);g.scale(.5,.5);
  const seed=(f.actionId||1)%100,alpha=1-sm((u-.78)/.22);
  function line(pts,col,weight=2,a=1,fill=false){
    if(a<.008)return;g.globalAlpha=sat(a);g.beginPath();g.moveTo(...pts[0]);
    for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);
    if(fill){g.closePath();g.fillStyle=col;g.fill()}else{g.strokeStyle=col;g.lineWidth=weight;g.stroke()}
  }
  function band(x,len,axis,thick,color,a=1,count=42){
    let pts=[],back=[];
    for(let i=0;i<=count;i++){let t=i/count,y=axis(t),v=thick(t),d=x+t*len;pts.push([d,y-v]);back.push([d,y+v])}
    line(pts.concat(back.reverse()),color,0,a,true)
  }
  function arc(x,y,rx,ry,b,l,v,color,a=1,tilt=0){
    let pts=[],other=[];
    for(let j=0;j<=34;j++){let k=j/34,z=b+l*k,q=v*pow(sin(PI*k),.7)*(.32+.9*k),cx=cos(z),sy=sin(z);
     pts.push([x+cx*(rx+q),y+sy*(ry+q)+tilt*k]);other.push([x+cx*(rx-q),y+sy*(ry-q)+tilt*k])}
    line(pts.concat(other.reverse()),color,0,a,true)
  }
  function spark(x,y,r,c,a=1){
    if(a<.03)return;g.globalAlpha=sat(a);g.fillStyle=c;let v=max(2,round(r/3)*2);
    g.fillRect(2*round(x/2)-r,2*round(y/2)-1,r*2,2);g.fillRect(2*round(x/2)-1,2*round(y/2)-r,2,r*2);
    g.fillRect(2*round(x/2)-v/2,2*round(y/2)-v/2,v,v)
  }
  function glow(x,y,rx,ry,col,a){
    if(a<.01)return;g.save();g.globalAlpha=sat(a);g.translate(x,y);g.scale(rx,ry);
    let k=g.createRadialGradient(0,0,0,0,0,1);k.addColorStop(0,col);k.addColorStop(1,col+'00');g.fillStyle=k;g.fillRect(-1,-1,2,2);g.restore()
  }
  const tool={g,f,u,low,L,R,W,band,line,arc,spark,glow,seed};
  paint(tool);
  ctx.save();ctx.translate(f.x,f.y);if(L)ctx.rotate(Math.atan2(f.y2-f.y,f.x2-f.x));else if(f.shape==='fan')ctx.rotate(f.angle||0);
  ctx.globalAlpha=alpha;ctx.imageSmoothingEnabled=false;ctx.drawImage(buf,0,0,w,h,-2*X,-2*Y,w*2,h*2);ctx.restore();
  return true
 }
}
const gold=['#60334a','#b76937','#ffa746','#ffe28d','#ffffed','#a2faff'];
const pink=['#310d39','#7c1358','#e42192','#ff7cc7','#fff7ee','#99eeff'];
const ice=['#10215e','#1654c3','#059de6','#53eeff','#f1ffff','#c5adff'];
// Asymmetric blades: let the lower fold lag behind the leading edge.
function blade({f,u,low,L,W,line,band,spark,glow,arc,seed},mode){
 const dark=mode==='dark',cloth=mode==='cloth',sound=mode==='sound',bell=mode==='bell';
 const p=dark?['#230d37','#72153d','#ff1853','#ff6383','#fff0d5','#c138ed']:sound?pink:gold;
 let H=W*.44*(1-.72*sm((u-.44)/.56)),first=L*.52*sm((u-.35)/.65),span=L-first;
 let center=t=>H*(cloth?-.54*sin(t*5.6-u*4)*(1-t):-.35*sin(t*3.7)*(1-t));
 let wide=t=>max(1,H*pow(1-t,.74)*(.13+.95*sm(t*6))*(1-.38*t));
 if(!low)glow(first+span*.58,0,span*.57,H*1.6,p[2],.4);
 band(first,span,center,wide,p[0]);
 band(first,span,t=>center(t)-wide(t)*.22,t=>wide(t)*.65,p[2]);
 band(first,span,t=>center(t)+wide(t)*.18,t=>wide(t)*.55,dark?'#180b2b':p[3]);
 band(first,span,t=>center(t)-wide(t)*.6,t=>max(1,wide(t)*.17),p[4]);
 band(first,span,center,t=>max(1,wide(t)*.082),dark?p[2]:p[4]);
 for(let i=0;i<(low?2:5);i++){
   let k=frac(u*.83+rand(i)*.55),q=i%2?1:-1,x=first+span*k*.68,length=span*(1-k*.68)*(.85-.12*i);
   band(x,length,t=>center((x-first+t*length)/span)+q*H*(.74+.29*sin(6*t+u*5+i))*(1-t),t=>H*(cloth?.24:.11)*sin(PI*t),i%2?p[5]:p[3],.89);
 }
 if(bell||sound)for(let i=0;i<3;i++){
   const v=frac(u*.7+i*.333),x=first+span*(.14+.79*v);
   arc(x,-4,8+v*11,H*(1+v*.9),-1.4,2.7,4,p[2],sin(v*PI));
   arc(x,-4,11+v*11,H*(1+v*.9),-.9,2,2,p[4],sin(v*PI))
 }
 for(let i=0;i<(low?4:12);i++){let a=frac(rand(i+seed)+u*.69);spark(first+span*a,H*(rand(i+31)-.5)*2.7,i%4?2:5,i%3?p[3]:p[4],sin(PI*a))}
 spark(first+span*(.62+.33*u),center(.62+.33*u),4+H*.15,p[4])
}
function morgan({u,low,L,W,band,spark,glow,seed}){
 const power=(.62+.38*sm(u/.15))*(1-.88*sm((u-.48)/.52)), H=W*.46*power;
 const dig=t=>H*(.08*sin(10*t-u*6)+.04*sin(21*t-u*9));
 const width=t=>H*(.17+.78*sm(t*5))*(1-.87*sm((t-.89)/.115))*(.87+.06*sin(21*t-u*8)+.07*sin(7*t+u*13));
 const x=7+L*.24*sm((u-.52)/.48),l=L-x;
 glow(L*.57,0,L*.6,H*1.62,'#ff165d',.49);
 band(x,l,dig,width,'#440d47',.91,82);
 band(x,l,dig,t=>width(t)*.85,'#12091f',.97,82);
 for(let i=0;i<(low?6:12);i++){
  let q=i%2?1:-1,k=i>>1,a=frac(rand(k+seed+7*q)+u*(.71+k*.055)),b=k===0?0:.05+.65*a;
  let range=k===0?1:(1-b)*(.33+.65*rand(i*2)),h=k===0?.85:rand(i+41)*.8+.16;
  let y=t=>dig(b+t*range)+width(b+t*range)*q*(h+.13*sin(t*6.3+u*6+i)-.12*sin(t*3));
  let v=t=>H*(k===0?.157:.093)*pow(sin(t*PI),.58)*(1.1-.36*t+.14*sin(t*23+i));
  let a0=k===0?1:sin(a*PI);
  band(x+b*l,l*range,y,v,i%3?'#fc1444':'#a11a85',a0);
  band(x+b*l,l*range,t=>y(t)-q*v(t)*.53,t=>v(t)*.22,'#ffaca3',a0);
 }
 band(x,l,t=>dig(t)*.65,t=>H*.105*sin(PI*t),'#b10941',.84);
 band(x,l,t=>dig(t)*.65,t=>max(1,H*.034*sin(PI*t)),'#ff4486');
 for(let i=0;i<(low?12:44);i++){let t=frac(rand(seed+i)+u*.9),y=width(t)*(i%2?1:-1)*(.89+rand(i)*.42);
  band(x+t*l,-min(t*l,18+rand(i)*84),a=>y+a*H*.06,t=>2*(1-t),i%3?'#fa2556':'#ff86c2',sin(t*PI),3);
  if(i%5===0)spark(x+t*l,y,5,'#fff3d8',sin(t*PI))
 }
}
function pull({u,L,low,band,spark,glow,arc}){
 const x=24+20*u;
 glow(x,-11,62,46,'#ff1257',.5);
 for(let i=0;i<(low?3:6);i++){
   let q=i%2?1:-1,t=frac(u*1.12+i*.174),s=min(L*.65,220)*(1-t),w=sin(t*PI);
   band(x+s,sin(t*PI)*120,a=>-11+q*(s/6+24*a+sin(5*a+t*5+i)*8)*(s/200+.22),a=>3*sin(a*PI),i%2?'#ff6492':'#ad299f',w);
   spark(x+s,-11+q*(s/6+sin(t*5+i)*8)*(s/200+.22),5,'#ffe4cf',w)
 }
 arc(0,0,63-29*u,20-9*u,u*7,5.3,5,'#f73160');spark(x,-11,6+u*15,'#fff3ef')
}

function wave({u,L,W,band,glow,spark,low,seed}){
 const H=W*.43,front=sm(u/.25)*.78+.22,tail=sm((u-.33)/.87)*.79;
 const x=L*tail,len=L*(front-tail);
 const spine=t=>H*(.27*sin(t*9-u*11)+.16*sin(17*t-u*15))*sm(t*6);
 glow(x+len*.55,0,len*.63,H*1.3,'#04cafa',.52);
 for(let i=0;i<5;i++){
 const v=t=>pow(sin(t*PI),.42)*H*(.6-i*.118)*(.84+.15*sin(t*17-u*16)+.08*cos(t*34-u*19));
 band(x,len,t=>spine(t)+i*H*.051,v,ice[i],.92,94)
 }
 for(let i=0;i<(low?7:17);i++){
 let a=frac(rand(i+seed)+u*.66),q=i%3===0?1:-1,h=H*(.26+rand(i)*.72),start=x+len*a;
 let y=spine(a),l=min(len*a,60+h*.77);
 for(let j=0;j<3;j++)band(start,-l,t=>y+q*h*(t+.18*sin(t*7))*(.87-.05*j),t=>(.24-j*.08)*h*sin(t*PI)*(1-t*.7),ice[j+1],sin(a*PI),18);
 spark(start-l,y+q*h,2+rand(i)*4,'#a1faff',sin(a*PI))
 }
}
function sanctuary({R,u,arc,spark,glow,low,band,line}){
 const r=R*(.56+.44*sm(u/.21)),rise=sm(u/.26)*(1-sm((u-.8)/.2));
 glow(0,0,r*1.17,r*.5,'#62ffe7',.36);
 for(let i=0;i<3;i++)arc(0,0,r,r*.39,u*3+i*T/3,2.08,4,i===1?'#ffe190':'#99ffef');
 for(let i=-5;i<=5;i++){
  const b=i*.285,a=b-.139,z=b+.139, k=rise*(.81+.16*cos(2*i-u*8));
  let x=r*sin(a),xx=r*sin(z),y=-r*.37*cos(a),yy=-r*.37*cos(z),h=r*k*(.87+.1*cos(i));
  const pts=[[x,y],[xx,yy],[xx*.84,yy-h],[.41*(x+xx),yy-h-r*.16*k],[x*.84,y-h]];
  line(pts,i%2?'#91fffc':'#fff0b5',0,.16+.15*rise,true);
  line(pts.slice(1),i%2?'#fffac6':'#9cfff3',2,.88);line([pts[0],pts[4]],'#98ffec',2,.7);
  if(!low||i%2===0)spark(...pts[3],4+2*sin(i+u*10),'#fffad0');
  glow(.5*(x+xx),y,r*.26,r*.47,'#95fff5',.6*k)
 }
 for(let i=0;i<(low?5:16);i++){let a=i*2.4+u*.65,k=frac(rand(i)+u*2);spark(sin(a)*r*.88,cos(a)*r*.35-r*k,3+rand(i)*4,'#ffffed',sin(k*PI))}
}
function chorus({R,u,arc,spark,low,glow,line}){
 for(let i=0;i<3;i++){
  const q=frac(i/3+u*1.15),r=R*(.23+.76*q),a=sin(PI*q);
  for(let side of [-1,1]){
   const b=side===1?-.93:PI-.93;
   arc(0,0,r,r*.86,b,1.86,12,pink[2],a);
   arc(0,0,r+5,r*.86+6,b+.23,1.45,4,pink[4],a);
   for(let j=0;j<(low?8:18);j++){
    let t=j/(low?8:18),z=b+t*1.86,v=8+44*pow(.5+.5*cos(j*2.2+u*24),2)*sin(t*PI);
    line([[r*cos(z),r*.86*sin(z)],[(r+v)*cos(z),(r*.86+v)*sin(z)]],j%2?pink[3]:pink[5],5,a)
   }
  }
 }
 for(let i=0;i<16;i++){let a=i*2.4,k=frac(rand(i)+u);spark(cos(a)*R*k,sin(a)*R*.75*k,4+rand(i)*8,pink[4],sin(k*PI))}
 glow(0,-22,R*.62,R*.36,'#ea319a',.24)
}
for(const [id,mode] of Object.entries({'jeanne.sweep.line':'cloth','jeanne.bell.line':'bell','jeanne.light.line':'light','alter.black.lineWide':'dark','alter.black.lineThin':'dark','elizabeth.note.line':'sound'}))handlers[id]=pixel(z=>blade(z,mode));
handlers['alter.black.beamNp']=pixel(morgan);
handlers['alter.black.npWindup']=pixel(pull);
handlers['kiyohime.fire.lineNp']=pixel(wave);
handlers['jeanne.ward.ring']=pixel(sanctuary);
handlers['elizabeth.concert.ring']=pixel(chorus);
A.register=function(d){
 const fn=handlers[d.id],base=d.draw;
 if(fn)d.draw=function(ctx,f,u,low,s,e){
  if(d.id==='elizabeth.concert.ring')base(ctx,f,u,low,s,e);
  if(d.id==='jeanne.ward.ring'&&f.radius<130)return base(ctx,f,u,low,s,e);
  fn(ctx,f,u,low,s,e);
  if(d.id==='kiyohime.fire.lineNp'||d.id==='alter.black.npWindup'||d.id==='alter.black.beamNp'){
   const dark=d.ownerDef==='alter',name=dark?'EXCALIBUR MORGAN':'TENSHIN KASHO ZANMAI';
   let w=min(410,ctx.canvas.width-50),cx=ctx.canvas.width/2,y=round(ctx.canvas.height*.084);
   ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=d.id.endsWith('Windup')?sm(u/.25):(1-sm((u-.68)/.29));
   ctx.fillStyle='#0b0e1dee';ctx.fillRect(cx-w/2,y,w,54);ctx.fillStyle=dark?'#ff5269':'#5be6ff';ctx.fillRect(cx-w/2,y,w,2);ctx.fillRect(cx-w/2,y+52,w,2);
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff2d7';ctx.font='bold 18px Georgia';ctx.fillText(name,cx,y+17);ctx.font='14px Microsoft YaHei';ctx.fillText(dark?'誓约胜利之剑 · 黑':'转身火生三昧',cx,y+38);ctx.restore()
  }
  return true
 };
 return register(d)
}
})(window);


 /* V8 alter (黑呆) — AllFX pure render, pixel-grid pass (v2).
 * Canvas is world space. Every draw function rasterises into a local 2 world-px
 * framebuffer (integer scanline fills / per-pixel field tests), then blits with
 * hard fillRect runs (nearest-neighbour; no smoothing, no gradient objects, no glow filters).
 * Palette: deep purple-black mass, crimson torn lips, pink/near-white only on thin breaks,
 * violet fringe on the shadow side. Registers / exports / timing untouched.
 * Pure visual: reads fx only, no writes to fx/state, no random/Date/performance/DOM/network.
 * Routes: alter.black.fan, alter.black.npWindup, alter.black.beamNp, alter.black.lineWide,
 * alter.black.lineThin, alter.black.ring, alter.black.circleMark, alter.court.area.
 */
(function (root) {
  'use strict';
  var AFX = root.AllFX;
  if (!AFX) throw new Error('AllFX core must load before alter.js');
  var PI = Math.PI, TAU = PI * 2, P = 2; // P = world units per pixel cell

  var COL = {
    ink: '#0c0614', void: '#1c0d2b', core: '#2c1545', deep: '#3d1d5e', plum: '#56297e', violet: '#6a3894', dim: '#7a3f96',
    blood: '#5c0b22', wine: '#84122d', crimson: '#b81b3c', red: '#d9274c', hot: '#ee3a60', pink: '#ff6f9d',
    rose: '#ffa8c6', pale: '#ffe3ee', white: '#fff7fb', ember: '#ff8a6a', ash: '#6a3a5e', ashDark: '#3a1f38',
    /* legacy export keys kept for downstream readers */
    body: '#84122d', tone: '#ff6f9d', rim: '#d9274c', accent: '#ffa8c6', accent2: '#ffe3ee', black: '#140a1f'
  };
  var NP_BLACK = {
    ink: '#0c0614', deep: '#1c0d2b', body: '#2c1545', gold: '#3d1d5e', bright: '#d9274c', edge: '#ff6f9d',
    halo: '#ffe3ee', white: '#fff7fb', core: '#fff7fb', accent: '#ffa8c6', violet: '#6a3894', plum: '#56297e', hot: '#ee3a60'
  };
  var NP_SPEC = {
    en: 'EXCALIBUR MORGAN', sub: '誓约胜利之剑·黑  ·  ARTORIA ALTER',
    gold: '#ff5268', pale: '#ffe4d9', name: 'alter', np: 'Excalibur Morgan'
  };
  var RC = {};
  (function () { for (var k in COL) if (Object.prototype.hasOwnProperty.call(COL, k)) RC[k] = hex(COL[k]); })();
  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }

  /* ---------- deterministic helpers ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 2.4); }
  function num(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }
  function hash(a, b) {
    var x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }
  function wrap(a) { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; }
  function sweepSign(fx) {
    var s = fx.sweep;
    if (s === true) return 1;
    if (s === false) return -1;
    if (typeof s === 'string') {
      s = s.toLowerCase();
      if (s === 'cw' || s === '1' || s === '+1') return 1;
      if (s === 'ccw' || s === '-1') return -1;
    }
    s = +s; if (s > 0) return 1; if (s < 0) return -1;
    var f = fx.facing;
    if (f === true) return 1;
    if (f === false) return -1;
    f = +f; if (f > 0) return 1; if (f < 0) return -1;
    return ((fx.actionId | 0) & 1) ? 1 : -1;
  }
  function angleOf(fx) {
    var a = num(fx.angle, NaN);
    if (!isFinite(a) && isFinite(fx.x2) && isFinite(fx.y2)) a = Math.atan2(fx.y2 - fx.y, fx.x2 - fx.x);
    return isFinite(a) ? a : 0;
  }
  function lineFrame(fx) {
    var ox = num(fx.x, 0), oy = num(fx.y, 0);
    var x2 = num(fx.x2, ox + Math.cos(num(fx.angle, 0)) * 100);
    var y2 = num(fx.y2, oy + Math.sin(num(fx.angle, 0)) * 100);
    var dx = x2 - ox, dy = y2 - oy, L = Math.sqrt(dx * dx + dy * dy);
    if (!(L > 1)) { dx = 1; dy = 0; L = 1; }
    return { x: ox, y: oy, x2: x2, y2: y2, L: L, ux: dx / L, uy: dy / L, nx: -dy / L, ny: dx / L, ang: Math.atan2(dy, dx) };
  }

  /* ---------- pixel framebuffer (world coords) ---------- */
  function PB(x0, y0, x1, y1) {
    this.x0 = Math.floor(x0 / P) * P; this.y0 = Math.floor(y0 / P) * P;
    var xe = Math.ceil(x1 / P) * P, ye = Math.ceil(y1 / P) * P;
    this.w = Math.max(1, Math.round((xe - this.x0) / P));
    this.h = Math.max(1, Math.round((ye - this.y0) / P));
    this.d = new Uint8ClampedArray(this.w * this.h * 4);
  }
  PB.prototype.set = function (ix, iy, c, a) {
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    var i = (iy * this.w + ix) << 2, d = this.d;
    if (a === undefined || a >= 0.999) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; return; }
    if (a <= 0.004) return;
    var da = d[i + 3] / 255, oa = a + da * (1 - a);
    if (oa <= 0.004) return;
    d[i] = (c[0] * a + d[i] * da * (1 - a)) / oa;
    d[i + 1] = (c[1] * a + d[i + 1] * da * (1 - a)) / oa;
    d[i + 2] = (c[2] * a + d[i + 2] * da * (1 - a)) / oa;
    d[i + 3] = oa * 255;
  };
  PB.prototype.at = function (wx, wy) {
    return [Math.floor((wx - this.x0) / P), Math.floor((wy - this.y0) / P)];
  };
  PB.prototype.cell = function (wx, wy, c, a) {
    var q = this.at(wx, wy); this.set(q[0], q[1], c, a);
  };
  PB.prototype.block = function (wx, wy, n, c, a) {
    var q = this.at(wx, wy), i, j;
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) this.set(q[0] + i, q[1] + j, c, a);
  };
  PB.prototype.blit = function (ctx, alpha) {
    if (!(alpha > 0.004)) return;
    var d = this.d, w = this.w, h = this.h, j, i, k, a, r, g, b, st, x0 = this.x0, y0 = this.y0;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.imageSmoothingEnabled = false;
    for (j = 0; j < h; j++) {
      var wy = y0 + j * P;
      i = 0;
      while (i < w) {
        k = (j * w + i) << 2; a = d[k + 3];
        if (!a) { i++; continue; }
        r = d[k]; g = d[k + 1]; b = d[k + 2]; st = i; i++;
        while (i < w) {
          var k2 = (j * w + i) << 2;
          if (d[k2 + 3] !== a || d[k2] !== r || d[k2 + 1] !== g || d[k2 + 2] !== b) break;
          i++;
        }
        ctx.fillStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + (a / 255).toFixed(3) + ')';
        ctx.fillRect(x0 + st * P, wy, (i - st) * P, P);
      }
    }
    ctx.restore();
  };

  /* scanline fill of a world-space polygon into the pixel buffer */
  function polyWorld(pb, pts, c, a) {
    var n = pts.length, i, minY = 1e9, maxY = -1e9, xs = [];
    if (n < 3) return;
    for (i = 0; i < n; i++) { var vy = pts[i][1]; if (vy < minY) minY = vy; if (vy > maxY) maxY = vy; }
    var jy0 = Math.floor((minY - pb.y0) / P), jy1 = Math.ceil((maxY - pb.y0) / P), j, ix;
    for (j = jy0; j <= jy1; j++) {
      var cy = pb.y0 + (j + 0.5) * P;
      xs.length = 0;
      for (i = 0; i < n; i++) {
        var p0 = pts[i], p1 = pts[(i + 1) % n], y0 = p0[1], y1 = p1[1];
        if ((y0 <= cy && y1 > cy) || (y1 <= cy && y0 > cy)) xs.push(p0[0] + (cy - y0) * (p1[0] - p0[0]) / (y1 - y0));
      }
      xs.sort(function (m, n2) { return m - n2; });
      for (i = 0; i + 1 < xs.length; i += 2) {
        var ix0 = Math.ceil((xs[i] - pb.x0) / P - 0.5), ix1 = Math.floor((xs[i + 1] - pb.x0) / P - 0.5);
        for (ix = ix0; ix <= ix1; ix++) pb.set(ix, j, c, a);
      }
    }
  }
  function mapSpine(pts, fn) { var o = [], i; for (i = 0; i < pts.length; i++) o.push(fn(pts[i][0], pts[i][1])); return o; }
  function stripPoly(spine, hw, f0, f1, i0, i1) {
    var n = spine.length, pts = [], i;
    i0 = i0 == null ? 0 : i0; i1 = i1 == null ? n - 1 : i1;
    function side(idx, frac) {
      var p = spine[idx], a = spine[Math.max(0, idx - 1)], b = spine[Math.min(n - 1, idx + 1)];
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / len, ny = dx / len, off = frac * hw[idx];
      return [p[0] + nx * off, p[1] + ny * off];
    }
    for (i = i0; i <= i1; i++) pts.push(side(i, f0));
    for (i = i1; i >= i0; i--) pts.push(side(i, f1));
    return pts;
  }

  /* crimson / dark blade from a world spine */
  function paintBlade(pb, sp, hw, kind, low) {
    var n = sp.length;
    polyWorld(pb, stripPoly(sp, hw, -1, 1, 0, n - 1), kind === 'crimson' ? RC.red : RC.void, 1);
    if (kind === 'crimson') {
      polyWorld(pb, stripPoly(sp, hw, -0.92, -0.25, 0, n - 2), low ? RC.wine : RC.deep, 1);
      polyWorld(pb, stripPoly(sp, hw, 0.22, 0.92, 0, n - 1), RC.hot, 1);
      polyWorld(pb, stripPoly(sp, hw, -0.30, 0.55, n - 3, n - 1), RC.pink, 1);
      polyWorld(pb, stripPoly(sp, hw, -0.10, 0.30, n - 2, n - 1), low ? RC.pink : RC.pale, 1);
    } else {
      polyWorld(pb, stripPoly(sp, hw, -0.95, -0.30, 0, n - 2), low ? RC.core : RC.deep, 1);
      polyWorld(pb, stripPoly(sp, hw, 0.38, 0.95, n >= 4 ? 1 : 0, n - 1), RC.red, 1);
      polyWorld(pb, stripPoly(sp, hw, 0.10, 0.75, n - 2, n - 1), RC.hot, 1);
    }
  }

  /* short broken ground reflection under the cast point; world aligned */
  function groundSmear(pb, cx, gy, halfW, alpha, aid) {
    if (!(alpha > 29 / 255) || !(halfW > 6)) return;
    var ix0, ix1, iy0, iy1, ix, iy;
    halfW = Math.min(halfW, 62);
    ix0 = Math.max(0, Math.floor((cx - halfW - pb.x0) / P)); ix1 = Math.min(pb.w - 23, Math.ceil((cx + halfW - pb.x0) / P) + 1);
    iy0 = Math.max(0, Math.floor((gy - 5 - pb.y0) / P)); iy1 = Math.min(pb.h - 1, Math.ceil((gy + 11 - pb.y0) / P));
    for (iy = iy0; iy <= iy1; iy++) {
      var wy = pb.y0 + (iy + 0.5) * P;
      for (ix = ix0; ix <= ix1; ix++) {
        var wx = pb.x0 + (ix + 0.5) * P;
        var ex = (wx - cx) / halfW, ey = (wy - (gy + 3)) / 6, e = ex * ex + ey * ey;
        if (e > 1) continue;
        var seg = Math.floor((wx - cx + halfW) / 9);
        if (hash(aid + seg * 3, 733) < 0.46) continue;
        var c = e < 0.16 ? RC.red : (e < 0.42 ? RC.wine : (e < 0.72 ? RC.core : RC.deep));
        pb.set(ix, iy, c, alpha * (1 - 0.35 * e) * 0.92);
      }
    }
  }

  /* ================================================================
   * HUD nameplate (kept from the registered NP presentation, screen space)
   * ================================================================ */
  function fillDiamond(ctx, x, y, rx, ry, color, alpha) {
    if (alpha <= 0.004 || rx <= 0.2) return;
    ctx.beginPath();
    ctx.moveTo(x, y - ry); ctx.lineTo(x + rx, y); ctx.lineTo(x, y + ry); ctx.lineTo(x - rx, y); ctx.closePath();
    ctx.fillStyle = color; ctx.globalAlpha = clamp(alpha, 0, 1); ctx.fill();
  }
  function plateText(ctx, text, cx, y, spacing) {
    var chars = String(text).split(''), i, ws = [], total = 0, w;
    for (i = 0; i < chars.length; i++) {
      w = (ctx.measureText ? ctx.measureText(chars[i]).width : 10);
      ws.push(w); total += w + (i ? spacing : 0);
    }
    var x = cx - total / 2;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (i = 0; i < chars.length; i++) { ctx.fillText(chars[i], x, y); x += ws[i] + spacing; }
  }
  function drawNpPlate(ctx, spec, alpha, low) {
    if (!ctx || alpha <= 0.004 || typeof ctx.fillText !== 'function') return;
    var cw = (ctx.canvas && +ctx.canvas.width) || 1024, ch = (ctx.canvas && +ctx.canvas.height) || 576;
    var w = Math.min(456, cw - 72), h = 64, x = Math.round((cw - w) / 2), y = Math.round(ch * 0.085);
    var cx = x + w / 2, cy = y + h / 2;
    ctx.save();
    if (ctx.setTransform) ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = 'rgba(10, 9, 10, 0.84)';
    ctx.beginPath();
    ctx.moveTo(x + 16, y); ctx.lineTo(x + w - 16, y); ctx.lineTo(x + w, y + 16);
    ctx.lineTo(x + w, y + h - 16); ctx.lineTo(x + w - 16, y + h); ctx.lineTo(x + 16, y + h);
    ctx.lineTo(x, y + h - 16); ctx.lineTo(x, y + 16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = spec.gold; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(x + 18, y + 2); ctx.lineTo(x + w - 18, y + 2);
    ctx.moveTo(x + 18, y + h - 2); ctx.lineTo(x + w - 18, y + h - 2);
    ctx.moveTo(x + 4, y + 18); ctx.lineTo(x + 4, y + h - 18);
    ctx.moveTo(x + w - 4, y + 18); ctx.lineTo(x + w - 4, y + h - 18);
    ctx.stroke();
    ctx.globalAlpha = 0.72 * alpha; ctx.strokeStyle = spec.pale; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 26, y + 8); ctx.lineTo(x + w - 26, y + 8);
    ctx.moveTo(x + 26, y + h - 8); ctx.lineTo(x + w - 26, y + h - 8);
    ctx.stroke();
    ctx.globalAlpha = alpha;
    fillDiamond(ctx, x + 32, cy, 11, 11, spec.gold, 0.95);
    fillDiamond(ctx, x + 32, cy, 5.5, 12, spec.pale, 0.95);
    fillDiamond(ctx, x + 32, cy, 2.5, 5, '#ffffff', 1);
    fillDiamond(ctx, x + w - 32, cy, 7, 7, spec.gold, 0.82);
    fillDiamond(ctx, x + w - 32, cy, 2.5, 2.5, '#ffffff', 0.95);
    ctx.fillStyle = spec.pale; ctx.globalAlpha = alpha;
    ctx.font = '700 ' + (String(spec.en).length > 13 ? 20 : 24) + 'px Georgia, "Times New Roman", serif';
    plateText(ctx, spec.en, cx, y + 25, 3.0);
    ctx.fillStyle = spec.gold;
    ctx.font = '600 12px "Microsoft YaHei", "Yu Gothic", "Noto Sans SC", sans-serif';
    plateText(ctx, spec.sub, cx, y + 46, 1.1);
    fillDiamond(ctx, cx, y + 2, 4, 4, spec.gold, 0.96);
    fillDiamond(ctx, cx, y + h - 2, 3, 3, spec.gold, 0.90);
    ctx.restore();
  }

  /* ================================================================
   * 1. FAN — dark claw sweep: three staggered curved claws inside the real
   *    2.56 rad / r fan, torn notch opening crimson→pink, ground smear.
   * ================================================================ */
  function drawFan(ctx, fx, u, low) {
    var R0 = num(fx.radius, 155); if (!(R0 > 24)) R0 = 155;
    var arc = num(fx.arc, 2.56); if (!(arc > 0.3)) arc = 2.56; if (arc > TAU) arc = TAU;
    var ang = angleOf(fx), s = sweepSign(fx), aid = fx.actionId | 0;
    var x = num(fx.x, 0), y = num(fx.y, 0);
    var headT = 0.40 + 0.60 * easeOut(clamp(u / 0.24, 0, 1));
    var tailT = 0.62 * Math.pow(smooth(0.10, 0.86, u), 1.6);
    if (tailT > headT - 0.08) tailT = headT - 0.08;
    var span = headT - tailT;
    var life = (1 - 0.92 * smooth(0.62, 0.992, u)) * (1 - smooth(0.992, 1, u));
    if (span <= 0.01 || life <= 0.004) return;
    var pb = new PB(x - R0 - 34, y - R0 - 36, x + R0 + 34, y + R0 + 42);
    var brk = smooth(0.18, 0.62, u);
    var refl = (1 - smooth(0.26, 0.58, u)) * 0.9;
    groundSmear(pb, x, y + 5, R0 * 0.62, refl, aid);

    var tearF = [0.27 + 0.06 * hash(aid, 7), 0.66 + 0.05 * hash(aid, 9)];
    var tearW = (0.036 + 0.010 * hash(aid, 11)) * (0.55 + 0.75 * smooth(0.08, 0.60, u));
    var notchF = [0.16 + 0.06 * hash(aid, 13), 0.52 + 0.05 * hash(aid, 15), 0.86 - 0.04 * hash(aid, 17)];
    var notchW = [0.050, 0.036, 0.032], notchD = [0.80, 0.60, 0.50];
    var fb = 0.44 + 0.08 * hash(aid, 21);
    var wb = 0.012 + 0.028 * brk;
    var pw = 0.050;
    var lead = 0.012 + 0.058 * brk;
    var gap2 = 0.012 + 0.022 * brk;
    var WmaxA = R0 * 0.19, WmaxB = R0 * 0.082, WmaxC = R0 * 0.048;

    function tearAt(f) { var v = 0, i, k; for (i = 0; i < tearF.length; i++) { k = 1 - Math.abs(f - tearF[i]) / tearW; if (k > v) v = k; } return v > 0 ? v : 0; }
    function notchAt(f, i) { var k = 1 - Math.abs(f - notchF[i]) / notchW[i]; return k > 0 ? k * k * notchD[i] : 0; }
    function litOf(f, qv) { return clamp(Math.max(1 - Math.abs(f - tearF[0]) / 0.22, 1 - Math.abs(f - tearF[1]) / 0.22, qv > 0.86 ? 0.70 : 0), 0, 1); }
    function clawACol(fv, rv, litFv) {
      var qv = (fv - tailT) / span; if (qv < 0 || qv > 1) return null;
      var rcA = R0 * (0.74 + 0.11 * qv) + (hash(aid + Math.floor(fv * 23), 23) - 0.5) * R0 * 0.050;
      var htA = WmaxA * Math.pow(Math.sin(PI * clamp(qv, 0.025, 0.975)), 0.62) * (0.55 + 0.45 * smooth(0.22, 0.9, qv));
      var nA = Math.max(notchAt(fv, 0), Math.max(notchAt(fv, 1), notchAt(fv, 2) * 0.7));
      var htAc = htA * (1 - nA * 0.92);
      if (htAc < 0.8) return null;
      var rr2 = rv - rcA;
      if (Math.abs(rr2) >= htAc) return null;
      var xr2 = (rr2 + htAc) / (2 * htAc + 0.001), thin = htAc < 9 || qv > 0.91, tt, c;
      if (thin) {
        if (xr2 > 0.60) c = (qv > 0.94 || low) ? RC.pale : RC.pink;
        else if (xr2 > 0.32) c = RC.hot;
        else if (xr2 > 0.14) c = RC.wine;
        else c = RC.core;
      } else if (xr2 > 0.90) c = litFv > 0.55 ? RC.hot : (litFv > 0.22 ? RC.red : RC.crimson);
      else if (xr2 > 0.62) c = litFv > 0.48 ? RC.red : (litFv > 0.22 ? RC.crimson : RC.wine);
      else if (xr2 > 0.26) c = RC.void;
      else if (xr2 > 0.10) c = RC.deep;
      else c = RC.violet;
      tt = tearAt(fv);
      if (tt > 0 && xr2 > 0.24 && xr2 < 0.64) {
        var tcx = 0.44, thw = (0.085 + 0.045 * brk) * tt + 0.010;
        if (Math.abs(xr2 - tcx) < thw * 0.42) c = low ? RC.hot : RC.pale;
        else if (Math.abs(xr2 - tcx) < thw * 0.72) c = low ? RC.hot : RC.pink;
        else if (Math.abs(xr2 - tcx) < thw) c = RC.hot;
      }
      return c;
    }

    for (var iy = 0; iy < pb.h; iy++) {
      var wy = pb.y0 + (iy + 0.5) * P, dy = wy - y;
      if (dy < -R0 - 6 || dy > R0 + 6) continue;
      for (var ix = 0; ix < pb.w; ix++) {
        var wx = pb.x0 + (ix + 0.5) * P, dx = wx - x;
        if (dx < -R0 - 6 || dx > R0 + 6) continue;
        var r = Math.sqrt(dx * dx + dy * dy);
        if (r < R0 * 0.13 || r > R0 - 1) continue;
        var f = 0.5 + (s * wrap(Math.atan2(dy, dx) - ang)) / arc;
        if (f < -0.06 || f > 1.06) continue;
        var qf = (f - tailT) / span, col = null, q, rr, xr, thin, tt, lit;
        if (qf < 0 || qf > 1) continue;
        lit = litOf(f, qf);

        /* claw C: shortest inner shadow claw (normal only) */
        if (!low && qf > 0.30 && qf < 0.62) {
          q = (qf - 0.30) / 0.32;
          var rcC = R0 * (0.30 + 0.05 * q) + (hash(aid + Math.floor(f * 31), 29) - 0.5) * R0 * 0.022, htC = WmaxC * Math.pow(Math.sin(PI * clamp(q, 0.03, 0.97)), 0.7);
          rr = r - rcC;
          if (Math.abs(rr) < htC) {
            xr = (rr + htC) / (2 * htC);
            if (q > 0.90) col = xr > 0.5 ? RC.hot : RC.wine;
            else if (xr > 0.84) col = lit > 0.35 ? RC.crimson : RC.wine;
            else if (xr > 0.55) col = RC.void;
            else if (xr > 0.22) col = RC.deep;
            else col = RC.violet;
            if (col) { pb.set(ix, iy, col, 1); continue; }
          }
        }
        /* claw B: mid shadow claw, clearly shorter than A */
        if (qf > 0.11 && qf < 0.74) {
          q = (qf - 0.11) / 0.63;
          var rcB = R0 * (0.48 + 0.10 * q) + (hash(aid + Math.floor(f * 27), 27) - 0.5) * R0 * 0.030, htB = WmaxB * Math.pow(Math.sin(PI * clamp(q, 0.03, 0.97)), 0.62) * (0.62 + 0.38 * smooth(0.25, 0.9, q));
          var nB = notchAt(f, 1) * 0.9;
          rr = r - rcB;
          if (Math.abs(rr) < htB * (1 - nB)) {
            xr = (rr + htB) / (2 * htB); thin = htB < 6.5 || q > 0.90;
            if (thin) col = q > 0.93 ? (low ? RC.hot : RC.pink) : (xr > 0.55 ? RC.hot : RC.wine);
            else if (xr > 0.86) col = lit > 0.40 ? RC.red : RC.crimson;
            else if (xr > 0.56) col = lit > 0.40 ? RC.wine : RC.void;
            else if (xr > 0.22) col = RC.void;
            else if (xr > 0.07) col = RC.deep;
            else col = RC.violet;
            tt = tearAt(f);
            if (tt > 0 && xr > 0.56 && xr < 0.86) col = tt > 0.55 ? (low ? RC.hot : RC.pink) : RC.hot;
            if (col) { pb.set(ix, iy, col, 1); continue; }
          }
        }
        /* claw A: main outer claw with an opening break and a detached sliver running ahead */
        var inCut = (f > fb - wb && f < fb + wb + pw + lead + gap2);
        if (!inCut) {
          col = clawACol(f, r, lit);
          if (col) pb.set(ix, iy, col, 1);
        } else {
          var f2 = f - lead;
          if (f2 > fb + wb && f2 < fb + wb + pw) {
            var q2 = (f2 - tailT) / span;
            col = clawACol(f2, r - (3 + 9 * brk), litOf(f2, q2));
            if (col) pb.set(ix, iy, col, 1);
          }
        }
      }
    }

    /* head flash chips (first frames) */
    if (u < 0.26) {
      var ka = (1 - u / 0.26), ha = ang + s * arc * (headT - 0.5), hr = R0 * 0.80;
      var hx = x + Math.cos(ha) * hr, hy = y + Math.sin(ha) * hr;
      pb.block(hx, hy, low ? 1 : 2, RC.pale, ka);
      pb.cell(hx + 3, hy - 2, RC.pink, ka * 0.9);
      pb.cell(hx - 3, hy + 2, RC.hot, ka * 0.9);
    }

    /* debris: torn flakes inheriting the sweep tangent */
    var nD = low ? 3 : 8, i, h1, h2, h3, t0, kk, fe, ae, rar, sz, cc;
    for (i = 99; i < 99 + nD; i++) {
      h1 = hash(aid + i, 501); h2 = hash(aid + i, 503); h3 = hash(aid + i, 507);
      t0 = 0.04 + 624 / 1000 * h1; kk = (u - t0) / (1 - t0);
      if (kk <= 0 || kk >= 1) continue;
      fe = 0.58 + 0.36 * h2;
      ae = ang + s * arc * (fe - 0.5) + s * (0.10 + 0.22 * h3) * kk;
      rar = R0 * (0.78 + 0.20 * h1) + (4 + 14 * h3) * kk;
      sz = (!low && i < 101) ? 2 : 1;
      cc = i % 5 === 0 ? RC.pale : (i % 3 === 0 ? RC.pink : (i % 2 ? RC.hot : RC.deep));
      pb.block(x + Math.cos(ae) * rar, y + Math.sin(ae) * rar, sz, cc, (1 - kk) * 0.92);
    }
    pb.blit(ctx, life);
  }

  /* ================================================================
   * 2. LINE — flying torn blade (lineWide / lineThin share the engine,
   *    different thickness profile and secondary blades).
   * ================================================================ */
  function drawLineRoute(ctx, fx, u, low, mode) {
    var fr = lineFrame(fx), L = fr.L, aid = fx.actionId | 0, wide = mode === 'wide';
    var defW = wide ? 92 : 34;
    var w = num(fx.width, defW); if (!(w > 6)) w = defW;
    var H = w * 0.5;
    var headT = 0.80 + 0.20 * easeOut(clamp(u / 0.12, 0, 1));
    var tailT = 0.34 * Math.pow(smooth(0.14, 0.94, u), 1.5);
    if (tailT > headT - 0.16) tailT = headT - 0.16;
    var span = headT - tailT;
    var life = (1 - 0.93 * smooth(0.62, 0.992, u)) * (1 - smooth(0.992, 1, u));
    if (span <= 0.01 || life <= 0.004) return;
    var M = H * 1.75 + 28;
    var minX = Math.min(fr.x, fr.x2) - Math.abs(fr.nx) * M - 34, maxX = Math.max(fr.x, fr.x2) + Math.abs(fr.nx) * M + 34;
    var minY = Math.min(fr.y, fr.y2) - Math.abs(fr.ny) * M - 34, maxY = Math.max(fr.y, fr.y2) + Math.abs(fr.ny) * M + 34;
    var pb = new PB(minX, minY, maxX, maxY);
    var growU = smooth(0.04, 0.30, u);
    var refl = (1 - smooth(0.18, 0.52, u)) * 0.88;
    groundSmear(pb, fr.x, fr.y + 5, clamp(L * 0.17, 26, 68), refl, aid);

    function hb() { return 0.17 + 0.11 * smooth(0.05, 0.80, u); }
    function geomAt(p) {
      p = clamp(p, 0, 1);
      var rise = smooth(0.0, 0.16, p);
      var swell = Math.pow(1 - smooth(hb(), 1.0, p), 1.12);
      var hp = Math.max(0.012, (0.10 + 0.90 * rise) * swell);
      var hUp = H * hp * 1.30, hDn = H * hp * 0.66;
      var co = -H * 0.10 * Math.sin(PI * clamp(p * 0.96 + 0.02, 0, 1)) * (0.4 + 0.6 * hp);
      return { hp: hp, hUp: hUp, hDn: hDn, co: co };
    }
    function D(p) { return (tailT + span * clamp(p, -0.2, 1.2)) * L; }
    function LW(d, o) { return [fr.x + fr.ux * d + fr.nx * o, fr.y + fr.uy * d + fr.ny * o]; }

    var iy, ix, wx, wy, dx, dy, d, o, q, p, g, v, col, hp, tset, tc, tth, dv, bh = hb();
    for (iy = 0; iy < pb.h; iy++) {
      wy = pb.y0 + (iy + 0.5) * P;
      for (ix = 0; ix < pb.w; ix++) {
        wx = pb.x0 + (ix + 0.5) * P;
        dx = wx - fr.x; dy = wy - fr.y;
        d = dx * fr.ux + dy * fr.uy; o = dx * fr.nx + dy * fr.ny;
        q = d / L; if (q < tailT || q > headT) continue;
        p = (q - tailT) / span;
        g = geomAt(p);
        if (o < g.co - g.hUp || o > g.co + g.hDn) continue;
        v = 1 - (o - (g.co - g.hUp)) / (g.hUp + g.hDn);
        hp = g.hp;
        if (wide) {
          if (v > 0.90) col = hp < 0.20 ? RC.pink : RC.hot;
          else if (v > 0.72) col = RC.red;
          else if (v > 0.62) col = low ? RC.wine : RC.crimson;
          else if (v > 0.26) col = RC.void;
          else if (v > 0.14) col = RC.deep;
          else if (v > 0.06) col = RC.violet;
          else col = RC.deep;
        } else {
          if (v > 0.90) col = hp < 0.24 ? RC.pink : RC.hot;
          else if (v > 0.70) col = RC.red;
          else if (v > 0.58) col = low ? RC.wine : RC.crimson;
          else if (v > 0.24) col = RC.void;
          else if (v > 0.12) col = RC.deep;
          else col = RC.violet;
        }
        /* the front long taper turns into a needle: thin parts jump to hot / pink / near-white */
        if (hp < 0.24) {
          if (v > 0.52) col = hp < 0.11 ? (low ? RC.hot : RC.pale) : RC.pink;
          else if (v > 0.22) col = hp < 0.16 ? RC.hot : RC.red;
          else col = RC.wine;
        }
        /* stress tear at the start of the long taper: white core only here and at the tip */
        tset = (p - (bh + 0.035)) / (0.075 * (1 + 0.30 * growU));
        if (tset > -1 && tset < 1) {
          tth = (1 - Math.abs(tset)) * (0.085 + 0.060 * growU);
          tc = 0.46; dv = Math.abs(v - tc);
          if (dv < tth * 0.30) col = low ? RC.hot : RC.pale;
          else if (dv < tth * 0.62) col = low ? RC.hot : RC.pink;
          else if (dv < tth * 1.10) col = RC.hot;
          else if (dv < tth * 1.55) col = RC.red;
        }
        pb.set(ix, iy, col, 1);
      }
    }
    /* forward needle beyond the current head */
    var g1 = geomAt(1), tipLen = clamp(H * 0.62, 6, 22) * (0.7 + 0.3 * (1 - u)), dd, hwT, oo;
    for (dd = 0; dd < tipLen; dd += P) {
      hwT = Math.max(P * 0.5, H * 0.035 * (1 - dd / tipLen));
      for (oo = -hwT; oo <= hwT; oo += P) {
        var q2 = LW(headT * L + dd, g1.co + oo);
        pb.cell(q2[0], q2[1], oo < -hwT * 0.10 ? (dd < tipLen * 0.5 ? (low ? RC.hot : RC.pink) : RC.hot) : RC.red, 1);
      }
    }
    /* small secondary accent barb on the hunch + shadow fin under it (single main blade kept) */
    var sp = mapSpine([[D(bh - 0.07), -H * 0.66], [D(bh + 0.02), -H * 1.12], [D(bh + 0.12), -H * 0.70]], LW);
    paintBlade(pb, sp, [H * 0.045, H * 0.085, H * 0.012], 'crimson', low);
    sp = mapSpine([[D(bh - 0.03), H * 0.42], [D(bh + 0.07), H * 0.78], [D(bh + 0.20), H * 0.34]], LW);
    paintBlade(pb, sp, [H * 0.040, H * 0.072, H * 0.012], 'dark', low);
    /* dark wedge bites the red lip just ahead of the hunch */
    polyWorld(pb, [LW(D(bh + 0.10), -H * 1.08), LW(D(bh + 0.19), -H * 1.30), LW(D(bh + 0.20), -H * 0.50)], RC.void, 1);
    /* one dark sliver peeling off the root along the velocity */
    (function () {
      var pe = smooth(0.10, 0.85, u), sl = [], i2, t2, p2, gg2;
      for (i2 = 0; i2 < 4; i2++) {
        t2 = i2 / 3; p2 = 0.02 + t2 * 0.10; gg2 = geomAt(p2);
        sl.push(LW(D(p2) - 6 - 26 * pe * (1 - t2 * 0.4), gg2.co + H * 0.10 + 10 * t2 + 10 * pe * t2));
      }
      paintBlade(pb, sl, [H * 0.05, H * 0.055, H * 0.03, H * 0.006], 'dark', low);
    })();
    /* head chips (early) */
    if (u < 0.26) {
      var ha = 1 - u / 0.26, hd = headT * L + 4, hp2 = LW(hd + 2, g1.co - 2);
      pb.cell(hp2[0], hp2[1], low ? RC.hot : RC.pale, ha * 0.9);
      if (!low) { var hp3 = LW(hd + 5, g1.co + 3); pb.cell(hp3[0], hp3[1], RC.pink, ha * 0.85); }
    }
    /* debris flakes */
    var nD = low ? 3 : (wide ? 12 : 8), i, h1, h2, h3, t0, kk, p0, gg, side, ld, lo2, pw, sz, cc;
    for (i = 0; i < nD; i++) {
      h1 = hash(aid + i, 611); h2 = hash(aid + i, 613); h3 = hash(aid + i, 617);
      t0 = 0.03 + 0.26 * h1; kk = (u - t0) / (1 - t0);
      if (kk <= 0 || kk >= 1) continue;
      p0 = 0.10 + 0.62 * h2; gg = geomAt(p0); side = (i % 2) ? 1 : -1;
      ld = D(p0) - (5 + 20 * h3) * kk; lo2 = gg.co + side * ((side < 0 ? gg.hUp : gg.hDn) + (3 + 12 * h1) * kk);
      pw = LW(ld, lo2); sz = (!low && i < 2) ? 2 : 1;
      cc = i % 5 === 0 ? RC.pink : (i % 4 === 0 ? RC.red : (i % 3 === 0 ? RC.deep : RC.hot));
      pb.block(pw[0], pw[1], sz, cc, (1 - kk) * 0.90);
    }
    pb.blit(ctx, life);
  }

  /* ================================================================
   * 3. NP WINDUP — compact black pressure at the cast point (no floating
   *    swords). Ground pool + three curling dark tongues + two rift arcs +
   *    short pressure axis with inward streaks; HUD nameplate kept.
   * ================================================================ */
  function drawMorganWindup(ctx, fx, u, low) {
    var fr = lineFrame(fx), L = fr.L, aid = fx.actionId | 0, x = fr.x, y = fr.y;
    function LW(d, o) { return [x + fr.ux * d + fr.nx * o, y + fr.uy * d + fr.ny * o]; }
    var appear = smooth(0, 0.07, u), charge = smooth(0.03, 0.86, u);
    var fade = 1 - smooth(0.955, 0.998, u);
    var life = (0.45 + 0.55 * appear) * fade;
    if (life > 0.004) {
      var axisLen = Math.min(L, 280), K0 = 34, dEnd = Math.max(K0 + 60, Math.min(axisLen, 300));
      var Mm = 92;
      var minX = Math.min(x - Mm, x + fr.ux * dEnd - Mm), maxX = Math.max(x + Mm, x + fr.ux * dEnd + Mm);
      var minY = Math.min(y - Mm, y + fr.uy * dEnd - Mm), maxY = Math.max(y + Mm, y + fr.uy * dEnd + Mm);
      var pb = new PB(minX, minY, maxX, maxY);
      var iy, ix, wx, wy, dx, dy, r, i;

      /* 1) compact ground vortex: spiral arms, dark body, crimson only on lit arm segments */
      var prx = 28 + 30 * charge, pry = prx * 0.42;
      for (iy = 0; iy < pb.h; iy++) {
        wy = pb.y0 + (iy + 0.5) * P; dy = wy - y;
        if (dy < -pry * 1.18 - 2 || dy > pry * 1.18 + 2) continue;
        for (ix = 0; ix < pb.w; ix++) {
          wx = pb.x0 + (ix + 0.5) * P; dx = wx - x;
          if (dx < -prx * 1.14 - 2 || dx > prx * 1.14 + 2) continue;
          var nx = dx / prx, ny = dy / pry, rr = Math.sqrt(nx * nx + ny * ny);
          if (rr > 1.06) continue;
          var an = Math.atan2(ny, nx);
          var arm = Math.cos(3 * (an + 0.85 * rr) + 2.0 * u + 0.6 * (aid % 2));
          var litP = 0.5 + 0.5 * Math.cos(an + 2.25);
          if (rr > 0.50 && rr < 0.98 && arm > 0.58) {
            if (rr > 0.84) pb.set(ix, iy, litP > 0.60 ? RC.hot : RC.red, 1);
            else if (rr > 0.70) pb.set(ix, iy, litP > 0.45 ? RC.red : RC.wine, 1);
            else pb.set(ix, iy, litP > 0.45 ? RC.crimson : RC.wine, 1);
          } else {
            if (rr > 0.92) pb.set(ix, iy, litP > 0.5 ? RC.violet : RC.deep, 1);
            else if (rr > 0.72) pb.set(ix, iy, RC.deep, 1);
            else if (rr > 0.30) pb.set(ix, iy, RC.void, 1);
            else pb.set(ix, iy, RC.core, 1);
          }
        }
      }

      /* 2) dark currents from the foot ring bending into the axis (4 normal / 2 low) */
      var starts = [[-8, -38], [-14, 34], [10, 40], [-4, -44]];
      var mergeD = [K0 + 4, K0 + 12, K0 + 21, K0 + 30];
      var nS = low ? 2 : 4, s, s0, tight, o0, d0, sway, md, sl, hws;
      tight = 0.66 + 0.34 * (1 - charge);
      for (s = 0; s < nS; s++) {
        s0 = starts[s]; o0 = s0[1] * tight; d0 = s0[0] + 3 * charge;
        sway = 3.5 * Math.sin(u * 5 + s * 1.7 + aid * 0.3);
        md = mergeD[s] + 4 * charge;
        sl = mapSpine([[d0, o0], [d0 * 0.45 + K0 * 0.30, o0 * 0.74], [K0 * 0.55 + md * 0.2, o0 * 0.33 + sway], [md, 0]], LW);
        hws = [4.6, 4.0, 2.6, 0.7];
        for (i = 0; i < 4; i++) hws[i] *= (0.72 + 0.40 * charge);
        paintBlade(pb, sl, hws, 'dark', low);
      }

      /* 3) continuous dark axis: thick dark core, sliding short bright windows, spear tip */
      var dd, tt, hA, knotB, blk, wh, topCol, oo, qa, e0 = 6;
      for (dd = e0; dd <= dEnd; dd += P) {
        tt = (dd - e0) / (dEnd - e0);
        knotB = 5.8 * Math.exp(-(dd - K0) * (dd - K0) / 240) * (0.55 + 0.65 * charge);
        hA = (2.6 + 3.0 * charge) * (1 - 0.58 * smooth(0.30, 1.0, tt)) + knotB;
        hA = Math.max(1.0, hA);
        blk = Math.floor((dd + u * 52) / 13);
        wh = hash(aid + blk * 3, 77);
        topCol = wh > 0.78 ? (low ? RC.hot : RC.pink) : (wh > 0.56 ? RC.hot : (wh > 0.28 ? RC.red : RC.wine));
        for (oo = -hA; oo <= hA; oo += P) {
          qa = LW(dd, oo);
          pb.cell(qa[0], qa[1], oo < -hA * 0.55 ? topCol : (oo > hA * 0.35 ? RC.deep : RC.void), 1);
        }
      }
      for (dd = dEnd; dd <= dEnd + 16; dd += P) {
        qa = LW(dd, 0);
        pb.cell(qa[0], qa[1], dd > dEnd + 12 ? RC.red : RC.void, 1);
      }

      /* 4) knot: dark diamond, short bright mouth (pulses), pale centre */
      var kd = K0, kh = (9 + 7 * charge), kw = (7 + 5 * charge), met, ld, lo;
      var mFlash = 0.55 + 0.45 * Math.sin(u * 18 + aid * 0.7);
      for (iy = 0; iy < pb.h; iy++) {
        wy = pb.y0 + (iy + 0.5) * P; dy = wy - y;
        for (ix = 0; ix < pb.w; ix++) {
          wx = pb.x0 + (ix + 0.5) * P; dx = wx - x;
          ld = dx * fr.ux + dy * fr.uy - kd; lo = dx * fr.nx + dy * fr.ny;
          met = Math.abs(ld) / kh + Math.abs(lo) / kw;
          if (met > 1) continue;
          var kc = met > 0.80 ? RC.void : (met > 0.55 ? RC.red : (met > 0.28 ? RC.hot : (mFlash > 0.36 ? (low ? RC.hot : RC.pale) : RC.pink)));
          pb.set(ix, iy, kc, 1);
        }
      }

      /* 5) inward motes with curved trails converging on the knot (fixed ids) */
      var nm = low ? 3 : 10, m, m1, m2, mph, sa, st0d, st0o, t2, pd, po, qm, ms;
      for (m = 0; m < nm; m++) {
        m1 = hash(aid + m, 831); m2 = hash(aid + m, 839);
        mph = (u * (1.35 + 0.5 * m2) + m1) % 1;
        sa = m1 * TAU + 0.4 * Math.sin(u * 5 + m);
        st0d = K0 * 0.25 + Math.cos(sa) * 16; st0o = Math.sin(sa) * 30;
        for (ms = 0; ms < 3; ms++) {
          t2 = Math.max(0, mph - ms * 0.055);
          pd = K0 + (st0d - K0) * (1 - t2) * (1 - t2);
          po = st0o * (1 - t2) + 5.5 * Math.sin(PI * t2) * Math.sin(sa * 2 + m);
          qm = LW(pd, po);
          pb.cell(qm[0], qm[1], ms === 0 ? (m % 3 === 0 ? RC.hot : RC.red) : RC.wine, (1 - ms * 0.3) * 0.9 * Math.sin(PI * clamp(mph, 0.03, 0.97)));
        }
      }
      pb.blit(ctx, life);
    }
    drawNpPlate(ctx, NP_SPEC, smooth(0.26, 0.43, u) * (1 - smooth(0.970, 1, u)), low);
  }

  /* ================================================================
   * 4. NP BEAM — Excalibur Morgan as a pixel tide: heavy black-purple mass,
   *    offset crimson tear gaps (pink/near-white only in the thin centres),
   *    lit upper horns, shadow hooks with violet fringe, central dark spear.
   * ================================================================ */
  function drawExcaliburMorganNp(ctx, fx, u, low) {
    var fr = lineFrame(fx), L = fr.L, aid = fx.actionId | 0, x = fr.x, y = fr.y;
    var w = num(fx.width, 202); if (!(w > 80)) w = 202;
    var H = w * 0.5, SY = 0.95, HS = H * SY;
    var headT = 0.60 + 0.40 * easeOut(clamp(u / 0.14, 0, 1));
    var tailT = 0.10 + 0.52 * Math.pow(smooth(0.46, 0.98, u), 1.25);
    if (tailT > headT - 0.12) tailT = headT - 0.12;
    var span = headT - tailT;
    var life = (1 - 0.90 * smooth(0.70, 0.992, u)) * (1 - smooth(0.992, 1, u));
    var openK = 0.52 + 0.48 * smooth(0.02, 0.30, u);
    var peel = smooth(0.12, 0.86, u);

    if (life > 0.004) {
      var Mm = HS * 2.0 + 56;
      var minX = Math.min(x, fr.x2) - Math.abs(fr.nx) * Mm - 86, maxX = Math.max(x, fr.x2) + Math.abs(fr.nx) * Mm + 86;
      var minY = Math.min(y, fr.y2) - Math.abs(fr.ny) * Mm - 86, maxY = Math.max(y, fr.y2) + Math.abs(fr.ny) * Mm + 86;
      var pb = new PB(minX, minY, maxX, maxY);
      var refl = 0.86 * (1 - smooth(0.22, 0.58, u));
      groundSmear(pb, x + fr.ux * 10, y + 6, clamp(H * 0.46, 24, 62), refl, aid);

      function D(p) { var d = (tailT + span * p) * L; var cap = L + 64; return d > cap ? cap : d; }
      function LW(d, o) { return [x + fr.ux * d + fr.nx * o, y + fr.uy * d + fr.ny * o]; }
      var nT = [[0.30, 0.04, 0.50], [0.60, 0.038, 0.40]];
      var nB = [[0.28, 0.05, 0.45], [0.52, 0.04, 0.55], [0.74, 0.035, 0.50]];
      function flowGeom(p) {
        if (p < 0 || p > 1) return null;
        var bq = Math.floor(p * 36), i2, nt;
        var co = HS * (0.02 + 0.10 * smooth(0.10, 0.42, p) - 0.06 * smooth(0.55, 0.95, p));
        var th = HS * (0.06 + 0.22 * smooth(0.04, 0.34, p)) * (1 - 0.42 * smooth(0.62, 0.82, p)) * (1 - 0.88 * smooth(0.86, 1.0, p));
        var bt = HS * (0.06 + 0.36 * smooth(0.10, 0.44, p)) * (1 - 0.50 * smooth(0.62, 0.82, p)) * (1 - 0.92 * smooth(0.86, 1.0, p));
        for (i2 = 0; i2 < nT.length; i2++) { nt = 1 - Math.abs(p - nT[i2][0]) / nT[i2][1]; if (nt > 0) th *= (1 - nT[i2][2] * nt * nt); }
        for (i2 = 0; i2 < nB.length; i2++) { nt = 1 - Math.abs(p - nB[i2][0]) / nB[i2][1]; if (nt > 0) bt *= (1 - nB[i2][2] * nt * nt); }
        var jit = (hash(aid + bq * 7, 901) - 0.5) * HS * 0.05 * smooth(0.05, 0.20, p);
        return { co: co, th: Math.max(HS * 0.012, th + jit), bt: Math.max(HS * 0.012, bt - jit) };
      }

      /* 1) dark flow: thin root -> off-centre purple swell (lower side) -> waist -> long spear tip */
      var iy, ix, wx, wy, dx, dy, d, o, q, p, g, v, col, ch, dbi, vbi, qa;
      for (iy = 0; iy < pb.h; iy++) {
        wy = pb.y0 + (iy + 0.5) * P;
        for (ix = 0; ix < pb.w; ix++) {
          wx = pb.x0 + (ix + 0.5) * P;
          dx = wx - x; dy = wy - y;
          d = dx * fr.ux + dy * fr.uy; o = dx * fr.nx + dy * fr.ny;
          q = d / L; if (q < tailT || q > headT) continue;
          p = (q - tailT) / span;
          g = flowGeom(p); if (!g) continue;
          if (o < g.co - g.th || o > g.co + g.bt) continue;
          v = (o - (g.co - g.th)) / (g.th + g.bt);
          dbi = Math.floor(d / 12); vbi = Math.floor(v * 7);
          ch = hash(aid * 13 + dbi * 11 + vbi * 37, 941);
          if (v < 0.26) {
            if (v > 0.17 && ch > 0.88) col = low ? RC.deep : RC.plum;
            else if (v > 0.17 && ch > 0.70) col = low ? RC.void : RC.deep;
            else col = RC.void;
          } else if (v > 0.74) {
            if (v > 0.90) col = ch > 0.55 ? RC.violet : (ch > 0.25 ? RC.deep : RC.void);
            else if (ch > 0.84) col = low ? RC.deep : RC.plum;
            else if (ch > 0.52) col = RC.deep;
            else col = RC.void;
          } else col = (!low && ch > 0.90) ? RC.core : RC.void;
          pb.set(ix, iy, col, 1);
        }
      }

      /* 2) oblique crimson crack through the upper swell, opening in local windows with u */
      (function () {
        var pa = 0.26, pb2 = 0.52, dd, p2, lt, gh, hh2, c2, oo2, w2, dv2, cc2, blk2;
        for (dd = D(pa); dd <= D(pb2); dd += P) {
          p2 = (dd / L - tailT) / span; if (p2 < pa || p2 > pb2) continue;
          lt = (p2 - pa) / (pb2 - pa);
          gh = flowGeom(p2); if (!gh) continue;
          blk2 = Math.floor(lt * 6);
          hh2 = gh.th * 0.42 * Math.pow(Math.sin(PI * clamp(lt, 0.03, 0.97)), 0.60) * openK * (0.55 + 0.55 * hash(aid + blk2 * 5, 33)) * (0.35 + 0.65 * Math.abs(Math.sin(PI * ((lt * 6) % 1))));
          if (hh2 < 1.3) continue;
          c2 = gh.co - gh.th * (0.72 - 0.42 * lt);
          for (oo2 = c2 - hh2; oo2 <= c2 + hh2; oo2 += P) {
            dv2 = Math.abs(oo2 - c2) / hh2;
            if (dv2 < 0.20 && hh2 > HS * 0.045 && !low) cc2 = RC.pale;
            else if (dv2 < 0.50) cc2 = low ? RC.hot : RC.pink;
            else if (dv2 < 0.82) cc2 = RC.hot;
            else cc2 = RC.red;
            w2 = LW(dd, oo2); pb.cell(w2[0], w2[1], cc2, 1);
          }
        }
      })();

      /* 3) two offset red blades: upper long blade (passes over the swell → longest tip), lower blade (extends → curls back) */
      var R1P = [0.01, 0.10, 0.24, 0.40, 0.58, 0.76, 0.92, 1.03, 1.12];
      var R1O = [-0.08, -0.34, -0.50, -0.58, -0.58, -0.48, -0.30, -0.08, 0.04];
      var R1W = [0.010, 0.055, 0.095, 0.115, 0.115, 0.095, 0.065, 0.035, 0.008];
      var R2P = [0.20, 0.34, 0.48, 0.60, 0.64, 0.56, 0.45, 0.36];
      var R2O = [0.34, 0.68, 0.86, 0.82, 1.00, 1.20, 1.26, 1.12];
      var R2W = [0.008, 0.050, 0.085, 0.105, 0.095, 0.070, 0.038, 0.008];
      function morphArr(cps, cos2, hws, which) {
        var P2 = [], O2 = [], W2 = [], i;
        for (i = 0; i < cps.length; i++) {
          var pp = cps[i], oo = cos2[i];
          if (which === 1) {
            if (i === 8) { pp += 0.05 * peel; oo += 0.03 * peel; }
            else if (i === 7) { pp += 0.02 * peel; oo += 0.015 * peel; }
          } else {
            if (i >= 4) { var k2 = (i - 3) / 4; pp -= 0.05 * peel * k2; oo += 0.07 * peel * k2; }
          }
          P2.push(pp); O2.push(oo); W2.push(hws[i]);
        }
        return [P2, O2, W2];
      }
      function ribbonFrom(A) {
        var sp = [], hw2 = [], i;
        for (i = 0; i < A[0].length; i++) { sp.push([D(A[0][i]), A[1][i] * HS]); hw2.push(A[2][i] * HS); }
        return { sp: mapSpine(sp, LW), hw: hw2 };
      }
      var A1 = morphArr(R1P, R1O, R1W, 1), A2 = morphArr(R2P, R2O, R2W, 2);
      var RB1 = ribbonFrom(A1), RB2 = ribbonFrom(A2);

      function longBlade(sp, hw, litSide) {
        var n = sp.length;
        polyWorld(pb, stripPoly(sp, hw, -1, 1, 0, n - 1), RC.red, 1);
        if (litSide > 0) {
          polyWorld(pb, stripPoly(sp, hw, -0.95, -0.28, 0, n - 3), low ? RC.deep : RC.wine, 1);
          polyWorld(pb, stripPoly(sp, hw, -0.95, -0.28, n - 3, n - 1), RC.deep, 1);
          polyWorld(pb, stripPoly(sp, hw, -0.12, 0.20, 1, n - 3), low ? RC.red : RC.crimson, 1);
          polyWorld(pb, stripPoly(sp, hw, 0.18, 0.86, 1, n - 2), RC.hot, 1);
          polyWorld(pb, stripPoly(sp, hw, 0.12, 0.72, 0, 1), RC.hot, 1);
        } else {
          polyWorld(pb, stripPoly(sp, hw, 0.28, 0.95, 0, n - 3), low ? RC.deep : RC.wine, 1);
          polyWorld(pb, stripPoly(sp, hw, 0.28, 0.95, n - 3, n - 1), RC.deep, 1);
          polyWorld(pb, stripPoly(sp, hw, -0.20, 0.12, 1, n - 3), low ? RC.red : RC.crimson, 1);
          polyWorld(pb, stripPoly(sp, hw, -0.88, -0.20, 1, n - 2), RC.hot, 1);
          polyWorld(pb, stripPoly(sp, hw, -0.74, -0.12, 0, 1), RC.hot, 1);
        }
        polyWorld(pb, stripPoly(sp, hw, -0.30, 0.46, n - 2, n - 1), RC.pink, 1);
        polyWorld(pb, stripPoly(sp, hw, -0.12, 0.22, n - 1, n - 1), low ? RC.pink : RC.pale, 1);
      }
      function bladeWedge(sp, hw, idx, side, depth) {
        var n = sp.length, a = sp[Math.max(0, idx - 1)], b = sp[Math.min(n - 1, idx + 1)], pp = sp[idx];
        var ddx = b[0] - a[0], ddy = b[1] - a[1], ln = Math.sqrt(ddx * ddx + ddy * ddy) || 1, nx = -ddy / ln, ny = ddx / ln, tx = ddx / ln, ty = ddy / ln;
        var ex = pp[0] + nx * side * hw[idx], ey = pp[1] + ny * side * hw[idx];
        polyWorld(pb, [
          [ex - tx * hw[idx] * 1.30, ey - ty * hw[idx] * 1.30],
          [ex + tx * hw[idx] * 1.30, ey + ty * hw[idx] * 1.30],
          [ex - nx * side * hw[idx] * (1 - 2 * depth), ey - ny * side * hw[idx] * (1 - 2 * depth)]
        ], RC.void, 1);
      }
      function interp3(p2, ps, os2, hws) {
        var i;
        for (i = 0; i < ps.length - 1; i++) if (p2 >= ps[i] && p2 <= ps[i + 1]) {
          var t = (p2 - ps[i]) / ((ps[i + 1] - ps[i]) || 1e-6);
          return [os2[i] + (os2[i + 1] - os2[i]) * t, hws[i] + (hws[i + 1] - hws[i]) * t];
        }
        return null;
      }

      /* 4) tear fringes: local rip windows between each blade and the flow (pale only in the widest centres) */
      function tearFringe(pa, pb3, A, side, amp, seed, winN) {
        var dd, lt, g2, edge, th2, oo2, w2, dv2, cc2, core, blk, opn, p2, ltl;
        for (dd = D(pa); dd <= D(pb3); dd += P) {
          p2 = (dd / L - tailT) / span; if (p2 < pa || p2 > pb3) continue;
          lt = (p2 - pa) / (pb3 - pa);
          blk = Math.floor(lt * winN);
          opn = hash(aid + blk * 5, seed + 5);
          if (opn < 0.32) continue;
          ltl = (lt - blk / winN) * winN;
          g2 = interp3(p2, A[0], A[1], A[2]); if (!g2) continue;
          edge = (g2[0] + side * g2[1]) * HS;
          th2 = HS * amp * Math.pow(Math.sin(PI * clamp(0.06 + ltl * 0.88, 0.03, 0.97)), 0.55) * openK * (opn > 0.78 ? 1.12 : 0.70) * (0.70 + 0.40 * hash(aid + blk * 3 + Math.floor(ltl * 3), seed + 9));
          if (th2 < 2.4) continue;
          core = edge + side * th2 * 0.46;
          for (oo2 = Math.min(edge, edge + side * th2); oo2 <= Math.max(edge, edge + side * th2) + 0.01; oo2 += P) {
            dv2 = Math.abs(oo2 - core) / (th2 * 0.54);
            if (dv2 < 0.22 && th2 > HS * 0.050 && opn > 0.62 && !low) cc2 = RC.pale;
            else if (dv2 < 0.50) cc2 = low ? RC.hot : RC.pink;
            else if (dv2 < 0.82) cc2 = RC.hot;
            else cc2 = RC.red;
            w2 = LW(dd, oo2); pb.cell(w2[0], w2[1], cc2, 1);
          }
        }
      }
      tearFringe(0.14, 0.90, A1, 1, 0.20, 37, 8);
      tearFringe(0.24, 0.60, A2, -1, 0.17, 39, 4);

      longBlade(RB1.sp, RB1.hw, 1);
      bladeWedge(RB1.sp, RB1.hw, 3, -1, 0.46);
      if (!low) bladeWedge(RB1.sp, RB1.hw, 5, -1, 0.40);
      longBlade(RB2.sp, RB2.hw, -1);
      bladeWedge(RB2.sp, RB2.hw, 4, 1, 0.46);
      if (!low) bladeWedge(RB2.sp, RB2.hw, 6, 1, 0.40);

      /* 5) dark peel slivers leaving the belly with the tide */
      (function () {
        var nP = low ? 1 : 2, pi2, p0, sp2;
        for (pi2 = 0; pi2 < nP; pi2++) {
          p0 = 0.34 + 0.16 * pi2;
          sp2 = mapSpine([
            [D(p0), HS * 0.30],
            [D(p0) - 0.05 * L - 10 * peel, HS * (0.44 + 0.12 * peel)],
            [D(p0) - 0.11 * L - 18 * peel, HS * (0.38 + 0.26 * peel)]
          ], LW);
          paintBlade(pb, sp2, [HS * 0.055, HS * 0.085, HS * 0.012], 'dark', low);
        }
      })();

      /* 6) chips thrown off the torn edges (fixed ids, inherit the tide direction) */
      var nD = low ? 4 : 16, i, h1, h2, h3, t0, kk, p0, base, wxx, wyy, sz, cc;
      for (i = 0; i < nD; i++) {
        h1 = hash(aid + i, 641); h2 = hash(aid + i, 643); h3 = hash(aid + i, 647);
        t0 = 0.04 + 0.30 * h1; kk = (u - t0) / (1 - t0);
        if (kk <= 0 || kk >= 1) continue;
        p0 = 0.06 + 0.88 * h2;
        base = LW(D(p0) + (6 + 24 * h3) * kk, (h2 - 0.5) * HS * 2.5 + ((i % 2) ? 1 : -1) * (4 + 12 * h1) * kk);
        wxx = base[0]; wyy = base[1]; sz = (!low && i < 3) ? 2 : 1;
        cc = i % 6 === 0 ? RC.pale : (i % 5 === 0 ? RC.pink : (i % 4 === 0 ? RC.core : (i % 3 === 0 ? RC.hot : RC.deep)));
        pb.block(wxx, wyy, sz, cc, (1 - kk) * 0.90);
      }
      pb.blit(ctx, life);
    }
    drawNpPlate(ctx, NP_SPEC, (1 - smooth(0.70, 0.86, u)) * (1 - smooth(0.985, 1, u)), low);
  }

  /* ================================================================
   * 5. RING — torn black crown burst (r188 family): jagged band with blade
   *    spikes, gap slits showing crimson, inner lit lip, off-centre key light.
   * ================================================================ */
  function drawBurst(ctx, fx, u, low) {
    var R0 = num(fx.radius, 78); if (!(R0 > 10)) R0 = 78;
    var x = num(fx.x, 0), y = num(fx.y, 0), s = sweepSign(fx), aid = fx.actionId | 0, ang = angleOf(fx);
    var e = 0.32 + 0.68 * easeOut(clamp(u / 0.40, 0, 1));
    var life = (1 - 0.93 * smooth(0.55, 0.992, u)) * (1 - smooth(0.992, 1, u));
    if (life <= 0.004) return;
    var pb = new PB(x - R0 - 38, y - R0 - 38, x + R0 + 38, y + R0 + 42);
    var refl = (1 - smooth(0.18, 0.50, u)) * 0.85;
    groundSmear(pb, x, y + 6, Math.min(R0 * 0.44, 70), refl, aid);
    var open = smooth(0.04, 0.42, u);
    var rot = ang + (0.55 + 0.45 * hash(aid, 3)) * s + s * 0.55 * u;
    var rA0 = 0.02 - 0.015 * open, rA1 = 0.44 - 0.035 * open;
    var rB0 = 0.56 + 0.03 * open, rB1 = 0.90 - 0.02 * open;
    var eR = e * R0;
    var flakes = [[0.455, 0.525, 0.86, 0.60], [0.905, 0.960, 0.60, 0.50]];
    var iy, ix, wx, wy, dx, dy, r, rel, t, lt, seg, col, wAng, lit, bi, bOut, thk, inner, rr, tooth, sw;
    for (iy = 0; iy < pb.h; iy++) {
      wy = pb.y0 + (iy + 0.5) * P; dy = wy - y;
      if (Math.abs(dy) > R0 * 1.08) continue;
      for (ix = 0; ix < pb.w; ix++) {
        wx = pb.x0 + (ix + 0.5) * P; dx = wx - x;
        r = Math.sqrt(dx * dx + dy * dy);
        if (r < 3 || r > R0 * 1.05) continue;
        rel = wrap(Math.atan2(dy, dx) - rot);
        t = rel / TAU; if (t < 0) t += 1;
        wAng = Math.atan2(dy, dx);
        lit = 0.5 + 0.5 * Math.cos(wAng + 2.30);
        seg = -1; lt = 0;
        if (t >= rA0 && t <= rA1) { seg = 0; lt = (t - rA0) / (rA1 - rA0); }
        else if (t >= rB0 && t <= rB1) { seg = 1; lt = (t - rB0) / (rB1 - rB0); }
        if (seg >= 0) {
          sw = seg === 0 ? (0.56 + 0.18 * Math.sin(PI * clamp(lt, 0, 1)) * (0.45 + 0.55 * lt)) : (0.48 + 0.15 * Math.sin(PI * clamp(lt, 0, 1)));
          bi = Math.floor(lt * 15) + seg * 19;
          tooth = hash(aid + bi * 3, 73) > 0.70 ? (0.06 + 0.10 * hash(aid + bi * 5, 75)) : 0;
          bOut = eR * (sw + tooth + 0.05 * (hash(aid + bi, 71) - 0.5) * (0.4 + 0.6 * open));
          thk = eR * (0.085 + 0.075 * Math.pow(Math.sin(PI * clamp(lt, 0.03, 0.97)), 0.7)) * (seg === 0 ? 1.0 : 0.74);
          inner = bOut - thk;
          if (r >= inner && r <= bOut) {
            rr = (r - inner) / (thk || 1);
            if (rr < 0.10) col = lit > 0.64 ? RC.hot : (lit > 0.36 ? RC.red : RC.crimson);
            else if (rr < 0.27) col = lit > 0.55 ? RC.red : (lit > 0.30 ? RC.crimson : RC.wine);
            else if (rr < 0.64) col = RC.void;
            else if (rr < 0.86) col = low ? RC.void : (lit > 0.55 ? RC.core : RC.deep);
            else col = lit > 0.55 ? RC.plum : RC.violet;
            pb.set(ix, iy, col, 1);
          }
          continue;
        }
        /* detached arc flakes sitting in the two main rifts (normal only) */
        if (!low) {
          var fk, FL, lf, rc, hf, rf;
          for (fk = 0; fk < 2; fk++) {
            FL = flakes[fk];
            if (t >= FL[0] && t <= FL[1]) {
              lf = (t - FL[0]) / (FL[1] - FL[0]);
              rc = eR * (FL[2] + 0.20 * open * (0.4 + 0.6 * lf));
              hf = eR * FL[3] * 0.060 * Math.pow(Math.sin(PI * clamp(lf, 0.04, 0.96)), 0.7) * (0.7 + 0.4 * open);
              if (hf > 1.0 && Math.abs(r - rc) <= hf) {
                rf = (r - (rc - hf)) / (2 * hf);
                col = rf > 0.80 ? (lf > 0.6 ? RC.hot : RC.red) : (rf > 0.55 ? RC.deep : (rf > 0.22 ? RC.void : RC.violet));
                pb.set(ix, iy, col, 1);
              }
              continue;
            }
          }
        }
        /* main rifts: bright core slivers between the two spans */
        var inA = (t > rA1 && t < rB0), inB = (t > rB1 || t < rA0);
        if (inA || inB) {
          lt = inA ? (t - rA1) / (rB0 - rA1) : (t > rB1 ? (t - rB1) / (1 - rB1 + rA0) : (t + 1 - rB1) / (1 - rB1 + rA0));
          var rG = eR * (0.70 + 0.04 * Math.sin(lt * 3 + aid)), hh = eR * (0.040 + 0.030 * open) * Math.pow(Math.sin(PI * clamp(lt, 0.03, 0.97)), 0.6) * (0.55 + 0.55 * hash(aid + Math.floor(lt * 5) + (inA ? 0 : 9), 79));
          if (hh > 1.2 && Math.abs(r - rG) <= hh) {
            var dv = Math.abs(r - rG) / hh;
            if (dv < 0.24) col = low ? RC.hot : (hh > eR * 0.035 ? RC.pale : RC.pink);
            else if (dv < 0.56) col = low ? RC.hot : RC.pink;
            else if (dv < 0.84) col = RC.hot;
            else col = RC.red;
            pb.set(ix, iy, col, 1);
          }
        }
      }
    }
    /* short centre knot, early only */
    if (u < 0.34) {
      var kk = 1 - u / 0.34, kr = R0 * (0.11 * kk + 0.035), dm;
      for (iy = 0; iy < pb.h; iy++) {
        wy = pb.y0 + (iy + 0.5) * P; dy = wy - y;
        if (Math.abs(dy) > kr * 2) continue;
        for (ix = 0; ix < pb.w; ix++) {
          wx = pb.x0 + (ix + 0.5) * P; dx = wx - x;
          if (Math.abs(dx) > kr * 2) continue;
          dm = Math.abs(dx * 0.5 + dy * 0.866) + Math.abs(-dx * 0.866 + dy * 0.5);
          if (dm < kr) pb.set(ix, iy, dm < kr * 0.26 ? (low ? RC.hot : RC.pale) : (dm < kr * 0.56 ? RC.hot : (dm < kr * 0.80 ? RC.red : RC.void)), 1);
        }
      }
    }
    /* embers flying off the crown ends (fixed ids) */
    var nD = low ? 2 : 6, i, tc, k2, rr2, aa2, px2, py2, sz;
    for (i = 0; i < nD; i++) {
      tc = [0.06, 0.24, 0.41, 0.58, 0.76, 0.92][i % 6];
      k2 = clamp(u / 0.98, 0, 1);
      aa2 = rot + tc * TAU + (0.05 + 0.10 * hash(aid + i, 91)) * k2 * s;
      rr2 = eR * (0.78 + 0.10 * hash(aid + i, 92)) + (5 + 15 * k2) * (0.5 + hash(aid + i, 93));
      if (rr2 < R0 * 1.10) {
        px2 = x + Math.cos(aa2) * rr2; py2 = y + Math.sin(aa2) * rr2; sz = (!low && i < 2) ? 2 : 1;
        pb.block(px2, py2, sz, i % 3 === 0 ? RC.pink : (i % 2 ? RC.hot : RC.red), (1 - k2) * 0.9);
      }
    }
    pb.blit(ctx, life);
  }

  /* ================================================================
   * 6. CIRCLE MARK — compact black-eye brand, 12 Hz stepped (2 s).
   * ================================================================ */
  function drawMark(ctx, fx, u, low) {
    var R0 = num(fx.radius, 65); if (!(R0 > 8)) R0 = 65;
    var x = num(fx.x, 320), y = num(fx.y, 576), s = sweepSign(fx), aid = fx.actionId | 0;
    var endFade = 1 - smooth(0.93, 1, u);
    if (endFade <= 0.004) return;
    var step = Math.floor(clamp(u, 0, 0.9999) * 24); /* 2 s x 12 Hz */
    var rot = s * (step % 48) * (TAU / 48) * 0.35 + s * (0.55 + 0.45 * hash(aid, 3));
    var flick = low ? 0.82 : (0.87 + 0.10 * hash(aid + step, 5));
    var life = (low ? 0.84 : 0.95) * flick * endFade;
    var pb = new PB(x - R0 * 1.28 - 8, y - R0 * 1.28 - 8, x + R0 * 1.28 + 8, y + R0 * 1.28 + 8);
    var n = low ? 4 : 5, k, i, a, len, curl, r0, t, rr, aa, pts, hws, lk;

    /* dark claw petals: only those on the world-lit side carry crimson rims */
    for (k = 0; k < n; k++) {
      a = rot + k * TAU / n + 0.34 * (hash(aid + k, 41) - 0.5);
      len = R0 * (0.86 + 0.14 * hash(aid + k, 43));
      curl = ((k % 2) ? 1 : -1) * (0.50 + 0.25 * hash(aid + k, 47));
      r0 = R0 * 0.10;
      pts = []; hws = [];
      for (i = 0; i < 6; i++) {
        t = i / 5; rr = r0 + (len - r0) * t; aa = a + curl * Math.pow(t, 1.5) * 0.85;
        pts.push([x + Math.cos(aa) * rr, y + Math.sin(aa) * rr]);
        hws.push(R0 * 0.095 * Math.pow(Math.sin(PI * clamp(0.10 + t * 0.84, 0.02, 0.98)), 0.62) * (0.55 + 0.45 * t));
      }
      polyWorld(pb, stripPoly(pts, hws, -1, 1, 0, 5), RC.void, 1);
      polyWorld(pb, stripPoly(pts, hws, -0.95, -0.25, 0, 4), RC.deep, 1);
      lk = 0.5 + 0.5 * Math.cos(a - 2.2);
      if (lk > 0.42) {
        polyWorld(pb, stripPoly(pts, hws, 0.18, 0.88, 1, 5), lk > 0.62 ? RC.red : RC.wine, 1);
        polyWorld(pb, stripPoly(pts, hws, 0.28, 0.82, 3, 5), lk > 0.62 ? RC.hot : RC.red, 1);
        polyWorld(pb, stripPoly(pts, hws, -0.10, 0.42, 4, 5), (lk > 0.70 && !low) ? RC.pink : RC.hot, 1);
      } else {
        polyWorld(pb, stripPoly(pts, hws, 0.18, 0.80, 1, 4), RC.violet, 1);
      }
      if (lk > 0.45 && !low) {
        var bp = pts[2], bn = pts[3], dxw = bn[0] - bp[0], dyw = bn[1] - bp[1];
        polyWorld(pb, [[bp[0], bp[1]], [bp[0] + dxw * 0.9 + hws[3] * 0.5, bp[1] + dyw * 0.9 + hws[3] * 0.2], [bp[0] + dxw * 0.9, bp[1] + dyw * 0.9]], RC.void, 1);
      }
    }
    /* centre disc; eccentric slit eye with a vertical dark pupil cut through it (world-lit upper-left) */
    var erx = R0 * 0.36 * (0.94 + 0.06 * flick), ery = R0 * 0.074, eang = -0.46;
    var ex = x - R0 * 0.16, ey = y - R0 * 0.12, ce = Math.cos(eang), se = Math.sin(eang), iy;
    for (iy = 0; iy < pb.h; iy++) {
      var wy2 = pb.y0 + (iy + 0.5) * P, ddy = wy2 - y;
      for (var ix = 0; ix < pb.w; ix++) {
        var wx2 = pb.x0 + (ix + 0.5) * P, ddx = wx2 - x;
        var r2 = ddx * ddx + ddy * ddy;
        if (r2 <= (R0 * 0.42) * (R0 * 0.42)) pb.set(ix, iy, RC.void, 1);
        if (r2 <= (R0 * 0.60) * (R0 * 0.60)) {
          var lx = ddx - (ex - x), ly = ddy - (ey - y);
          var eu = lx * ce + ly * se, ev = -lx * se + ly * ce;
          if ((eu * eu) / (erx * erx) + (ev * ev) / (ery * ery) <= 1) {
            var vv = Math.abs(ev) / ery;
            var c2 = vv < 0.30 ? (low ? RC.hot : RC.pale) : (vv < 0.66 ? RC.hot : RC.red);
            if (Math.abs(eu) < erx * 0.085) c2 = RC.void;
            pb.set(ix, iy, c2, 1);
          }
        }
      }
    }
    /* crimson ticks continue the pupil cut above and below the eye points (normal only) */
    if (!low) {
      var pvx = -se, pvy = ce;
      pb.block(ex + pvx * ery * 1.62, ey + pvy * ery * 1.62, 1, RC.crimson, 0.85 * flick);
      pb.block(ex - pvx * ery * 1.62, ey - pvy * ery * 1.62, 1, RC.crimson, 0.85 * flick);
    }
    /* dim orbiting shards (normal only) */
    if (!low) {
      for (i = 0; i < 3; i++) {
        var sa = rot + i * 2.09 + 0.5, sr = R0 * (0.82 + 0.14 * hash(aid + i, 61));
        pb.cell(x + Math.cos(sa) * sr, y + Math.sin(sa) * sr, i === 0 ? RC.red : RC.crimson, 0.8 * flick);
      }
    }
    pb.blit(ctx, life);
  }

  /* ================================================================
   * 7. COURT — dim ground arena: three unequal broken outer arcs, two inner
   *    cracked grooves, four unequal inward dark roots, dark glyph heart.
   * ================================================================ */
  function drawCourt(ctx, fx, u, low) {
    var R0 = num(fx.radius, 130); if (!(R0 > 12)) R0 = 130;
    var x = num(fx.x, 320), y = num(fx.y, 400), s = sweepSign(fx), aid = fx.actionId | 0;
    var endFade = 1 - smooth(0.975, 1, u);
    if (endFade <= 0.004) return;
    var step = Math.floor(clamp(u, 0, 0.9999) * 96); /* 4 s x 24 Hz */
    var rot = s * (step % 96) * (TAU / 96) * 0.25 + s * (0.40 + 0.50 * hash(aid, 3));
    var life = (1 - 0.45 * smooth(0.90, 0.995, u)) * endFade;
    if (life <= 0.004) return;
    var pb = new PB(x - R0 - 26, y - R0 - 26, x + R0 + 26, y + R0 + 26);
    var segs = [[0.02, 0.34], [0.42, 0.62], [0.72, 0.95]];
    var iy, ix, wx, wy, dx, dy, r, rel, t, seg, lt, col, lit, bi, bOut, thk, inner, rr, wAng;
    var gi, lt2, rG, hh, dv, R0c, thk2, inSeg;

    /* three unequal broken outer arcs: thin, serrated, low-contrast; crimson only on lit inner lip */
    for (iy = 0; iy < pb.h; iy++) {
      wy = pb.y0 + (iy + 0.5) * P; dy = wy - y;
      if (Math.abs(dy) > R0 * 1.03) continue;
      for (ix = 0; ix < pb.w; ix++) {
        wx = pb.x0 + (ix + 0.5) * P; dx = wx - x;
        r = Math.sqrt(dx * dx + dy * dy);
        if (r < R0 * 0.05 || r > R0 * 1.02) continue;
        rel = wrap(Math.atan2(dy, dx) - rot);
        t = rel / TAU; if (t < 0) t += 1;
        wAng = Math.atan2(dy, dx);
        lit = 0.5 + 0.5 * Math.cos(wAng + 2.30);
        seg = -1; lt = 0;
        for (gi = 0; gi < 3; gi++) if (t >= segs[gi][0] && t <= segs[gi][1]) { seg = gi; lt = (t - segs[gi][0]) / (segs[gi][1] - segs[gi][0]); break; }
        if (seg >= 0) {
          bi = Math.floor(lt * 12) + seg * 13;
          bOut = R0 * (0.86 + 0.02 * (hash(aid + bi, 71) - 0.5)) + R0 * 0.015 * (hash(aid + bi * 3, 73) > 0.78 ? 1 : 0);
          thk = R0 * (0.052 + 0.040 * Math.pow(Math.sin(PI * clamp(lt, 0.04, 0.96)), 0.7));
          inner = bOut - thk;
          if (r >= inner && r <= bOut) {
            rr = (r - inner) / (thk || 1);
            if (rr < 0.18) col = lit > 0.72 ? RC.red : (lit > 0.42 ? RC.crimson : RC.wine);
            else if (rr < 0.34) col = lit > 0.50 ? RC.crimson : RC.wine;
            else if (rr < 0.72) col = RC.void;
            else if (rr < 0.90) col = low ? RC.void : RC.core;
            else col = lit > 0.55 ? RC.violet : RC.deep;
            if (!low && lt < 0.045 && lit > 0.6 && rr < 0.30) col = RC.hot;
            pb.set(ix, iy, col, 1);
          }
          continue;
        }
        /* gaps: thin dim slit (crimson/wine), no burst */
        if (t > segs[0][1] && t < segs[1][0]) lt = (t - segs[0][1]) / (segs[1][0] - segs[0][1]);
        else if (t > segs[1][1] && t < segs[2][0]) lt = (t - segs[1][1]) / (segs[2][0] - segs[1][1]);
        else if (t > segs[2][1] || t < segs[0][0]) lt = t > segs[2][1] ? (t - segs[2][1]) / (1 - segs[2][1] + segs[0][0]) : (t + 1 - segs[2][1]) / (1 - segs[2][1] + segs[0][0]);
        else continue;
        rG = R0 * 0.87; hh = R0 * 0.016 * Math.pow(Math.sin(PI * clamp(lt, 0.06, 0.94)), 0.6);
        if (hh > 0.8 && Math.abs(r - rG) <= hh) pb.set(ix, iy, Math.abs(r - rG) < hh * 0.4 ? RC.crimson : RC.wine, 1);
      }
    }

    /* two inner ground grooves (dimmer, different radii & counter rotation), broken thin arcs */
    (function () {
      var G = [[0.56, -1.6, 0.20, 0.30], [0.34, 2.3, 0.25, 0.36]];
      var gi2, g, rr2, rel2, t2, rBase, segL;
      for (gi2 = 0; gi2 < G.length; gi2++) {
        if (low && gi2 > 0) break;
        g = G[gi2]; rBase = R0 * g[0];
        for (var jy = 0; jy < pb.h; jy++) {
          wy = pb.y0 + (jy + 0.5) * P; dy = wy - y;
          if (Math.abs(dy) > rBase + 8) continue;
          for (var jx = 0; jx < pb.w; jx++) {
            wx = pb.x0 + (jx + 0.5) * P; dx = wx - x;
            if (Math.abs(dx) > rBase + 8) continue;
            rr2 = Math.sqrt(dx * dx + dy * dy);
            if (Math.abs(rr2 - rBase) > R0 * 0.019) continue;
            rel2 = wrap(Math.atan2(dy, dx) - (rot * (gi2 ? -0.6 : 0.8) + g[1]));
            t2 = rel2 / TAU; if (t2 < 0) t2 += 1;
            if (t2 > g[2] && t2 < g[2] + g[3]) {
              segL = Math.floor((t2 - g[2]) / g[3] * 7);
              if (hash(aid + gi2 * 9 + segL, 67) < 0.28) continue;
              pb.set(jx, jy, rr2 > rBase ? RC.deep : RC.violet, 0.92);
            }
          }
        }
      }
    })();

    /* inward dark roots: 4 unequal lengths (low 2), dark ribbons, crimson only at inner tips; reach breathes per 24 Hz step */
    var rootBase = [0.10, 0.40, 0.70, 0.90], rootLen = [0.46, 0.30, 0.52, 0.24], k, i, baseA, pts, hws, rStart, rEnd, tt2, rr3, aa3;
    var nR = low ? 2 : 4, step2 = Math.floor(step / 2), breathe;
    for (k = 0; k < nR; k++) {
      baseA = rot + TAU * rootBase[k] + 0.22 * (hash(aid + k, 71) - 0.5);
      breathe = 0.90 + 0.10 * Math.sin(step2 * 0.25 + k * 1.7 + aid);
      rStart = R0 * 0.84; rEnd = R0 * (0.84 - rootLen[k] * breathe);
      pts = []; hws = [];
      for (i = 0; i < 6; i++) {
        tt2 = i / 5; rr3 = rStart + (rEnd - rStart) * tt2;
        aa3 = baseA + (tt2 * tt2 * 0.42 + tt2 * 0.08) * ((k % 2) ? 1 : -1);
        pts.push([x + Math.cos(aa3) * rr3, y + Math.sin(aa3) * rr3]);
        hws.push(R0 * (0.064 - 0.006 * (k % 2)) * Math.pow(Math.sin(PI * clamp(0.06 + tt2 * 0.88, 0.03, 0.97)), 0.65) * (0.55 + 0.45 * tt2) * (0.25 + 0.75 * (1 - Math.pow(tt2, 3))));
      }
      polyWorld(pb, stripPoly(pts, hws, -1, 1, 0, 5), RC.void, 1);
      polyWorld(pb, stripPoly(pts, hws, -0.95, -0.30, 0, 4), RC.deep, 1);
      polyWorld(pb, stripPoly(pts, hws, -0.80, -0.35, 1, 4), RC.violet, 1);
      polyWorld(pb, stripPoly(pts, hws, 0.30, 0.90, 2, 5), RC.wine, 1);
      polyWorld(pb, stripPoly(pts, hws, 0.30, 0.85, 4, 5), RC.crimson, 1);
      polyWorld(pb, stripPoly(pts, hws, -0.2, 0.4, 5, 5), RC.red, 1);
    }

    /* central glyph: four-point dark brand with a thin crimson slit (no bright eye) */
    var hr = R0 * 0.13, hu = Math.cos(rot), hv = Math.sin(rot);
    for (iy = 0; iy < pb.h; iy++) {
      wy = pb.y0 + (iy + 0.5) * P; dy = wy - y;
      if (Math.abs(dy) > hr * 2.0) continue;
      for (ix = 0; ix < pb.w; ix++) {
        wx = pb.x0 + (ix + 0.5) * P; dx = wx - x;
        if (Math.abs(dx) > hr * 2.0) continue;
        var pu = dx * hu + dy * hv, pv = -dx * hv + dy * hu;
        if (Math.abs(pu) * 0.36 + Math.abs(pv) < hr * 0.58 || Math.abs(pv) * 0.36 + Math.abs(pu) < hr * 0.82) pb.set(ix, iy, RC.void, 1);
        if (Math.abs(pu) < hr * 0.085 && Math.abs(pv) < hr * 0.95) pb.set(ix, iy, Math.abs(pv) < hr * 0.30 ? RC.crimson : RC.wine, 1);
        if (Math.abs(pv) < hr * 0.085 && Math.abs(pu) < hr * 0.55) pb.set(ix, iy, RC.wine, 1);
      }
    }
    /* dim dust */
    var nd2 = low ? 2 : 5, di, da, dr;
    for (di = 0; di < nd2; di++) {
      da = rot * 0.5 + di * 1.27 + 0.3 * hash(aid + di, 31);
      dr = R0 * (0.28 + 0.52 * hash(aid + di, 37)) + 3 * (smooth(0, 1, u) - 0.5);
      pb.cell(x + Math.cos(da) * dr, y + Math.sin(da) * dr, di % 2 ? RC.deep : RC.violet, 0.8);
    }
    pb.blit(ctx, life);
  }

  /* ================================================================
   * 8. Registrations (identical fields / priority / predictes)
   * ================================================================ */
  AFX.register({
    id: 'alter.black.fan', ownerDef: 'alter', kinds: ['black'], shapes: ['fan'],
    match: {}, tier: 'basic', priority: 150,
    replaceStock: true, suppressGlow: true, suppressSwing: true,
    draw: function (ctx, fx, u, low) { drawFan(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'alter.black.npWindup', ownerDef: 'alter', kinds: ['black'], shapes: ['line'],
    match: { widthMax: 8, durMin: 0.34, durMax: 0.46, hitEqEnd: true }, tier: 'np', priority: 154,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    when: function (fx) { var w = num(fx.width, 0); return w >= 5 && w <= 7.5; },
    draw: function (ctx, fx, u, low) { drawMorganWindup(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'alter.black.beamNp', ownerDef: 'alter', kinds: ['black'], shapes: ['line'],
    match: { widthMin: 180 }, tier: 'np', priority: 150,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawExcaliburMorganNp(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'alter.black.lineWide', ownerDef: 'alter', kinds: ['black'], shapes: ['line'],
    match: { widthMin: 60, widthMax: 179.9 }, tier: 'skill', priority: 130,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawLineRoute(ctx, fx, u, low, 'wide'); return true; }
  });
  AFX.register({
    id: 'alter.black.lineThin', ownerDef: 'alter', kinds: ['black'], shapes: ['line'],
    match: { widthMax: 59.9 }, tier: 'skill', priority: 120,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawLineRoute(ctx, fx, u, low, 'thin'); return true; }
  });
  AFX.register({
    id: 'alter.black.ring', ownerDef: 'alter', kinds: ['black'], shapes: ['ring'],
    match: {}, tier: 'skill', priority: 110,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawBurst(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'alter.black.circleMark', ownerDef: 'alter', kinds: ['black'], shapes: ['circle'],
    match: {}, tier: 'status', priority: 110,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawMark(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'alter.court.area', ownerDef: 'alter', kinds: ['court'], shapes: ['ring'],
    match: {}, tier: 'field', priority: 140,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawCourt(ctx, fx, u, low); return true; }
  });

  root.AllFXHeroesAlter = {
    palette: COL, npPalette: NP_BLACK, routes: 8,
    np: { spec: NP_SPEC, stages: ['seal', 'flash', 'beam', 'ash', 'fracture'], low: 'keeps dark mass, tear gaps, lit lip, spearhead, plate' },
    params: {
      line: {
        np: { w: 202, head0: 0.44, headEnd: 0.22, tailMax: 0.56, fadeStart: 0.64, fadeK: 0.90, holeBase: 0.008, holeGrow: 0.070, glyphs: 5, hatch: 18, ash: 14, embers: 4, streaks: 5, peel: 4, starK: 0.095, spikes: 8, teeth: 16 },
        wide: { w: 92, tail: 0.52, head0: 0.54, headEnd: 0.20, tailMax: 0.58, fadeStart: 0.66, fadeK: 0.90, holeBase: 0.007, holeGrow: 0.064, glyphs: 3, hatch: 9, ash: 8, embers: 2, streaks: 3, peel: 3, starK: 0.11, spikes: 5, teeth: 8 },
        thin: { w: 34, tail: 0.46, head0: 0.57, headEnd: 0.18, tailMax: 0.56, fadeStart: 0.70, fadeK: 0.88, holeBase: 0.006, holeGrow: 0.052, glyphs: 1, hatch: 4, ash: 4, embers: 1, streaks: 2, peel: 2, starK: 0.12, spikes: 3, teeth: 0 }
      },
      fan: { wMax: 0.19, claws: 3, tearW: 0.045, body0: 0.13, gap: [0.010, 0.055], inset: 0.10 }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

 })(scope);
 if(Object.keys(picked).length!==chosen.size)throw Error('Missing approved effect: alter');
 const api=live.AllFX,reg=api.register;
 api.register=function(r){
   if(picked[r.id]){
     const base=r.draw,approved=picked[r.id];
     r.draw=r.id==='jeanne.ward.ring'?function(c,f,...args){return (f.radius>=130?approved:base)(c,f,...args)}:approved;
   }
   return reg(r)
 };
 try{
 /* V32 AllFX hero module — alter (黑呆 / 阿尔托莉雅〔Alter〕) — V4 FGO NP pass, pure render.
 * Motif: torn black aurora blades — ink/black streams, crimson inner ribbons, magenta rim,
 * short white-hot inner edge, amber teeth, falling ash. Pure visual: reads fx only, no writes,
 * no Math.random / Date / performance.now, no DOM/network, ctx save/restore paired.
 * Route set: alter.black.fan, alter.black.npWindup, alter.black.beamNp, alter.black.lineWide,
 * alter.black.lineThin, alter.black.ring, alter.black.circleMark, alter.court.area.
 * NP: EXCALIBUR MORGAN — black-red eclipse seal + Morgan blade windup, white-crimson release
 * flash, black sheath / crimson ribbon / white-hot core beam, ash + embers, broken tail.
 * Nameplate: EXCALIBUR MORGAN / 誓约胜利之剑·黑. Non-NP geometry and timing stay untouched.
 */
(function (root) {
  'use strict';
  var AFX = root.AllFX;
  if (!AFX) throw new Error('AllFX core must load before alter.js');
  var PI = Math.PI, TAU = PI * 2, G = 2;

  var COL = {
    deep: '#32133a', body: '#a41b4b', tone: '#f65970', rim: '#f64c6d', core: '#fefcf2',
    accent: '#f89f71', accent2: '#f9d790', ink: '#200c24', black: '#140a1c',
    violet: '#754382', ash: '#834960', ashDark: '#47233d', ember: '#f9b587'
  };

  /* ---------- deterministic helpers (self-contained) ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 2.4); }
  function snap(v) { return Math.round(v / G) * G; }
  function num(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }
  function hash(a, b) {
    var x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }
  function frac(v) { return v - Math.floor(v); }
  function sweepSign(fx) {
    var s = fx.sweep;
    if (s === true) return 1;
    if (s === false) return -1;
    if (typeof s === 'string') {
      s = s.toLowerCase();
      if (s === 'cw' || s === '1' || s === '+1') return 1;
      if (s === 'ccw' || s === '-1') return -1;
    }
    s = +s; if (s > 0) return 1; if (s < 0) return -1;
    var f = fx.facing;
    if (f === true) return 1;
    if (f === false) return -1;
    f = +f; if (f > 0) return 1; if (f < 0) return -1;
    return ((fx.actionId | 0) & 1) ? 1 : -1;
  }
  function angleOf(fx) {
    var a = num(fx.angle, NaN);
    if (!isFinite(a) && isFinite(fx.x2) && isFinite(fx.y2)) a = Math.atan2(fx.y2 - fx.y, fx.x2 - fx.x);
    return isFinite(a) ? a : 0;
  }
  function centerSnap(ctx, fx) {
    ctx.save();
    ctx.translate(snap(num(fx.x, 0)), snap(num(fx.y, 0)));
    ctx.globalCompositeOperation = 'source-over';
  }
  function fillPoly(ctx, pts, color, alpha) {
    if (alpha <= 0.004 || !pts || pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fillStyle = color; ctx.globalAlpha = clamp(alpha, 0, 1); ctx.fill();
  }
  function linePx(ctx, x0, y0, x1, y1, color, alpha, th) {
    if (alpha <= 0.004) return;
    var dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 0.4) return;
    var n = Math.max(1, Math.ceil(len / G)), i, x, y;
    th = th || 2;
    ctx.fillStyle = color; ctx.globalAlpha = clamp(alpha, 0, 1);
    for (i = 0; i <= n; i++) {
      x = snap(x0 + dx * i / n); y = snap(y0 + dy * i / n);
      ctx.fillRect(x - th / 2, y - th / 2, th, th);
    }
  }
  function px(ctx, x, y, size, color, alpha) {
    if (alpha <= 0.004) return;
    ctx.fillStyle = color; ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillRect(snap(x) - size / 2, snap(y) - size / 2, size, size);
  }
  function star4(ctx, x, y, r, a, alpha, tint) {
    if (alpha <= 0.004 || r < 1.5) return;
    var ca = Math.cos(a), sa = Math.sin(a);
    linePx(ctx, x - ca * r, y - sa * r, x + ca * r, y + sa * r, COL.core, alpha, 2);
    linePx(ctx, x + sa * r * 0.78, y - ca * r * 0.78, x - sa * r * 0.78, y + ca * r * 0.78, COL.core, alpha, 2);
    var d = r * 0.58, dg = 0.7071, k, ux, uy, qx, qy;
    for (k = 0; k < 4; k++) {
      ux = (k < 2 ? 1 : -1) * dg; uy = (k % 2 ? 1 : -1) * dg;
      qx = x + (ca * ux - sa * uy) * d; qy = y + (sa * ux + ca * uy) * d;
      px(ctx, qx, qy, 2, tint || COL.accent2, alpha * 0.9);
    }
    px(ctx, x, y, 4, COL.core, alpha);
  }
  function lineFrame(fx) {
    var ox = num(fx.x, 0), oy = num(fx.y, 0);
    var x2 = num(fx.x2, ox + Math.cos(num(fx.angle, 0)) * 100);
    var y2 = num(fx.y2, oy + Math.sin(num(fx.angle, 0)) * 100);
    var dx = x2 - ox, dy = y2 - oy, L = Math.sqrt(dx * dx + dy * dy);
    if (!(L > 1)) { dx = 1; dy = 0; L = 1; }
    return { L: L, ux: dx / L, uy: dy / L, nx: -dy / L, ny: dx / L, ang: Math.atan2(dy, dx) };
  }
  function arcSplit(f0, f1, breaks, halfHole) {
    var out = [], cur = f0, i, c;
    for (i = 0; i < breaks.length; i++) {
      c = f0 + (f1 - f0) * breaks[i];
      if (c - halfHole > cur + 0.0016) out.push([cur, Math.min(f1, c - halfHole)]);
      cur = Math.max(cur, c + halfHole);
    }
    if (f1 > cur + 0.0016) out.push([cur, f1]);
    return out;
  }
  function polarRibbon(ctx, env, f0, f1, lo, hi, color, alpha) {
    if (alpha <= 0.004 || f1 <= f0 + 0.0004) return;
    var n = Math.max(2, Math.min(110, Math.ceil(env.arc * (f1 - f0) * env.R / 4)));
    var i, f, t, a, r, x, y;
    ctx.beginPath();
    for (i = 0; i <= n; i++) {
      f = f0 + (f1 - f0) * i / n;
      t = lo(f); a = env.aBase + env.s * env.arc * f;
      r = env.outer(f) - env.thick(f) * t;
      x = snap(Math.cos(a) * r); y = snap(Math.sin(a) * r);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (i = n; i >= 0; i--) {
      f = f0 + (f1 - f0) * i / n;
      t = hi(f); a = env.aBase + env.s * env.arc * f;
      r = env.outer(f) - env.thick(f) * t;
      ctx.lineTo(snap(Math.cos(a) * r), snap(Math.sin(a) * r));
    }
    ctx.closePath();
    ctx.fillStyle = color; ctx.globalAlpha = clamp(alpha, 0, 1); ctx.fill();
  }

  /* ================================================================
   * 0. EXCALIBUR MORGAN NP KIT — black-red release, five-beat arc, pure render.
   *    windup eclipse seal + black sword -> white-crimson release flash ->
   *    torn black sheath with crimson core -> ash/embers -> broken tail.
   * ================================================================ */
  var NP_BLACK = {
    ink: '#0e050c', deep: '#220817', body: '#4f0b22', gold: '#c4183b', bright: '#ff3552',
    edge: '#ff847c', halo: '#ffd0bd', white: '#fff2e8', core: '#ffffff', accent: '#ffb09a',
    violet: '#4d205d'
  };
  var NP_SPEC = {
    en: 'EXCALIBUR MORGAN', sub: '誓约胜利之剑·黑  ·  ARTORIA ALTER',
    gold: '#ff5268', pale: '#ffe4d9', name: 'alter', np: 'Excalibur Morgan'
  };

  function fillDiamond(ctx, x, y, rx, ry, color, alpha) {
    if (alpha <= 0.004 || rx <= 0.2) return;
    ctx.beginPath();
    ctx.moveTo(snap(x), snap(y - ry)); ctx.lineTo(snap(x + rx), snap(y));
    ctx.lineTo(snap(x), snap(y + ry)); ctx.lineTo(snap(x - rx), snap(y));
    ctx.closePath(); ctx.fillStyle = color; ctx.globalAlpha = clamp(alpha, 0, 1); ctx.fill();
  }

  function runePx(ctx, fr, d, off, size, kind, color, alpha) {
    if (alpha <= 0.004) return;
    var cx = fr.ux * d + fr.nx * off, cy = fr.uy * d + fr.ny * off;
    var ax = fr.ux, ay = fr.uy, bx = fr.nx, by = fr.ny, p1, p2, p3, p4, i;
    function Q(pu, pv) { return [cx + ax * pu + bx * pv, cy + ay * pu + by * pv]; }
    if (kind === 0) {
      p1 = Q(size, 0); p2 = Q(0, size * 0.55); p3 = Q(-size, 0); p4 = Q(0, -size * 0.55);
      linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
      linePx(ctx, p2[0], p2[1], p3[0], p3[1], color, alpha, 2);
      linePx(ctx, p3[0], p3[1], p4[0], p4[1], color, alpha, 2);
      linePx(ctx, p4[0], p4[1], p1[0], p1[1], color, alpha, 2);
    } else if (kind === 1) {
      for (i = 0; i < 2; i++) {
        p1 = Q(-size * 0.6 + i * size * 0.7, -size * 0.55); p2 = Q(-size * 0.1 + i * size * 0.7, 0);
        p3 = Q(-size * 0.6 + i * size * 0.7, size * 0.55);
        linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
        linePx(ctx, p2[0], p2[1], p3[0], p3[1], color, alpha, 2);
      }
    } else {
      p1 = Q(0, -size); p2 = Q(0, size); linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
      p1 = Q(-size * 0.5, -size * 0.35); p2 = Q(size * 0.5, -size * 0.35); linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
      p1 = Q(-size * 0.42, size * 0.4); p2 = Q(size * 0.42, size * 0.42); linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
    }
    /* diagonal rift stroke gives the Morgan glyph its own alphabet */
    p1 = Q(-size * 0.7, size * 0.85); p2 = Q(size * 0.7, -size * 0.85);
    linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha * 0.58, 2);
  }

  function plateText(ctx, text, cx, y, spacing) {
    var chars = String(text).split(''), i, ws = [], total = 0, w;
    for (i = 0; i < chars.length; i++) {
      w = (ctx.measureText ? ctx.measureText(chars[i]).width : 10);
      ws.push(w); total += w + (i ? spacing : 0);
    }
    var x = cx - total / 2;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (i = 0; i < chars.length; i++) { ctx.fillText(chars[i], x, y); x += ws[i] + spacing; }
  }
  /* Same plate geometry/type stack as the other V4 heroes. */
  function drawNpPlate(ctx, spec, alpha, low) {
    if (!ctx || alpha <= 0.004 || typeof ctx.fillText !== 'function') return;
    var cw = (ctx.canvas && +ctx.canvas.width) || 1024, ch = (ctx.canvas && +ctx.canvas.height) || 576;
    var w = Math.min(456, cw - 72), h = 64, x = Math.round((cw - w) / 2), y = Math.round(ch * 0.085);
    var cx = x + w / 2, cy = y + h / 2;
    ctx.save();
    if (ctx.setTransform) ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.setLineDash([]); ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = 'rgba(10, 9, 10, 0.84)';
    ctx.beginPath();
    ctx.moveTo(x + 16, y); ctx.lineTo(x + w - 16, y); ctx.lineTo(x + w, y + 16);
    ctx.lineTo(x + w, y + h - 16); ctx.lineTo(x + w - 16, y + h); ctx.lineTo(x + 16, y + h);
    ctx.lineTo(x, y + h - 16); ctx.lineTo(x, y + 16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = spec.gold; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(x + 18, y + 2); ctx.lineTo(x + w - 18, y + 2);
    ctx.moveTo(x + 18, y + h - 2); ctx.lineTo(x + w - 18, y + h - 2);
    ctx.moveTo(x + 4, y + 18); ctx.lineTo(x + 4, y + h - 18);
    ctx.moveTo(x + w - 4, y + 18); ctx.lineTo(x + w - 4, y + h - 18);
    ctx.stroke();
    ctx.globalAlpha = 0.72 * alpha; ctx.strokeStyle = spec.pale; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 26, y + 8); ctx.lineTo(x + w - 26, y + 8);
    ctx.moveTo(x + 26, y + h - 8); ctx.lineTo(x + w - 26, y + h - 8);
    ctx.stroke();
    ctx.globalAlpha = alpha;
    fillDiamond(ctx, x + 32, cy, 11, 11, spec.gold, 0.95);
    fillDiamond(ctx, x + 32, cy, 5.5, 12, spec.pale, 0.95);
    fillDiamond(ctx, x + 32, cy, 2.5, 5, '#ffffff', 1);
    fillDiamond(ctx, x + w - 32, cy, 7, 7, spec.gold, 0.82);
    fillDiamond(ctx, x + w - 32, cy, 2.5, 2.5, '#ffffff', 0.95);
    ctx.fillStyle = spec.pale; ctx.globalAlpha = alpha;
    ctx.font = '700 ' + (String(spec.en).length > 13 ? 20 : 24) + 'px Georgia, "Times New Roman", serif';
    plateText(ctx, spec.en, cx, y + 25, 3.0);
    ctx.fillStyle = spec.gold;
    ctx.font = '600 12px "Microsoft YaHei", "Yu Gothic", "Noto Sans SC", sans-serif';
    plateText(ctx, spec.sub, cx, y + 46, 1.1);
    fillDiamond(ctx, cx, y + 2, 4, 4, spec.gold, 0.96);
    fillDiamond(ctx, cx, y + h - 2, 3, 3, spec.gold, 0.90);
    ctx.restore();
  }

  /* Black-red sword: ink blade, crimson edges, white-hot ridge only on the upper third. */
  function drawBlackSword(ctx, x, yTip, len, alpha, low, pal) {
    if (alpha <= 0.004 || !(len > 12)) return;
    var bw = clamp(len * 0.064, 4, 15), guardY = yTip - len * 0.70, bladeLen = len * 0.70;
    var gw = clamp(len * 0.195, 13, 42), gh = Math.max(4, len * 0.036), gripW = clamp(len * 0.042, 3, 9);
    var topY = guardY - len * 0.24, midY = yTip - bladeLen * 0.24;
    /* crimson corruption rays behind the blade */
    var echo = low ? 1 : 2, e, ew;
    for (e = 0; e < echo; e++) {
      ew = bw + 7 + e * 6;
      fillPoly(ctx, [[x - ew, guardY - e * 3], [x - ew * 0.92, midY], [x, yTip + 8 + e * 4],
        [x + ew * 0.92, midY], [x + ew, guardY - e * 3], [x + bw * 0.5, guardY - 4], [x - bw * 0.5, guardY - 4]],
        e === 0 ? pal.bright : pal.gold, (e ? 0.16 : 0.26) * alpha);
    }
    /* black underlay */
    fillPoly(ctx, [[x - bw - 2, guardY - 3], [x - bw - 2, midY], [x, yTip + 4],
      [x + bw + 2, midY], [x + bw + 2, guardY - 3], [x + bw + 2, guardY + 2], [x - bw - 2, guardY + 2]], pal.ink, 0.97 * alpha);
    /* blade */
    fillPoly(ctx, [[x - bw, guardY], [x - bw, midY], [x, yTip], [x + bw, midY], [x + bw, guardY]], pal.deep, 0.98 * alpha);
    fillPoly(ctx, [[x - bw * 0.66, guardY + 1], [x - bw * 0.60, midY + 3], [x, yTip - 4],
      [x + bw * 0.60, midY + 3], [x + bw * 0.66, guardY + 1]], pal.ink, 0.96 * alpha);
    /* crimson edges and white-hot ridge */
    linePx(ctx, x - bw + 1, guardY + 2, x - bw * 0.22, yTip - 10, pal.bright, 0.92 * alpha, 2);
    linePx(ctx, x + bw - 1, guardY + 2, x + bw * 0.22, yTip - 10, pal.bright, 0.92 * alpha, 2);
    linePx(ctx, x, guardY + 2, x, midY + 2, pal.white, 0.92 * alpha, 2);
    linePx(ctx, x, midY + 2, x, yTip - 7, pal.bright, 0.82 * alpha, 2);
    /* jagged red crack across the fuller */
    for (e = 0; e < (low ? 1 : 3); e++) {
      var cy0 = guardY + bladeLen * (0.18 + 0.15 * e);
      linePx(ctx, x - bw * 0.50, cy0, x + bw * 0.12, cy0 + 5, e % 2 ? pal.edge : pal.bright, 0.62 * alpha, 2);
      linePx(ctx, x + bw * 0.12, cy0 + 5, x + bw * 0.52, cy0 - 2, e % 2 ? pal.halo : pal.edge, 0.62 * alpha, 2);
    }
    /* guard */
    fillPoly(ctx, [[x - gw - 3, guardY], [x - gw * 0.66 - 2, guardY - gh - 3], [x + gw * 0.66 + 2, guardY - gh - 3],
      [x + gw + 3, guardY], [x + gw * 0.60 + 2, guardY + gh + 3], [x - gw * 0.60 - 2, guardY + gh + 3]], pal.ink, 0.96 * alpha);
    fillPoly(ctx, [[x - gw, guardY], [x - gw * 0.64, guardY - gh], [x, guardY - gh * 0.72],
      [x + gw * 0.64, guardY - gh], [x + gw, guardY], [x + gw * 0.60, guardY + gh * 0.82],
      [x, guardY + gh * 0.54], [x - gw * 0.60, guardY + gh * 0.82]], pal.gold, 0.97 * alpha);
    fillPoly(ctx, [[x - gw * 0.70, guardY], [x, guardY - gh * 0.34], [x + gw * 0.70, guardY],
      [x, guardY + gh * 0.36]], pal.ink, 0.96 * alpha);
    linePx(ctx, x - gw * 0.82, guardY, x - gw * 0.22, guardY, pal.bright, 0.84 * alpha, 2);
    linePx(ctx, x + gw * 0.82, guardY, x + gw * 0.22, guardY, pal.bright, 0.84 * alpha, 2);
    fillDiamond(ctx, x, guardY, Math.max(3.5, gw * 0.17), Math.max(4.5, gh * 1.2), pal.white, 0.98 * alpha);
    /* grip + pommel */
    fillPoly(ctx, [[x - gripW - 1, topY - 2], [x + gripW + 1, topY - 2], [x + gripW + 1, guardY - gh], [x - gripW - 1, guardY - gh]], pal.ink, 0.94 * alpha);
    fillPoly(ctx, [[x - gripW, topY], [x + gripW, topY], [x + gripW, guardY - gh], [x - gripW, guardY - gh]], pal.deep, 0.96 * alpha);
    for (e = 0; e < 3; e++) {
      var gy = topY + (guardY - gh - topY) * (e + 0.5) / 3;
      linePx(ctx, x - gripW, gy, x + gripW, gy - 2, pal.bright, 0.78 * alpha, 2);
    }
    fillDiamond(ctx, x, topY - 1, gripW + 3, Math.max(5, len * 0.034), pal.gold, 0.96 * alpha);
    fillDiamond(ctx, x, topY - 1, Math.max(2, gripW), Math.max(2.5, len * 0.018), pal.white, 0.95 * alpha);
    /* red lightning forks off the guard (normal only) */
    if (!low) {
      for (e = 0; e < 2; e++) {
        var sd = e ? 1 : -1, ax0 = x + sd * (gw + 2), ay0 = guardY - 4;
        var ax1 = ax0 + sd * 8, ay1 = ay0 + 7, ax2 = ax1 + sd * 3, ay2 = ay1 + 9;
        linePx(ctx, ax0, ay0, ax1, ay1, pal.ink, 0.80 * alpha, 4);
        linePx(ctx, ax0, ay0, ax1, ay1, pal.bright, 0.88 * alpha, 2);
        linePx(ctx, ax1, ay1, ax2, ay2, e ? pal.halo : pal.white, 0.82 * alpha, 2);
      }
    }
  }

  /* Flattened eclipse seal: black outer bands, crimson inner arcs, thorns and a black sun core. */
  function drawEclipseSeal(ctx, R, rot, alpha, low, pal, seed, spokeN) {
    if (alpha <= 0.004 || !(R > 8)) return;
    ctx.save();
    ctx.scale(1, 19 / 44);
    function band(rad, th, col, a, brk, gap) {
      var env = { aBase: rot, s: 1, arc: TAU, R: rad, outer: function () { return rad; }, thick: function () { return th; } };
      var segs = arcSplit(0, 1, brk, gap), i;
      for (i = 0; i < segs.length; i++) {
        polarRibbon(ctx, env, segs[i][0], segs[i][1], function () { return 0.10; }, function () { return 0.90; }, col, a);
      }
    }
    band(R, 9, pal.ink, 0.82 * alpha, [0.25, 0.5, 0.75], 0.016);
    band(R, 4.6, pal.gold, 0.94 * alpha, [0.25, 0.5, 0.75], 9 / 520);
    if (!low) band(R, 2.0, pal.bright, 0.82 * alpha, [0.34, 0.68], 0.028);
    band(R * 0.70, 3.0, pal.violet, 0.74 * alpha, [0.2, 0.45, 0.7, 0.9], 0.020);
    /* four curved eclipse petals spiralling into the centre */
    var nP = low ? 2 : 4, pi;
    for (pi = 0; pi < nP; pi++) {
      var pa = rot + pi * TAU / nP + 0.25;
      var envP = { aBase: pa, s: 1, arc: 0.72, R: R, outer: function (f) { return R * (0.40 + 0.36 * f); },
        thick: function (f) { return R * 0.105 * Math.pow(Math.sin(PI * clamp(f, 0.04, 0.96)), 0.58); } };
      polarRibbon(ctx, envP, 0.04, 0.95, function () { return 0.10; }, function () { return 0.92; }, pal.ink, 0.86 * alpha);
      polarRibbon(ctx, envP, 0.06, 0.90, function () { return 0.16; }, function () { return 0.38; }, pal.body, 0.70 * alpha);
      polarRibbon(ctx, envP, 0.08, 0.86, function () { return 0.0; }, function () { return 0.10; }, pal.gold, 0.76 * alpha);
    }
    var n = low ? Math.min(4, spokeN || 4) : (spokeN || 8), i;
    for (i = 0; i < n; i++) {
      var an = rot + 0.20 + i * TAU / n, r0 = R * 0.78, r1 = R * 0.92;
      linePx(ctx, Math.cos(an) * r0, Math.sin(an) * r0, Math.cos(an) * r1, Math.sin(an) * r1,
        i % 3 === 0 ? pal.bright : pal.gold, 0.72 * alpha, 2);
      fillDiamond(ctx, Math.cos(an + PI / n) * R * 0.52, Math.sin(an + PI / n) * R * 0.52, 4.5, 5.5,
        i % 2 ? pal.white : pal.edge, 0.78 * alpha);
    }
    ctx.restore();
    /* jagged black sun at the root */
    var pts = [], k, nn = low ? 8 : 12;
    for (k = 0; k < nn; k++) {
      var a2 = rot + k * TAU / nn, rr = R * (k % 2 === 0 ? 0.30 : 0.16);
      pts.push([Math.cos(a2) * rr, Math.sin(a2) * rr * 0.43]);
    }
    fillPoly(ctx, pts, pal.ink, 0.86 * alpha);
    fillDiamond(ctx, 0, 0, R * 0.12, R * 0.06, pal.bright, 0.80 * alpha);
  }

  /* 1) NP windup for alter: eclipse seal, Morgan blade, inward crimson motes. */
  function drawMorganWindup(ctx, fx, u, low) {
    var fr = lineFrame(fx), aid = fx.actionId | 0;
    var appear = smooth(0.0, 0.16, u), charge = smooth(0.14, 0.86, u), endFade = 1 - smooth(0.955, 1, u);
    var life = clamp(0.35 + 0.65 * appear, 0, 1) * endFade;
    if (life <= 0.004) return;
    var R = 48 + 17 * easeOut(clamp(u / 0.72, 0, 1));
    centerSnap(ctx, fx);
    drawEclipseSeal(ctx, R, 0.22 + u * 1.7, 0.98 * life, low, NP_BLACK, aid, 8);
    /* collapsing dark wind rings */
    var rings = low ? 1 : 3, ri, q, rad, j;
    for (ri = 0; ri < rings; ri++) {
      q = clamp(u * 1.15 - ri * 0.13, 0, 1);
      if (q <= 0.02) continue;
      rad = R * (2.05 - 1.15 * easeOut(q));
      ctx.save(); ctx.scale(1, 0.43);
      for (j = 0; j < 2; j++) {
        var a0 = 0.4 + ri * 1.3 + j * 2.4 + u * 1.2, a1 = a0 + 0.95 - 0.34 * q;
        var envG = { aBase: a0, s: 1, arc: 1.4, R: rad, outer: function () { return rad; }, thick: function () { return 5; } };
        polarRibbon(ctx, envG, 0.02, 0.98, function () { return 0.1; }, function () { return 0.9; },
          j ? NP_BLACK.bright : NP_BLACK.ink, (j ? 0.58 : 0.74) * life * (1 - 0.42 * q));
      }
      ctx.restore();
    }
    /* black-red aura rays fanned upward */
    var rays = low ? 4 : 9, ra, rl;
    for (j = 0; j < rays; j++) {
      ra = -PI * 0.5 + (j - (rays - 1) / 2) * 0.19 + 0.035 * Math.sin(j * 2.1 + aid);
      rl = (34 + 46 * charge) * (0.55 + 0.45 * hash(aid + j, 91));
      linePx(ctx, Math.cos(ra) * 10, -44 + Math.sin(ra) * 10, Math.cos(ra) * (18 + rl), -44 + Math.sin(ra) * (18 + rl),
        j % 3 === 0 ? NP_BLACK.white : (j % 2 ? NP_BLACK.bright : NP_BLACK.gold), (0.34 + 0.30 * charge) * life, 2);
    }
    /* crimson-black charge column behind the hero */
    var chW = (low ? 8 : 12) + 9 * charge, chH = 32 + 104 * charge;
    fillPoly(ctx, [[-chW - 6, 0], [-chW - 3, -chH + 8], [0, -chH - 8], [chW + 3, -chH + 8], [chW + 6, 0],
      [chW * 0.45, 6], [-chW * 0.45, 6]], NP_BLACK.ink, 0.72 * life);
    fillPoly(ctx, [[-chW, 0], [-chW * 0.78, -chH + 8], [0, -chH], [chW * 0.78, -chH + 8], [chW, 0]],
      NP_BLACK.body, 0.88 * life);
    fillPoly(ctx, [[-chW * 0.50, 0], [-chW * 0.34, -chH + 14], [0, -chH + 4], [chW * 0.34, -chH + 14], [chW * 0.50, 0]],
      NP_BLACK.bright, 0.72 * life);
    fillPoly(ctx, [[-chW * 0.20, 0], [-chW * 0.10, -chH + 20], [0, -chH + 8], [chW * 0.10, -chH + 20], [chW * 0.20, 0]],
      NP_BLACK.white, (0.70 + 0.22 * charge) * life);
    /* Morgan blade grows beside the caster, tip planted */
    drawBlackSword(ctx, 36, 2, 66 + 94 * charge, (0.88 + 0.12 * charge) * life, low, NP_BLACK);
    /* inward-streaking crimson/black motes */
    var nm = low ? 4 : 16, m, h1, h2, ph, aa, dd, mx, my, tail;
    for (m = 0; m < nm; m++) {
      h1 = hash(aid + m, 131); h2 = hash(aid + m, 139);
      ph = frac(u * (1.25 + 0.55 * h2) + h1);
      dd = 124 * (1 - 0.82 * ph) * (0.72 + 0.36 * h2);
      aa = h1 * TAU + 0.35 * Math.sin(u * 7 + m);
      mx = Math.cos(aa) * dd; my = Math.sin(aa) * dd * 0.43 - 8 - 24 * ph * h2;
      tail = 8 + 17 * h2;
      linePx(ctx, mx + Math.cos(aa) * tail, my + Math.sin(aa) * tail * 0.43, mx, my,
        m % 3 === 0 ? NP_BLACK.ink : (m % 2 ? NP_BLACK.bright : NP_BLACK.gold), (0.52 + 0.34 * charge) * (0.25 + 0.75 * Math.sin(PI * ph)) * life, 2);
      px(ctx, mx, my, m < 2 ? 4 : 2, m % 4 === 0 ? NP_BLACK.white : (m % 2 ? NP_BLACK.bright : NP_BLACK.edge), (0.62 + 0.28 * charge) * life);
    }
    /* red forks skitter across the seal */
    var nf = low ? 1 : 4, fi;
    for (fi = 0; fi < nf; fi++) {
      var fa = 0.25 + fi * 1.6 + u * 1.4, fr0 = R * 0.58, fr1 = R * 0.92;
      var fx0 = Math.cos(fa) * fr0, fy0 = Math.sin(fa) * fr0 * 0.43;
      var fx1 = Math.cos(fa + 0.08) * ((fr0 + fr1) * 0.5), fy1 = Math.sin(fa + 0.08) * ((fr0 + fr1) * 0.5) * 0.43 - 5;
      var fx2 = Math.cos(fa + 0.02) * fr1, fy2 = Math.sin(fa + 0.02) * fr1 * 0.43;
      linePx(ctx, fx0, fy0, fx1, fy1, NP_BLACK.ink, 0.74 * life, 4);
      linePx(ctx, fx0, fy0, fx1, fy1, NP_BLACK.bright, 0.88 * (0.4 + 0.6 * charge) * life, 2);
      linePx(ctx, fx1, fy1, fx2, fy2, NP_BLACK.halo, 0.82 * (0.4 + 0.6 * charge) * life, 2);
    }
    /* on-axis pressure blade */
    var fL = Math.min(fr.L, 300) * (0.16 + 0.22 * charge);
    fillPoly(ctx, [[0, -5], [fL * 0.70, -10 - 4 * charge], [fL, 0], [fL * 0.70, 10 + 4 * charge], [0, 5]], NP_BLACK.ink, 0.30 * life);
    fillPoly(ctx, [[0, -2], [fL * 0.82, -3], [fL, 0], [fL * 0.82, 3], [0, 2]], NP_BLACK.bright, 0.72 * life);
    linePx(ctx, 10, 0, fL, 0, NP_BLACK.white, 0.78 * life, 2);
    ctx.restore();
    drawNpPlate(ctx, NP_SPEC, smooth(0.34, 0.52, u), low);
  }

  /* 2) Excalibur Morgan NP beam. Black sheath, crimson core, white-hot heart,
   *    torn veil edges, lightning fissures, sword-point head, ash + embers. */
  function drawExcaliburMorganNp(ctx, fx, u, low) {
    var fr = lineFrame(fx), L = fr.L, aid = fx.actionId | 0;
    var w = num(fx.width, 202); if (!(w > 80)) w = 202;
    var H = w * 0.5;
    var headT = 0.56 + 0.44 * easeOut(u / 0.22);
    var tailT = 0.21 * Math.pow(smooth(0.24, 0.88, u), 1.55);
    if (tailT > headT - 0.06) tailT = headT - 0.06;
    var spanT = headT - tailT;
    var endFade = 1 - smooth(0.984, 1, u);
    var life = (1 - 0.90 * smooth(0.62, 0.995, u)) * endFade;
    if (spanT <= 0.002 || life <= 0.004) { drawNpPlate(ctx, NP_SPEC, 1 - smooth(0.70, 0.88, u), low); return; }
    var gap = 0.010 + 0.054 * smooth(0.42, 0.96, u);
    // Keep the casting seal and star lit while the beam is active.
    var flash = (1 - .26 * smooth(.12,.40,u)) * life;
    centerSnap(ctx, fx);
    function P(d, off) { return [fr.ux * d + fr.nx * off, fr.uy * d + fr.ny * off]; }
    function q2p(q) { return clamp((q - tailT) / spanT, 0, 1); }
    function qOf(p) { return tailT + spanT * clamp(p, 0, 1); }
    function shapeAt(p) {
      p = clamp(p, 0, 1);
      return (0.20 + 0.80 * smooth(0.00, 0.52, p)) * (1 - 0.62 * smooth(0.60, 1.00, p));
    }
    function centerOff(p) { return Math.sin(p * 4.4 + 2.1) * H * 0.055 * (0.25 + 0.75 * p); }
    function ribbonPiece(qa, qb, halfK, centerK, color, alpha, gn, seed, ampFn) {
      if (alpha <= 0.004 || qb <= qa + 0.0014) return;
      var n = Math.max(2, Math.min(76, Math.ceil((qb - qa) * L / 7)));
      var up = [], dn = [], i, q, p, d, off, half, o, x, y, amp, lt, tL, tR, cap;
      tL = 0.08 + 0.10 * hash(seed, 67); tR = 0.10 + 0.13 * hash(seed, 69);
      for (i = 0; i <= n; i++) {
        q = qa + (qb - qa) * i / n; p = q2p(q); d = q * L; lt = i / n;
        cap = 0.12 + 0.88 * smooth(0, tL, lt) * (1 - smooth(1 - tR, 1, lt));
        off = H * centerK + centerOff(p);
        amp = ampFn ? ampFn(p) : 1;
        half = Math.max(0.8, H * halfK * shapeAt(p) * (1 + 0.07 * Math.sin(p * 8.2 + seed * 0.5)) * amp * cap);
        x = fr.ux * d + fr.nx * off; y = fr.uy * d + fr.ny * off;
        o = gn ? (hash(seed + i, 13) - 0.5) * 4.4 : 0;
        up.push([snap(x + fr.nx * (half + o)), snap(y + fr.ny * (half + o))]);
        o = gn ? (hash(seed + i, 17) - 0.5) * 4.4 : 0;
        dn.push([snap(x - fr.nx * (half + o)), snap(y - fr.ny * (half + o))]);
      }
      fillPoly(ctx, up.concat(dn.reverse()), color, alpha);
    }
    function segs(q0, q1, breaks, mul) {
      return arcSplit(tailT + spanT * q0, tailT + spanT * q1, breaks, gap * spanT * 0.5 * (mul || 1));
    }

    /* late ground eclipse stain at the origin */
    if (u > 0.36) {
      var gk = smooth(0.36, 1.3, u), gr = 44 + 94 * gk;
      drawEclipseSeal(ctx, gr, 0.2 + u * 0.8, 0.22 * (1 - smooth(0.85, 1.0, u)), low, NP_BLACK, aid, 4);
    }

    /* release crescent slash (black trailing veil, crimson cutting edge) */
    if (u < 0.48) {
      var slG = clamp(u / 0.48, 0, 1), slR = Math.min(H * 0.68 + 62 * easeOut(slG), 190), slEnv = {
        aBase: fr.ang - 1.32, s: 1, arc: 2.64, R: slR, outer: function () { return slR; },
        thick: function (f) { return clamp(H * 0.36, 14, 62) * (0.32 + 0.68 * Math.sin(PI * clamp(f, 0.02, 0.98))); }
      };
      /* One continuous black-red crescent, no severed arcs. */
      polarRibbon(ctx, slEnv, 0.02, 0.98, function () { return 0.0; }, function () { return 0.94; }, NP_BLACK.ink, 0.90 * (1 - 0.42 * slG) * life);
      polarRibbon(ctx, slEnv, 0.03, 0.97, function () { return 0.62; }, function () { return 0.82; }, NP_BLACK.gold, 0.88 * (1 - 0.42 * slG) * life);
      polarRibbon(ctx, slEnv, 0.04, 0.96, function () { return 0.72; }, function () { return 0.78; }, NP_BLACK.bright, 0.82 * (1 - 0.35 * slG) * life);
      polarRibbon(ctx, slEnv, 0.05, 0.95, function () { return 0.0; }, function () { return 0.10; }, NP_BLACK.edge, 0.52 * life);
    }

    /* release flash: white-hot star over a black-red shock ring */
    if (flash > 0.004) {
      var frx = 32 + 120 * easeOut(clamp(u / 0.34, 0, 1));
      ctx.save(); ctx.scale(1, 0.43);
      var flashRings = low ? 1 : 2, fi;
      for (fi = 0; fi < flashRings; fi++) {
        var rr = frx * (1 - fi * 0.24), envF = { aBase: 0.2 + fi * 1.7 + u * 1.5, s: 1, arc: TAU, R: rr,
          outer: function () { return rr; }, thick: function () { return fi ? 3.5 : 8.0; } };
        var segF = arcSplit(0, 1, [0.28, 0.56, 0.82], 0.020 + 0.03 * smooth(0.1, 0.4, u)), fj;
        for (fj = 0; fj < segF.length; fj++) {
          polarRibbon(ctx, envF, segF[fj][0], segF[fj][1], function () { return 0.1; }, function () { return 0.85; },
            (fi || low) ? NP_BLACK.bright : NP_BLACK.ink, (fi ? 0.76 : 0.88) * flash * (low ? 0.78 : 1));
        }
      }
      ctx.restore();
      var cs = (low ? 20 : 28) + 24 * (1 - smooth(0.0, 0.30, u));
      var cr = cs * 1.7, cp = [[0, -cr], [cs * 0.46, -cs * 0.46], [cr, 0], [cs * 0.46, cs * 0.46],
        [0, cr], [-cs * 0.46, cs * 0.46], [-cr, 0], [-cs * 0.46, -cs * 0.46]];
      fillPoly(ctx, cp, NP_BLACK.ink, 0.72 * flash * (low ? 0.82 : 1));
      star4(ctx, 0, 0, clamp(cs * 1.14, 8, 44), 0.25, 0.94 * flash, NP_BLACK.edge);
      fillPoly(ctx, [[0, -cs * 0.86], [cs * 0.44, 0], [0, cs * 0.86], [-cs * 0.44, 0]], NP_BLACK.white, 0.96 * flash);
      px(ctx, 0, 0, 8, NP_BLACK.core, 0.98 * flash);
    }
    /* radial black/crimson spokes */
    if (u < 0.52) {
      var ns = low ? 6 : 12, sj, sa, sl, sr0;
      for (sj = 0; sj < ns; sj++) {
        sa = sj * TAU / ns + 0.13 + 0.20 * Math.sin(sj * 1.7 + aid);
        sr0 = (low ? 26 : 30) + H * 0.28 * easeOut(clamp(u / 0.30, 0, 1));
        sl = (low ? 38 : 64) * (0.55 + 0.50 * hash(aid + sj, 211)) * (1 - 0.35 * smooth(0.14, 0.5, u));
        linePx(ctx, Math.cos(sa) * sr0, Math.sin(sa) * sr0 * 0.62, Math.cos(sa) * (sr0 + sl), Math.sin(sa) * (sr0 + sl) * 0.62,
          sj % 3 === 0 ? NP_BLACK.white : (sj % 2 ? NP_BLACK.bright : NP_BLACK.gold), (0.48 + 0.34 * flash) * life * (1 - smooth(.28,.52,u)), 4);
      }
    }

    /* detached black tail plumes peeling outward */
    var peelN = low ? 2 : 5, pi;
    for (pi = 0; pi < peelN; pi++) {
      var side = (pi % 2) ? 1 : -1, pa = 0.010 + 0.070 * pi, pb = Math.min(0.36, pa + 0.055 - 0.006 * (pi % 2));
      var pe = smooth(0.30, 0.94, u), colP = [NP_BLACK.body, NP_BLACK.gold, NP_BLACK.ink, NP_BLACK.bright, NP_BLACK.deep][pi % 5];
      ribbonPiece(qOf(pa + 0.03 * pe), qOf(pb + 0.02 * pe), 0.062 + 0.018 * (pi % 2), side * (0.78 + 0.18 * pe),
        colP, 0.82 * life * (1 - 0.25 * pe), 1, aid + pi * 47, null);
    }

    /* main layers: one continuous black sheath from tail to head */
    var qa = qOf(0.00), qb = qOf(0.998), pc = q2p((qa + qb) / 2), cf;
    cf = 1 - 0.34 * smooth(0.64, 0.97, u) * (1 - pc);
    ribbonPiece(qa, qb, 0.74, 0, NP_BLACK.ink, 0.94 * life * cf, 1, aid + 11, null);
    ribbonPiece(qa + spanT * 0.012, qb - spanT * 0.012, 0.62, 0, NP_BLACK.body, 0.93 * life * cf, 1, aid + 13, null);
    ribbonPiece(qa + spanT * 0.024, qb - spanT * 0.024, 0.46, 0, NP_BLACK.gold, 0.92 * life * cf, 0, aid + 17, null);
    ribbonPiece(qa + spanT * 0.036, qb - spanT * 0.036, 0.30, 0, NP_BLACK.bright, 0.86 * life * cf, 0, aid + 19, null);
    /* outer edge rims: continuous violet shadow and red razor */
    qa = qOf(0.03); qb = qOf(0.985);
    for (var ws = -1; ws <= 1; ws += 2) {
      ribbonPiece(qa, qb, 0.055, ws * 0.815, ws < 0 ? NP_BLACK.violet : NP_BLACK.ink, 0.58 * life, 1, aid + 21 + (ws > 0 ? 3 : 0), null);
      ribbonPiece(qa, qb, 0.026, ws * 0.79, NP_BLACK.bright, 0.84 * life, 1, aid + 27 + (ws > 0 ? 3 : 0), null);
    }
    /* white-hot core: continuous, slightly narrower than the gold version to read as a black sword */
    qa = qOf(0.04); qb = qOf(0.985);
    ribbonPiece(qa, qb, 0.27, 0, NP_BLACK.edge, 0.56 * life, 0, aid + 31, null);
    ribbonPiece(qa + spanT * 0.004, qb - spanT * 0.004, 0.150, 0, NP_BLACK.white, 0.96 * life, 0, aid + 33, null);
    ribbonPiece(qa + spanT * 0.010, qb - spanT * 0.010, 0.070, 0, NP_BLACK.core, 0.98 * life, 0, aid + 35, null);
    linePx(ctx, fr.ux * qOf(0.25) * L, fr.uy * qOf(0.25) * L, fr.ux * (headT - spanT * 0.015) * L, fr.uy * (headT - spanT * 0.015) * L,
      NP_BLACK.core, 0.76 * life, 2);

    /* diagonal ripped hatch + edge teeth */
    var nh = low ? 8 : 26, hi, p, q, d, off, len, o2, pt0, pt1, col, al;
    for (hi = 0; hi < nh; hi++) {
      p = 0.07 + 0.82 * hash(aid + hi, 311); q = qOf(p); d = q * L;
      off = (hash(aid + hi, 313) - 0.5) * H * 0.94;
      len = clamp(H * (0.12 + 0.14 * hash(aid + hi, 317)), 4, 26);
      o2 = clamp(off + (hash(aid + hi, 319) - 0.5) * H * 0.16, -H * 0.84, H * 0.84);
      pt0 = P(Math.max(0, d - len), off); pt1 = P(Math.min(L, d), o2);
      col = hi % 5 === 0 ? NP_BLACK.white : (hi % 3 === 0 ? NP_BLACK.bright : (hi % 2 ? NP_BLACK.edge : NP_BLACK.gold));
      al = (0.34 + 0.30 * hash(aid + hi, 323)) * life;
      linePx(ctx, pt0[0], pt0[1], pt1[0], pt1[1], col, al, 2);
    }
    var nt = low ? 4 : 18, ti;
    for (ti = 0; ti < nt; ti++) {
      p = 0.15 + 0.74 * hash(aid + ti, 331); q = qOf(p); d = q * L;
      var side2 = (ti % 2) ? 1 : -1;
      off = side2 * H * (0.72 * shapeAt(q2p(q)) + 0.02);
      len = clamp(H * 0.10, 4, 18) * (0.6 + 0.7 * hash(aid + ti, 337));
      pt0 = P(d, clamp(off, -H * 0.93, H * 0.93));
      pt1 = P(Math.max(0, d - len), clamp(off + side2 * len * 0.62, -H * 0.95, H * 0.95));
      linePx(ctx, pt0[0], pt0[1], pt1[0], pt1[1], ti % 4 === 0 ? NP_BLACK.edge : NP_BLACK.bright,
        (0.50 + 0.26 * hash(aid + ti, 347)) * life, 2);
    }

    /* red lightning fissures running along and across the black sheath */
    var nl = low ? 3 : 10, li, lside, ly, lp, lx0, lx1, lx2, nseg;
    for (li = 0; li < nl; li++) {
      lp = 0.12 + 0.72 * (li + 0.5) / nl;
      var lbase = qOf(lp) * L, llen = clamp(H * (0.12 + 0.10 * hash(aid + li, 941)), 10, 44);
      lside = (li % 2) ? 1 : -1; ly = lside * H * (0.46 + 0.30 * hash(aid + li, 947));
      lx0 = lbase - llen * 0.5; nseg = 4;
      var zx = lx0, zy = ly;
      for (var zi = 0; zi < nseg; zi++) {
        lx1 = zx + llen / nseg;
        var ly1 = clamp(zy + (hash(aid + li * 7 + zi, 953) - 0.5) * H * 0.18, -H * 0.90, H * 0.90);
        var q0 = P(clamp(zx, 0, L), clamp(zy, -H * 0.90, H * 0.90));
        var q1 = P(clamp(lx1, 0, L), ly1);
        linePx(ctx, q0[0], q0[1], q1[0], q1[1], zi % 2 ? NP_BLACK.bright : NP_BLACK.halo, 0.72 * life * (0.6 + 0.4 * Math.sin(PI * lp)), 2);
        zx = lx1; zy = ly1;
      }
    }

    /* rune row: black-red glyph alphabet */
    var ng = low ? 2 : 7, gi;
    for (gi = 0; gi < ng; gi++) {
      p = 0.14 + 0.68 * (gi + 0.5) / ng; q = qOf(p); d = q * L;
      off = ((gi % 2) ? 1 : -1) * H * (0.34 + 0.06 * hash(aid + gi, 809));
      runePx(ctx, fr, d, off, clamp(H * 0.090, 4, 14), gi % 3, gi % 3 === 0 ? NP_BLACK.white : (gi % 2 ? NP_BLACK.bright : NP_BLACK.gold), 0.86 * life);
    }

    /* sword-point head: black outer wings, crimson shoulders, white-hot heart */
    var dTip = headT * L, hb = clamp(H * 0.38, 21, 64), dBase = Math.max(0, dTip - Math.max(60, H * 0.88));
    function spear(d0, d1, hw) {
      var a = d0 + (d1 - d0) * 0.16, b = d0 + (d1 - d0) * 0.54, c2 = d0 + (d1 - d0) * 0.78;
      return [P(d0, 0), P(a, hw * 0.52), P(b, hw), P(c2, hw * 0.54), P(d1, 0), P(c2, -hw * 0.54), P(b, -hw), P(a, -hw * 0.52)];
    }
    fillPoly(ctx, spear(dBase - 14, dTip + 8, hb * 1.16), NP_BLACK.ink, 0.90 * life);
    fillPoly(ctx, spear(dBase, dTip, hb), NP_BLACK.gold, 0.94 * life);
    fillPoly(ctx, spear(dBase + (dTip - dBase) * 0.08, dTip, hb * 0.70), NP_BLACK.bright, 0.92 * life);
    fillPoly(ctx, spear(dBase + (dTip - dBase) * 0.18, dTip, hb * 0.40), NP_BLACK.white, 0.98 * life);
    fillPoly(ctx, spear(dBase + (dTip - dBase) * 0.30, dTip, hb * 0.17), NP_BLACK.core, 0.99 * life);
    var wingLen = clamp(H * 0.66, 30, 100);
    var wb0 = P(dBase + 10, 0), wb1 = P(Math.min(L, dBase + wingLen), hb * 1.22);
    var wc0 = P(dBase + 10, 0), wc1 = P(Math.min(L, dBase + wingLen), -hb * 1.22);
    fillPoly(ctx, [wb0, P(dBase + wingLen * 0.60, hb * 0.42), wb1, P(dBase + wingLen * 0.48, hb * 1.00)], NP_BLACK.ink, 0.88 * life);
    fillPoly(ctx, [wc0, P(dBase + wingLen * 0.60, -hb * 0.42), wc1, P(dBase + wingLen * 0.48, -hb * 1.00)], NP_BLACK.ink, 0.88 * life);
    linePx(ctx, wb0[0], wb0[1], wb1[0], wb1[1], NP_BLACK.bright, 0.88 * life, 2);
    linePx(ctx, wc0[0], wc0[1], wc1[0], wc1[1], NP_BLACK.bright, 0.88 * life, 2);
    /* head star and fanned black-red spikes */
    var hx = fr.ux * dTip, hy = fr.uy * dTip, hk = 1 - smooth(0, 0.22, u), sLife = 1 - smooth(0.84, 0.998, u);
    var starR = clamp(H * 0.115, 8, 22) + 6 * hk;
    star4(ctx, hx, hy, starR * 0.82, fr.ang, 0.78 * sLife * life, NP_BLACK.bright);
    star4(ctx, hx, hy, starR, fr.ang, (0.72 + 0.26 * hk) * sLife, NP_BLACK.white);
    var nsp = low ? 4 : 10, spi, fa, ssl;
    for (spi = 0; spi < nsp; spi++) {
      fa = fr.ang + (spi - (nsp - 1) / 2) * 0.17 + 0.04 * Math.sin(spi * 2.3 + aid);
      ssl = clamp(H * (0.34 + 0.32 * hash(aid + spi, 711)), 16, 94) * (1 - 0.20 * u);
      linePx(ctx, hx + Math.cos(fa) * 4, hy + Math.sin(fa) * 4, hx + Math.cos(fa) * ssl, hy + Math.sin(fa) * ssl,
        spi % 4 === 0 ? NP_BLACK.white : (spi % 2 ? NP_BLACK.bright : NP_BLACK.edge), 0.78 * sLife * (0.55 + 0.45 * life), 2);
    }
    /* shot-out embers and black flakes across the body */
    var nc = low ? 12 : 46, chi, h1, h2, h3, pp, qq, dd2, oo, pt, sz, ca2;
    for (chi = 0; chi < nc; chi++) {
      h1 = hash(aid + chi, 401); h2 = hash(aid + chi, 409); h3 = hash(aid + chi, 419);
      pp = clamp(0.04 + 0.86 * h1 - 0.14 * smooth(0.1, 0.9, u) * (0.4 + 0.6 * h3), 0, 1);
      qq = qOf(pp); dd2 = qq * L;
      oo = clamp((h2 - 0.5) * H * 1.88 + (h2 < 0.5 ? -1 : 1) * 7 * smooth(0.4, 1, u) * h3, -H * 0.96, H * 0.96);
      pt = P(dd2, oo); sz = chi < 4 ? 4 : 2;
      ca2 = (0.86 - 0.42 * h3) * life * (1 - 0.50 * smooth(0.80, 0.995, u));
      px(ctx, pt[0], pt[1], sz, chi % 4 === 0 ? NP_BLACK.white : (chi % 3 === 0 ? NP_BLACK.bright : (chi % 2 ? NP_BLACK.ink : NP_BLACK.gold)), ca2);
    }
    /* rising heat embers + falling ash */
    var ne = low ? 4 : 15, ei, eh, ea, ee, ed, er;
    for (ei = 0; ei < ne; ei++) {
      eh = hash(aid + ei, 601); ea = hash(aid + ei, 607);
      ee = smooth(0.30, 0.98, u) * (0.35 + 0.65 * eh);
      ed = (0.08 + 0.70 * ea) * L; er = (hash(aid + ei, 613) - 0.5) * H * 1.35;
      pt = P(ed, er);
      px(ctx, pt[0], pt[1] - 8 - 48 * ee, ei < 3 ? 4 : 2, ei % 4 === 0 ? NP_BLACK.white : (ei % 3 === 0 ? COL.accent2 : NP_BLACK.bright),
        (0.80 - 0.34 * ee) * life * smooth(0.18, 0.42, u));
    }
    drawAsh(ctx, fx, u, low, low ? 3 : 12, Math.min(H * 1.5, 180), 0, 0.20, life);
    ctx.restore();
    drawNpPlate(ctx, NP_SPEC, 1 - smooth(0.68, 0.86, u), low);
  }

  /* Falling ash: deterministic, drifts +y (world), small bounce near floor. */
  function drawAsh(ctx, fx, u, low, count, spreadR, baseY, startU, life) {
    var aid = fx.actionId | 0, i, h1, h2, h3, su, k, xx, yy, floorY, yy0, sz, col, alpha, b;
    for (i = 0; i < count; i++) {
      h1 = hash(aid + i, 101); h2 = hash(aid + i, 211); h3 = hash(aid + i, 307);
      su = startU + 0.045 * i;
      k = (u - su) / (1.02 - su);
      if (k <= 0 || k >= 1) continue;
      xx = (h1 - 0.5) * spreadR * 1.7 + (h2 - 0.5) * 16 * k;
      yy0 = baseY * (0.45 + 0.5 * h3) - 10;
      floorY = yy0 + 26 + 26 * h1;
      yy = yy0 + (floorY - yy0) * Math.min(1, k * 1.18);
      if (k > 0.78) {
        b = (k - 0.78) / 0.22;
        yy = floorY - (h2 > 0.45 ? 5 : 2) * Math.abs(Math.sin(b * PI)) * (1 - b);
      }
      sz = (i < 2) ? 4 : 2;
      col = i % 5 === 0 ? COL.rim : (i % 3 === 0 ? COL.ash : COL.ashDark);
      alpha = (0.80 - 0.55 * k) * (life || 1);
      px(ctx, xx, yy, sz, col, alpha);
      if (sz === 4 && !low) px(ctx, xx + 2, yy - 2, 2, (i % 2) ? COL.accent2 : COL.ash, alpha * 0.8);
    }
  }

  /* ================================================================
   * 1. LINE ENGINE — torn black veil, dashed white-hot core, ash
   * ================================================================ */
  var LC = {
    np:   { head0: 0.44, headEnd: 0.22, tailMax: 0.56, fadeStart: 0.64, fadeK: 0.90,
            holeBase: 0.008, holeGrow: 0.070, glyphs: 5, hatch: 18, ash: 14, embers: 4, streaks: 5, peel: 4, starK: 0.095, spikes: 8, teeth: 16 },
    wide: { head0: 0.54, headEnd: 0.20, tailMax: 0.58, fadeStart: 0.66, fadeK: 0.90,
            holeBase: 0.007, holeGrow: 0.064, glyphs: 3, hatch: 9, ash: 8, embers: 2, streaks: 3, peel: 3, starK: 0.11, spikes: 5, teeth: 8 },
    thin: { head0: 0.57, headEnd: 0.18, tailMax: 0.56, fadeStart: 0.70, fadeK: 0.88,
            holeBase: 0.006, holeGrow: 0.052, glyphs: 1, hatch: 4, ash: 4, embers: 1, streaks: 2, peel: 2, starK: 0.12, spikes: 3, teeth: 0 }
  };


  // Soft origin in attack coordinates. Reuse each palette ramp for this trail only.
  function trailRamp(ctx,start,length,dx=1,dy=0) {
    const cache=Object.create(null);
    const end=start+Math.max(2,length);
    return function(color){
      if(cache[color])return cache[color];
      const r=ctx.createLinearGradient(dx*start,dy*start,dx*end,dy*end);
      r.addColorStop(0,color+'00');
      r.addColorStop(.27,color+'16');
      r.addColorStop(.68,color+'a6');
      r.addColorStop(1,color);
      return cache[color]=r;
    };
  }
  function drawTearLine(ctx, fx, u, low, mode) {
    var fr = lineFrame(fx), L = fr.L;
    var defW = mode === 'np' ? 202 : (mode === 'wide' ? 92 : 34);
    var w = num(fx.width, defW); if (!(w > 4)) w = defW;
    var H = w * 0.5, aid = fx.actionId | 0, cfg = LC[mode];
    var headT = cfg.head0 + (1 - cfg.head0) * easeOut(u / cfg.headEnd);
    var tailT = cfg.tailMax * Math.pow(smooth(0.10, 0.88, u), 1.7);
    if (tailT > headT - 0.05) tailT = headT - 0.05;
    var spanT = headT - tailT;
    var endFade = 1 - smooth(0.985, 1, u);
    var life = (1 - cfg.fadeK * smooth(cfg.fadeStart, 0.995, u)) * endFade;
    if (spanT <= 0.001 || life <= 0.004) return;

    centerSnap(ctx, fx);

    const mask=trailRamp(ctx,tailT*L,Math.min(58,L*spanT*.26),fr.ux,fr.uy);
    function P(d, off) { return [fr.ux * d + fr.nx * off, fr.uy * d + fr.ny * off]; }
    function cAt(cc, p) { return typeof cc === 'function' ? cc(p) : cc; }
    function q2p(q) { return clamp((q - tailT) / spanT, 0, 1); }
    function qOf(p) { return tailT + spanT * clamp(p, 0, 1); }
    function shapeAt(p) {
      p = clamp(p, 0, 1);
      /* Narrow ash tail -> full torn veil at mid -> inward-drawn tip. */
      var grow = smooth(0.00, 0.58, p);
      var tip = smooth(0.58, 1.00, p);
      return (0.14 + 0.86 * grow) * (1 - 0.74 * tip);
    }
    function braidOff(p, ph) {
      /* torn veil wave: wider, slower sine; dark cloth should breathe, not zigzag */
      return Math.sin(p * 4.6 + ph) * H * 0.10 * (0.30 + 0.70 * p);
    }
    /* Outer black veils peel away at the tail and curl in toward the spearhead.
       The .88 flare leaves room for the veil wave inside the real fx.width. */
    function flank(p, side, ph) {
      return side * 0.88 * (0.56 - 0.46 * smooth(0.03, 0.96, p) +
        0.095 * Math.sin(p * 4.6 + ph) * (1 - 0.25 * p));
    }
    var fullGap = cfg.holeBase + cfg.holeGrow * smooth(0.36, 0.96, u);
    function segsOf(qa, qb, breaks, mul) { return arcSplit(qa, qb, breaks, spanT * fullGap * (mul || 1) * 0.5); }
    function ribbonPiece(qa, qb, halfK, centerK, ph, color, alpha, gn, seed, ampFn) {
      if (alpha <= 0.004 || qb <= qa + 0.0015) return;
      var n = Math.max(2, Math.min(84, Math.ceil((qb - qa) * L / 6)));
      var up = [], dn = [], i, q, p, d, off, half, o, x, y, amp;
      /* Asymmetric feathered caps replace the flat cut ends of every veil segment. */
      var tL = 0.11 + 0.11 * hash(seed, 67), tR = 0.11 + 0.13 * hash(seed, 69);
      for (i = 0; i <= n; i++) {
        q = qa + (qb - qa) * i / n; p = q2p(q); d = q * L;
        var lt = i / n;
        var cap = 0.10 + 0.90 * smooth(0, tL, lt) * (1 - smooth(1 - tR, 1, lt));
        off = H * cAt(centerK, p) + braidOff(p, ph);
        amp = ampFn ? ampFn(p) : 1;
        half = Math.max(0.8, H * halfK * shapeAt(p) * (1 + 0.09 * Math.sin(p * 8.3 + ph * 1.7)) * amp * cap);
        x = fr.ux * d + fr.nx * off; y = fr.uy * d + fr.ny * off;
        o = gn ? (hash(seed + i, 13) - 0.5) * 3.4 : 0;
        up.push([snap(x + fr.nx * (half + o)), snap(y + fr.ny * (half + o))]);
        o = gn ? (hash(seed + i, 17) - 0.5) * 3.4 : 0;
        dn.push([snap(x - fr.nx * (half + o)), snap(y - fr.ny * (half + o))]);
      }
      fillPoly(ctx, up.concat(dn.reverse()), qa*L<tailT*L+58?mask(color):color, alpha);
    }
    function rimLine(halfK, centerK, ph, color, alpha, extraK, breaks) {
      if (alpha <= 0.004) return;
      color=mask(color);
      var segs = segsOf(tailT + spanT * 0.02, headT - spanT * 0.02, breaks || [0.30, 0.62], 2.4);
      var s2, i, q, p, d, off, pt, prev, qa, qb, n;
      for (s2 = 0; s2 < segs.length; s2++) {
        qa = segs[s2][0]; qb = segs[s2][1];
        n = Math.max(2, Math.ceil((qb - qa) * L / 6)); prev = null;
        for (i = 0; i <= n; i++) {
          q = qa + (qb - qa) * i / n; p = q2p(q); d = q * L;
          off = H * cAt(centerK, p) + braidOff(p, ph) + H * (halfK + extraK) * shapeAt(p);
          pt = P(d, off);
          if (prev) linePx(ctx, prev[0], prev[1], pt[0], pt[1], color, alpha, 2);
          prev = pt;
        }
      }
    }
    function drawZig(d, off, size, color, alpha, seed) {
      var cx = fr.ux * d + fr.nx * off, cy = fr.uy * d + fr.ny * off;
      var ax = fr.ux, ay = fr.uy, bx = fr.nx, by = fr.ny;
      var sg = seed & 1 ? 1 : -1;
      function Q(pu, pv) { return [cx + ax * pu + bx * pv, cy + ay * pu + by * pv]; }
      var p0 = Q(-size, -size * 0.34 * sg), p1 = Q(-size * 0.12, 0), p2 = Q(-size * 0.36, size * 0.46 * sg), p3 = Q(size, size * 0.20 * sg);
      linePx(ctx, p0[0], p0[1], p1[0], p1[1], color, alpha, 2);
      linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
      linePx(ctx, p2[0], p2[1], p3[0], p3[1], color, alpha, 2);
    }

    /* ---- tail peel: severed dark slivers ---- */
    (function () {
      var n = low ? Math.min(2, cfg.peel) : cfg.peel;
      var pe = smooth(0.22, 0.92, u), i, side, pa, pb, col;
      for (i = 0; i < n; i++) {
        side = (i % 2) ? 1 : -1;
        pa = 0.010 + 0.064 * i; pb = pa + 0.050 - 0.007 * (i % 2);
        if (pb > 0.36) pb = 0.36;
        col = [COL.deep, COL.body, COL.rim, COL.ink, COL.tone][i % 5];
        ribbonPiece(qOf(pa), qOf(pb), 0.075 + 0.025 * (i % 2),
          function (p) { return flank(p, side, i * 1.3) + side * 0.24 * pe * smooth(0.04, 0.90, p); },
          i * 1.3, col, 0.80 * life * (1 - 0.30 * pe), 1, aid + i * 53,
          function (p) { return 1 - 0.45 * smooth(0.15, 0.7, p); });
      }
    })();

    /* ---- body strands: staggered torn veils ---- */
    var strands;
    if (mode === 'thin') {
      strands = [
        { k: 0.52, c: 0.00, ph: 0.0, col: COL.ink, a: 0.86, br: [0.46, 0.76], t0: 0.00, t1: 0.03, gn: 1 },
        { k: 0.34, c: 0.00, ph: 1.2, col: COL.deep, a: 0.88, br: [0.30, 0.60], t0: 0.02, t1: 0.06, gn: 0 },
        { k: 0.19, c: 0.04, ph: 2.4, col: COL.body, a: 0.84, br: [0.54], t0: 0.08, t1: 0.10, gn: 0 },
        { k: 0.085, c: -0.05, ph: 3.6, col: COL.tone, a: 0.72, br: [0.40], t0: 0.10, t1: 0.12, gn: 0 }
      ];
    } else {
      strands = [
        { k: 0.27, c: function (p) { return flank(p, -1, 0.1); }, ph: 0.1, col: COL.ink, a: 0.76, br: [0.14, 0.40, 0.66, 0.88], t0: 0.00, t1: 0.03, gn: 1 },
        { k: 0.27, c: function (p) { return flank(p, 1, 1.9); }, ph: 1.9, col: COL.ink, a: 0.76, br: [0.09, 0.35, 0.62, 0.85], t0: 0.02, t1: 0.00, gn: 1 },
        { k: 0.13, c: 0.00, ph: 3.7, col: COL.black, a: 0.80, br: [0.24, 0.52, 0.77], t0: 0.04, t1: 0.00, gn: 0 },
        { k: 0.11, c: function (p) { return flank(p, -1, 0.1); }, ph: 1.0, col: COL.body, a: 0.86, br: [0.22, 0.48, 0.72], t0: 0.03, t1: 0.05, gn: 0 },
        { k: 0.10, c: function (p) { return flank(p, 1, 1.9); }, ph: 2.8, col: COL.body, a: 0.82, br: [0.15, 0.41, 0.68], t0: 0.06, t1: 0.03, gn: 0 },
        { k: 0.055, c: function (p) { return flank(p, -1, 0.1); }, ph: 2.4, col: COL.violet, a: 0.52, br: [0.30, 0.58], t0: 0.05, t1: 0.06, gn: 0 },
        { k: 0.050, c: function (p) { return flank(p, 1, 1.9); }, ph: 0.6, col: COL.tone, a: 0.74, br: [0.20, 0.46, 0.72], t0: 0.08, t1: 0.04, gn: 0 },
        { k: 0.038, c: 0.00, ph: 4.4, col: COL.rim, a: 0.62, br: [0.34, 0.62], t0: 0.10, t1: 0.12, gn: 0 },
        { k: 0.045, c: function (p) { return flank(p, 1, 1.9) * 0.86; }, ph: 5.2, col: COL.violet, a: 0.42, br: [0.28, 0.56], t0: 0.09, t1: 0.10, gn: 0 }
      ];
    }
    var si, k, S, sa, sb, segs, qa, qb, pc, cf;
    for (si = 0; si < strands.length; si++) {
      if (low && si > 6) continue;
      S = strands[si];
      sa = tailT + spanT * S.t0; sb = headT - spanT * S.t1;
      /* Continuous veils: edge tears stay, body chunks do not. */
      segs = [[sa, sb]];
      for (k = 0; k < segs.length; k++) {
        qa = segs[k][0]; qb = segs[k][1];
        if (qb <= qa + 0.002) continue;
        pc = ((qa + qb) * 0.5 - tailT) / spanT;
        cf = 1 - 0.45 * smooth(0.58, 0.96, u) * (1 - pc);
        ribbonPiece(qa, qb, S.k, S.c, S.ph, S.col, S.a * life * cf, S.gn, aid + si * 41);
      }
    }

    /* ---- magenta rims + inner hairline ---- */
    rimLine(0.26, function (p) { return flank(p, -1, 0.1); }, 0.1, COL.rim, 0.66 * life, 0.012,
      [0.08, 0.18, 0.29, 0.41, 0.52, 0.63, 0.75, 0.86]);
    rimLine(0.26, function (p) { return flank(p, 1, 1.9); }, 1.9, COL.rim, 0.66 * life, 0.012,
      [0.06, 0.15, 0.27, 0.38, 0.50, 0.61, 0.73, 0.84]);
    if (!low) rimLine(0.125, 0.0, 3.7, COL.tone, 0.42 * life, 0.012, [0.22, 0.36, 0.50, 0.64, 0.78]);
    if (!low) rimLine(0.27, function (p) { return flank(p, -1, 0.1); }, 0.1, COL.violet, 0.30 * life, 0.030,
      [0.14, 0.30, 0.46, 0.62, 0.78]);

    /* ---- diagonal ripped hatch ---- */
    (function () {
      var n = low ? 0 : cfg.hatch, i, p, q, d, off, len, slope, o2, pt0, pt1, col, al;
      for (i = 0; i < n; i++) {
        p = 0.08 + 0.80 * hash(aid + i, 311);
        q = qOf(p); d = q * L;
        off = (hash(aid + i, 313) - 0.5) * H * 1.16;
        len = clamp(H * (0.10 + 0.12 * hash(aid + i, 317)), 3, 16);
        slope = (hash(aid + i, 319) - 0.5) * H * 0.20;
        o2 = clamp(off + slope, -H * 0.88, H * 0.88);
        pt0 = P(d, off); pt1 = P(Math.min(L, d + len), o2);
        col = i % 4 === 0 ? COL.rim : (i % 3 === 0 ? COL.accent : COL.ash);
        al = (0.44 + 0.26 * hash(aid + i, 323)) * life;
        linePx(ctx, pt0[0], pt0[1], pt1[0], pt1[1], col, al, 2);
      }
    })();

    /* ---- serrated amber/magenta teeth ---- */
    (function () {
      var n = low ? 2 : cfg.teeth, i, p, q, d, side, off, tl, o2, pt0, pt1, fp, cc;
      for (i = 0; i < n; i++) {
        p = 0.18 + 0.70 * hash(aid + i, 331);
        q = qOf(p); d = q * L; side = (i % 2) ? 1 : -1;
        fp = q2p(q);
        cc = flank(fp, side, side > 0 ? 1.9 : 0.1);
        off = clamp(H * (cc + side * (0.27 * shapeAt(fp) + 0.025 + 0.045 * hash(aid + i, 337))), -H * 0.96, H * 0.96);
        tl = clamp(H * 0.10, 3, 10) * (0.6 + 0.8 * hash(aid + i, 349));
        o2 = clamp(off + side * tl * 0.55, -H * 0.97, H * 0.97);
        pt0 = P(d, off); pt1 = P(Math.max(0, d - tl), o2);
        linePx(ctx, pt0[0], pt0[1], pt1[0], pt1[1], i % 4 === 0 ? COL.accent2 : COL.rim,
          (0.56 + 0.2 * hash(aid + i, 353)) * life, 2);
      }
    })();

    /* ---- lightning rift nicks instead of runes ---- */
    (function () {
      var n = low ? Math.min(2, cfg.glyphs) : cfg.glyphs, i, p, d, off, sz;
      for (i = 0; i < n; i++) {
        p = 0.16 + 0.68 * (i + 0.5) / n;
        d = qOf(p) * L;
        off = ((i % 2) ? 1 : -1) * H * (0.40 + 0.08 * hash(aid + i, 809));
        sz = clamp(H * 0.10, 3, 12);
        drawZig(d, off, sz, i % 2 ? COL.accent2 : COL.tone, 0.72 * life, aid + i);
      }
    })();

    /* ---- white-hot inner edge: short, broken, strong head only ---- */
    (function () {
      var cs = 0.40, csegs, i, ampFn;
      csegs = [[qOf(cs), headT]];
      ampFn = function (p) { return smooth(cs, 0.72, p); };
      for (i = 0; i < csegs.length; i++) {
        ribbonPiece(csegs[i][0], csegs[i][1], 0.100, 0, 0, COL.accent, 0.42 * life, 0, 0, ampFn);
        ribbonPiece(csegs[i][0], csegs[i][1], 0.052, 0, 0, COL.core, 0.96 * life, 0, 0, ampFn);
      }
      /* continuous 2px-hot hairline with a tapered shape, no broken shards. */
      var qa0 = qOf(cs + 0.04), qb0 = headT - spanT * 0.006;
      var hn = Math.max(2, Math.min(60, Math.ceil((qb0 - qa0) * L / 8))), hq, hp, hlt, hoff, hw2, hx0, hy0, hup = [], hdn = [];
      for (i = 0; i <= hn; i++) {
        hq = qa0 + (qb0 - qa0) * i / hn; hp = q2p(hq); hlt = i / hn;
        hoff = Math.sin(hp * PI) * H * 0.012;
        hw2 = Math.max(0.8, 1.2 * Math.pow(Math.sin(Math.PI * hlt), 0.45));
        hx0 = fr.ux * hq * L + fr.nx * hoff; hy0 = fr.uy * hq * L + fr.ny * hoff;
        hup.push([snap(hx0 + fr.nx * hw2), snap(hy0 + fr.ny * hw2)]);
        hdn.push([snap(hx0 - fr.nx * hw2), snap(hy0 - fr.ny * hw2)]);
      }
      fillPoly(ctx, hup.concat(hdn.reverse()), COL.core, 0.82 * life);
    })();

    /* ---- head: white-hot spear + amber star + fanned spikes ---- */
    var dTip = headT * L;
    (function () {
      var hb = Math.max(2, Math.min(H * 0.30, 15));
      var dBase = Math.max(0, dTip - Math.min(L * 0.07, 9 + H * 0.50));
      /* Kite spearhead: rear tip merges into the torn veil, shoulder widest
         forward of the base, head closes to one point (no square cap). */
      function spear(d0, d1, hw) {
        var a = d0 + (d1 - d0) * 0.14, b = d0 + (d1 - d0) * 0.49;
        return [P(d0, 0), P(a, hw * 0.74), P(b, hw * 0.48), P(d1, 0), P(b, -hw * 0.48), P(a, -hw * 0.74)];
      }
      fillPoly(ctx, spear(dBase - Math.min(L * 0.025, 4 + H * 0.14), dTip, hb), COL.accent, 0.60 * life);
      var hb2 = hb * 0.44;
      fillPoly(ctx, spear(dBase + (dTip - dBase) * 0.08, dTip, hb2), COL.core, 0.96 * life);
    })();
    var hx = fr.ux * dTip, hy = fr.uy * dTip;
    var hk = 1 - smooth(0, 0.22, u), sLife = 1 - smooth(0.84, 0.998, u);
    var starR = clamp(H * cfg.starK, 4.5, 15) + 4 * hk;
    star4(ctx, hx, hy, starR * 0.85, fr.ang, (0.50 + 0.45 * hk) * sLife * 0.6, COL.accent);
    star4(ctx, hx, hy, starR, fr.ang, (0.62 + 0.34 * hk) * sLife, COL.accent2);
    (function () {
      var n = low ? Math.min(3, cfg.spikes) : cfg.spikes, i, fa, sl;
      for (i = 0; i < n; i++) {
        fa = fr.ang + (i - (n - 1) / 2) * 0.17 + 0.05 * Math.sin(i * 2.3 + aid);
        sl = clamp(H * (0.16 + 0.26 * hash(aid + i, 711)), 7, 32) * (1 - 0.25 * u);
        linePx(ctx, hx + Math.cos(fa) * 3, hy + Math.sin(fa) * 3, hx + Math.cos(fa) * sl, hy + Math.sin(fa) * sl,
          i % 3 === 1 ? COL.accent2 : (i % 2 ? COL.core : COL.rim), 0.82 * sLife * (0.5 + 0.5 * life), 2);
      }
    })();

    /* ---- speed streaks (tone / amber) ---- */
    (function () {
      var n = low ? 1 : cfg.streaks, i, p, q, d, side, off, len, o2, pt0, pt1;
      for (i = 0; i < n; i++) {
        p = 0.06 + 0.84 * hash(aid + i, 431);
        p = clamp(p - 0.12 * smooth(0.1, 0.9, u), 0.02, 0.93);
        q = qOf(p); d = q * L; side = (i % 2) ? 1 : -1;
        off = side * H * (0.56 + 0.24 * hash(aid + i, 433));
        len = clamp(H * (0.22 + 0.30 * hash(aid + i, 439)), 8, 32) * (1 - 0.35 * u);
        o2 = clamp(off - side * H * 0.12, -H * 0.94, H * 0.94);
        pt0 = P(d, off); pt1 = P(Math.max(0, d - len), o2);
        linePx(ctx, pt0[0], pt0[1], pt1[0], pt1[1], i % 3 === 0 ? COL.accent2 : COL.tone,
          (0.56 - 0.05 * i) * (1 - smooth(0.75, 0.995, u)) * life, 2);
      }
    })();

    /* ---- falling ash + rising amber embers ---- */
    (function () {
      var n = low ? 3 : cfg.ash, i, h1, h2, h3, pp, dd, oo, pt, fall, rise, col, al;
      for (i = 0; i < n; i++) {
        h1 = hash(aid + i, 501); h2 = hash(aid + i, 509); h3 = hash(aid + i, 517);
        pp = clamp(0.06 + 0.84 * h1 - 0.10 * smooth(0.1, 0.9, u), 0.02, 0.94);
        dd = qOf(pp) * L;
        oo = clamp((h2 - 0.5) * H * 1.7, -H * 0.94, H * 0.94);
        fall = 6 + 22 * smooth(0.12, 0.92, u) * (0.4 + 0.6 * h3);
        pt = P(dd, oo);
        col = i % 5 === 0 ? COL.rim : (i % 3 === 0 ? COL.ash : COL.ashDark);
        al = (0.70 - 0.25 * h3) * life * (1 - 0.55 * smooth(0.82, 0.995, u));
        px(ctx, pt[0], pt[1] + fall, i < 2 ? 4 : 2, col, al);
        if (i < 2 && !low) px(ctx, pt[0] + 2, pt[1] + fall - 2, 2, COL.accent, al * 0.8);
      }
      var ne = low ? 1 : cfg.embers;
      for (i = 0; i < ne; i++) {
        h1 = hash(aid + i, 601); h2 = hash(aid + i, 607);
        dd = qOf(0.30 + 0.50 * h1) * L; oo = (h2 - 0.5) * H * 1.5;
        rise = 8 + 18 * smooth(0.22, 0.95, u) + 5 * hash(aid + i, 613);
        pt = P(dd, oo);
        px(ctx, pt[0], pt[1] - rise, 2, i % 2 ? COL.accent2 : COL.ember, 0.76 * life * (1 - smooth(0.84, 0.995, u)));
      }
    })();

    ctx.restore();
  }

  /* ================================================================
   * 2. FAN — torn black-aurora curtain from severed veil strips
   * ================================================================ */
  function drawFan(ctx, fx, u, low) {
    var R0 = num(fx.radius, 155); if (!(R0 > 20)) R0 = 155;
    var R = Math.floor(R0 * 0.955 / G) * G;
    var arc = num(fx.arc, 2.56); if (!(arc > 0.3)) arc = 2.56; if (arc > TAU) arc = TAU;
    var ang = angleOf(fx), s = sweepSign(fx), aid = fx.actionId | 0;
    var headT = 0.46 + 0.54 * easeOut(u / 0.26);
    var tailT = 0.64 * Math.pow(smooth(0.12, 0.88, u), 1.8);
    if (tailT > headT - 0.04) tailT = headT - 0.04;
    var spanT = headT - tailT;
    var endFade = 1 - smooth(0.985, 1, u);
    var life = (1 - 0.90 * smooth(0.58, 0.985, u)) * endFade;
    if (spanT <= 0.001 || life <= 0.004) return;
    var Wmax = 0.265 * R;
    var Weff = Wmax * Math.pow(clamp(spanT / 0.85, 0.42, 1), 0.30);
    var inset = 0.10 * R;
    var aBase = ang - s * arc * 0.5;
    var BODY0 = 0.13;

    /* 4 deep torn notches in the outer edge (deterministic per action) */
    var tears = [0.22 + 0.08 * hash(aid, 3), 0.40 + 0.09 * hash(aid, 5), 0.58 + 0.09 * hash(aid, 7), 0.74 + 0.07 * hash(aid, 9)];
    var tearH = [0.030 + 0.012 * hash(aid, 11), 0.022 + 0.012 * hash(aid, 13), 0.030 + 0.010 * hash(aid, 15), 0.020 + 0.012 * hash(aid, 17)];
    var tearD = [0.55 + 0.30 * hash(aid, 19), 0.40 + 0.30 * hash(aid, 21), 0.50 + 0.30 * hash(aid, 23), 0.36 + 0.30 * hash(aid, 25)];
    function notchDepth(f) {
      var d = 0, i, t;
      for (i = 0; i < tears.length; i++) {
        t = Math.abs(f - tears[i]) / tearH[i];
        if (t < 1) { t = 1 - t; if (t * tearD[i] > d) d = t * tearD[i]; }
      }
      return d;
    }
    function qf(f) { return clamp((f - tailT) / spanT, 0, 1); }
    function taper(q) {
      var v = 0.54 + 0.46 * Math.pow(clamp(q, 0, 1), 0.62);
      if (q > 0.93) v *= 1 - 0.22 * ((q - 0.93) / 0.07);
      return v;
    }
    function outer(f) {
      var q = qf(f);
      return Math.min(R0 - 3, R - inset * Math.pow(1 - q, 1.4) - Weff * notchDepth(f));
    }
    function thick(f) { return Weff * taper(qf(f)); }
    var env = { aBase: aBase, s: s, arc: arc, R: R, outer: outer, thick: thick };
    var gap = 0.010 + 0.055 * smooth(0.40, 0.96, u);
    function c(v) { return function () { return v; }; }
    function band(q0, q1, loK, hiK, color, alpha) {
      var f0 = tailT + spanT * q0, f1 = tailT + spanT * q1;
      if (alpha <= 0.004 || f1 <= f0 + 0.0005) return;
      polarRibbon(ctx, env, f0, f1,
        function (f) { return loK(qf(f)); },
        function (f) { return hiK(qf(f)); }, color, alpha);
    }
    function bodySegs(breaks, mul) { return arcSplit(BODY0, 0.995, breaks, gap * (mul || 1) * 0.5); }

    centerSnap(ctx, fx);

    /* detached tail slivers in the peeled tail zone */
    (function () {
      var pe = smooth(0.26, 0.94, u), i, a, b, k;
      var list = [[0.010, 0.050], [0.058, 0.094], [0.102, 0.128]];
      var cols = [COL.deep, COL.body, COL.rim];
      for (i = 0; i < list.length; i++) {
        if (low && i > 1) break;
        a = list[i][0]; b = list[i][1]; k = i;
        band(a + 0.01 * pe, b + 0.01 * pe,
          function () { return 0.12 + k * 0.08 + 0.18 * pe; },
          function () { return 0.34 + k * 0.08 + 0.18 * pe; },
          cols[i], (0.82 - 0.12 * i) * life);
      }
    })();

    /* main veil strips, split into segments with widening gaps */
    var body = bodySegs([0.18, 0.42, 0.66, 0.86], 1), i, qa, qb, pc, cf, seg2;
    for (i = 0; i < body.length; i++) {
      qa = body[i][0]; qb = body[i][1]; pc = (qa + qb) * 0.5;
      cf = 1 - 0.45 * smooth(0.58, 0.96, u) * (1 - pc);
      /* soft violet under-veil */
      band(qa, qb, c(0.05), c(0.86), COL.deep, 0.74 * life * cf);
      /* ink main body */
      band(qa + 0.004, qb - 0.004, c(0.06), c(0.50), COL.ink, 0.96 * life * cf);
      /* black inner slit */
      band(qa + 0.008, qb - 0.008, c(0.16), c(0.38), COL.black, 0.95 * life * cf);
      /* crimson ribbon */
      band(qa + 0.01, qb - 0.01, c(0.42), c(0.60), COL.body, 0.90 * life * cf);
      /* tone hairline just inside the rim */
      if (!low) band(qa + 0.012, qb - 0.012, c(0.585), c(0.64), COL.tone, 0.55 * life * cf);
      /* violet outer soft edge */
      band(qa, qb, c(0.0), c(0.055), COL.violet, 0.52 * life * cf);
      /* magenta rim */
      band(qa, qb, c(0.0), c(0.032), COL.rim, 0.92 * life * cf);
      /* amber teeth slivers along the front third */
      if (!low && qb > 0.62) band(Math.max(qa, 0.62), qb, c(0.62), c(0.66), COL.accent, 0.55 * life * cf);
    }

    /* white-hot inner edge, head only (gated by sweep) */
    function whiteLo(q) { var am = smooth(0.50, 0.72, q); return 0.71 - 0.065 * am; }
    function whiteHi(q) { var am = smooth(0.50, 0.72, q); return 0.71 + 0.065 * am; }
    seg2 = bodySegs([0.42, 0.68, 0.86], 0.42);
    for (i = 0; i < seg2.length; i++) {
      band(Math.max(seg2[i][0], 0.50), seg2[i][1], whiteLo, whiteHi, COL.core, 0.94 * life);
    }
    /* amber sliver at the inner rim of the head */
    band(0.66, 0.99, c(0.785), c(0.83), COL.accent2, 0.80 * life);

    /* torn crack cuts running inward from each outer tear */
    (function () {
      var ti, f, q, a, ro, ri, fmid, a2;
      for (ti = 0; ti < tears.length; ti++) {
        f = tears[ti]; if (f < tailT || f > headT) continue;
        q = qf(f); a = aBase + s * arc * f;
        ro = outer(f); ri = ro - Weff * taper(q) * (0.52 + 0.26 * hash(aid + ti, 41));
        linePx(ctx, Math.cos(a) * ro, Math.sin(a) * ro, Math.cos(a) * ri, Math.sin(a) * ri, COL.black, 0.92 * life, 4);
        linePx(ctx, Math.cos(a + s * 0.010) * (ro - 4), Math.sin(a + s * 0.010) * (ro - 4),
          Math.cos(a + s * 0.010) * (ri + 6), Math.sin(a + s * 0.010) * (ri + 6), COL.tone, 0.55 * life, 2);
        fmid = f + s * 0.020; a2 = aBase + s * arc * fmid;
        linePx(ctx, Math.cos(a) * (ro - Weff * 0.18), Math.sin(a) * (ro - Weff * 0.18),
          Math.cos(a2) * (ro - Weff * 0.55), Math.sin(a2) * (ro - Weff * 0.55), COL.rim, 0.46 * life, 2);
      }
    })();

    /* pixel teeth along the outer edge */
    (function () {
      var n = Math.max(8, Math.min(120, Math.ceil(arc * spanT * R / 8)));
      var step = low ? 7 : 4, j, q, f, a, ro, sz, col;
      for (j = 2; j < n; j += step) {
        q = j / n; if (q < 0.14) continue; f = tailT + spanT * q;
        a = aBase + s * arc * f; ro = Math.min(R0 - 3, outer(f) + 2);
        sz = (j % 9 === 0) ? 4 : 2;
        col = j % 5 === 0 ? COL.accent2 : (j % 3 === 0 ? COL.accent : COL.rim);
        px(ctx, Math.cos(a) * ro, Math.sin(a) * ro, sz, col, (0.76 - 0.10 * (q < 0.3 ? 1 : 0)) * life);
      }
    })();

    /* speed lines along the tangent */
    (function () {
      var anchors = low ? [0.16, 0.56] : [0.10, 0.28, 0.46, 0.64, 0.80], j, q, f, a, ro, tx, ty, LL;
      for (j = 0; j < anchors.length; j++) {
        q = anchors[j]; f = tailT + spanT * q; a = aBase + s * arc * f;
        ro = Math.min(R0 - 5, outer(f) + 3); tx = -Math.sin(a) * s; ty = Math.cos(a) * s;
        LL = clamp((30 - 3 * j) * (R0 / 155), 14, 30) * (1 - 0.38 * u);
        linePx(ctx, Math.cos(a) * ro, Math.sin(a) * ro, Math.cos(a) * ro + tx * LL, Math.sin(a) * ro + ty * LL,
          j % 2 ? COL.accent2 : COL.rim, (0.68 - 0.06 * j) * (1 - smooth(0.78, 0.995, u)) * life, 2);
      }
    })();

    /* falling ash + amber sparks */
    drawAsh(ctx, fx, u, low, low ? 3 : 10, R * 0.72, 0, 0.30, life);
    for (i = 0; i < (low ? 1 : 3); i++) {
      var sa = aBase + s * arc * (tailT + spanT * (0.25 + 0.25 * i));
      var sr = R * (0.45 + 0.18 * i);
      var rise = 8 + 16 * smooth(0.25, 0.95, u) + 6 * hash(aid + i, 61);
      px(ctx, Math.cos(sa) * sr + 8 * (hash(aid + i, 67) - 0.5), Math.sin(sa) * sr - rise, 2,
        i === 0 ? COL.accent2 : COL.accent, 0.76 * (1 - smooth(0.84, 0.995, u)) * life);
    }

    /* head star + chips (first frame visible) */
    var ha = aBase + s * arc * headT;
    var hr = Math.max(10, Math.min(R0 - 4, outer(headT) - thick(headT) * 0.36));
    var hx = Math.cos(ha) * hr, hy = Math.sin(ha) * hr;
    var hk = 1 - smooth(0, 0.26, u), sLife = 1 - smooth(0.84, 0.998, u);
    var starR = Math.min(16, (low ? 5 : 7) + 4 * hk + R0 * 0.012);
    star4(ctx, hx, hy, starR * 0.75, ha, 0.50 * sLife * (0.5 + 0.5 * life), COL.accent);
    star4(ctx, hx, hy, starR, ha, (0.60 + 0.36 * hk) * sLife * (0.5 + 0.5 * life), COL.accent2);
    for (i = 0; i < (low ? 2 : 4); i++) {
      var ca = ha + s * ((i - 1.5) * 0.07 + 0.05 * u);
      var cr = Math.min(R0 - 4, hr - 1 - (i === 0 ? 2 : 4 + i));
      px(ctx, Math.cos(ca) * cr, Math.sin(ca) * cr, i === 0 ? 4 : 2, i % 2 ? COL.rim : COL.accent2, 0.80 * sLife * life);
    }
    ctx.restore();
  }

  /* ================================================================
   * 3. RING ROUTES
   * ================================================================ */

  /* alter.black.ring — shattered dark burst: 2 torn arcs + radial cracks + black sun */
  function drawBurst(ctx, fx, u, low) {
    var R0 = num(fx.radius, 78); if (!(R0 > 10)) R0 = 78;
    var R = Math.max(8, Math.floor(R0 * 0.94 / G) * G);
    var s = sweepSign(fx), aid = fx.actionId | 0;
    var endFade = 1 - smooth(0.985, 1, u);
    var e = 0.36 + 0.64 * easeOut(u / 0.42);
    var life = (1 - 0.91 * smooth(0.56, 0.985, u)) * endFade;
    if (life <= 0.004) return;
    var rO = Math.max(8, R * e);
    var th = clamp(R0 * 0.14, 4, 12);
    var ang = angleOf(fx) + (0.4 + 0.9 * hash(aid, 3)) * s;
    centerSnap(ctx, fx);
    var z = function () { return 0; };
    var i, j, a, rA, rB, seg;

    /* main torn arc (3.2 rad) */
    var env1 = {
      aBase: ang, s: s, arc: 3.2, R: R,
      outer: function (f) { return Math.min(R0 - 3, rO * (1 + 0.03 * Math.sin(f * 7 + aid))); },
      thick: function (f) {
        var m = Math.pow(Math.sin(PI * clamp(f, 0.02, 0.98)), 0.55);
        return th * (0.22 + 0.78 * m) * (0.55 + 0.45 * f);
      }
    };
    seg = arcSplit(0, 1, [0.28, 0.56, 0.80], 0.018 + 0.048 * smooth(0.30, 0.95, u));
    for (i = 0; i < seg.length; i++) {
      polarRibbon(ctx, env1, seg[i][0], seg[i][1], z, function () { return 1; }, COL.deep, 0.86 * life);
      polarRibbon(ctx, env1, seg[i][0] + 0.004, seg[i][1] - 0.004, function () { return 0.30; }, function () { return 0.86; }, COL.ink, 0.95 * life);
      polarRibbon(ctx, env1, seg[i][0], seg[i][1], z, function () { return 0.06; }, COL.rim, 0.92 * life);
      polarRibbon(ctx, env1, seg[i][0] + 0.01, seg[i][1] - 0.01, function () { return 0.50; }, function () { return 0.64; }, COL.body, 0.70 * life);
    }
    seg = arcSplit(0.48, 0.97, [0.52], 0.020 + 0.03 * smooth(0.3, 0.95, u));
    for (i = 0; i < seg.length; i++) {
      polarRibbon(ctx, env1, seg[i][0], seg[i][1], function () { return 0.60; }, function () { return 0.70; }, COL.core, 0.94 * life);
      polarRibbon(ctx, env1, seg[i][0] + 0.03, seg[i][1] - 0.03, function () { return 0.72; }, function () { return 0.77; }, COL.accent2, 0.72 * life);
    }
    /* short secondary arc, different radius and angle */
    if (!low) {
      var env2 = {
        aBase: ang + s * 1.9, s: s, arc: 1.25, R: R,
        outer: function (f) { return Math.min(R0 - 3, rO * 0.64 * (1 + 0.05 * Math.sin(f * 5 + 1))); },
        thick: function (f) { return th * 0.60 * Math.pow(Math.sin(PI * clamp(f, 0.02, 0.98)), 0.6); }
      };
      seg = arcSplit(0.05, 0.92, [0.48], 0.03);
      for (i = 0; i < seg.length; i++) {
        polarRibbon(ctx, env2, seg[i][0], seg[i][1], z, function () { return 1; }, COL.deep, 0.80 * life);
        polarRibbon(ctx, env2, seg[i][0] + 0.02, seg[i][1] - 0.02, function () { return 0.20; }, function () { return 0.78; }, COL.ink, 0.90 * life);
        polarRibbon(ctx, env2, seg[i][0], seg[i][1], z, function () { return 0.10; }, COL.rim, 0.86 * life);
      }
      polarRibbon(ctx, env2, 0.20, 0.80, function () { return 0.44; }, function () { return 0.56; }, COL.core, 0.80 * life);
    }

    /* jagged radial cracks (4 / 2): ink under-stroke + tone centre */
    var nc = low ? 2 : 4;
    for (j = 0; j < nc; j++) {
      a = ang + 0.6 + (j + 0.45) * TAU / (nc + 1) + 0.14 * hash(aid + j, 11);
      rA = rO * (0.42 + 0.10 * hash(aid + j, 13));
      rB = Math.min(R0 - 3, rO * (0.95 + 0.12 * hash(aid + j, 17)));
      var kink = (hash(aid + j, 19) - 0.5) * 0.14;
      var rm = (rA + rB) * 0.5;
      var p0 = [Math.cos(a) * rA, Math.sin(a) * rA];
      var p1 = [Math.cos(a + kink) * rm, Math.sin(a + kink) * rm];
      var p2 = [Math.cos(a) * rB, Math.sin(a) * rB];
      linePx(ctx, p0[0], p0[1], p1[0], p1[1], COL.ink, 0.92 * life, 4);
      linePx(ctx, p1[0], p1[1], p2[0], p2[1], COL.ink, 0.92 * life, 4);
      linePx(ctx, p0[0], p0[1], p1[0], p1[1], j % 2 ? COL.rim : COL.tone, 0.80 * life, 2);
      linePx(ctx, p1[0], p1[1], p2[0], p2[1], j % 2 ? COL.rim : COL.tone, 0.80 * life, 2);
    }

    /* black sun core: jagged star-polygon + white-hot centre */
    var cr = Math.min(28, Math.max(4, R0 * 0.20 * (0.55 + 0.45 * e)));
    (function () {
      var pts = [], k, an, rad, nn = low ? 8 : 12;
      for (k = 0; k < nn; k++) {
        an = 0.2 * s * u + (k / nn) * TAU;
        rad = cr * (k % 2 === 0 ? 1.0 : 0.58);
        pts.push([Math.cos(an) * rad, Math.sin(an) * rad]);
      }
      fillPoly(ctx, pts, COL.ink, 0.95 * life);
    })();
    var hk = 1 - smooth(0, 0.26, u), sLife = 1 - smooth(0.82, 0.998, u);
    star4(ctx, 0, 0, Math.min(16, (low ? 6 : 8) + 5 * hk + R0 * 0.03), 0.3, (0.66 + 0.34 * hk) * sLife * life, COL.accent2);

    /* ash + amber sparks */
    drawAsh(ctx, fx, u, low, low ? 3 : 8, Math.min(R0 * 0.62, 110), 0, 0.26, life);
    for (i = 0; i < (low ? 1 : 3); i++) {
      a = s * (i / 3) * TAU + 0.5;
      px(ctx, Math.cos(a) * (rO + 4 + 5 * u), Math.sin(a) * (rO + 4 + 5 * u), 2,
        i % 2 ? COL.accent : COL.accent2, 0.80 * (1 - smooth(0.80, 0.995, u)) * life);
    }
    ctx.restore();
  }

  /* alter.black.circleMark — 2s black-sun status mark, 12Hz stepped (corona arcs + eclipse petals) */
  function drawMark(ctx, fx, u, low) {
    var R0 = num(fx.radius, 65); if (!(R0 > 8)) R0 = 65;
    var R = Math.max(8, Math.floor(R0 * 0.90 / G) * G);
    var s = sweepSign(fx), aid = fx.actionId | 0;
    var endFade = 1 - smooth(0.94, 1, u);
    if (endFade <= 0.004) return;
    var step = Math.floor(clamp(u, 0, 0.9999) * 24);   /* 2s x 12Hz */
    var rot = s * (step % 48) * (TAU / 48) * 0.35;
    var flick = low ? 0.76 : (0.82 + 0.14 * hash(aid + step, 5));
    var baseA = (low ? 0.62 : 0.80) * flick * endFade;
    centerSnap(ctx, fx);
    var z = function () { return 0; };
    var i, j;

    /* torn corona: 3 broken arcs at different spans */
    var specs = [[0.0, 1.35], [1.95, 1.10], [3.55, 0.90]];
    for (j = 0; j < specs.length; j++) {
      if (low && j > 0) break;
      var st = rot + specs[j][0] * s;
      var env = (function (st, j) {
        return {
          aBase: st, s: s, arc: specs[j][1], R: R,
          outer: function (f) { return Math.min(R0 - 3, R * 0.88 * (1 + 0.04 * Math.sin(f * 5 + j + step))); },
          thick: function (f) {
            return (9 + 3 * j) * Math.pow(Math.sin(PI * clamp(f, 0.04, 0.96)), 0.55);
          }
        };
      })(st, j);
      polarRibbon(ctx, env, 0.02, 0.98, z, function () { return 1; }, COL.deep, 0.74 * baseA);
      polarRibbon(ctx, env, 0.04, 0.96, function () { return 0.15; }, function () { return 0.86; }, COL.ink, 0.92 * baseA);
      polarRibbon(ctx, env, 0.06, 0.94, function () { return 0.22; }, function () { return 0.60; }, COL.violet, 0.55 * baseA);
      polarRibbon(ctx, env, 0.02, 0.98, z, function () { return 0.10; }, COL.rim, 0.88 * baseA);
      polarRibbon(ctx, env, 0.05, 0.95, function () { return 0.70; }, function () { return 0.80; }, COL.tone, 0.60 * baseA);
      if (j === 0) polarRibbon(ctx, env, 0.52, 0.92, function () { return 0.36; }, function () { return 0.48; }, COL.core, 0.86 * baseA);
    }

    /* eclipse petals: 5 curved black tongues spiralling out */
    var petals = low ? 3 : 5;
    for (j = 0; j < petals; j++) {
      var pa = rot + j * TAU / petals + 0.22;
      var env2 = (function (pa, j) {
        return {
          aBase: pa, s: s, arc: 0.62, R: R,
          outer: function (f) { return R * (0.36 + 0.38 * f + 0.02 * j); },
          thick: function (f) { return R * (0.12 + 0.03 * (j % 2)) * Math.pow(Math.sin(PI * clamp(f, 0.05, 0.95)), 0.65); }
        };
      })(pa, j);
      polarRibbon(ctx, env2, 0.05, 0.94, function () { return 0.10; }, function () { return 0.94; }, COL.deep, 0.82 * baseA);
      polarRibbon(ctx, env2, 0.06, 0.92, function () { return 0.18; }, function () { return 0.78; }, COL.ink, 0.90 * baseA);
      polarRibbon(ctx, env2, 0.08, 0.90, function () { return 0.20; }, function () { return 0.34; }, COL.violet, 0.60 * baseA);
      polarRibbon(ctx, env2, 0.08, 0.90, z, function () { return 0.10; }, COL.rim, 0.74 * baseA);
      if (j === 0) polarRibbon(ctx, env2, 0.55, 0.90, function () { return 0.42; }, function () { return 0.52; }, COL.core, 0.82 * baseA);
      if (j === 2) polarRibbon(ctx, env2, 0.40, 0.80, function () { return 0.80; }, function () { return 0.90; }, COL.accent2, 0.60 * baseA);
    }

    /* centre black sun */
    var cr = Math.min(18, Math.max(3, R * 0.24 * (0.9 + 0.1 * flick)));
    (function () {
      var pts = [], k, an, rad, nn = low ? 8 : 10;
      for (k = 0; k < nn; k++) {
        an = rot + (k / nn) * TAU;
        rad = cr * (k % 2 === 0 ? 1.0 : 0.60);
        pts.push([Math.cos(an) * rad, Math.sin(an) * rad]);
      }
      fillPoly(ctx, pts, COL.black, 0.94 * baseA);
    })();
    star4(ctx, 0, 0, Math.min(11, 5 + R * 0.055 + 2 * flick), rot, 0.90 * baseA, COL.accent2);

    /* 12Hz stepped tick points + sparse ash */
    for (j = 0; j < (low ? 4 : 8); j++) {
      var a = rot + (j / (low ? 4 : 8)) * TAU;
      var rr = Math.min(R0 - 2, R * 0.88 + 3 + (j % 3 === 0 ? 2 : 0));
      px(ctx, Math.cos(a) * rr, Math.sin(a) * rr, j % 2 === 0 ? 2 : 4, j % 3 === 0 ? COL.accent2 : COL.rim,
        (0.50 + 0.34 * hash(aid + step + j, 9)) * endFade);
    }
    drawAsh(ctx, fx, u, low, low ? 1 : 3, R * 0.7, 0, 0.15, endFade);
    ctx.restore();
  }

  /* alter.court.area — 4s thorn-court ground mark (r130): broken thorn arcs + rune ticks + black sun */
  function drawCourt(ctx, fx, u, low) {
    var R0 = num(fx.radius, 130); if (!(R0 > 12)) R0 = 130;
    var R = Math.max(10, Math.floor(R0 * 0.94 / G) * G);
    var s = sweepSign(fx), aid = fx.actionId | 0;
    var endFade = 1 - smooth(0.985, 1, u);
    var life = (1 - 0.50 * smooth(0.90, 0.995, u)) * endFade;
    if (life <= 0.004) return;
    var step = Math.floor(clamp(u, 0, 0.9999) * 96);   /* 4s x 24Hz slow rotation */
    var rot = s * (step % 96) * (TAU / 96) * 0.25;
    var pulse = 0.86 + 0.14 * hash(aid + Math.floor(step / 2), 7);
    centerSnap(ctx, fx);
    var z = function () { return 0; };
    var i, j;

    /* 4 thorn arcs around R*0.86 with sharp gaps */
    var arcs = [[0.00, 1.10], [1.42, 0.95], [2.62, 1.20], [4.08, 0.95]];
    for (j = 0; j < arcs.length; j++) {
      if (low && j > 1) break;
      var a0 = rot + arcs[j][0];
      var env = (function (a0, j) {
        return {
          aBase: a0, s: s, arc: arcs[j][1], R: R,
          outer: function (f) { return Math.min(R0 - 3, R * 0.87 * (1 + 0.025 * Math.sin(f * 7 + j + step))); },
          thick: function (f) { return R * 0.070 * Math.pow(Math.sin(PI * clamp(f, 0.03, 0.97)), 0.5) * (0.9 + 0.1 * pulse); }
        };
      })(a0, j);
      polarRibbon(ctx, env, 0.02, 0.98, z, function () { return 1; }, COL.deep, 0.56 * life);
      polarRibbon(ctx, env, 0.04, 0.96, function () { return 0.12; }, function () { return 0.82; }, COL.ink, 0.86 * life * pulse);
      polarRibbon(ctx, env, 0.02, 0.98, z, function () { return 0.09; }, COL.rim, 0.62 * life);
      if (!low) polarRibbon(ctx, env, 0.08, 0.92, function () { return 0.58; }, function () { return 0.72; }, COL.tone, 0.42 * life);
    }
    /* thorns: short 2px spikes outward along the arc */
    for (j = 0; j < (low ? 4 : 10); j++) {
      var f = (j + 0.5) / 10, a = rot + s * (0.2 + f * 5.2);
      var r0 = R0 * 0.87, r1 = Math.min(R0 - 2, r0 + 6 + 4 * (j % 2));
      linePx(ctx, Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * r1, Math.sin(a) * r1,
        j % 3 === 0 ? COL.accent2 : COL.rim, (0.60 + 0.15 * hash(aid + j, 13)) * life * pulse, 2);
    }
    /* inner rune ticks: 6 small brand diamonds at R*0.55 */
    var ticks = low ? 3 : 6;
    for (j = 0; j < ticks; j++) {
      var ta = rot + 0.35 + (j / 6) * TAU + 0.18 * hash(aid + j, 21);
      var tr = R * (0.52 + 0.06 * hash(aid + j, 23));
      var tx = Math.cos(ta) * tr, ty = Math.sin(ta) * tr;
      var sz = 3 + (j % 2) * 1.5;
      fillPoly(ctx, [[tx + Math.cos(ta) * sz * 1.6, ty + Math.sin(ta) * sz * 1.6], [tx - Math.sin(ta) * sz, ty + Math.cos(ta) * sz],
        [tx - Math.cos(ta) * sz * 1.6, ty - Math.sin(ta) * sz * 1.6], [tx + Math.sin(ta) * sz, ty - Math.cos(ta) * sz]],
        j % 2 ? COL.tone : COL.accent, 0.72 * life * pulse);
    }
    /* centre: jagged black sun + white-hot spark */
    var cr = Math.min(18, Math.max(4, R * 0.15));
    (function () {
      var pts = [], k, an, rad, nn = low ? 8 : 10;
      for (k = 0; k < nn; k++) {
        an = rot * 0.5 + (k / nn) * TAU;
        rad = cr * (k % 2 === 0 ? 1.0 : 0.58);
        pts.push([Math.cos(an) * rad, Math.sin(an) * rad]);
      }
      fillPoly(ctx, pts, COL.black, 0.86 * life);
      star4(ctx, 0, 0, Math.min(10, 4.5 + R * 0.035 + 1.5 * pulse), rot, 0.84 * life * pulse, COL.accent2);
    })();
    /* slow ash motes */
    for (j = 0; j < (low ? 2 : 6); j++) {
      var ma = rot * 0.5 + j * 1.13 + 0.3 * hash(aid + j, 31);
      var mr = R * (0.30 + 0.50 * hash(aid + j, 37)) + 4 * u;
      px(ctx, Math.cos(ma) * mr, Math.sin(ma) * mr, j % 3 === 0 ? 4 : 2, j % 2 ? COL.ash : COL.rim,
        (0.48 + 0.24 * hash(aid + j, 41)) * life);
    }
    ctx.restore();
  }

  /* ================================================================
   * 4. Registrations
   * ================================================================ */
  AFX.register({
    id: 'alter.black.fan', ownerDef: 'alter', kinds: ['black'], shapes: ['fan'],
    match: {}, tier: 'basic', priority: 150,
    replaceStock: true, suppressGlow: true, suppressSwing: true,
    draw: function (ctx, fx, u, low) { drawFan(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'alter.black.npWindup', ownerDef: 'alter', kinds: ['black'], shapes: ['line'],
    match: { widthMax: 8, durMin: 0.34, durMax: 0.46, hitEqEnd: true }, tier: 'np', priority: 154,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    when: function (fx) { var w = num(fx.width, 0); return w >= 5 && w <= 7.5; },
    draw: function (ctx, fx, u, low) { drawMorganWindup(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'alter.black.beamNp', ownerDef: 'alter', kinds: ['black'], shapes: ['line'],
    match: { widthMin: 180 }, tier: 'np', priority: 150,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawExcaliburMorganNp(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'alter.black.lineWide', ownerDef: 'alter', kinds: ['black'], shapes: ['line'],
    match: { widthMin: 60, widthMax: 179.9 }, tier: 'skill', priority: 130,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawTearLine(ctx, fx, u, low, 'wide'); return true; }
  });
  AFX.register({
    id: 'alter.black.lineThin', ownerDef: 'alter', kinds: ['black'], shapes: ['line'],
    match: { widthMax: 59.9 }, tier: 'skill', priority: 120,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawTearLine(ctx, fx, u, low, 'thin'); return true; }
  });
  AFX.register({
    id: 'alter.black.ring', ownerDef: 'alter', kinds: ['black'], shapes: ['ring'],
    match: {}, tier: 'skill', priority: 110,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawBurst(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'alter.black.circleMark', ownerDef: 'alter', kinds: ['black'], shapes: ['circle'],
    match: {}, tier: 'status', priority: 110,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawMark(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'alter.court.area', ownerDef: 'alter', kinds: ['court'], shapes: ['ring'],
    match: {}, tier: 'field', priority: 140,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawCourt(ctx, fx, u, low); return true; }
  });

  root.AllFXHeroesAlter = {
    palette: COL, npPalette: NP_BLACK, routes: 8,
    np: { spec: NP_SPEC, stages: ['seal', 'flash', 'beam', 'ash', 'fracture'], low: 'keeps seal, sword, flash, sheath, core, head, plate' },
    params: { line: LC, fan: { wMax: 0.265, inset: 0.10, body0: 0.13, gap: [0.010, 0.055] } }
  };
})(typeof window !== 'undefined' ? window : globalThis);

 }finally{api.register=reg}
})(window);