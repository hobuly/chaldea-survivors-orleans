// Selected V8 draws only. Retain V6 matching rules and all other draws.
(function(live){
 const chosen=new Set(["jeanne.ward.ring","jeanne.light.ring","jeanne.bell.ring"]),picked=Object.create(null);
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


 /* AllFX hero module - jeanne (璐炲痉) - V8 pixel-grid redraw, pure render.
 * Rendering model: software pixel buffer on a 2px logical grid (1 cell = 2 world px),
 * painter's-algorithm palette fills, nearest-neighbour block blit. No canvas gradients,
 * no antialiased strokes, no RNG, no clock, no state/fx writes.
 * Event geometry follows heroes.js banner/launch/makeFlag/pennant/block/release.
 */
(function (root) {
  'use strict';
  var AFX = root.AllFX;
  if (!AFX || typeof AFX.register !== 'function') throw new Error('jeanne.js: load AllFX core first');
  var TAU = Math.PI * 2, PI = Math.PI;

  /* 14-slot ramp: plum ink -> rust shadow -> gold body -> white-hot, plus cool rim + two accents. */
  var CLR = [null,
    '#1f1019', /* 1  INK      darkest hull / crevice        */
    '#4a2030', /* 2  SHADE    plum occlusion wedge          */
    '#7b3524', /* 3  RUST     deep amber backface           */
    '#b35f2c', /* 4  MID      cloth body shadow side        */
    '#e9a23e', /* 5  GOLD     warm body                     */
    '#ffca68', /* 6  LIT      lit cloth face                */
    '#ffe7a6', /* 7  PALE     near-white warm              */
    '#fff6d6', /* 8  CREAM    hot rim                      */
    '#ffffff', /* 9  WHITE    core                         */
    '#5570b8', /* 10 BLUE_D   cool rim shadow              */
    '#8bb3f0', /* 11 BLUE     cool rim                     */
    '#c4e4ff', /* 12 BLUE_W   pale-blue rim highlight      */
    '#9df2ef', /* 13 CYAN     ~1% specular accent          */
    '#ffb0c4'  /* 14 ROSE     ~1% fold accent              */
  ];
  var INK = 1, SHADE = 2, RUST = 3, MID = 4, GOLD = 5, LIT = 6, PALE = 7, CREAM = 8, WHITE = 9,
      BLUE_D = 10, BLUE = 11, BLUE_W = 12, CYAN = 13, ROSE = 14;

  var CFG = {
    fanFade0: 0.60, fanFade1: 0.985,
    lineFade0: 0.62, lineFade1: 0.985,
    ringFade0: 0.58, ringFade1: 0.985,
    wardFade0: 0.58, wardFade1: 0.985,
    fieldFade0: 0.955, fieldFade1: 1.0
  };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 2.4); }
  function hash(i, k) {
    var h = (Math.imul(i | 0, 374761393) + Math.imul(k | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function frac(v) { return v - Math.floor(v); }
  function seedOf(fx) { return ((fx.actionId | 0) * 0.37 + (fx.seed | 0) * 0.73); }
  function sweepSign(fx) {
    var s = fx.sweep;
    if (s === true) return 1;
    if (s === false) return -1;
    if (typeof s === 'string') {
      s = s.toLowerCase();
      if (s === 'cw' || s === '1' || s === '+1') return 1;
      if (s === 'ccw' || s === '-1') return -1;
    }
    s = +s;
    if (s > 0) return 1;
    if (s < 0) return -1;
    var f = fx.facing;
    if (f === true) return 1;
    if (f === false) return -1;
    f = +f;
    if (f > 0) return 1;
    if (f < 0) return -1;
    return ((fx.actionId | 0) & 1) ? 1 : -1;
  }
  function endFade(u) { return 1 - smooth(0.975, 1.0, u); }
  function reset(ctx) {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
  }

  /* =====================================================================
   * Software pixel buffer. Cell = 2 world px. Opaque palette indices only.
   * ===================================================================== */
  function Pix(x0, y0, x1, y1) {
    this.bx = Math.floor(x0 / 2) * 2;
    this.by = Math.floor(y0 / 2) * 2;
    this.w = Math.max(1, Math.ceil((x1 - this.bx) / 2) + 1);
    this.h = Math.max(1, Math.ceil((y1 - this.by) / 2) + 1);
    this.buf = new Uint8Array(this.w * this.h);
  }
  function pixBox(ox, oy, left, right, top, bottom) {
    return new Pix(ox - left, oy - top, ox + right, oy + bottom);
  }
  Pix.prototype.set = function (ix, iy, c) {
    if (ix >= 0 && iy >= 0 && ix < this.w && iy < this.h) this.buf[iy * this.w + ix] = c;
  };
  Pix.prototype.cx = function (wx) { return Math.floor((wx - this.bx) / 2); };
  Pix.prototype.cy = function (wy) { return Math.floor((wy - this.by) / 2); };
  Pix.prototype.dotW = function (wx, wy, c) { this.set(this.cx(wx), this.cy(wy), c); };
  Pix.prototype.blit = function (ctx, alpha) {
    alpha = clamp(alpha, 0, 1);
    if (alpha <= 0.003) return;
    ctx.save();
    reset(ctx);
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = false;
    var w = this.w, h = this.h, buf = this.buf;
    for (var iy = 0; iy < h; iy++) {
      var row = iy * w, x = 0;
      while (x < w) {
        var c = buf[row + x];
        if (!c) { x++; continue; }
        var x2 = x + 1;
        while (x2 < w && buf[row + x2] === c) x2++;
        ctx.fillStyle = CLR[c];
        ctx.fillRect(this.bx + x * 2, this.by + iy * 2, (x2 - x) * 2, 2);
        x = x2;
      }
    }
    ctx.restore();
  };

  /* world-space polygon fill, scanline, crisp cell edges */
  Pix.prototype.poly = function (pts, c) {
    var n = pts.length;
    if (n < 3 || !c) return;
    var P = new Array(n * 2), miny = 1e9, maxy = -1e9, i, j, x, y;
    for (i = 0; i < n; i++) {
      x = (pts[i][0] - this.bx) / 2; y = (pts[i][1] - this.by) / 2;
      P[i * 2] = x; P[i * 2 + 1] = y;
      if (y < miny) miny = y; if (y > maxy) maxy = y;
    }
    var y0 = Math.max(0, Math.floor(miny - 0.5)), y1 = Math.min(this.h - 1, Math.floor(maxy - 0.5));
    for (var iy = y0; iy <= y1; iy++) {
      var yc = iy + 0.5, xs = [];
      for (i = 0, j = n - 1; i < n; j = i++) {
        var xi = P[i * 2], yi = P[i * 2 + 1], xj = P[j * 2], yj = P[j * 2 + 1];
        if ((yi <= yc && yj > yc) || (yj <= yc && yi > yc)) xs.push(xi + (xj - xi) * (yc - yi) / (yj - yi));
      }
      if (xs.length < 2) continue;
      xs.sort(function (a, b) { return a - b; });
      var row = iy * this.w;
      for (var k = 0; k + 1 < xs.length; k += 2) {
        var a = Math.max(0, Math.ceil(xs[k] - 0.5)), b = Math.min(this.w - 1, Math.ceil(xs[k + 1] - 0.5) - 1);
        for (x = a; x <= b; x++) this.buf[row + x] = c;
      }
    }
  };
  /* dithered polygon: density 0..1 (0.5 = checker), seed for stable per-pixel mask */
  Pix.prototype.polyD = function (pts, c, dens, seed) {
    var n = pts.length;
    if (n < 3 || !c) return;
    var P = new Array(n * 2), miny = 1e9, maxy = -1e9, i, j, x, y;
    for (i = 0; i < n; i++) {
      x = (pts[i][0] - this.bx) / 2; y = (pts[i][1] - this.by) / 2;
      P[i * 2] = x; P[i * 2 + 1] = y;
      if (y < miny) miny = y; if (y > maxy) maxy = y;
    }
    var y0 = Math.max(0, Math.floor(miny - 0.5)), y1 = Math.min(this.h - 1, Math.floor(maxy - 0.5));
    for (var iy = y0; iy <= y1; iy++) {
      var yc = iy + 0.5, xs = [];
      for (i = 0, j = n - 1; i < n; j = i++) {
        var xi = P[i * 2], yi = P[i * 2 + 1], xj = P[j * 2], yj = P[j * 2 + 1];
        if ((yi <= yc && yj > yc) || (yj <= yc && yi > yc)) xs.push(xi + (xj - xi) * (yc - yi) / (yj - yi));
      }
      if (xs.length < 2) continue;
      xs.sort(function (a, b) { return a - b; });
      var row = iy * this.w;
      for (var k = 0; k + 1 < xs.length; k += 2) {
        var a = Math.max(0, Math.ceil(xs[k] - 0.5)), b = Math.min(this.w - 1, Math.ceil(xs[k + 1] - 0.5) - 1);
        for (x = a; x <= b; x++) {
          var on = dens === 0.5 ? (((x + iy + seed) & 1) === 0) : (hash(x * 7919 + iy * 131, seed) < dens);
          if (on) this.buf[row + x] = c;
        }
      }
    }
  };
  /* solid axis rect in world units (snapped to cells) */
  Pix.prototype.rectW = function (x, y, w, h, c) {
    var ix0 = this.cx(x), iy0 = this.cy(y), ix1 = this.cx(x + w - 0.01), iy1 = this.cy(y + h - 0.01);
    for (var iy = Math.max(0, iy0); iy <= Math.min(this.h - 1, iy1); iy++)
      for (var ix = Math.max(0, ix0); ix <= Math.min(this.w - 1, ix1); ix++) this.buf[iy * this.w + ix] = c;
  };
  /* ellipse fill / ring / arc: radii + thickness + angles in world units */
  Pix.prototype.ell = function (cx, cy, rx, ry, t, a0, a1, c, fill) {
    if (!c) return;
    var fx = (cx - this.bx - 2) / 2, fy = (cy - this.by - 2) / 2;
    var rxc = Math.max(0.5, rx / 2), ryc = Math.max(0.5, ry / 2), tc = t / 2;
    var x0 = Math.max(0, Math.floor(fx - rxc - 1)), x1 = Math.min(this.w - 1, Math.ceil(fx + rxc + 1));
    var y0 = Math.max(0, Math.floor(fy - ryc - 1)), y1 = Math.min(this.h - 1, Math.ceil(fy + ryc + 1));
    var full = (a0 == null);
    if (!full && a1 <= a0) a1 += TAU;
    for (var iy = y0; iy <= y1; iy++) {
      var dy = (iy + 0.5 - fy) / ryc; if (dy * dy > 1) continue;
      for (var ix = x0; ix <= x1; ix++) {
        var dx = (ix + 0.5 - fx) / rxc; var rr = dx * dx + dy * dy;
        if (rr > 1) continue;
        if (!fill) {
          var irx = rxc - tc, iry = ryc - tc;
          if (irx > 0 && iry > 0) { var q = (ix + 0.5 - fx) * (ix + 0.5 - fx) / (irx * irx) + (iy + 0.5 - fy) * (iy + 0.5 - fy) / (iry * iry); if (q <= 1) continue; }
        }
        if (!full) {
          var pa = Math.atan2((iy + 0.5 - fy) / ryc, (ix + 0.5 - fx) / rxc);
          var da = ((pa - a0) % TAU + TAU) % TAU;
          if (da > a1 - a0) continue;
        }
        this.buf[iy * this.w + ix] = c;
      }
    }
  };
  Pix.prototype.disc = function (cx, cy, rx, ry, c) { this.ell(cx, cy, rx, ry, 0, null, null, c, true); };
  /* clear a filled ellipse back to transparent cells (ribbon holes) */
  Pix.prototype.cutEll = function (cx, cy, rx, ry) {
    var fx = (cx - this.bx - 2) / 2, fy = (cy - this.by - 2) / 2;
    var rxc = Math.max(0.4, rx / 2), ryc = Math.max(0.4, ry / 2);
    var x0 = Math.max(0, Math.floor(fx - rxc - 1)), x1 = Math.min(this.w - 1, Math.ceil(fx + rxc + 1));
    var y0 = Math.max(0, Math.floor(fy - ryc - 1)), y1 = Math.min(this.h - 1, Math.ceil(fy + ryc + 1));
    for (var iy = y0; iy <= y1; iy++) {
      var dy = (iy + 0.5 - fy) / ryc;
      for (var ix = x0; ix <= x1; ix++) {
        var dx = (ix + 0.5 - fx) / rxc;
        if (dx * dx + dy * dy <= 1) this.buf[iy * this.w + ix] = 0;
      }
    }
  };
  Pix.prototype.ring = function (cx, cy, rx, ry, t, c) { this.ell(cx, cy, rx, ry, t, null, null, c, false); };
  Pix.prototype.arc = function (cx, cy, rx, ry, t, a0, a1, c) { this.ell(cx, cy, rx, ry, t, a0, a1, c, false); };
  Pix.prototype.cellW = function (x, y, cw, ch, c) {
    var ix0 = this.cx(x), iy0 = this.cy(y);
    for (var iy = iy0; iy < iy0 + ch; iy++) for (var ix = ix0; ix < ix0 + cw; ix++) this.set(ix, iy, c);
  };

  /* pixel 4-point spark: 2px-wide arms stepping to a bright core; sizes in cells */
  function spark(p, wx, wy, r, cCore, cArm, cTip) {
    var ix = p.cx(wx), iy = p.cy(wy);
    for (var i = 1; i <= r; i++) {
      var c = i >= r ? cTip : cArm;
      p.set(ix + i, iy, c); p.set(ix - i, iy, c); p.set(ix, iy + i, c); p.set(ix, iy - i, c);
      if (i <= r - 2) { p.set(ix + i, iy + 1, cTip); p.set(ix - i, iy - 1, cTip); }
    }
    p.set(ix, iy, cCore);
    p.set(ix - 1, iy, cCore); p.set(ix + 1, iy, cCore); p.set(ix, iy - 1, cCore); p.set(ix, iy + 1, cCore);
    if (r >= 4) {
      var d = Math.round(r * 0.42);
      p.set(ix + d, iy + d, cTip); p.set(ix - d, iy - d, cTip); p.set(ix + d, iy - d, cTip); p.set(ix - d, iy + d, cTip);
    }
  }
  /* 8-point flare for big moments */
  function flare(p, wx, wy, r, cCore, cArm, cTip) {
    spark(p, wx, wy, r, cCore, cArm, cTip);
    var ix = p.cx(wx), iy = p.cy(wy), d = Math.round(r * 0.62);
    for (var i = 1; i <= d; i++) {
      var s = i >= d - 1;
      p.set(ix + i, iy + i, s ? cTip : cArm); p.set(ix - i, iy - i, s ? cTip : cArm);
      p.set(ix + i, iy - i, s ? cTip : cArm); p.set(ix - i, iy + i, s ? cTip : cArm);
    }
  }

  /* ---------------- pixel stamps (1 char = 1 cell = 2 world px) ---------------- */
  var BMAP = { K: INK, L: LIT, P: PALE, W: WHITE, M: MID, G: GOLD, D: SHADE, R: RUST, B: BLUE, b: BLUE_D, C: CYAN, O: CREAM };
  var BELL_STAMP = [
    '......KKKKK......',
    '.....KLLLLLK.....',
    '....KLLPWPLLK....',
    '....KLLPWPLMK....',
    '...KLLLPWPLMMK...',
    '...KLLLPLLLMMK...',
    '...KLLLPLLLMMK...',
    '..KLLLLPLLLMMMK..',
    '..KLLLLPLLLMMMK..',
    '..KLLLLLLLLMMMK..',
    '.KLLLLLLLLMMMMMK.',
    '.KLLLLLLLLMMMMMK.',
    '.KLLLLLLLLMMMMMK.',
    'KLLLLLLLLLLMMMMMK',
    'KLLPPPPLLLLLMMMMK',
    'KKKKKKKKKKKKKKKKK',
    '.KPPPPPPPPPPPPPK.',
    '..KKKKKKKKKKKKK..',
    '......KWWK.......',
    '......KWWK.......',
    '......KWPK.......',
    '.......KK........'
  ];
  var CROSS_STAMP = [
    '....P....',
    '...PLP...',
    '....P....',
    '..P.P.P..',
    '.PPPLPPP.',
    '..P.P.P..',
    '....P....',
    '....P....',
    '...PLP...',
    '....P....'
  ];
  var DIAMOND_STAMP = [
    '..P..',
    '.PLP.',
    'PLWLP',
    '.PLP.',
    '..P..'
  ];
  function stamp(p, wx, wy, rows, map, sc) {
    sc = sc || 1;
    var cols = 0, i;
    for (i = 0; i < rows.length; i++) if (rows[i].length > cols) cols = rows[i].length;
    var ix0 = Math.round((wx - p.bx) / 2 - cols * sc / 2), iy0 = Math.round((wy - p.by) / 2 - rows.length * sc / 2);
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r], off = Math.floor((cols - row.length) / 2) * sc;
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c); if (ch === '.' || ch === ' ') continue;
        var col = map[ch]; if (!col) continue;
        for (var sy = 0; sy < sc; sy++) for (var sx = 0; sx < sc; sx++)
          p.set(ix0 + off + c * sc + sx, iy0 + r * sc + sy, col);
      }
    }
  }
  function bellMap(echo) {
    if (!echo) return BMAP;
    return { K: INK, L: GOLD, P: LIT, W: WHITE, M: MID, G: GOLD, D: SHADE, R: RUST, B: BLUE, b: BLUE_D, C: CYAN, O: PALE };
  }
  function diamond(p, wx, wy, sc, map) { stamp(p, wx, wy, DIAMOND_STAMP, map || { P: PALE, L: LIT, W: WHITE }, sc || 1); }
  function crossMark(p, wx, wy, sc, map) { stamp(p, wx, wy, CROSS_STAMP, map || { P: GOLD, L: PALE, W: WHITE }, sc || 1); }


  /* small helper: stamp a short run of 2px cells along a direction (cloth whisker / ray) */
  function cellRun(p, x, y, dx, dy, n, col, col2, len) {
    var l = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / l, uy = dy / l;
    for (var i = 0; i < n; i++) p.cellW(x + ux * i * (len || 2), y + uy * i * (len || 2), (i === n - 1) ? 1 : 1, 1, (i === n - 1 && col2) ? col2 : col);
  }

  /* =====================================================================
   * 1) sweep.fan - big cloth crescent (R = 148*rangeMul, arc PI, 0.28s)
   *    A3 read: thin white-edged leading blade, hot outer core, off-set folds
   *    sliding toward the head, a second page peeling outward, cloth chips.
   * ===================================================================== */
  function sweepFan(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R0 = +fx.radius; if (!(R0 > 20)) R0 = 148;
    var arc = +fx.arc; if (!(arc > 0)) arc = PI; if (arc > PI + 0.001) arc = PI;
    var ang = +fx.angle; if (!isNum(ang)) ang = 0;
    var ox = +fx.x, oy = +fx.y; if (!isNum(ox)) ox = 0; if (!isNum(oy)) oy = 0;
    var R = R0, s = sweepSign(fx), ph = seedOf(fx);
    var headT = 0.44 + 0.56 * easeOut(clamp(u / 0.24, 0, 1));
    var tailT = 0.40 * easeOut(clamp((u - 0.06) / 0.55, 0, 1));
    var close = smooth(0.60, 0.97, u);
    tailT = Math.min(headT - 0.26, tailT + 0.20 * close);
    if (tailT < 0) tailT = 0;
    var span = headT - tailT; if (span < 0.10) return true;
    var life = (1 - 0.86 * smooth(0.60, 0.985, u)) * endFade(u);
    if (life <= 0.004) return true;
    var ext = R * 1.06 + 28;
    var p = new Pix(ox - ext, oy - ext, ox + ext, oy + ext);
    var aBase = ang - s * arc * 0.5;
    var fl = u * PI * 6.0;
    var curl = 0.055 * Math.sin(u * PI * 2.4 + ph * 0.3);
    function rel(r) { return tailT + span * r; }
    function rcAt(q) { var r = clamp((q - tailT) / span, 0, 1); return R * (0.745 + 0.030 * Math.sin(q * 8.2 - fl + ph) + curl * r * r * 2.0); }
    function thAt(q) { var r = clamp((q - tailT) / span, 0, 1); var prof = Math.pow(Math.max(0, Math.sin(PI * r)), 0.72); return R * (0.014 + 0.196 * prof * (1 - 0.50 * close)); }
    function pt(q, t, rcF, thF) {
      var a = aBase + s * arc * q;
      var rc = (rcF || rcAt)(q), th = (thF || thAt)(q);
      var rr = rc + (0.5 - t) * th;
      return [ox + Math.cos(a) * rr, oy + Math.sin(a) * rr];
    }
    function band(q0, q1, t0, t1, c) {
      if (c == null || q1 <= q0 + 0.0004) return;
      var n = Math.max(3, Math.min(60, Math.ceil(Math.abs(q1 - q0) * arc * R / 5)));
      var out = [], i, q, ta, tb;
      for (i = 0; i <= n; i++) { q = q0 + (q1 - q0) * i / n; ta = typeof t0 === 'function' ? t0(q) : t0; out.push(pt(q, ta)); }
      for (i = n; i >= 0; i--) { q = q0 + (q1 - q0) * i / n; tb = typeof t1 === 'function' ? t1(q) : t1; out.push(pt(q, tb)); }
      p.poly(out, c);
    }
    function region(qt, c) { var out = []; for (var i = 0; i < qt.length; i++) out.push(pt(qt[i][0], qt[i][1])); p.poly(out, c); }

    /* secondary page: starts hidden under the main cloth and peels outward as u grows */
    var sep = R * (0.012 + 0.105 * easeOut(clamp((u - 0.10) / 0.55, 0, 1)));
    var q2a = rel(0.12 + 0.10 * easeOut(clamp(u / 0.4, 0, 1)));
    var q2b = rel(0.90);
    if (q2b > q2a + 0.02) {
      function rc2(q) { return rcAt(q) + thAt(q) * 0.5 + sep; }
      function th2(q) { return R * 0.050 * (0.25 + 0.75 * Math.sin(PI * clamp((q - q2a) / (q2b - q2a), 0, 1))); }
      function band2(q0, q1, t0, t1, c) {
        var n = 22, out = [], i, q;
        for (i = 0; i <= n; i++) { q = q0 + (q1 - q0) * i / n; out.push(pt(q, t0, rc2, th2)); }
        for (i = n; i >= 0; i--) { q = q0 + (q1 - q0) * i / n; out.push(pt(q, t1, rc2, th2)); }
        p.poly(out, c);
      }
      band2(q2a, q2b, 0, 1, INK);
      band2(q2a + 0.004, q2b - 0.004, 0.10, 0.92, low ? LIT : GOLD);
      band2(q2a + 0.008, q2b - 0.012, 0.10, 0.42, low ? CREAM : PALE);
      band2(q2a + 0.012, q2b - 0.02, 0.11, 0.25, low ? PALE : CREAM);
      band2(q2a + 0.02, q2b - 0.030, 0.84, 0.97, BLUE_W);
      var h2 = pt(q2b - 0.004, 0.22, rc2, th2);
      spark(p, h2[0], h2[1], low ? 2 : 4, WHITE, PALE, GOLD);
    }

    /* peeled-back inner whiskers trailing behind the tail (separate cloth strips) */
    var nW = low ? 2 : 3;
    for (var wj = 0; wj < nW; wj++) {
      var kk = (u - 0.14 - wj * 0.05) / 0.62;
      if (kk <= 0 || kk >= 1) continue;
      var qs = tailT + 0.02 + wj * 0.012;
      var sp0 = pt(qs, 0.55 + wj * 0.12);
      var angT = aBase + s * arc * qs - s * 0.55;
      var dr = R * (0.03 + 0.10 * kk) + kk * 7;
      var sx = sp0[0] + Math.cos(angT) * dr, sy = sp0[1] + Math.sin(angT) * dr;
      cellRun(p, sx, sy, Math.cos(angT + s * 0.18), Math.sin(angT + s * 0.18), low ? 3 : 5, GOLD, PALE);
      cellRun(p, sx + 2, sy + 2, Math.cos(angT + s * 0.18), Math.sin(angT + s * 0.18), low ? 2 : 4, LIT, CREAM);
    }

    /* main hull + body volumes */
    band(tailT, headT, 0, 1, INK);
    band(tailT + span * 0.012, headT, 0.07, 0.95, GOLD);
    band(tailT + span * 0.02, headT, 0.58, 0.985, RUST);
    band(tailT + span * 0.05, headT, 0.82, 1, SHADE);
    /* white-gold core band: slow taper from tail into a hot outer ridge, then thinner at the head */
    band(rel(0.10), headT, function (q) { return 0.16 + 0.035 * Math.sin(q * 10.5 - fl + ph); },
      function (q) { var r = (q - tailT) / span; return 0.50 - 0.16 * smooth(0.72, 1, r); }, LIT);
    band(rel(0.24), headT, function (q) { return 0.185 + 0.030 * Math.sin(q * 10.5 - fl + ph); },
      function (q) { return 0.36 - 0.07 * smooth(0.78, 1, (q - tailT) / span); }, PALE);
    band(rel(0.42), headT, function (q) { return 0.205 + 0.022 * Math.sin(q * 10.5 - fl + ph); },
      function (q) { return 0.285 - 0.04 * smooth(0.80, 1, (q - tailT) / span); }, low ? PALE : CREAM);
    band(rel(0.58), headT, 0.228, 0.252, low ? CREAM : WHITE);
    /* outer hot cut edge, broken; thin leading blade near the head */
    band(rel(0.34), rel(0.60), 0, 0.052, CREAM);
    band(rel(0.66), rel(0.86), 0, 0.045, PALE);
    band(rel(0.895), headT, 0, 0.060, CREAM);
    band(rel(0.925), headT, 0, 0.032, WHITE);
    band(rel(0.945), headT, 0.10, 0.92, CREAM);
    band(rel(0.965), headT, 0.24, 0.80, PALE);
    band(rel(0.982), headT, 0.34, 0.64, WHITE);

    /* oblique folds: two dark wedges with ink slit + pale ridge, sliding toward the head as the cloth closes */
    if (!low) {
      var foldR = [0.30 + 0.16 * u, 0.62 + 0.14 * u];
      for (var fi = 0; fi < foldR.length; fi++) {
        var rf = foldR[fi]; if (rf < 0.05 || rf > 0.98) continue;
        var qf = rel(rf), qs2 = span * 0.018;
        region([[qf - qs2 * 1.2, 0.08], [qf + qs2 * 0.9, 0.22], [qf - qs2 * 2.6, 0.92], [qf - qs2 * 4.4, 0.88]], SHADE);
        region([[qf - qs2 * 0.4, 0.14], [qf + qs2 * 0.6, 0.24], [qf - qs2 * 2.0, 0.62], [qf - qs2 * 2.7, 0.56]], INK);
        region([[qf + qs2 * 0.9, 0.18], [qf + qs2 * 2.5, 0.26], [qf + qs2 * 0.1, 0.70], [qf - qs2 * 1.2, 0.62]], PALE);
        var ad = pt(qf + qs2 * 0.7, 0.32);
        p.dotW(ad[0], ad[1], fi ? CYAN : ROSE);
      }
    }
    /* heraldic cross */
    if (span > 0.40) {
      var cp = pt(rel(0.52), 0.43);
      crossMark(p, cp[0], cp[1], 1, { P: low ? PALE : GOLD, L: PALE });
    }
    /* cool inner rim, broken runs which drift with the cloth */
    if (!low) {
      var coolR = [0.22, 0.36, 0.50, 0.65, 0.79];
      for (var ci = 0; ci < coolR.length; ci++) {
        var r0c = coolR[ci] + 0.04 * Math.sin(fl * 0.5 + ci);
        var q0c = rel(Math.max(0.04, r0c)), q1c = rel(Math.min(0.97, r0c + 0.060));
        band(q0c, q1c, 0.905, 0.972, ci % 2 ? BLUE : BLUE_W);
      }
    }
    /* stepped ragged edge clusters that travel slightly along the edge with the cloth */
    var nEdge = low ? 8 : 22;
    for (var ei = 0; ei < nEdge; ei++) {
      var er = 0.05 + 0.90 * (ei / (nEdge - 1)) + 0.010 * Math.sin(ei * 2.2 + ph + fl * 0.35);
      if (er < 0.03 || er > 0.985) continue;
      var qe = rel(er);
      var eo = pt(qe, -0.038), ein = pt(qe + span * 0.010, 1.042);
      p.cellW(eo[0], eo[1], (ei % 4 === 0) ? 2 : 1, 1, ei % 5 === 0 ? WHITE : (ei % 2 ? PALE : LIT));
      p.cellW(ein[0], ein[1], (ei % 3 === 0) ? 2 : 1, 1, ei % 3 === 0 ? BLUE_W : (ei % 2 ? RUST : SHADE));
    }
    /* head: flare + small forward spokes */
    var hp = pt(rel(0.986), 0.30);
    var hk = 1 - smooth(0.0, 0.24, u);
    spark(p, hp[0], hp[1], low ? 4 : 6 + (hk > 0.5 ? 1 : 0), WHITE, PALE, GOLD);
    var ha = Math.atan2(hp[1] - oy, hp[0] - ox);
    if (!low) {
      for (var si = -1; si <= 1; si += 2) {
        var ra2 = ha + si * 0.28;
        p.cellW(hp[0] + Math.cos(ra2) * 9, hp[1] + Math.sin(ra2) * 9, 2, 1, PALE);
        p.cellW(hp[0] + Math.cos(ra2) * 14, hp[1] + Math.sin(ra2) * 14, 1, 1, LIT);
      }
    }
    /* cloth chips shed tangentially from the outer edge, fixed paths */
    var nChip = low ? 2 : 6;
    for (var hi = 0; hi < nChip; hi++) {
      var r0h = 0.16 + hi * 0.125;
      var kk2 = (u - 0.14 - hi * 0.04) / 0.64;
      if (kk2 <= 0 || kk2 >= 1) continue;
      var cc = pt(rel(r0h), -0.02);
      var ca = aBase + s * arc * rel(r0h) + s * 0.38 * kk2;
      var len = 2 + (hi % 3) * 2;
      cellRun(p, cc[0] + Math.cos(ca) * kk2 * 9, cc[1] + Math.sin(ca) * kk2 * 9, Math.cos(ca), Math.sin(ca), len, hi % 2 ? PALE : LIT, CREAM);
    }
    p.blit(ctx, life);
    return true;
  }

  /* =====================================================================
   * 2) sweep.line - 鏃楁壂: three overlapping cloth folds streaming along the
   *    sweep direction. No pole/rod silhouette. Top fold leads, mid/bottom lag,
   *    each opens top-to-bottom, has a curved billowing front, traveling waves,
   *    oblique dark folds and torn tail strips dragging along the tangent.
   *    real: W = 160 default (224/320/...), length 183..406, 0.25s.
   * ===================================================================== */
  function sweepLine(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var x = +fx.x, y = +fx.y, x2 = +fx.x2, y2 = +fx.y2;
    if (!isNum(x2) || !isNum(y2)) { x2 = x + 240; y2 = y; }
    var dx = x2 - x, dy = y2 - y, L = Math.sqrt(dx * dx + dy * dy);
    if (!(L > 2)) return false;
    var Wd = +fx.width; if (!(Wd > 4)) Wd = 160;
    var ux = dx / L, uy = dy / L, vx = -uy, vy = ux;
    var ph = seedOf(fx);
    var life = (1 - 0.86 * smooth(0.60, 0.985, u)) * endFade(u);
    if (life <= 0.004) return true;
    var padY = Wd * 0.5 + 30;
    var minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
    for (var k = 0; k < 4; k++) {
      var lx = (k & 1) ? L + 40 : -52, ly = (k & 2) ? padY : -padY;
      var wx = x + ux * lx + vx * ly, wy = y + uy * lx + vy * ly;
      if (wx < minx) minx = wx; if (wx > maxx) maxx = wx; if (wy < miny) miny = wy; if (wy > maxy) maxy = wy;
    }
    var p = new Pix(minx, miny, maxx, maxy);
    function W(lx, ly) { return [x + ux * lx + vx * ly, y + uy * lx + vy * ly]; }
    function lpoly(pts, c) { var a = []; for (var i = 0; i < pts.length; i++) a.push(W(pts[i][0], pts[i][1])); p.poly(a, c); }
    function lrect(lx, ly, w, h, c) { lpoly([[lx, ly], [lx + w, ly], [lx + w, ly + h], [lx, ly + h]], c); }

    var head = L * (0.30 + 0.70 * easeOut(clamp(u / 0.24, 0, 1)));
    var closing = smooth(0.62, 0.96, u);
    var bands = [
      { p: 0, cy: -0.205, hh: 0.165, lenF: 0.96, xhF: 1.00, delay: 0.00, face: CREAM, sh: GOLD, hi: WHITE, mid: PALE, lo: GOLD },
      { p: 1, cy: 0.000, hh: 0.185, lenF: 0.90, xhF: 0.965, delay: 0.05, face: LIT, sh: RUST, hi: PALE, mid: CREAM, lo: GOLD },
      { p: 2, cy: 0.205, hh: 0.165, lenF: 0.83, xhF: 0.925, delay: 0.10, face: GOLD, sh: RUST, hi: LIT, mid: GOLD, lo: RUST }
    ];
    if (low) {
      /* low keeps all three folds (silhouette) with a single face + shadow colour each */
      bands[0].face = CREAM; bands[0].sh = GOLD;
      bands[1].face = LIT; bands[1].sh = RUST;
      bands[2].face = RUST; bands[2].sh = SHADE;
    }
    var waveSpeed = u * 8.0;

    /* 1) torn tail strips behind every fold, drifting along the tangent as they detach */
    for (var ti = 0; ti < bands.length; ti++) {
      var bd = bands[ti];
      var op = easeOut(clamp((u - bd.delay) / 0.28, 0, 1));
      var xhp = head * bd.xhF;
      var plen = Math.max(16, xhp * bd.lenF * (0.30 + 0.70 * op));
      var xtail = Math.max(2, xhp - plen);
      var cyw = bd.cy * Wd;
      var hhw = bd.hh * Wd;
      var nStrip = low ? 1 : 2;
      for (var js = 0; js < nStrip; js++) {
        var sepB = closing * (5 + js * 3);
        var y0 = cyw + (js ? 0.32 : -0.28) * hhw;
        var s0x = xtail - 1 - sepB - js * 3;
        var tl = Math.max(4, Wd * (0.20 + 0.06 * js) * (0.5 + 0.5 * op) * (1 - 0.45 * closing));
        var wv = Math.sin(u * PI * 3 + js * 1.4 + ti) * hhw * 0.48;
        var y1 = y0 + (js ? 0.34 : -0.22) * hhw + wv + closing * (js ? 9 : -6);
        var sw = Math.max(4, hhw * 0.52);
        lpoly([[s0x + 3, y0 - sw * 0.5], [s0x - tl * 0.5, (y0 + y1) * 0.5 - sw * 0.42 + 2], [s0x - tl, y1 - sw * 0.22], [s0x - tl * 0.72, y1 + sw * 0.16], [s0x - tl * 0.9, y1 + sw * 0.5], [s0x - tl * 0.4, (y0 + y1) * 0.5 + sw * 0.38], [s0x + 3, y0 + sw * 0.5]], INK);
        lpoly([[s0x, y0 - sw * 0.32], [s0x - tl * 0.48, (y0 + y1) * 0.5 - sw * 0.26 + 2], [s0x - tl * 0.86, y1 - sw * 0.08], [s0x - tl * 0.62, y1 + sw * 0.18], [s0x - tl * 0.4, (y0 + y1) * 0.5 + sw * 0.22], [s0x, y0 + sw * 0.32]], ti === 0 ? CREAM : (ti === 1 ? LIT : GOLD));
        if (!low) lpoly([[s0x - tl * 0.30, (y0 + y1) * 0.5 - sw * 0.20], [s0x - tl * 0.60, (y0 + y1) * 0.5 + hhw * 0.05], [s0x - tl * 0.40, (y0 + y1) * 0.5 + sw * 0.16], [s0x - tl * 0.22, (y0 + y1) * 0.5 + sw * 0.10]], bd.sh);
      }
    }

    /* 2) draw folds bottom -> top so the top fold casts a dark seam onto the next */
    var order = [2, 1, 0];
    for (var oi = 0; oi < order.length; oi++) {
      (function (bd) {
        var pidx = bd.p;
        var op = easeOut(clamp((u - bd.delay) / 0.28, 0, 1));
        var xhp = head * bd.xhF;
        var plen = Math.max(18, xhp * bd.lenF * (0.30 + 0.70 * op));
        var xtail = Math.max(2, xhp - plen);
        var cyw = bd.cy * Wd, hhw = bd.hh * Wd;
        var amp = Wd * (0.030 + 0.018 * Math.sin(u * PI * 2.2 + pidx)) * (0.5 + 0.5 * op);
        var bow = plen * 0.17 * (0.45 + 0.55 * op) * (1 - 0.35 * closing);
        var cbowS = (bd.p === 0 ? 1 : bd.p === 1 ? 0.75 : 0.5);
        var qw = 0, tw = 0;
        function P(q, t) {
          q = clamp(q, 0, 1); t = clamp(t, -1, 1);
          var q2 = q;
          var wav = amp * Math.sin(q2 * PI * (1.7 + 0.25 * pidx) + pidx * 1.9 + ph * 0.8 - waveSpeed) * (0.25 + 0.75 * q2);
          var droop = Wd * 0.020 * Math.sin(u * PI * 2.1 + pidx * 1.3 + ph) * q2 * q2;
          var xq = xtail + plen * q2 + bow * q2 * q2 * q2 * (0.55 - 0.95 * t * t) * cbowS;
          var yq = cyw + hhw * t * (0.86 + 0.14 * q2) + wav * (0.35 + 0.65 * q2) + droop * (t * 0.4 + 0.6);
          return W(xq, yq);
        }
        function fband(q0, q1, t0, t1, c) {
          if (q1 <= q0 + 0.003 || !c) return;
          var n = Math.max(3, Math.min(44, Math.ceil((q1 - q0) * plen / 4)));
          var out = [], i, q, tt;
          for (i = 0; i <= n; i++) { q = q0 + (q1 - q0) * i / n; tt = typeof t0 === 'function' ? t0(q) : t0; out.push(P(q, tt)); }
          for (i = n; i >= 0; i--) { q = q0 + (q1 - q0) * i / n; tt = typeof t1 === 'function' ? t1(q) : t1; out.push(P(q, tt)); }
          p.poly(out, c);
        }
        function freg(qt, c) { var out = []; for (var i = 0; i < qt.length; i++) out.push(P(qt[i][0], qt[i][1])); p.poly(out, c); }
        /* hull + body + deep shadow */
        fband(0, 1, -1, 1, INK);
        fband(0.008, 0.996, -0.92, 0.94, bd.face);
        if (low) {
          fband(0.012, 0.992, 0.34, 0.97, bd.sh);
          /* a single hot leading edge keeps the direction readable in low */
          fband(0.93, 0.995, -0.90, 0.86, bd.p === 2 ? LIT : CREAM);
        } else {
          /* upper light band (off-centre, thicker toward the leading edge) */
          fband(0.02, 0.996, -0.92, function (q) { return -0.42 + 0.12 * Math.sin(q * 6.0 - ph + waveSpeed * 0.25 + pidx); }, bd.mid);
          fband(0.06, 0.994, -0.92, -0.56, bd.hi);
          fband(0.30, 0.992, -0.88, -0.62, CREAM);
          fband(0.008, 0.990, 0.46, 0.98, bd.sh);
          fband(0.03, 0.985, 0.74, 1.0, pidx === 0 ? RUST : SHADE);
          /* grazing specular on the top edge of the top fold, cool bounce on the bottom fold */
          if (pidx === 0) {
            fband(0.20, 0.42, -0.985, -0.84, WHITE);
            fband(0.50, 0.67, -0.985, -0.86, CREAM);
            fband(0.76, 0.90, -0.985, -0.86, WHITE);
          }
          if (pidx === 2) {
            fband(0.18, 0.30, 0.86, 0.99, BLUE_W);
            fband(0.40, 0.50, 0.90, 0.995, BLUE);
            fband(0.62, 0.72, 0.86, 0.98, BLUE_W);
            fband(0.82, 0.90, 0.88, 0.99, BLUE);
          }
          /* oblique folds sliding along the cloth toward the head */
          var foldQs = [0.26 + 0.18 * u + 0.06 * pidx, 0.56 + 0.16 * u - 0.03 * pidx];
          for (var fi2 = 0; fi2 < foldQs.length; fi2++) {
            var qf = foldQs[fi2]; if (qf < 0.08 || qf > 0.93) continue;
            var wid = 0.030 + 0.014 * pidx;
            freg([[qf - wid * 0.5, -0.62], [qf + wid * 0.55, -0.30], [qf - wid * 0.25, 0.91], [qf - wid * 1.2, 0.86]], bd.sh);
            freg([[qf + wid * 0.05, -0.52], [qf + wid * 0.48, -0.24], [qf - wid * 0.08, 0.52], [qf - wid * 0.45, 0.46]], INK);
            freg([[qf + wid * 0.70, -0.44], [qf + wid * 1.25, -0.16], [qf + wid * 0.45, 0.58], [qf + wid * 0.08, 0.48]], PALE);
            if (!(fi2 === 0 && pidx === 2)) { var ad2 = P(qf + wid * 0.65, 0.12); p.dotW(ad2[0], ad2[1], (pidx + fi2) & 1 ? CYAN : ROSE); }
          }
          /* heraldic cross on the middle fold */
          if (pidx === 1) {
            var cpt2 = P(0.70, -0.04);
            crossMark(p, cpt2[0], cpt2[1], 1, { P: GOLD, L: PALE });
          }
          /* stepped edge pixels: top and bottom hem, travelling in q */
          for (var ei = 0; ei < 12; ei++) {
            var eq = 0.06 + 0.88 * (ei / 11) + 0.02 * Math.sin(ei * 2.1 + ph + pidx * 1.7 + u * 4);
            var eo = P(eq, (ei % 2) ? 1.055 : -1.055);
            var ec = pidx === 0 ? ((ei % 3 === 0) ? WHITE : (ei % 2 ? PALE : LIT)) : (pidx === 1 ? ((ei % 3 === 0) ? BLUE_W : (ei % 2 ? PALE : LIT)) : ((ei % 3 === 0) ? BLUE_W : (ei % 2 ? RUST : SHADE)));
            p.cellW(eo[0], eo[1], (ei % 4 === 0) ? 2 : 1, 1, ec);
          }
        }
        /* leading edge: bright cut blocks on each fold (staggered) */
        fband(0.955, 0.996, -0.86, -0.20, (pidx === 2) ? LIT : CREAM);
        fband(0.972, 0.996, 0.02, 0.54, (pidx === 0) ? WHITE : PALE);
        /* trailing underside lip gives each fold a thin plastic shadow line on the next fold */
        fband(0.02, 0.98, 0.90, 0.965, pidx === 2 ? SHADE : RUST);
      })(bands[order[oi]]);
    }

    /* 3) torn strips flying off the tail / bottom hem, fixed paths; they follow the sweep tangent */
    var nCh = low ? 3 : 9;
    for (var ci = 0; ci < nCh; ci++) {
      var ck = (u - 0.20 - (ci % 5) * 0.05) / 0.52;
      if (ck <= 0 || ck >= 1) continue;
      var bdc = bands[ci % 3];
      var cyc = bdc.cy * Wd + ((ci % 3) - 1) * Wd * 0.075;
      var startX = head * bdc.xhF * 0.35 - 10 + ci * L * 0.025;
      var cxp = startX - ck * (24 + ci * 3) + Math.sin(ck * 5 + ci) * 6;
      var cyp = cyc + ((ci % 2) ? 1 : -1) * ck * (8 + (ci % 3) * 4) + Math.sin(ci * 1.7 + u * 6) * 4;
      var cc = W(cxp, cyp);
      cellRun(p, cc[0], cc[1], -ux + vx * 0.35 * ((ci % 2) ? 1 : -1), -uy + vy * 0.35 * ((ci % 2) ? 1 : -1), 2 + (ci % 3), ci % 3 === 0 ? PALE : (ci % 3 === 1 ? LIT : BLUE_W), CREAM);
    }
    /* 4) a small white glint at the leading corner of the top fold, riding with the head */
    var gl = W(head * 0.995, -Wd * 0.30);
    spark(p, gl[0], gl[1], low ? 2 : 3 + (u < 0.3 ? 1 : 0), WHITE, PALE, GOLD);
    p.blit(ctx, life);
    return true;
  }


  /* =====================================================================
   * 3) sweep.ring - three cloth banners of DIFFERENT arc lengths/orbits swirl
   *    around the caster; open, rotate, curl, thin at the tail, tear to strips.
   *    real: R 166 (rally 132), t+0.28s
   * ===================================================================== */
  function sweepRing(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 12)) R = 166;
    var ox = +fx.x, oy = +fx.y; if (!isNum(ox)) ox = 0; if (!isNum(oy)) oy = 0;
    var ph = seedOf(fx), s = sweepSign(fx);
    var rr = R * (0.65 + 0.25 * easeOut(clamp(u / 0.32, 0, 1)));
    var life = (1 - 0.87 * smooth(0.58, 0.985, u)) * endFade(u);
    if (life <= 0.004) return true;
    var ext = R * 1.08 + 22;
    var p = new Pix(ox - ext, oy - ext, ox + ext, oy + ext);
    var rot = ph * 0.25 + s * (0.04 + u * 1.15);
    var closing = smooth(0.62, 0.97, u);
    var spans = [1.76, 1.36, 1.04];
    var orbits = [0.800, 0.865, 0.725];
    var armTh = [1.0, 0.82, 0.66];
    var armGap = TAU / 3;

    /* ground anchor: broken ellipse arcs spinning slowly under the airborne banners */
    var gy = oy + R * 0.30;
    for (var gi = 0; gi < (low ? 2 : 3); gi++) {
      var gsp = PI * 0.62, ga0 = s * u * 0.9 + ph * 0.3 + gi * (TAU / 3) + 0.15;
      p.arc(ox + 1.5, gy + 3, rr * 0.56, rr * 0.20, 7, ga0, ga0 + gsp, INK);
      p.arc(ox, gy, rr * 0.56, rr * 0.20, 3.5, ga0, ga0 + gsp, gi === 1 ? BLUE_W : GOLD);
    }

    /* inner cool wisps turning the other way, growing and thinning */
    if (!low) {
      for (var wi = 0; wi < 2; wi++) {
        var wA0 = ph * 0.5 - s * (0.5 + u * 0.7) + wi * PI + 0.25;
        var wLen = 0.55 + 0.55 * easeOut(u / 0.45);
        var wRc = rr * (0.33 + 0.10 * wi + 0.05 * u);
        var wHw = rr * 0.036 * (1 - wi * 0.18) * (1 - 0.35 * closing);
        var n = 24, ptsO = [], ptsI = [], q, hw, a;
        for (var i = 0; i <= n; i++) {
          q = i / n; a = wA0 + s * wLen * q;
          hw = wHw * (0.16 + 0.84 * Math.sin(PI * clamp(q * 0.94 + 0.04, 0, 1)));
          ptsO.push([ox + Math.cos(a) * (wRc + hw), oy + Math.sin(a) * (wRc + hw)]);
          ptsI.push([ox + Math.cos(a) * (wRc - hw), oy + Math.sin(a) * (wRc - hw)]);
        }
        p.poly(ptsO.concat(ptsI.slice().reverse()), INK);
        p.poly(ptsO.slice(3, 18).concat(ptsI.slice(3, 18).reverse()), wi ? BLUE_D : BLUE_D);
        p.poly(ptsO.slice(4, 15).concat(ptsI.slice(11, 16).reverse()), wi ? BLUE : BLUE_W);
      }
    }

    for (var k = 0; k < 3; k++) {
      var aStart = rot + k * armGap + k * 18 * 0.01;
      var spanK = spans[k];
      var headVis = 0.52 + 0.48 * easeOut(clamp((u - k * 0.04) / 0.24, 0, 1));
      var tailVis = (0.38 + 0.04 * k) * easeOut(clamp((u - 0.06 - k * 0.03) / 0.58, 0, 1)) + 0.16 * closing;
      if (tailVis > headVis - 0.24) tailVis = headVis - 0.24;
      if (tailVis < 0) tailVis = 0;
      var vis = headVis - tailVis;
      var bend = 0.045 * Math.sin(u * PI * 2.4 + k * 1.6 + ph * 0.3);
      var fl = u * 9.0 + k * 1.7;
      var orbit = orbits[k] + 0.02 * Math.sin(u * PI * 1.5 + k);
      function wrap(q, t) {
        var rRel = clamp(q, 0, 1);
        var ang = aStart + s * spanK * (tailVis + vis * rRel);
        var prof = Math.pow(Math.max(0, Math.sin(PI * clamp(rRel, 0, 1))), 0.74);
        var rcK = rr * (orbit + 0.028 * Math.sin(rRel * 5.0 - fl + ph + k) + bend * rRel * rRel * 2.2);
        var thK = rr * (0.014 + 0.190 * prof * (1 - 0.52 * closing)) * armTh[k];
        var rad = rcK + (0.5 - t) * thK;
        return [ox + Math.cos(ang) * rad, oy + Math.sin(ang) * rad];
      }
      function band(q0, q1, t0, t1, c) {
        if (q1 <= q0 + 0.004 || !c) return;
        var n2 = Math.max(3, Math.min(30, Math.ceil((q1 - q0) * 22)));
        var out = [], j2, qq, tt;
        for (j2 = 0; j2 <= n2; j2++) { qq = q0 + (q1 - q0) * j2 / n2; tt = typeof t0 === 'function' ? t0(qq) : t0; out.push(wrap(qq, tt)); }
        for (j2 = n2; j2 >= 0; j2--) { qq = q0 + (q1 - q0) * j2 / n2; tt = typeof t1 === 'function' ? t1(qq) : t1; out.push(wrap(qq, tt)); }
        p.poly(out, c);
      }
      function reg(qt, c) { var out = []; for (var j2 = 0; j2 < qt.length; j2++) out.push(wrap(qt[j2][0], qt[j2][1])); p.poly(out, c); }

      /* trailing tatters peeling off the tail */
      var nT = low ? 1 : 2;
      for (var tj = 0; tj < nT; tj++) {
        var sw = wrap(0.02, tj ? 0.62 : 0.30);
        var sa = aStart + s * spanK * (tailVis - 0.02) - s * (0.35 + 0.25 * tj) * (0.3 + 0.7 * closing);
        var srad = rr * (orbit - 0.04 - 0.07 * closing) * (1 + 0.03 * tj);
        var sd = R * (0.028 + 0.040 * closing + 0.012 * tj);
        var stx = sw[0] - Math.sin(aStart) * 0 + Math.cos(sa + s * PI * 0.5) * sd, sty = sw[1] + Math.sin(sa + s * PI * 0.5) * sd;
        cellRun(p, stx, sty, Math.cos(sa), Math.sin(sa), low ? 3 : 5, tj ? LIT : GOLD, PALE);
        cellRun(p, stx + 2, sty + 2, Math.cos(sa + s * 0.16), Math.sin(sa + s * 0.16), low ? 2 : 4, tj ? PALE : LIT, CREAM);
      }

      /* hull / body / shadow */
      band(0, 1, 0, 1, INK);
      band(0.012, 0.996, 0.08, 0.93, GOLD);
      band(0.020, 0.992, 0.56, 0.985, RUST);
      band(0.040, 0.985, 0.82, 1, SHADE);
      /* white-gold core towards the outer side, fading into a thin leading blade */
      band(0.10, 1, function (q) { return 0.15 + 0.30 * (1 - q) * (1 - q) * (1 - q) + 0.03 * Math.sin(q * 12 - fl); },
        function (q) { return 0.48 - 0.18 * smooth(0.75, 1, q); }, LIT);
      band(0.22, 1, function (q) { return 0.18 + 0.02 * Math.sin(q * 12 - fl); },
        function (q) { return 0.36 - 0.08 * smooth(0.80, 1, q); }, low ? CREAM : PALE);
      band(0.38, 1, function (q) { return 0.205 + 0.012 * Math.sin(q * 12 - fl); },
        function (q) { return 0.288 - 0.05 * smooth(0.82, 1, q); }, low ? PALE : CREAM);
      band(0.52, 1, 0.230, 0.253, low ? CREAM : WHITE);
      /* leading cut face */
      band(0.90, 1, 0.05, 0.90, CREAM);
      band(0.945, 1, 0.14, 0.80, PALE);
      band(0.976, 1, 0.24, 0.62, WHITE);

      /* folds sliding toward the head, unique phase per arm */
      if (!low) {
        var fr = [0.30 + 0.16 * u + 0.04 * k, 0.60 + 0.14 * u];
        for (var fi = 0; fi < fr.length; fi++) {
          var rq = fr[fi]; if (rq < 0.08 || rq > 0.94) continue;
          var dq = 0.022 + 0.01 * fi;
          reg([[rq - dq, 0.08], [rq + dq, 0.20], [rq + dq * 0.15, 0.92], [rq - dq * 1.4, 0.88]], SHADE);
          reg([[rq + dq * 0.2, 0.12], [rq + dq * 1.0, 0.22], [rq + dq * 0.38, 0.55], [rq - dq * 0.1, 0.48]], INK);
          reg([[rq + dq * 1.2, 0.16], [rq + dq * 2.6, 0.25], [rq + dq * 1.1, 0.68], [rq + dq * 0.36, 0.58]], PALE);
          var ad = wrap(rq + dq * 1.0, 0.30); p.dotW(ad[0], ad[1], (k + fi) & 1 ? CYAN : ROSE);
        }
        /* cool inner rim dashes */
        for (var ci = 0; ci < 3; ci++) {
          var rc0 = 0.26 + ci * 0.19 + 0.03 * Math.sin(fl * 0.6 + ci + k);
          band(rc0, rc0 + 0.055, 0.905, 0.972, ci % 2 ? BLUE : BLUE_W);
        }
        var cpp = wrap(0.55 + 0.05 * k, 0.46);
        crossMark(p, cpp[0], cpp[1], 1, { P: GOLD, L: PALE });
      }
      /* stepped edge clusters moving along the rim */
      var nE = low ? 5 : 12;
      for (var ei = 0; ei < nE; ei++) {
        var er = 0.06 + 0.88 * (ei / (nE - 1)) + 0.02 * Math.sin(ei * 2.2 + ph + k + u * 5);
        if (er < 0.03 || er > 0.97) continue;
        var eo = wrap(er, -0.04), en = wrap(er + 0.015, 1.045);
        p.cellW(eo[0], eo[1], (ei % 4 === 0) ? 2 : 1, 1, ei % 4 === 0 ? WHITE : (ei % 2 ? PALE : LIT));
        p.cellW(en[0], en[1], (ei % 3 === 0) ? 2 : 1, 1, ei % 3 === 0 ? BLUE_W : (ei % 2 ? RUST : SHADE));
      }
      /* head spark */
      var hpt = wrap(0.988, 0.28);
      spark(p, hpt[0], hpt[1], low ? 3 : 5, WHITE, PALE, GOLD);
    }

    /* shed cloth whiskers: 6 fixed paths following the local tangent, drifting outward */
    var nCh = low ? 2 : 6;
    for (var hi = 0; hi < nCh; hi++) {
      var kk = (u - 60 * 0.0028 - hi * 0.045) / 0.60;
      if (kk <= 0 || kk >= 1) continue;
      var arm = hi % 3;
      var aa = rot + arm * armGap + s * spans[arm] * (0.55 + 0.25 * kk) + s * kk * 0.42;
      var dd = rr * (orbits[arm] + 0.05 + 0.10 * kk) + R * 0.02;
      var c0 = [ox + Math.cos(aa) * dd, oy + Math.sin(aa) * dd];
      cellRun(p, c0[0], c0[1], Math.cos(aa + s * 0.5), Math.sin(aa + s * 0.5), 2 + (hi % 3), hi % 3 === 0 ? PALE : (hi % 3 === 1 ? LIT : BLUE_W), CREAM);
    }
    p.blit(ctx, life);
    return true;
  }

  /* =====================================================================
   * 4) light.ring - bloom in four beats: core flare collapses while curved
   *    light petals unfurl/rotate; halo expands thinning and breaking; hot tips
   *    peel into curved feathers. real R 74/71, 0.28s.
   * ===================================================================== */
  function lightRing(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 10)) R = 74;
    R *= 1.22; /* visual size only */
    var ox = +fx.x, oy = +fx.y; if (!isNum(ox)) ox = 0; if (!isNum(oy)) oy = 0;
    var ph = seedOf(fx), s = sweepSign(fx);
    var bloom = easeOut(clamp(u / 0.26, 0, 1));
    var rr = R * (0.46 + 0.52 * bloom);
    var life = (1 - 0.87 * smooth(0.58, 0.985, u)) * endFade(u);
    if (life <= 0.004) return true;
    var ext = R * 1.16 + 22;
    var p = new Pix(ox - ext, oy - ext, ox + ext, oy + ext);
    var rot = ph * 0.35 + s * (0.10 + u * 0.52);
    var n = low ? 6 : 8;
    var i;

    /* curved petals: geometry changes every frame (curl grows, petals shoot out then retract) */
    for (i = 0; i < n; i++) {
      var a0 = rot + i * TAU / n + 0.10;
      var longP = (i % 2 === 0);
      var curLen = rr * (longP ? 0.98 : 0.72);
      var semi = (0.40 + 0.52 * bloom);
      var len = R * 0.08 + (curLen - R * 0.08) * semi;
      var r0 = rr * 0.10;
      var w0 = rr * (longP ? 0.150 : 0.100);
      var bendDir = (i % 2 === 0) ? 1 : -0.75;
      var bend = s * bendDir * (0.30 + 0.85 * smooth(0.04, 0.72, u)) * 1.15;
      var NS = 7, CL = [], NL = [], HF = [], j;
      for (j = 0; j <= NS; j++) {
        var ss = j / NS;
        var ll = r0 + (len - r0) * ss;
        var angJ = a0 + bend * Math.pow(ss, 1.45);
        var ca = Math.cos(angJ), sa = Math.sin(angJ);
        CL.push([ox + ca * ll, oy + sa * ll]);
        NL.push([-sa, ca]);
        HF.push(w0 * Math.pow(Math.sin(PI * (0.06 + 0.88 * ss)), 0.62) * (0.62 + 0.38 * ss));
      }
      function wing(c0, c1, col) {
        var A = [], B = [];
        for (var j2 = 0; j2 <= NS; j2++) {
          var cA = (typeof c0 === 'function') ? c0(j2 / NS) : c0;
          var cB = (typeof c1 === 'function') ? c1(j2 / NS) : c1;
          A.push([CL[j2][0] + NL[j2][0] * HF[j2] * cA, CL[j2][1] + NL[j2][1] * HF[j2] * cA]);
          B.push([CL[j2][0] + NL[j2][0] * HF[j2] * cB, CL[j2][1] + NL[j2][1] * HF[j2] * cB]);
        }
        p.poly(A.concat(B.reverse()), col);
      }
      wing(-1.05, 1.05, INK);
      wing(-0.82, 0.82, longP ? GOLD : LIT);
      wing(-0.80, -0.14, low ? CREAM : PALE);
      wing(-0.68, -0.34, longP ? CREAM : PALE);
      if (!low) {
        wing(-0.42, -0.20, WHITE);
        wing(0.22, 0.82, longP ? RUST : GOLD);
        wing(0.52, 0.80, longP ? BLUE_W : BLUE);
      } else {
        wing(0.28, 0.82, longP ? RUST : GOLD);
      }
      /* broken hot tip: two cells detached when the petal starts to peel */
      var tipCell = [CL[NS][0] + NL[NS][0] * HF[NS] * 0.4 + Math.cos(a0 + s * 0.4) * R * 0.03 * smooth(.45, .9, u),
        CL[NS][1] + NL[NS][1] * HF[NS] * 0.4 + Math.sin(a0 + s * 0.4) * R * 0.03 * smooth(.45, .9, u)];
      p.cellW(tipCell[0], tipCell[1], 2, 1, WHITE);
    }

    /* outer halo: 8 arcs expand, thin, and break (spans shrink with u) */
    var hN = low ? 5 : 8;
    var spanFrac = 0.70 - 0.24 * smooth(0.30, 0.92, u);
    var haloT = 9 - 4 * smooth(0.25, 0.9, u);
    for (i = 0; i < hN; i++) {
      var ha0 = rot * 0.7 + i * TAU / hN + 0.16 + 0.16 * smooth(0.3, 0.9, u) * (i % 2 ? 1 : -1);
      var hsp = (TAU / hN) * spanFrac;
      var hR = rr * 1.0;
      p.arc(ox, oy, hR, hR, haloT, ha0, ha0 + hsp, (i % 3 === 0) ? CREAM : ((i % 3 === 1) ? LIT : PALE));
      if (!low) p.arc(ox, oy, hR * 0.86, hR * 0.86, 3, ha0 + 0.26, ha0 + hsp - 0.16, i % 2 ? BLUE_W : GOLD);
    }
    /* inner cool ring: longer coherent dashes turning opposite, thinning out */
    if (!low) {
      for (i = 0; i < 5; i++) {
        var a2 = -rot * 0.55 + i * TAU / 5 + 0.3;
        p.arc(ox, oy, rr * 0.47, rr * 0.47, 4, a2, a2 + 0.60 - 0.20 * smooth(.5, .9, u), i % 2 ? BLUE : BLUE_W);
      }
    }
    /* hot collapse: the centre flare is biggest in the first frames, then shrinks to a star */
    var hot = 1 - smooth(0.0, 0.24, u);
    flashC(p, ox, oy, low ? 6 + Math.round(2 * hot) : 7 + Math.round(4 * hot), low ? 2 : 3, WHITE, CREAM, PALE, LIT);
    /* 4 diagonal sparks flying outward, trailing small cells */
    for (i = 0; i < 4; i++) {
      var sa2 = rot + PI / 4 + i * PI / 2;
      var dk = easeOut(clamp((u - 0.04) / 0.65, 0, 1));
      var dp = [ox + Math.cos(sa2) * rr * (0.24 + 0.52 * dk), oy + Math.sin(sa2) * rr * (0.24 + 0.52 * dk)];
      spark(p, dp[0], dp[1], low ? 2 : 2 + (dk < 0.4 ? 1 : 0), WHITE, i % 2 ? PALE : BLUE_W, i % 2 ? LIT : BLUE);
      if (dk < 0.95) {
        var tp = [ox + Math.cos(sa2) * rr * (0.20 + 0.52 * dk), oy + Math.sin(sa2) * rr * (0.20 + 0.52 * dk)];
        p.cellW(tp[0], tp[1], 1, 1, i % 2 ? CREAM : BLUE_W);
      }
    }
    /* 4 curved light feathers peeling off the petals after the bloom (tangential) */
    if (!low) {
      for (i = 0; i < 4; i++) {
        var fk = (u - 0.22 - i * 0.045) / 0.60;
        if (fk <= 0 || fk >= 1) continue;
        var fa = rot + PI / 4 + i * PI / 2;
        var fr0 = rr * (0.55 + 0.34 * fk);
        var sx = ox + Math.cos(fa) * fr0, sy = oy + Math.sin(fa) * fr0;
        var ta2 = fa + s * (0.55 + 0.5 * fk);
        cellRun(p, sx, sy, Math.cos(ta2), Math.sin(ta2), 5, i % 2 ? PALE : CREAM, WHITE);
        cellRun(p, sx - Math.cos(ta2) * 3, sy - Math.sin(ta2) * 3, Math.cos(ta2 - s * 0.5), Math.sin(ta2 - s * 0.5), 3, LIT, PALE);
      }
    }
    /* six shed chips, fixed radial starts, walking outward */
    var nCh = low ? 2 : 6;
    for (i = 0; i < nCh; i++) {
      var ck = (u - 0.18 - i * 0.045) / 0.55;
      if (ck <= 0 || ck >= 1) continue;
      var cang = ph + i * 2.39996 + 0.2, cd = rr * (0.72 + 0.30 * ck);
      p.cellW(ox + Math.cos(cang) * cd, oy + Math.sin(cang) * cd, (i % 2) ? 2 : 1, (i % 3 === 0) ? 2 : 1,
        i % 3 === 0 ? BLUE_W : (i % 3 === 1 ? PALE : LIT));
    }
    p.blit(ctx, life);
    return true;
  }
  /* 8-point block flare with cardinal + diagonal arms; r, d in cells */
  function flashC(p, wx, wy, r, d, cCore, cArm, cTip, cDiag) {
    var ix = p.cx(wx), iy = p.cy(wy), i;
    for (i = 1; i <= r; i++) {
      var c = i >= r ? cTip : cArm;
      p.set(ix + i, iy, c); p.set(ix - i, iy, c); p.set(ix, iy + i, c); p.set(ix, iy - i, c);
      if (i <= r - 2) { p.set(ix + i, iy + 1, cTip); p.set(ix - i, iy - 1, cTip); }
    }
    for (i = 1; i <= d; i++) {
      p.set(ix + i, iy + i, i >= d - 1 ? cTip : cDiag); p.set(ix - i, iy - i, i >= d - 1 ? cTip : cDiag);
      p.set(ix + i, iy - i, i >= d - 1 ? cTip : cDiag); p.set(ix - i, iy + i, i >= d - 1 ? cTip : cDiag);
    }
    p.set(ix, iy, cCore);
    if (r >= 3) {
      p.set(ix - 1, iy, cCore); p.set(ix + 1, iy, cCore); p.set(ix, iy - 1, cCore); p.set(ix, iy + 1, cCore);
    }
  }

  /* =====================================================================
   * 5) light.line
   *    W<=16: gaze needle 125x4, 0.75s - fast launch, hot head, streaming tail,
   *           then the afterglow retracts to the tip.
   *    W>16 : bound light 266x92, 0.25s - the whole bundle TRAVELS: opens,
   *           converges on one moving head, then the side shafts peel away.
   * ===================================================================== */
  function lightLine(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var x = +fx.x, y = +fx.y, x2 = +fx.x2, y2 = +fx.y2;
    if (!isNum(x2) || !isNum(y2)) { x2 = x + 240; y2 = y; }
    var dx = x2 - x, dy = y2 - y, L = Math.sqrt(dx * dx + dy * dy);
    if (!(L > 2)) return false;
    var Wd = +fx.width; if (!(Wd > 1)) Wd = 38;
    var ux = dx / L, uy = dy / L, vx = -uy, vy = ux;
    var ph = seedOf(fx);
    var life = (1 - 0.88 * smooth(0.60, 0.985, u)) * endFade(u);
    if (life <= 0.004) return true;
    var padY = Math.max(28, Wd * 0.55 + 18);
    var minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
    for (var k = 0; k < 4; k++) {
      var lx = (k & 1) ? L + 36 : -28, ly = (k & 2) ? padY : -padY;
      var wx = x + ux * lx + vx * ly, wy = y + uy * lx + vy * ly;
      if (wx < minx) minx = wx; if (wx > maxx) maxx = wx; if (wy < miny) miny = wy; if (wy > maxy) maxy = wy;
    }
    var p = new Pix(minx, miny, maxx, maxy);
    function W(lx, ly) { return [x + ux * lx + vx * ly, y + uy * lx + vy * ly]; }
    function lpoly(pts, c) { var a = []; for (var i = 0; i < pts.length; i++) a.push(W(pts[i][0], pts[i][1])); p.poly(a, c); }
    function lround(cx, cy, rx, ry, t, a0, a1, c) {
      /* small arcs in the rotated local frame (circle -> circle; we simply draw local arcs when the frame is near-axis) */
      var w0 = W(cx, cy); p.arc(w0[0], w0[1], Math.abs(rx), Math.abs(ry), t, a0, a1, c);
    }

    if (Wd <= 16) {
      /* ---------------- needle ---------------- */
      var grow = easeOut(clamp(u / 0.16, 0, 1));
      var headN = Math.min(L, L * (0.12 + 0.88 * grow));
      var x0n = L * (0.02 + 0.82 * smooth(0.46, 0.95, u));
      if (x0n > headN - 3) x0n = headN - 3;
      var lenN = headN - x0n;
      var hot = 1 - smooth(0.18, 0.50, u);
      var maxT = Math.max(6.5, Wd * 1.35 + 5) * (0.55 + 0.45 * grow);
      function thickAt(q) { return 1.5 + maxT * Math.pow(clamp(q, 0, 1), 0.85) * (0.82 + 0.18 * Math.sin(q * PI)); }
      function lens(q0, q1, tScale, col) {
        var pts = [], n2 = 14, i2, q2;
        for (i2 = 0; i2 <= n2; i2++) { q2 = q0 + (q1 - q0) * i2 / n2; pts.push([x0n + lenN * q2, -thickAt(q2) * tScale]); }
        for (i2 = n2; i2 >= 0; i2--) { q2 = q0 + (q1 - q0) * i2 / n2; pts.push([x0n + lenN * q2, thickAt(q2) * tScale]); }
        lpoly(pts, col);
      }
      if (lenN > 5) {
        lens(0, 1, 1.0, INK);
        lens(0.02, 0.995, 0.76, GOLD);
        lpoly([[x0n + 3, -2], [headN - 4, -thickAt(1) * 0.60], [headN - 3, -1], [x0n + 3, -1]], PALE);
        lens(0.04, 0.99, 0.42, LIT);
        lpoly([[x0n + lenN * 0.18, -thickAt(0.18) * 0.30], [headN - 6, -thickAt(1) * 0.34], [headN - 6, thickAt(1) * 0.14], [x0n + lenN * 0.18, thickAt(0.18) * 0.16]], CREAM);
        lpoly([[x0n + lenN * 0.32, -thickAt(0.32) * 0.16], [headN - 10, -thickAt(1) * 0.18], [headN - 10, thickAt(1) * 0.06], [x0n + lenN * 0.32, thickAt(0.32) * 0.08]], WHITE);
        if (!low) {
          /* returning light: cool dashes on the lower flank drift backwards with time */
          for (var d = 0; d < 5; d++) {
            var qd = frac(d * 0.21 - u * 0.55 + 0.2);
            var xa = x0n + lenN * qd, xb = Math.min(headN - 8, xa + lenN * 0.09);
            if (xb > xa + 2) lpoly([[xa, thickAt(0.6) * 0.80], [xb, thickAt(0.8) * 0.80], [xb, thickAt(0.8) * 0.98], [xa, thickAt(0.6) * 0.98]], (d & 1) ? BLUE_W : CYAN);
          }
          /* dorsal / ventral fins peel backward as speed builds */
          for (var f = 0; f < 2; f++) {
            var fxq = 0.56 + f * 0.17, fxp = x0n + lenN * fxq, fyh = thickAt(fxq);
            var flap = (0.55 + 0.45 * grow) * (1 - 0.35 * smooth(.6, .9, u));
            lpoly([[fxp, -fyh], [fxp - lenN * 0.05, -fyh - (f ? 8 : 11) * flap], [fxp - lenN * 0.11, -fyh - (f ? 5 : 7) * flap], [fxp + lenN * 0.04, -fyh + 2]], f ? PALE : CREAM);
            lpoly([[fxp, fyh * 0.7], [fxp - lenN * 0.04, fyh + (f ? 5 : 7) * flap], [fxp - lenN * 0.09, fyh + (f ? 3 : 4) * flap], [fxp + lenN * 0.03, fyh * 0.7]], BLUE_W);
          }
          /* speed streaks slipping backward above and below the shaft */
          for (var st = 0; st < 3; st++) {
            var spos = frac(st / 3 + u * 1.8);
            var sxr = x0n + lenN * spos;
            if (sxr < x0n + 4 || sxr > headN - 12) continue;
            var slen = 12 + st * 4;
            lpoly([[sxr, (st % 2 ? 1 : -1) * (9 + st * 2)], [Math.min(headN - 6, sxr + slen), (st % 2 ? 1 : -1) * (7 + st * 2)], [Math.min(headN - 6, sxr + slen), (st % 2 ? 1 : -1) * (7 + st * 2) + 2], [sxr, (st % 2 ? 1 : -1) * (9 + st * 2) + 2]], st % 2 ? PALE : CREAM);
          }
        }
      }
      /* origin gather: small arcs + shrinking star in the first frames, then a faint ring tick */
      var of = 1 - smooth(0.0, 0.28, u);
      if (of > 0.04) {
        var o0 = W(4, 0);
        p.arc(o0[0], o0[1], 9 + 5 * of, 10 + 5 * of, 3, -1.9, -0.85, LIT);
        p.arc(o0[0], o0[1], 9 + 5 * of, 10 + 5 * of, 3, 0.85, 1.9, GOLD);
        spark(p, o0[0], o0[1], low ? 2 : 2 + Math.round(2 * of), WHITE, PALE, GOLD);
      }
      /* tip: flare while the head is under force, then spread darts and settle */
      var tip = W(headN, 0);
      spark(p, tip[0], tip[1], low ? 4 : 4 + Math.round(3 * hot), WHITE, hot > 0.3 ? CREAM : PALE, GOLD);
      if (!low) {
        for (var qd2 = 0; qd2 < 4; qd2++) {
          var tk = frac(u * 1.4 + qd2 / 4);
          var ty = (qd2 - 1.5) * 4 + Math.sin(qd2 * 1.7 + ph) * 3;
          var tx = headN + 5 + tk * 12;
          if (tx < L + 12) lpoly([[tx, ty], [tx + 6, ty + (qd2 % 2 ? 1 : -1)], [tx + 6, ty + (qd2 % 2 ? 1 : -1) + 2], [tx, ty + 2]], qd2 % 2 ? PALE : CREAM);
        }
        if (hot > 0.2) {
          for (var t2 = -1; t2 <= 1; t2 += 2) {
            var ta2 = Math.atan2(uy, ux) + t2 * 0.33;
            p.cellW(x + Math.cos(ta2) * (headN + 9), y + Math.sin(ta2) * (headN + 9), 2, 1, PALE);
          }
        }
      }
      /* floating dust (fixed lanes) */
      for (var qd3 = 0; qd3 < (low ? 1 : 4); qd3++) {
        var qk = (u - 0.18 - qd3 * 0.09) / 0.6;
        if (qk <= 0 || qk >= 1) continue;
        var dp = W(x0n + lenN * frac(qd3 * 0.27 + 0.2) , (qd3 % 2 ? 1 : -1) * (7 + qd3 * 2) - qk * 4);
        p.cellW(dp[0], dp[1], 1, 1, qd3 % 2 ? PALE : BLUE_W);
      }
      p.blit(ctx, life);
      return true;
    }

    /* ---------------- bound light bundle ---------------- */
    var headB = L * (0.11 + 0.89 * easeOut(clamp(u / 0.22, 0, 1)));
    var closeB = smooth(0.54, 0.96, u);
    var openB = easeOut(clamp(u / 0.20, 0, 1));
    var trailLen = L * (0.34 + 0.52 * openB) * (1 - 0.78 * closeB);
    var tailX = Math.max(0, headB - trailLen);
    var spread = 0.42 + 0.58 * openB;
    var half = Wd * 0.49;
    var hotB = 1 - smooth(0.16, 0.46, u);
    var defs = low ? [
      { fr: -0.58, tf: 0.20, lag: 0.10, face: GOLD, top: LIT, side: BLUE, core: false },
      { fr: 0, tf: 0.30, lag: 0, face: PALE, top: CREAM, side: null, core: true },
      { fr: 0.58, tf: 0.20, lag: 0.10, face: GOLD, top: LIT, side: RUST, core: false }
    ] : [
      { fr: -0.60, tf: 0.16, lag: 0.12, face: GOLD, top: LIT, side: BLUE, core: false },
      { fr: 0.60, tf: 0.15, lag: 0.14, face: GOLD, top: LIT, side: RUST, core: false },
      { fr: -0.32, tf: 0.19, lag: 0.06, face: LIT, top: PALE, side: BLUE_W, core: false },
      { fr: 0.32, tf: 0.18, lag: 0.08, face: LIT, top: PALE, side: RUST, core: false },
      { fr: 0, tf: 0.30, lag: 0, face: PALE, top: CREAM, side: null, core: true }
    ];
    for (var di = 0; di < defs.length; di++) {
      var df = defs[di];
      var hi = headB * (1 - df.lag * 0.40);
      var lo = Math.max(tailX + df.lag * 6, 2);
      var tlen = hi - lo;
      if (tlen < 10) continue;
      var th0 = Math.max(5, Wd * df.tf) * (0.45 + 0.55 * openB);
      var th1 = Math.max(2.0, th0 * 0.20);
      var y0s = df.fr * half * spread;
      var bendK = (df.fr === 0) ? 0 : (df.fr > 0 ? 1 : -1) * (0.16 + 0.10 * u) * (1 - closeB);
      var NS = 8, Ls = [], Rs = [];
      for (var j = 0; j <= NS; j++) {
        var ss = j / NS;
        var xx = lo + tlen * ss;
        var yy = y0s * Math.pow(1 - ss, 1.35) + bendK * Wd * Math.sin(PI * ss) * (0.5 + 0.5 * ss);
        var hfw = th0 * 0.5 * (1 - 0.80 * ss) + th1 * 0.5;
        Ls.push([xx, yy - hfw]); Rs.push([xx, yy + hfw]);
      }
      lpoly(Ls.concat(Rs.slice().reverse()), INK);
      /* face inset */
      var Ls2 = [], Rs2 = [], Ls3 = [], Rs3 = [];
      for (var j3 = 0; j3 <= NS; j3++) {
        var s3 = j3 / NS, xx3 = lo + 3 + (tlen - 6) * s3;
        var yy3 = y0s * Math.pow(1 - s3, 1.35) + bendK * Wd * Math.sin(PI * s3) * (0.5 + 0.5 * s3);
        var hf3 = (th0 * 0.5 * (1 - 0.80 * s3) + th1 * 0.5) * 0.68;
        Ls2.push([xx3, yy3 - hf3]); Rs2.push([xx3, yy3 + hf3]);
        Ls3.push([xx3, yy3 - hf3]); Rs3.push([xx3, yy3 + hf3 * 0.08]);
      }
      lpoly(Ls2.concat(Rs2.slice().reverse()), df.face);
      lpoly(Ls3.concat(Rs3.slice().reverse()), df.top);
      if (df.side) lpoly(Rs3.concat(Rs2.slice().reverse()), df.side);
      if (df.core) {
        var cL = [], cR = [];
        for (var j4 = 0; j4 <= NS; j4++) {
          var s4 = 0.12 + 0.78 * j4 / NS, x4 = lo + tlen * s4;
          var y4 = y0s * Math.pow(1 - s4, 1.35) + bendK * Wd * Math.sin(PI * s4) * (0.5 + 0.5 * s4);
          var h4 = Math.max(0.7, th0 * 0.10 * (1 - 0.5 * s4));
          cL.push([x4, y4 - h4]); cR.push([x4, y4 + h4]);
        }
        lpoly(cL.concat(cR.slice().reverse()), WHITE);
      } else if (!low) {
        /* pale inner stripe on interior shafts */
        lpoly(Ls3.slice(1, NS - 1).concat(Ls2.slice(1, NS - 1).reverse()), PALE);
      }
    }
    /* moving head: hit flare (big early, expanding later) + forward darts */
    var hp = W(headB, 0);
    flashC(p, hp[0], hp[1], low ? 5 : 6 + Math.round(3 * hotB), low ? 2 : 3, WHITE, CREAM, PALE, LIT);
    var fwd = low ? 3 : 6;
    for (var fd = 0; fd < fwd; fd++) {
      var fy = (fd - (fwd - 1) / 2) * (Wd * 0.085);
      var fk2 = frac(u * 1.7 + fd / fwd);
      var fx0 = headB + 4 + fk2 * 14;
      var fl = 8 + (fd % 2) * 5 - 4 * fk2;
      if (fx0 < L + 14) {
        var f0 = W(Math.min(L + 4, fx0), fy * 0.45), f1 = W(Math.min(L + 20, fx0 + fl), fy * 0.75);
        p.cellW(f0[0], f0[1], 2, 1, fd % 2 ? PALE : WHITE);
        p.cellW(f1[0], f1[1], 1, 1, fd % 2 ? CREAM : LIT);
      }
    }
    /* source gather: an origin star whose ring expands while the bundle leaves */
    var so = 1 - smooth(0.0, 0.32, u);
    var bx = W(0, 0);
    spark(p, bx[0], bx[1], low ? 2 : 2 + Math.round(2 * so), WHITE, PALE, GOLD);
    if (!low) {
      var oX = W(1, 0); p.arc(oX[0], oX[1], 10 + 14 * (1 - so), 10 + 14 * (1 - so), 3, -2.6, -0.6, PALE);
      p.arc(oX[0], oX[1], 10 + 14 * (1 - so), 10 + 14 * (1 - so), 3, 0.6, 2.6, GOLD);
    }
    /* cool rim dashes along the corridor, drifting back as the packet travels */
    if (!low) {
      for (var dn = 0; dn < 5; dn++) {
        var tdn = frac(dn / 5 - u * 0.9 + 0.1);
        var dxn = tailX + (headB - tailX) * tdn;
        var yoff = half * (0.84 - 0.20 * tdn);
        var da2 = W(dxn, yoff), db2 = W(Math.min(headB - 8, dxn + 14), yoff * 0.86);
        p.cellW(da2[0], da2[1], 3, 1, dn % 2 ? BLUE : BLUE_W);
        p.cellW(db2[0], db2[1], 2, 1, dn % 2 ? PALE : CREAM);
      }
    }
    /* sparks shaken off the head, streaming back through the converging shafts */
    var nSp = low ? 3 : 8;
    for (var sp = 0; sp < nSp; sp++) {
      var sk = (u - 0.14 - sp * 0.035) / 0.52;
      if (sk <= 0 || sk >= 1) continue;
      var sxp = headB - sk * (22 + sp * 4) - 6;
      if (sxp < tailX - 16) continue;
      var sxpp = ((sp / Math.max(1, nSp - 1)) - 0.5) * Wd * 0.94 * (0.5 + 0.5 * openB) + sk * ((sp % 2) ? 7 : -7);
      var spt = W(sxp, sxpp);
      cellRun(p, spt[0], spt[1], -ux + vx * ((sp % 2) ? 0.3 : -0.3), -uy + vy * ((sp % 2) ? 0.3 : -0.3), 1 + (sp % 3), sp % 3 === 0 ? BLUE_W : PALE, CREAM);
    }
    p.blit(ctx, life);
    return true;
  }


  /* rotated pixel stamp for leading glyphs on arbitrary-direction lines.
   * ex,ey = world offset per local +x pixel ; fx,fy = per local +y pixel. */
  function stampT(p, wx, wy, ex, ey, fx, fy, rows, map, sc) {
    sc = sc || 1;
    var cols = 0, i;
    for (i = 0; i < rows.length; i++) if (rows[i].length > cols) cols = rows[i].length;
    var cw = 2 * sc, rowsN = rows.length;
    for (var r = 0; r < rowsN; r++) {
      var row = rows[r], off = Math.floor((cols - row.length) / 2);
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c); if (ch === '.' || ch === ' ') continue;
        var col = map[ch]; if (!col) continue;
        var dx = (off + c - cols / 2) * cw, dy = (r - rowsN / 2) * cw;
        for (var sy = 0; sy < sc; sy++) for (var sx = 0; sx < sc; sx++) {
          var oxx = dx + sx * 2, oyy = dy + sy * 2;
          p.dotW(wx + ex * oxx + fx * oyy, wy + ey * oxx + fy * oyy, col);
        }
      }
    }
  }

  /* =====================================================================
   * 6) bell.ring - the bell is only the small source core; three circular
   *    sound waves expand, thin and break into fragments. real R 92/56/100/125, .28s
   * ===================================================================== */
  function bellRing(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 10)) R = 92;
    R *= 1.15; /* visual size only */
    var ox = +fx.x, oy = +fx.y; if (!isNum(ox)) ox = 0; if (!isNum(oy)) oy = 0;
    var ph = seedOf(fx), s = sweepSign(fx);
    var life = (1 - 0.87 * smooth(0.56, 0.985, u)) * endFade(u);
    if (life <= 0.004) return true;
    var ext = R * 1.12 + 20;
    var p = new Pix(ox - ext, oy - ext, ox + ext, oy + ext);
    var rot = ph * 0.22 + s * (0.05 + u * 0.30);
    var waveCols = [
      [CREAM, PALE, LIT, GOLD],
      [LIT, PALE, GOLD, BLUE_W],
      [PALE, BLUE_W, BLUE, GOLD],
      [GOLD, LIT, PALE, BLUE_D]
    ];
    var lowCols = [[LIT, CREAM, PALE, GOLD], [GOLD, PALE, CREAM, LIT]];

    /* waves: 3 in normal, 2 in low. Each is 4 fragments that expand and shrink in span. */
    var nWave = low ? 2 : 3;
    var delays = [0.00, 0.13, 0.26];
    function drawWave(j) {
      var dj = delays[j];
      var tj = clamp((u - dj) / (1 - dj * 0.55), 0, 1);
      var ej = easeOut(tj);
      var rj = R * (0.29 + 0.74 * ej);
      var th = (low ? 9 : 10) - 6.5 * ej;
      if (th < 2.2) th = 2.2;
      var piece = (low ? 0.34 : 0.235) - (low ? 0.16 : 0.115) * ej;
      var nP = low ? 2 : 4;
      var cols = low ? lowCols[j % 2] : waveCols[j];
      for (var i = 0; i < nP; i++) {
        var a0 = rot * (1 + j * 0.15) + j * 0.9 + i * TAU / nP + 0.08 * Math.sin(ph + i * 1.7 + j) + ej * (j % 2 ? 0.10 : -0.10);
        var span = piece * TAU * (0.82 + 0.18 * Math.sin(i * 2.1 + j));
        if (i === 0) span *= 1.08;
        var a1 = a0 + span;
        if (!low && j < 2) p.arc(ox + 1.5, oy + 3, rj, rj, th + 3, a0, a1, INK);
        p.arc(ox, oy, rj, rj, th, a0, a1, cols[i % cols.length]);
        if (!low && j === 0 && i === 0) p.arc(ox, oy, rj - th * 0.32, rj - th * 0.32, 2.5, a0 + span * 0.15, a1 - span * 0.18, WHITE);
      }
    }
    /* outer two waves behind the bell, then the bell core, then the inner wave over it */
    if (!low) drawWave(2);
    drawWave(1);

    /* early flash behind the core (the bell strikes), then the small glyph */
    var hit = 1 - smooth(0.0, 0.22, u);
    if (hit > 0.04) {
      var hhp = 3 + Math.round(3 * hit), hd = 2;
      for (var hx = 1; hx <= hhp; hx++) { p.set(p.cx(ox) + hx, p.cy(oy), PALE); p.set(p.cx(ox) - hx, p.cy(oy), PALE); p.set(p.cx(ox), p.cy(oy) + hx, PALE); p.set(p.cx(ox), p.cy(oy) - hx, PALE); }
    }
    stamp(p, ox, oy - R * 0.015, BELL_STAMP, low ? { K: INK, L: LIT, P: PALE, W: WHITE, M: GOLD, G: GOLD } : BMAP, 1);
    drawWave(0);

    /* short pressure ticks around the lip, growing as the first wave leaves */
    var tk = easeOut(clamp(u / 0.24, 0, 1));
    var nT = low ? 4 : 8;
    for (var ti = 0; ti < nT; ti++) {
      var ta = rot + ti * TAU / nT + 0.16;
      var r0t = R * (0.40 + 0.10 * tk), r1t = r0t + R * (0.05 + 0.05 * tk);
      var q0 = [ox + Math.cos(ta) * r0t, oy + Math.sin(ta) * r0t];
      var q1 = [ox + Math.cos(ta) * (r0t + r1t) * 0.5, oy + Math.sin(ta) * (r0t + r1t) * 0.5];
      p.poly([[q0[0] - 2, q0[1] - 2], [q1[0] + 2, q1[1] + 2], [q1[0], q1[1] + 5], [q0[0] - 4, q0[1] + 1]], INK);
      p.poly([[q0[0], q0[1] - 1], [q1[0], q1[1]], [q1[0] - 1, q1[1] + 2], [q0[0] - 2, q0[1] + 1]], ti % 3 === 0 ? PALE : (ti % 3 === 1 ? GOLD : CREAM));
    }
    /* floor bounce: two short dashes under the strike, not a glowing pad */
    var uy = oy + R * 0.25;
    p.rectW(ox - R * 0.17, uy, R * 0.34, 3, INK);
    p.rectW(ox - R * 0.098, uy - 3, R * 0.24, 2, PALE);
    p.cellW(ox - R * 0.11, uy + 5, 2, 1, GOLD); p.cellW(ox + R * 0.09, uy + 5, 1, 1, BLUE_W);

    /* fragments/chips shaken off the oldest wave, fixed angles */
    var nCh = low ? 2 : 6;
    for (var ci = 0; ci < nCh; ci++) {
      var ck = (u - 0.12 - ci * 0.045) / 0.62;
      if (ck <= 0 || ck >= 1) continue;
      var ca = rot + ci * TAU / nCh + 0.35, cd = R * (0.98 + 0.16 * ck + ci * 0.01);
      p.cellW(ox + Math.cos(ca) * cd, oy + Math.sin(ca) * cd, (ci % 2) ? 2 : 1, 1,
        ci % 3 === 0 ? PALE : (ci % 3 === 1 ? BLUE_W : GOLD));
    }
    p.blit(ctx, life);
    return true;
  }

  /* =====================================================================
   * 7) bell.line - a continuously PROPAGATING train of sound crests with
   *    pulse-varying heights/spacing; thin cool echoes break behind; the bell
   *    glyph is overlapped by the leading crest instead of sitting like a sticker.
   *    real: caster -> target, width 62, 0.25s
   * ===================================================================== */
  function bellLine(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var x = +fx.x, y = +fx.y, x2 = +fx.x2, y2 = +fx.y2;
    if (!isNum(x2) || !isNum(y2)) { x2 = x + 190; y2 = y; }
    var dx = x2 - x, dy = y2 - y, L = Math.sqrt(dx * dx + dy * dy);
    if (!(L > 2)) return false;
    var Wd = +fx.width; if (!(Wd > 6)) Wd = 62;
    var ux = dx / L, uy = dy / L, vx = -uy, vy = ux;
    var ph = seedOf(fx);
    var life = (1 - 0.87 * smooth(0.60, 0.985, u)) * endFade(u);
    if (life <= 0.004) return true;
    var pad = Wd * 0.5 + 28;
    var minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
    for (var k = 0; k < 4; k++) {
      var lx = (k & 1) ? L + 30 : -26, ly = (k & 2) ? pad : -pad;
      var wx = x + ux * lx + vx * ly, wy = y + uy * lx + vy * ly;
      if (wx < minx) minx = wx; if (wx > maxx) maxx = wx; if (wy < miny) miny = wy; if (wy > maxy) maxy = wy;
    }
    var p = new Pix(minx, miny, maxx, maxy);
    function W(lx, ly) { return [x + ux * lx + vx * ly, y + uy * lx + vy * ly]; }
    function lpoly(pts, c) { var a = []; for (var i = 0; i < pts.length; i++) a.push(W(pts[i][0], pts[i][1])); p.poly(a, c); }

    var hw = Wd * 0.47;
    var bulgeBase = Math.max(9, Wd * 0.33);
    var thBase = Math.max(4, Wd * 0.10);
    var headX = L * (0.18 + 0.82 * easeOut(clamp(u / 0.26, 0, 1)));
    var drive = u;  /* each slot crosses the whole strip once over the life */
    var spanLen = Math.max(34, headX - 12);

    /* partial crescent: yfrac a..b of a curving crest that leans forward with travel */
    function crest(xc, hh, bulge, th, lean, face, hi, shade, y0, y1) {
      var N = 14, outO = [], outI = [], hiO = [], hiI = [], q;
      for (q = 0; q <= N; q++) {
        var f = q / N, yf = y0 + (y1 - y0) * f;
        var yy = yf * hh, srf = Math.max(0, 1 - yf * yf);
        var xo = xc + bulge * Math.sqrt(srf) + lean * yf;
        var tl = th * (0.22 + 0.78 * Math.sqrt(srf));
        outO.push([xo, yy]); outI.push([xo - tl, yy]);
        hiO.push([xo - tl * 0.10, yy]); hiI.push([xo - tl * 0.10 - tl * 0.34, yy]);
      }
      if (shade) {
        var hull = [];
        for (q = 0; q < outO.length; q++) hull.push([outO[q][0] + 3, outO[q][1] + 1.2]);
        for (q = outI.length - 1; q >= 0; q--) hull.push([outI[q][0] - 3, outI[q][1] - 0.8]);
        lpoly(hull, shade);
      }
      lpoly(outO.concat(outI.slice().reverse()), face);
      lpoly(hiO.concat(hiI.slice().reverse()), hi);
    }

    /* center pressure dashes: a broken line sliding with the wave packet */
    for (var j = 0; j < 8; j++) {
      var tpd = frac(j / 8 + u * 1.0 + 0.04);
      var cdx = 8 + tpd * spanLen;
      if (cdx > headX - 16) continue;
      if (j % 2 === 0) lpoly([[cdx, -1.2], [cdx + 5 + (j % 3) * 2, -1.2], [cdx + 5 + (j % 3) * 2, 1.2], [cdx, 1.2]], j % 3 === 0 ? GOLD : LIT);
    }

    /* main crests: positions travel from source to head; height, thickness, lean & colour vary with travel phase */
    var nCrest = low ? 4 : 7;
    for (var ci = 0; ci < nCrest; ci++) {
      var tpos = frac(ci / nCrest + drive);
      if (tpos > 0.955) continue;
      var warp = 0.052 * Math.sin(tpos * TAU + ci * 2.1 + u * 4.0) + 0.024 * Math.sin(tpos * TAU * 2 + ci * 0.9 - u * 3.0);
      var xcr = 10 + (tpos + warp) * spanLen;
      if (xcr > headX - 8) continue;
      var born = smooth(0.0, 0.07, tpos);
      var pulse = Math.sin(tpos * PI * 4.5 - u * PI * 3.0 + ph + ci * 1.7);
      var hh = hw * (0.52 + 0.28 * Math.pow(tpos, 0.7) + 0.20 * pulse + 0.07 * Math.sin(tpos * PI * 8 + ci * 1.3 + ph)) * born;
      var bulge = bulgeBase * (0.50 + 0.58 * tpos) * (0.86 + 0.14 * Math.sin(tpos * 7.0 + ph));
      var th = thBase * (0.46 + 0.54 * tpos) * (0.88 + 0.20 * Math.sin(tpos * PI * 7 + ci * 0.8 + ph));
      var lean = bulge * (0.26 + 0.34 * tpos);
      var face, hi;
      if (tpos < 0.28) { face = MID; hi = GOLD; }
      else if (tpos < 0.54) { face = GOLD; hi = LIT; }
      else if (tpos < 0.80) { face = LIT; hi = PALE; }
      else { face = PALE; hi = CREAM; }
      if (low) { face = tpos < 0.4 ? GOLD : (tpos < 0.78 ? LIT : PALE); hi = tpos < 0.4 ? LIT : CREAM; }
      crest(xcr, hh, bulge, th, lean, face, hi, INK, -1, 1);
      /* white-hot cap on the newest crests */
      if (tpos > 0.62) {
        var cy0 = -hh * 0.34, cy1 = hh * 0.30;
        crest(xcr - th * 0.42, hh, bulge, th * 0.5, lean, CREAM, WHITE, null, -0.28, 0.22);
      }
      /* thin cool echoes: shorter, broken into two pieces, lagging the warm crest */
      if (!low && (ci % 2 === 0) && tpos > 0.22 && tpos < 0.88) {
        var exx = xcr - th * 2.0 - 5;
        var ehh = hh * 0.55;
        var ebulge = bulge * 0.62;
        var eth = Math.max(1.8, th * 0.42);
        crest(exx, ehh, ebulge, eth, lean * 0.5, BLUE_W, PALE, null, -0.92, -0.25 - 0.14 * u);
        crest(exx - 2, ehh, ebulge, eth, lean * 0.5, ci % 4 === 0 ? BLUE_W : BLUE, BLUE_W, null, 0.18 + 0.12 * u, 0.92);
        /* a tiny third broken chip near the upper tip */
        p.cellW(W(exx + 2, -ehh - 4)[0], W(exx + 2, -ehh - 4)[1], 1, 1, BLUE_W);
      }
    }

    /* the leading front: a big bright crest drawn AFTER the bell so it overlaps the bell lip like a wave breaking around it */
    var bcx = headX + 2, bcy = 0;
    var bellPos = W(bcx, bcy);
    stampT(p, bellPos[0], bellPos[1], ux, uy, vx, vy, BELL_STAMP, low ? { K: INK, L: LIT, P: PALE, W: WHITE, M: GOLD, G: GOLD } : BMAP, 1);

    var frontX = headX - 7;
    var fhh = hw * 1.06, fbulge = bulgeBase * 1.28, fth = thBase * 1.25;
    crest(frontX, fhh, fbulge, fth, fbulge * 0.52, PALE, CREAM, INK, -1, 1);
    crest(frontX - fth * 0.38, fhh, fbulge, fth * 0.52, fbulge * 0.52, CREAM, WHITE, null, -0.34, 0.34);
    /* two flanking crests above/below the bell, curving around its shoulders */
    crest(frontX - 9, fhh * 0.55, fbulge * 0.55, fth * 0.55, fbulge * 0.25, LIT, PALE, INK, -1.0, -0.30);
    crest(frontX - 9, fhh * 0.55, fbulge * 0.55, fth * 0.55, fbulge * 0.25, GOLD, LIT, INK, 0.30, 1.0);
    /* a broken cool wake just behind the head */
    if (!low) {
      crest(frontX - 18, fhh * 0.46, fbulge * 0.5, 2.2, 0, BLUE_W, PALE, null, -0.86, -0.42);
      crest(frontX - 20, fhh * 0.46, fbulge * 0.5, 2.2, 0, BLUE, BLUE_W, null, 0.34, 0.86);
    }
    /* bell-top spark + three push dashes ahead */
    var hcTop = W(bcx - 2, -fhh * 0.62 - 4);
    spark(p, hcTop[0], hcTop[1], low ? 2 : 3, WHITE, CREAM, PALE);
    for (var pd = 0; pd < (low ? 2 : 3); pd++) {
      var pyy = (pd - 1) * 9 - fhh * 0.55;
      var px0 = headX + 20 + (pd % 2) * 4, px1 = Math.min(L + 14, px0 + 11 + pd * 2);
      lpoly([[px0, pyy], [px1, pyy], [px1, pyy + 2.2], [px0, pyy + 2.2]], pd === 1 ? CREAM : PALE);
    }

    /* source: two small opening arcs where the first crest is born */
    var ok = 1 - smooth(0.35, 0.9, u);
    if (ok > 0.05) {
      var o0 = W(5, 0);
      p.arc(o0[0], o0[1], 8 + 4 * (1 - ok), 13 + 5 * (1 - ok), 3, -0.9, 0.9, PALE);
      p.arc(o0[0], o0[1], 15 + 5 * (1 - ok), 20 + 6 * (1 - ok), 2.5, -0.7, 0.7, GOLD);
      spark(p, o0[0], o0[1], low ? 2 : 2, WHITE, PALE, GOLD);
    }

    /* chips shed backward from the crests, fixed lanes; they slow and drop as the wave passes */
    var nCh = low ? 2 : 5;
    for (var ci2 = 0; ci2 < nCh; ci2++) {
      var ck = (u - 0.18 - ci2 * 0.055) / 0.60;
      if (ck <= 0 || ck >= 1) continue;
      var clx = headX - 14 - ck * (26 + ci2 * 7) - ci2 * (spanLen / nCh) * 0.36;
      if (clx < 6) continue;
      var sgn = (ci2 % 2 ? 1 : -1);
      var cly = sgn * (hw * (0.62 + 0.20 * ((ci2 * 3) % 4) / 4) + ck * 5);
      var cp = W(clx, cly);
      cellRun(p, cp[0], cp[1], -ux + vx * sgn * 0.4, -uy + vy * sgn * 0.4, 1 + (ci2 % 3), ci2 % 3 === 0 ? BLUE_W : (ci2 % 3 === 1 ? PALE : LIT), CREAM);
    }
    p.blit(ctx, life);
    return true;
  }


  /* =====================================================================
   * ward.ring core: light received by the ground ellipse -> five bent light
   * plates hinged on the inner arc roll up from the ground, their heights and
   * fold angles increasing along the five edges, then their upper planes fold
   * inward and close around an EMPTY centre. No spike-flames, no tall columns,
   * no giant flag. The same painter is used for small ward and NP.
   * ===================================================================== */
  function hingedPanel(p, ox, gy, a, rx, ry, Wt, H, th1, foldAdd, st, low, emblem) {
    if (H < 2.5 || Wt < 4) return;
    var HINGE = 0.62, vs = 0.95, GPROJ = 0.42; /* ground-plane radial length is foreshortened so flat plates read short, upright ones tall */
    var c = Math.cos(a), sn = Math.sin(a);
    var b0x = ox + c * rx * HINGE, b0y = gy + sn * ry * HINGE;
    var rxD = c * rx, ryD = sn * ry, rln = Math.sqrt(rxD * rxD + ryD * ryD) || 1; rxD /= rln; ryD /= rln;
    var tx = -sn * rx, ty = c * ry, tln = Math.sqrt(tx * tx + ty * ty) || 1; tx /= tln; ty /= tln;
    var L1 = H * 0.58, L2 = H * 0.42;
    function rawPt(level, cut, hw, f) {
      var l1 = Math.max(0.2, L1 - cut), l2 = Math.max(0.2, L2 - cut);
      var mxc = b0x + rxD * GPROJ * Math.cos(th1) * l1, myc = b0y + ryD * GPROJ * Math.cos(th1) * l1 - Math.sin(th1) * l1 * vs;
      var th2 = th1 + foldAdd;
      var txc = mxc + rxD * GPROJ * Math.cos(th2) * l2, tyc = myc + ryD * GPROJ * Math.cos(th2) * l2 - Math.sin(th2) * l2 * vs;
      if (level === 0) return [b0x + tx * hw * f, b0y + ty * hw * f];
      if (level === 1) return [mxc + tx * hw * f, myc + ty * hw * f];
      return [txc + tx * hw * f, tyc + ty * hw * f];
    }
    var hwH = Wt * 0.5;
    /* hull: six corners, 4-5px ink border on every side */
    var hbL = rawPt(0, 0, hwH, -1), hbR = rawPt(0, 0, hwH, 1);
    var hmL = rawPt(1, 0, hwH * 0.95, -1), hmR = rawPt(1, 0, hwH * 0.95, 1);
    var htL = rawPt(2, 0, hwH * 0.85, -1), htR = rawPt(2, 0, hwH * 0.85, 1);
    p.poly([hbL, hbR, hmR, htR, htL, hmL], INK);

    /* inset face points */
    var cutF = 2.3;
    function F(level, f) {
      return rawPt(level, cutF, hwH * (level === 2 ? 0.86 : (level === 1 ? 0.955 : 1.0)) * 0.915, f);
    }
    function q4(a2, a3, a4, a5, col) { if (col) p.poly([a2, a3, a4, a5], col); }

    var warm = st < 0.55;
    var lowerBase, lowerLit, lowerSh, lowerDeep, upperBase, upperHi, upperSh, topCol;
    if (low) {
      lowerBase = GOLD; lowerLit = LIT; lowerSh = RUST; lowerDeep = SHADE;
      upperBase = LIT; upperHi = PALE; upperSh = GOLD; topCol = PALE;
    } else if (warm) {
      lowerBase = GOLD; lowerLit = LIT; lowerSh = RUST; lowerDeep = SHADE;
      upperBase = LIT; upperHi = PALE; upperSh = GOLD; topCol = PALE;
    } else {
      lowerBase = LIT; lowerLit = PALE; lowerSh = RUST; lowerDeep = SHADE;
      upperBase = PALE; upperHi = CREAM; upperSh = LIT; topCol = WHITE;
    }
    /* ---- lower plane (lit by the ground) ---- */
    q4(F(0, -0.93), F(0, 0.93), F(1, 0.93), F(1, -0.93), lowerBase);
    if (!low) {
      q4(F(0, -0.93), F(0, -0.12), F(1, -0.12), F(1, -0.93), lowerLit);
      q4(F(0, 0.40), F(0, 0.93), F(1, 0.93), F(1, 0.40), lowerSh);
      q4(F(0, 0.68), F(0, 0.93), F(1, 0.93), F(1, 0.68), lowerDeep);
      /* floor bounce: cool sliver at the lower-outside corner */
      q4(F(0, -0.93), F(0, -0.52), F(1, -0.52), F(1, -0.93), warm ? LIT : CREAM);
    } else {
      q4(F(0, 0.42), F(0, 0.93), F(1, 0.93), F(1, 0.42), lowerSh);
    }
    /* ---- upper plane (folds back inward; catches the white light) ---- */
    q4(F(1, -0.88), F(1, 0.88), F(2, 0.88), F(2, -0.88), upperBase);
    q4(F(1, -0.88), F(1, -0.12), F(2, -0.12), F(2, -0.88), upperHi);
    q4(F(1, 0.42), F(1, 0.88), F(2, 0.88), F(2, 0.42), upperSh);
    if (!low && st > 0.42) {
      q4(F(1, 0.72), F(1, 0.88), F(2, 0.88), F(2, 0.72), BLUE_W);
    }
    /* top hot edge blocks (left two thirds only) */
    var ta = F(2, -0.86), tb = F(2, 0.24);
    p.poly([[ta[0], ta[1] + 0.5], [tb[0], tb[1] + 0.5], [tb[0], tb[1] + 4], [ta[0], ta[1] + 4]], topCol);
    if (!low && st > 0.5) {
      var tc = F(2, 0.44), td = F(2, 0.74);
      p.poly([[tc[0], tc[1] + 0.5], [td[0], td[1] + 0.5], [td[0], td[1] + 3], [tc[0], tc[1] + 3]], PALE);
    }
    /* crease between the planes: dark notch + hot lip (the visible fold) */
    var ca = F(1, -0.90), cb = F(1, 0.90);
    p.poly([[ca[0], ca[1] - 1.8], [cb[0], cb[1] - 1.8], [cb[0], cb[1] + 1.6], [ca[0], ca[1] + 1.6]], low ? INK : SHADE);
    var la = [ca[0] + 3, ca[1] + 1.6], lb = [cb[0] - 3, cb[1] + 1.6];
    p.poly([[la[0], la[1]], [lb[0], lb[1]], [lb[0], lb[1] + 3], [la[0], la[1] + 3]], low ? CREAM : (warm ? CREAM : WHITE));
    if (!low) {
      var n0 = F(1, 0.74), n1 = F(1, 0.90);
      p.poly([[n0[0], n0[1] - 1.8], [n1[0], n1[1] - 1.8], [n1[0], n1[1] + 4.5], [n0[0], n0[1] + 4.5]], INK);
    }
    /* gold cloth cross on the upper plane (NP centre panel only; no separate icon body) */
    if (emblem && st > 0.5 && !low) {
      var mC = rawPt(1, cutF, 0, 0), tC = rawPt(2, cutF, 0, 0);
      var sz = Math.min(8.5, Wt * 0.215);
      var vx0 = tC[0] - mC[0], vy0 = tC[1] - mC[1], vln = Math.sqrt(vx0 * vx0 + vy0 * vy0) || 1; vx0 /= vln; vy0 /= vln;
      var ucx = mC[0] + vx0 * vln * 0.55 + tx * sz * 0.30, ucy = mC[1] + vy0 * vln * 0.55 + ty * sz * 0.30;
      p.poly([[ucx + vx0 * sz - tx * 1.6, ucy + vy0 * sz - ty * 1.6], [ucx - vx0 * sz - tx * 1.6, ucy - vy0 * sz - ty * 1.6],
              [ucx - vx0 * sz + tx * 1.6, ucy - vy0 * sz + ty * 1.6], [ucx + vx0 * sz + tx * 1.6, ucy + vy0 * sz + ty * 1.6]], GOLD);
      p.poly([[ucx + tx * sz * 0.9 - vx0 * 1.6, ucy + ty * sz * 0.9 - vy0 * 1.6], [ucx - tx * sz * 0.9 - vx0 * 1.6, ucy - ty * sz * 0.9 - vy0 * 1.6],
              [ucx - tx * sz * 0.9 + vx0 * 1.6, ucy - ty * sz * 0.9 + vy0 * 1.6], [ucx + tx * sz * 0.9 + vx0 * 1.6, ucy + ty * sz * 0.9 + vy0 * 1.6]], GOLD);
      p.poly([[ucx - 1.2 - vx0 * sz * 0.5, ucy - 1.2 - vy0 * sz * 0.5], [ucx + 1.2 - vx0 * sz * 0.5, ucy + 1.2 - vy0 * sz * 0.5],
              [ucx + 1.2 + vx0 * sz * 0.5, ucy + 1.2 + vy0 * sz * 0.5], [ucx - 1.2 + vx0 * sz * 0.5, ucy - 1.2 + vy0 * sz * 0.5]], PALE);
    }
  }

  /* one shared painter for both ward sizes */
  function wardPainter(p, ox, oy, R, gy, rx, ry, u, low, big, fx) {
    var s = sweepSign(fx);
    var ph = ((fx.actionId | 0) * 0.37 + (fx.seed | 0) * 0.73);
    var rot = ph * 0.2 + s * (0.03 + u * (big ? 0.26 : 0.34));
    var rr0 = big ? 0.68 : 0.66;
    var rr = rr0 + (1 - rr0) * easeOut(clamp(u / (big ? 0.14 : 0.18), 0, 1));
    var radX = rx * rr, radY = ry * rr;
    var close = smooth(big ? 0.56 : 0.58, big ? 0.94 : 0.92, u);
    var Hbase = R * (big ? 0.68 : 0.95);
    var hmul = big ? [0.50, 0.61, 0.72, 0.83, 0.95] : [0.52, 0.64, 0.76, 0.88, 1.00];
    var thBase = (big ? 74 : 76) * PI / 180, thInc = (big ? 8 : 7) * PI / 180;
    var foldBase = (big ? 12 : 10) * PI / 180, foldInc = (big ? 7 : 7) * PI / 180;
    var Wt = R * (big ? 0.30 : 0.32);
    var startBase = big ? 0.03 : 0.04, startInc = big ? 0.028 : 0.035;
    var riseDur = big ? 0.24 : 0.30, foldGap = big ? 0.12 : 0.13, foldDur = big ? 0.28 : 0.34;
    var nArc = low ? 4 : (big ? 6 : 5);
    var HINGE = 0.62;

    /* ---- ground ellipse: three- to six-segment boundary, ink drop, hot cut blocks ---- */
    for (var i = 0; i < nArc; i++) {
      var span = TAU / nArc;
      var a0 = rot + i * span + span * 0.10, a1 = a0 + span * 0.80;
      p.arc(ox + 2, gy + 4, radX, radY, low ? 10 : 11, a0, a1, INK);
      var col = (i % 5 === 0) ? PALE : ((i % 5 === 1) ? LIT : ((i % 5 === 2) ? GOLD : ((i % 5 === 3) ? LIT : BLUE_W)));
      p.arc(ox, gy, radX, radY, 6, a0, a1, col);
      if (!low && (i % 2 === 0)) p.arc(ox, gy, radX - 2.5, radY - 2.5, 2, a0 + span * 0.10, a1 - span * 0.14, CREAM);
      if (!low && i === 1) {
        var ga = a1 + span * 0.10;
        diamond(p, ox + Math.cos(ga) * radX, gy + Math.sin(ga) * radY, 1, { P: PALE, L: GOLD, W: WHITE });
      }
    }
    /* front reflection strokes (short, tied to the ring) */
    if (!low) {
      var nRef = big ? 8 : 5;
      for (var ri = 0; ri < nRef; ri++) {
        var ra = PI * (0.14 + 0.72 * ri / Math.max(1, nRef - 1)), ca = Math.cos(ra), sa = Math.sin(ra);
        var fx0 = ox + ca * radX * 1.035, fy0 = gy + sa * radY * 1.035 + 4;
        var len = 8 + (ri % 2) * 4;
        p.poly([[fx0 - 2, fy0], [fx0 + len, fy0], [fx0 + len + 2, fy0 + 2.5], [fx0, fy0 + 2.5]], ri % 2 ? GOLD : LIT);
        p.cellW(fx0 + 2, fy0 + 6, 2, 1, ri % 3 === 0 ? PALE : MID);
      }
    }
    /* inner coherent shadow line (long arcs, no speckled dots) */
    if (!low) {
      for (var si = 0; si < (big ? 4 : 3); si++) {
        var sa0 = -rot * 0.8 + si * (TAU / (big ? 4 : 3)) + 0.20, ss = (TAU / (big ? 4 : 3)) * 0.58;
        p.arc(ox, gy, radX * 0.70, radY * 0.70, big ? 3 : 2.5, sa0, sa0 + ss, si % 2 ? BLUE_D : MID);
      }
    }

    /* ---- the five hinges: positions, basis, progressive schedule ---- */
    var panels = [];
    for (var pi = 0; pi < 5; pi++) {
      var a = -PI + (pi + 0.5) * PI / 5;      /* back half: left -> right, 5 edges */
      var c = Math.cos(a), sn = Math.sin(a);
      var hx = ox + c * rx * HINGE, hy = gy + sn * ry * HINGE;
      var tx0 = -sn * rx, ty0 = c * ry, tlen = Math.sqrt(tx0 * tx0 + ty0 * ty0) || 1; tx0 /= tlen; ty0 /= tlen;
      var stt = startBase + pi * startInc;
      var prog = easeOut(clamp((u - stt) / riseDur, 0, 1));
      var fprog = easeOut(clamp((u - stt - foldGap) / foldDur, 0, 1));
      var th1max = thBase + pi * thInc;
      var th1 = (0.14 + (th1max - 0.14) * prog) + close * 0.16;
      var foldAdd = (foldBase + pi * foldInc) * fprog + close * (big ? 0.14 : 0.10);
      panels.push({ a: a, hx: hx, hy: hy, tx: tx0, ty: ty0, th1: th1, foldAdd: foldAdd, H: Hbase * hmul[pi] * (1 - 0.06 * close), st: prog, i: pi });
    }

    /* ---- cast light from the ground centre along the floor to every hinge ---- */
    var glow = 1 - smooth(0, big ? 0.22 : 0.34, u);
    if (glow > 0.03) {
      var gr = low ? 2 : Math.max(1, Math.round((big ? 5 : 6) * (0.45 + 0.55 * glow)));
      for (var gi = 1; gi <= gr; gi++) { p.set(p.cx(ox) + gi, p.cy(gy), CREAM); p.set(p.cx(ox) - gi, p.cy(gy), CREAM); p.set(p.cx(ox), p.cy(gy) + gi, CREAM); p.set(p.cx(ox), p.cy(gy) - gi, CREAM); }
      for (var fi = 0; fi < panels.length; fi++) {
        var fp = panels[fi], fdx = fp.hx - ox, fdy = fp.hy - gy;
        for (var k = 0; k < 4; k++) {
          var fr = 0.12 + (1 - glow) * 0.62 + k * 0.09;
          if (fr > 0.96) continue;
          p.cellW(ox + fdx * fr, gy + fdy * fr, (k % 2) ? 2 : 1, 1, [CREAM, PALE, BLUE_W, GOLD][(k + fi) % 4]);
        }
      }
    }
    /* hinge incandescent bars (they light the panel roots and stay as thin cool/hot seams) */
    for (var bi = 0; bi < panels.length; bi++) {
      var bp = panels[bi];
      for (var k2 = -3; k2 <= 3; k2++) {
        p.cellW(bp.hx + bp.tx * (k2 * Wt * 0.125), bp.hy + bp.ty * (k2 * Wt * 0.125) + 3, (k2 === 0) ? 2 : 1, 1, k2 % 2 ? PALE : (low ? LIT : (stHash(bp.i, k2) ? CREAM : BLUE_W)));
      }
    }

    /* ---- panels: centre first, then inner, then outer (nearer bases on top) ---- */
    var drawOrder = [2, 1, 3, 0, 4];
    for (var oi = 0; oi < drawOrder.length; oi++) {
      var q = panels[drawOrder[oi]];
      hingedPanel(p, ox, gy, q.a, rx, ry, Wt, q.H, q.th1, q.foldAdd, q.st, low, big && q.i === 2);
    }

    /* ---- closing seam spark where the folded leads meet (normal only, small) ---- */
    var fl = smooth(big ? 0.50 : 0.46, big ? 0.60 : 0.56, u) * (1 - smooth(big ? 0.70 : 0.66, big ? 0.86 : 0.82, u));
    if (fl > 0.05 && !low) {
      var fySpark = gy - R * (big ? 0.50 : 0.42) * (0.55 + 0.45 * close);
      flashC(p, ox, fySpark, 2 + Math.round(3 * fl), 2, WHITE, CREAM, PALE, LIT);
      p.cellW(ox - 4, fySpark + 12, 2, 1, PALE); p.cellW(ox + 2, fySpark + 12, 1, 1, BLUE_W);
    }

    /* ---- light motes / cloth-light chips lifting off the top edges ---- */
    var nCh = low ? 2 : (big ? 9 : 5);
    for (var ci = 0; ci < nCh; ci++) {
      var ck = (u - 0.18 - ci * 0.04) / (big ? 0.50 : 0.52);
      if (ck <= 0 || ck >= 1) continue;
      var cp = panels[ci % 5];
      var topOff = cp.H * (0.80 + 0.10 * (ci % 3));
      var cxx = cp.hx + cp.tx * Wt * ((ci % 2) ? 0.36 : -0.34) + Math.sin(ck * 5 + ci) * 3;
      var cyy = cp.hy - topOff * (0.55 + 0.45 * ck) - ck * R * 0.10;
      p.cellW(cxx, cyy, (ci % 2) ? 2 : 1, 1, ci % 3 === 0 ? PALE : (ci % 3 === 1 ? BLUE_W : CREAM));
    }
  }
  /* tiny deterministic helper used only for hinge seam colouring */
  function stHash(i, k) { return (((i * 7 + k * 13) % 5) === 0); }

  /* =====================================================================
   * 10) ward.ring small (<130): real block ward R 59 / 71, t+0.28s
   * ===================================================================== */
  function ward(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    var R = +fx.radius; if (!(R > 10)) R = 59;
    if (R >= 130) return wardNP(ctx, fx, u, low, state, env);
    R *= 1.25; /* visual size only */
    u = clamp(+u || 0, 0, 1); low = !!low;
    var ox = +fx.x, oy = +fx.y; if (!isNum(ox)) ox = 0; if (!isNum(oy)) oy = 0;
    var life = (1 - 0.88 * smooth(0.55, 0.985, u)) * endFade(u);
    if (life <= 0.004) return true;
    var ext = R * 1.18 + 22, topE = R * 1.14 + 22;
    var p = new Pix(ox - ext, oy - topE, ox + ext, oy + R * 0.82 + 18);
    var gy = oy + R * 0.34, rx = R * 0.92, ry = R * 0.36;
    wardPainter(p, ox, oy, R, gy, rx, ry, u, low, false, fx);
    p.blit(ctx, life);
    return true;
  }

  /* =====================================================================
   * 9) ward.ring NP (radius >= 130, 2.6s): real fx('ward', p, {radius:145, end:t+2.6, shape:'ring'})
   * ===================================================================== */
  function wardNP(ctx, fx, u, low, state, env) {
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 10)) R = 145;
    var ox = +fx.x, oy = +fx.y; if (!isNum(ox)) ox = 0; if (!isNum(oy)) oy = 0;
    var appear = smooth(0, 0.025, u);
    var life = appear * (1 - 0.965 * smooth(0.76, 1, u)) * endFade(u);
    if (life <= 0.004) return true;
    var leftE = R * 0.98 + 28, rightE = R * 0.98 + 28, topE = R * 0.86 + 30, botE = R * 0.62 + 20;
    var p = new Pix(ox - leftE, oy - topE, ox + rightE, oy + botE);
    var gy = oy + R * 0.16, rx = R * 0.94, ry = R * 0.43;
    wardPainter(p, ox, oy, R, gy, rx, ry, u, low, true, fx);
    p.blit(ctx, life);
    return true;
  }


  /* =====================================================================
   * 8) flag.ring - 钀芥棗 (瑙嗚 R x2). Not a static planted pole:
   *    ground ring flashes -> a seam of light rises -> cloth peels open from
   *    the spine top to bottom, flutters with travelling waves -> its tail whips
   *    along the sweep and breaks into strips; the staff is a thin light rod.
   *    real: makeFlag fx('flag', z, {shape:'ring', radius:36}), t+0.28s
   * ===================================================================== */
  function flagRing(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 8)) R = 36;
    R *= 2.0; /* visual size only; event radius stays 36 */
    var ox = +fx.x, oy = +fx.y; if (!isNum(ox)) ox = 0; if (!isNum(oy)) oy = 0;
    var ph = seedOf(fx), s = sweepSign(fx);
    var life = (1 - 0.88 * smooth(0.58, 0.985, u)) * endFade(u);
    if (life <= 0.004) return true;
    var ext = R * 1.34 + 20, topE = R * 1.32 + 20, botE = R * 0.92 + 18;
    var p = new Pix(ox - ext, oy - topE, ox + ext, oy + botE);
    var gy = oy + R * 0.58, rx = R * 0.92, ry = R * 0.34;
    var open = easeOut(clamp((u - 0.07) / 0.34, 0, 1));
    var rise = easeOut(clamp(u / 0.20, 0, 1));
    var flutter = clamp((u - 0.18) / 0.26, 0, 1);
    var tear = smooth(0.66, 0.93, u);
    var rot = ph * 0.3 + s * (0.04 + u * 0.30);

    /* --- ground snap ring: broken arcs, ink drop, short front reflection dashes --- */
    var rr = 0.58 + 0.38 * easeOut(clamp(u / 0.26, 0, 1));
    var nArc = low ? 3 : 5;
    for (var i = 0; i < nArc; i++) {
      var span = TAU / nArc;
      var a0 = rot + i * span + span * 0.12, a1 = a0 + span * 0.76;
      p.arc(ox + 1.5, gy + 3.5, rx * rr, ry * rr, 10, a0, a1, INK);
      p.arc(ox, gy, rx * rr, ry * rr, 6, a0, a1, i % 2 ? LIT : GOLD);
      if (!low && i === 0) p.arc(ox, gy, rx * rr - 2, ry * rr - 2, 2, a0 + span * 0.15, a1 - span * 0.2, CREAM);
    }
    if (!low) {
      for (var ti = 0; ti < 4; ti++) {
        var ta = PI * (0.16 + ti * 0.22), ca = Math.cos(ta), sa = Math.sin(ta);
        var bx = ox + ca * rx * rr * 1.03, by = gy + sa * ry * rr * 1.03 + 4;
        p.poly([[bx - 2, by], [bx + 9, by], [bx + 12, by + 2], [bx - 1, by + 2]], ti % 2 ? GOLD : LIT);
        p.cellW(bx + 2, by + 5, 2, 1, ti % 2 ? PALE : MID);
      }
    }

    /* --- gathering light: core flash at the ring centre early, then a rising seam --- */
    var gather = 1 - smooth(0.0, 0.34, u);
    if (gather > 0.04) {
      var gr = low ? 2 : Math.max(1, Math.round(6 * gather));
      for (var gx = 1; gx <= gr; gx++) { p.set(p.cx(ox) + gx, p.cy(gy), CREAM); p.set(p.cx(ox) - gx, p.cy(gy), CREAM); p.set(p.cx(ox), p.cy(gy) + gx, CREAM); p.set(p.cx(ox), p.cy(gy) - gx, CREAM); }
      p.cellW(ox - 1, gy - 2, 2, 2, WHITE);
    }
    var topFull = oy - R * (1.10 + 0.04 * Math.sin(u * PI * 2.0 + ph));
    var topY = gy - (gy - topFull) * easeOut(clamp(u / 0.14, 0, 1));
    /* seam of light (never drawn as a solid bar): broken white/pale cells climbing from the ground to the finial */
    var seamH = (gy - topY) * rise;
    if (!low) {
      var cols = Math.max(3, Math.round(seamH / 4));
      for (var c2 = 0; c2 < cols; c2++) {
        if (c2 % 4 === 3) continue;
        var sy = topY + c2 * 4;
        if (sy > gy) continue;
        p.cellW(ox - 1 + ((c2 % 3 === 0) ? 2 : 0), sy, 1, 1, c2 % 5 === 0 ? WHITE : (c2 % 3 === 0 ? CREAM : PALE));
      }
    }
    /* thin light staff */
    p.rectW(ox - 3, topY, 6, gy - topY, INK);
    p.rectW(ox - 1.5, topY + 3, 3, Math.max(2, gy - topY - 5), GOLD);
    for (var gb = 0; gb < 4; gb++) {
      var gyb = topY + 8 + gb * ((gy - topY - 18) / 4);
      p.rectW(ox - 1.5, gyb, 3, 6, gb % 2 ? LIT : PALE);
    }
    p.poly([[ox - 5, topY + 2], [ox, topY - 10], [ox + 5, topY + 2]], INK);
    p.poly([[ox - 3, topY], [ox, topY - 7], [ox + 3, topY]], PALE);
    var fin = 2 + Math.round(2 * (1 - smooth(0, 0.35, u)));
    spark(p, ox, topY - 14, fin, WHITE, CREAM, PALE);

    /* --- cloth: peels from the spine with growing height, flutters, tears from tail --- */
    var vis = smooth(0.04, 0.12, u);
    var qHead = (0.08 + 0.92 * open) * vis;
    var qCut = qHead * (1 - 0.72 * tear);
    var len = R * 1.16;
    var hh = R * (0.10 + 0.34 * easeOut(clamp((u - 0.10) / 0.30, 0, 1))) * (1 - 0.12 * tear);
    var y0b = topY + R * 0.06;
    var flap = Math.sin(u * PI * 2.6 + ph) * R * 0.05;
    function C(q, t) {
      var qq = clamp(q, 0, 1);
      var x = ox + 4 + qq * len;
      var yc = y0b + R * 0.36 + Math.sin(qq * PI * 2.1 - u * 16.0 + ph * 0.8) * R * 0.105 * qq * (0.25 + 0.75 * flutter)
        - qq * R * 0.14 * flutter + flap * qq * qq;
      var hq = hh * (0.42 + 0.58 * Math.min(1, qq * 2.4));
      return [x, yc + t * hq];
    }
    function cband(q0, q1, t0, t1, c) {
      if (q1 <= q0 + 0.006 || !c) return;
      var n = Math.max(3, Math.min(40, Math.ceil((q1 - q0) * len / 4)));
      var out = [], i2, q, tt;
      for (i2 = 0; i2 <= n; i2++) { q = q0 + (q1 - q0) * i2 / n; tt = typeof t0 === 'function' ? t0(q) : t0; out.push(C(q, tt)); }
      for (i2 = n; i2 >= 0; i2--) { q = q0 + (q1 - q0) * i2 / n; tt = typeof t1 === 'function' ? t1(q) : t1; out.push(C(q, tt)); }
      p.poly(out, c);
    }
    function creg(qt, c) { var a = []; for (var i2 = 0; i2 < qt.length; i2++) a.push(C(qt[i2][0], qt[i2][1])); p.poly(a, c); }

    /* torn strips: fly off the tail along the sweep tangent (drawn before the remaining cloth) */
    if (!low) {
      for (var tj = 0; tj < 3; tj++) {
        var kkt = tear;
        if (kkt <= 0.03) continue;
        var qt = 0.70 + tj * 0.09;
        var base = C(Math.min(qt, 0.9), (tj - 1) * 0.5);
        var dist = R * (0.20 + 0.18 * tj) * kkt;
        var sxp = base[0] + dist + Math.sin(kkt * 4 + tj * 1.7) * 5;
        var syp = base[1] - kkt * R * (0.16 - tj * 0.10) + Math.sin(u * PI * 3 + tj) * R * 0.06;
        var dirA = -0.25 + tj * 0.22 + Math.sin(kkt * 5 + tj) * 0.25;
        cellRun(p, sxp, syp, Math.cos(dirA), Math.sin(dirA), 3 + (tj % 2) * 2, tj === 1 ? PALE : CREAM, tj === 0 ? WHITE : LIT);
        cellRun(p, sxp + 2, syp + 3, Math.cos(dirA + 0.3), Math.sin(dirA + 0.3), 2 + (tj % 2), LIT, GOLD);
      }
    }
    if (qCut > 0.03) {
      cband(0, qCut, -1, 1, INK);
      cband(0.012, qCut - 0.006, -0.86, 0.88, CREAM);
      cband(0.020, qCut - 0.01, -0.86, -0.22, PALE);
      cband(0.060, qCut - 0.02, -0.84, -0.46, low ? PALE : WHITE);
      cband(0.030, qCut - 0.01, 0.22, 0.88, LIT);
      cband(0.080, qCut - 0.02, 0.54, 0.90, GOLD);
      if (!low) {
        cband(0.10, qCut - 0.04, 0.86, 0.96, function (q) { return q < 0.42 ? BLUE_W : (q < 0.6 ? BLUE : BLUE_W); });
        /* folds sliding along the cloth with the flutter */
        var f1 = 0.26 + 0.12 * u, f2 = 0.54 + 0.12 * u;
        if (f1 < qCut - 0.05) {
          creg([[f1 - 0.02, -0.62], [f1 + 0.025, -0.20], [f1 - 0.008, 0.86], [f1 - 0.045, 0.80]], GOLD);
          creg([[f1 + 0.015, -0.36], [f1 + 0.045, -0.08], [f1 + 0.02, 0.46], [f1 - 0.008, 0.38]], WHITE);
        }
        if (f2 < qCut - 0.05) {
          creg([[f2 - 0.02, -0.66], [f2 + 0.026, -0.18], [f2 - 0.008, 0.86], [f2 - 0.045, 0.80]], LIT);
          creg([[f2 + 0.022, -0.34], [f2 + 0.048, -0.06], [f2 + 0.02, 0.42], [f2 - 0.004, 0.36]], CREAM);
        }
      }
      /* leading cut face of the unfurling cloth: gets hot while it is still opening */
      var cutA = Math.max(0.02, qCut - 0.035);
      cband(cutA, qCut, -0.88, 0.84, CREAM);
      cband(cutA + 0.012, qCut, -0.50, 0.34, low ? CREAM : WHITE);
      /* ragged edge blocks sliding slightly with the flap */
      var nE = low ? 4 : 10;
      for (var ei = 0; ei < nE; ei++) {
        var eq = 0.06 + (qCut - 0.08) * (ei / Math.max(1, nE - 1)) + 0.012 * Math.sin(ei * 2.1 + ph + u * 8);
        if (eq < 0.03 || eq > qCut - 0.02) continue;
        var eo = C(eq, -1.055), eb = C(eq + 0.012, 1.055);
        p.cellW(eo[0], eo[1], (ei % 4 === 0) ? 2 : 1, 1, ei % 3 === 0 ? CREAM : (ei % 2 ? PALE : LIT));
        p.cellW(eb[0], eb[1], (ei % 3 === 0) ? 2 : 1, 1, ei % 3 === 0 ? BLUE_W : (ei % 2 ? SHADE : RUST));
      }
      /* gold cross emblem appears once the cloth is over half open */
      if (qCut > 0.56) {
        var cpt = C(0.44 + 0.04 * Math.sin(u * PI * 2), -0.10);
        crossMark(p, cpt[0], cpt[1], 1, { P: low ? LIT : GOLD, L: PALE });
      }
      /* hot glint on the leading edge while unfurling */
      if (open < 0.995) {
        var gl = C(qCut - 0.01, -0.52);
        spark(p, gl[0], gl[1], low ? 2 : 3, WHITE, CREAM, PALE);
      }
    }

    /* shed chips: fixed paths, start as the boom opens and drift up/right; trailing strips follow the sweep */
    var nCh = low ? 2 : 7;
    for (var ci = 0; ci < nCh; ci++) {
      var kk = (u - 0.16 - ci * 0.04) / 0.62;
      if (kk <= 0 || kk >= 1) continue;
      var cx0 = ox + Math.cos(ci * 1.9 + 3 * 0.4) * R * (0.45 + (ci % 5) * 0.11) + kk * R * (0.35 + 0.10 * (ci % 3)) * s;
      var cy0 = oy - R * (0.18 + (ci % 4) * 0.16) + Math.sin(kk * 5 + ci) * R * 0.06 + kk * R * (0.16 * ((ci % 2) ? 1 : -1));
      cellRun(p, cx0, cy0, 1, 0.25 * ((ci % 2) ? 1 : -1), 1 + (ci % 3), ci % 3 === 0 ? PALE : (ci % 3 === 1 ? LIT : BLUE_W), CREAM);
    }
    p.blit(ctx, life);
    return true;
  }

  /* =====================================================================
   * 11) safe.area - 鍦ｅ煙鍦拌〃 (R 138/144/87, life 2..7s). Long coherent inner arcs
   *     (no dotted placeholder ring), moving highlight arcs, swaying pennants, slow motes.
   * ===================================================================== */
  function safeArea(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 10)) R = 138;
    var ox = +fx.x, oy = +fx.y; if (!isNum(ox)) ox = 0; if (!isNum(oy)) oy = 0;
    var ph = seedOf(fx), s = sweepSign(fx);
    var appear = smooth(0, 0.02, u);
    var life = appear * (1 - 0.985 * smooth(0.88, 0.996, u)) * endFade(u);
    if (life <= 0.004) return true;
    var ext = R * 1.10 + 24, topE = R * 0.72 + 22, botE = R * 0.62 + 20;
    var p = new Pix(ox - ext, oy - topE, ox + ext, oy + botE);
    var gy = oy + R * 0.10, rx = R * 0.92, ry = R * 0.46;
    var reveal = easeOut(clamp(u / 0.05, 0, 1));
    var rr = 0.70 + 0.24 * reveal;
    var rot = ph * 0.3 + s * (0.04 + u * 0.24);

    function ringArcs(front) {
      var n = low ? 3 : 5;
      var aBeg = front ? 0 : PI, aEnd = front ? PI : TAU;
      for (var i = 0; i < n; i++) {
        var span = (aEnd - aBeg) / n;
        var a0 = aBeg + i * span + span * 0.14 + rot * 0.16, a1 = aBeg + (i + 1) * span - span * 0.14 + rot * 0.16;
        var radX = rx * rr, radY = ry * rr;
        p.arc(ox + 2, gy + 4, radX, radY, 10, a0, a1, INK);
        var col = (i % 4 === 0) ? LIT : ((i % 4 === 1) ? GOLD : ((i % 4 === 2) ? (low ? LIT : PALE) : (low ? GOLD : BLUE_W)));
        p.arc(ox, gy, radX, radY, 6, a0, a1, col);
        if (!low && (i % 4 === 0 || i % 4 === 2)) p.arc(ox, gy, radX - 2.5, radY - 2.5, 2, a0 + span * 0.10, a1 - span * 0.12, CREAM);
        if (i === Math.floor(n / 2)) {
          var ga = a1 + span * 0.14;
          diamond(p, ox + Math.cos(ga) * radX, gy + Math.sin(ga) * radY, 1, { P: low ? LIT : PALE, L: GOLD, W: WHITE });
        }
      }
    }
    function innerArcs() {
      /* five long coherent arcs (low: four) - cleaned from the old 12-dot dashed ring */
      var n = low ? 4 : 5;
      for (var i = 0; i < n; i++) {
        var step = TAU / n, a0 = -rot * 0.8 + i * step + 0.18, a1 = a0 + step * 0.64;
        p.arc(ox, gy, rx * rr * 0.64, ry * rr * 0.64, low ? 4 : 4.5, a0, a1, i % 2 ? BLUE_D : BLUE);
        if (!low && i % 2 === 0) p.arc(ox, gy, rx * rr * 0.64 - 1, ry * rr * 0.64 - 1, 1.8, a0 + step * 0.12, a1 - step * 0.22, BLUE_W);
      }
    }
    function groundReflect() {
      /* only clean front reflection strokes; no scattered speckles */
      for (var t = 0; t < 5; t++) {
        var ta = PI * (0.14 + 0.72 * t / 4), ca = Math.cos(ta), sa = Math.sin(ta);
        var x0 = ox + ca * rx * rr * 0.99, y0 = gy + sa * ry * rr * 0.99 + 4;
        var ll = 9 + (t % 2) * 4 + 2 * Math.sin(u * PI * 2 + t);
        p.poly([[x0 - 2, y0], [x0 + ll, y0], [x0 + ll + 2, y0 + 2.5], [x0 - 1, y0 + 2.5]], t % 2 ? GOLD : LIT);
        p.cellW(x0 + 3, y0 + 5, 2, 1, t % 2 ? PALE : MID);
      }
    }
    ringArcs(false);
    innerArcs();
    groundReflect();

    /* slow orbiting highlight arcs: the outer line itself travels/breathes, never a static icon */
    if (!low) {
      for (var hi = 0; hi < 2; hi++) {
        var h0 = rot * 1.2 + u * TAU * 1.1 + hi * PI + 0.35, hspan = 0.46 - 0.10 * smooth(.7, .95, u);
        var thh = 6;
        p.arc(ox, gy, rx * rr + 1.5, ry * rr + 1.5, thh + 3, h0, h0 + hspan, INK);
        p.arc(ox, gy, rx * rr, ry * rr, thh, h0, h0 + hspan, hi ? CREAM : PALE);
        p.arc(ox, gy, rx * rr * 0.72, ry * rr * 0.72, 2.5, h0 + 0.20, h0 + 0.42, BLUE_W);
      }
    }

    /* centre emblem (small, warm, doesn't dominate) */
    var cs = R * 0.13;
    for (var sd = 0; sd < 4; sd++) {
      var sa2 = rot * 0.9 + sd * PI * 0.5;
      var px2 = ox + Math.cos(sa2) * cs * 0.60, py2 = gy + Math.sin(sa2) * cs * 0.32;
      p.poly([[px2 + Math.cos(sa2) * cs * 0.30, py2 + Math.sin(sa2) * cs * 0.16],
              [px2 - Math.sin(sa2) * cs * 0.10, py2 + Math.cos(sa2) * cs * 0.10 * 0.52],
              [px2 - Math.cos(sa2) * cs * 0.10, py2 - Math.sin(sa2) * cs * 0.10 * 0.52],
              [px2 + Math.sin(sa2) * cs * 0.10, py2 - Math.cos(sa2) * cs * 0.10 * 0.52]], sd % 2 ? GOLD : LIT);
    }
    p.disc(ox, gy, cs * 0.34, cs * 0.19, low ? LIT : CREAM);
    p.disc(ox, gy, cs * 0.17, cs * 0.09, PALE);
    spark(p, ox, gy, low ? 2 : 2, WHITE, PALE, GOLD);

    /* four standing pennants sway with the field */
    var mAng = [-PI * 0.80, -PI * 0.63, -PI * 0.37, -PI * 0.20];
    var markers = [];
    for (var mi = 0; mi < mAng.length; mi++) {
      var ma = mAng[mi];
      markers.push({ x: ox + Math.cos(ma) * rx * rr * 0.87, y: gy + Math.sin(ma) * ry * rr * 0.87, i: mi });
    }
    markers.sort(function (q, w2) { return q.y - w2.y; });
    for (var mk = 0; mk < markers.length; mk++) {
      var m = markers[mk];
      var mkRise = easeOut(clamp((u - 0.015 - mk * 0.006) / 0.05, 0, 1));
      if (mkRise < 0.08) continue;
      var topM = m.y - R * (0.26 + 0.05 * (mk % 2)) * mkRise + Math.sin(u * PI * 4 + mk * 1.3) * 1.2;
      p.ell(m.x + 1.5, m.y + 3, R * 0.12, R * 0.045, 4, null, null, INK, true);
      p.rectW(m.x - 2, topM, 4, m.y - topM, INK);
      p.rectW(m.x - 1, topM + 2, 2, m.y - topM - 4, GOLD);
      var cl2 = R * 0.19 * (0.5 + 0.5 * mkRise), chh = R * 0.125;
      var wav = Math.sin(u * TAU * 2.4 + mk * 1.7 + ph) * 2.6;
      var wav2 = Math.sin(u * TAU * 2.4 + mk * 1.7 + ph - 0.9) * 1.4;
      p.poly([[m.x + 2, topM + 2], [m.x + 2 + cl2, topM + 4 + wav], [m.x + 2 + cl2 * 0.68, topM + 4 + chh * 0.55],
              [m.x + 2 + cl2 * 0.92, topM + 4 + chh + wav2], [m.x + 2, topM + 6 + chh]], INK);
      p.poly([[m.x + 3, topM + 3], [m.x + 2 + cl2 * 0.86, topM + 5 + wav], [m.x + 2 + cl2 * 0.60, topM + 5 + chh * 0.52],
              [m.x + 2 + cl2 * 0.80, topM + 5 + chh * 0.88 + wav2], [m.x + 3, topM + 5 + chh * 0.82]], mk % 2 ? PALE : CREAM);
      p.poly([[m.x + 3, topM + 3 + chh * 0.55], [m.x + 2 + cl2 * 0.74, topM + 5 + chh * 0.72 + wav2], [m.x + 3, topM + 5 + chh * 0.82]], GOLD);
      p.cellW(m.x - 1, topM - 4, 1, 1, PALE);
    }

    ringArcs(true);

    /* rising motes (fixed 8 indices, fading near the top of their path) */
    if (!low) {
      for (var qi = 0; qi < 6; qi++) {
        var kk = frac(u * 1.7 + qi / 5 + 54 * 0.001);
        if (kk > 0.84) continue;
        var qa = ph + qi * 2.39996, qd = R * (0.26 + 0.50 * hash(qi, 31));
        var qxx = ox + Math.cos(qa) * qd + Math.sin(kk * 6 + qi) * 4, qyy = gy + Math.sin(qa) * qd * 0.5 - kk * R * 0.42;
        var qcol = qi % 4 === 0 ? GOLD : (qi % 4 === 1 ? PALE : (qi % 4 === 2 ? BLUE_W : CREAM));
        if (kk > 0.6) qcol = qi % 2 ? LIT : BLUE_D;
        p.cellW(qxx, qyy, (qi % 3 === 0) ? 2 : 1, 1, qcol);
      }
    }
    p.blit(ctx, life);
    return true;
  }

  /* =====================================================================
   * 12) bless.area - one continuous spell, not a bow emblem:
   *     light gathers from the ground -> rises & unfolds into two cloth-ribbon
   *     wings + knot + trailing ribbons (they flap and lengthen) -> halo expands
   *     and thins, wing tips and tails detach, petals fall, whole form dissolves.
   *     real: area('bless', p, 32, 2), hearth x1.4. visual R x2.
   * ===================================================================== */
  function blessArea(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 8)) R = 32;
    R *= 2.0; /* visual size only; the event area stays radius 32 */
    var ox = +fx.x, oy = +fx.y; if (!isNum(ox)) ox = 0; if (!isNum(oy)) oy = 0;
    var ph = seedOf(fx), s = sweepSign(fx);
    var appear = smooth(0, 0.03, u);
    var life = appear * (1 - 0.985 * smooth(0.86, 0.997, u)) * endFade(u);
    if (life <= 0.004) return true;
    var ext = R * 1.40 + 20, topE = R * 1.42 + 18, botE = R * 1.36 + 16;
    var p = new Pix(ox - ext, oy - topE, ox + ext, oy + botE);
    var gy = oy + R * 0.76;

    var open = easeOut(clamp((u - 0.08) / 0.34, 0, 1));   /* unfold */
    var lift = easeOut(clamp(u / 0.46, 0, 1));           /* rises off the floor */
    var relax = smooth(0.58, 0.95, u);                    /* loosens, falls, dissolves */
    var bob = Math.sin(u * PI * 4.4 + ph) * R * 0.035 * (1 - 0.5 * relax);
    var cx = ox, cy = oy + R * 0.10 - R * 0.26 * lift + bob;
    var tilt = (0.24 * Math.sin(u * PI * 3.2 + ph) - 0.16 * open + 0.38 * relax) * (low ? 0.6 : 1);
    var openX = 0.18 + 0.82 * open, openY = 0.46 + 0.54 * open, sep = 0.16 * relax;

    function wpt(sd, lx, ly) {
      var X = cx + sd * (lx * openX + sep * Math.max(0, lx - 0.10)) * R;
      var Y = cy + (ly * openY + tilt * lx + relax * 0.30 * lx * lx) * R;
      return [X, Y];
    }
    function wpoly(sd, list, col) {
      if (!col) return;
      var a = [];
      for (var i = 0; i < list.length; i++) a.push(wpt(sd, list[i][0], list[i][1]));
      p.poly(a, col);
    }

    /* ---------- ground: gather ellipse, expands then fades as the spell lifts ---------- */
    var gr = easeOut(clamp(u / 0.40, 0, 1));
    var gvy = 1 - smooth(0.42, 0.80, u);
    if (gvy > 0.04) {
      var gn = low ? 2 : 3;
      for (var ga = 0; ga < gn; ga++) {
        var sp = TAU / gn, a0 = ph * 0.3 + ga * sp + 0.14 + u * 0.6, a1 = a0 + sp * 0.68;
        p.arc(ox + 1, gy + 3, R * (0.44 + 0.40 * gr) - R * 0.18 * relax, R * (0.15 + 0.13 * gr), 8, a0, a1, INK);
        p.arc(ox, gy, R * (0.44 + 0.40 * gr) - R * 0.18 * relax, R * (0.15 + 0.13 * gr), 4, a0, a1, ga % 2 ? LIT : GOLD);
      }
      for (var gt = 0; gt < (low ? 2 : 5); gt++) {
        var gta = PI * (0.18 + gt * 0.16), ca = Math.cos(gta), sa = Math.sin(gta);
        var len = R * 0.20 * (0.4 + 0.6 * gr);
        var gx0 = ox + ca * R * (0.86 + 0.02 * gt), gyy = gy + sa * R * 0.30 * 0.86 + 5;
        p.poly([[gx0 - 1, gyy], [gx0 + ca * len + 4, gyy + sa * len * 0.3], [gx0 + ca * len + 5, gyy + sa * len * 0.3 + 2.5], [gx0, gyy + 2.5]], gt % 2 ? PALE : LIT);
      }
    }

    /* ---------- casting: a rising seed of light from the floor to the knot ---------- */
    var seed = 1 - smooth(0.02, 0.30, u);
    if (seed > 0.04) {
      var riseR = (gy - cy);
      for (var k = 0; k < 5; k++) {
        var fq = frac(u * 3.4 + k / 5);
        if (fq > 0.90) continue;
        var sy = gy - fq * riseR;
        p.cellW(cx + ((k % 2) ? 2 : -2) + Math.sin(fq * 4 + k) * 2, sy, (k === 2) ? 2 : 1, 1, [WHITE, PALE, CREAM, GOLD, BLUE_W][k]);
      }
      var sr = low ? 2 : Math.max(1, Math.round(2 + 3 * seed));
      spark(p, cx, cy, sr, WHITE, PALE, GOLD);
    }

    /* ---------- tails: two cloth ribbons that lengthen, flap, then drop their tips ---------- */
    var tailLen = (0.14 + 0.76 * open) * (1 - 0.30 * relax);
    function tailRibbon(sd, sA, sB, extraX, extraY, cHull, cFace, cHi, cSh, shadowSide) {
      if (sB <= sA + 0.02) return;
      var N = 6, CLx = [], CLy = [], NLx = [], NLy = [];
      for (var i = 0; i <= N; i++) {
        var ss = sA + (sB - sA) * i / N;
        var sway = Math.sin(ss * 3.2 - u * 10 + ph + (sd > 0 ? 0.0 : 1.6)) * 0.10 * ss * (0.4 + 0.6 * open);
        var lx = 0.10 + ss * 0.30 + ss * ss * 0.14 * sd + sway;
        var ly = 0.12 + ss * tailLen;
        CLx.push(lx); CLy.push(ly);
      }
      for (var j = 0; j <= N; j++) {
        var j0 = Math.max(0, j - 1), j1 = Math.min(N, j + 1);
        var dxq = CLx[j1] - CLx[j0], dyq = CLy[j1] - CLy[j0], lq = Math.sqrt(dxq * dxq + dyq * dyq) || 1;
        NLx.push(-dyq / lq); NLy.push(dxq / lq);
      }
      function P2(i, c) {
        var ss = sA + (sB - sA) * i / N;
        var hw = 0.095 * (1 - 0.55 * Math.pow((ss - 0.1) / 1.0, 2)) * (0.65 + 0.35 * open);
        var lx = CLx[i] + NLx[i] * hw * c, ly = CLy[i] + NLy[i] * hw * c;
        var X = cx + sd * (lx + extraX) * R, Y = cy + (ly + extraY) * R;
        return [X, Y];
      }
      function band(c0, c1, col) {
        if (!col) return;
        var A = [], B = [];
        for (var i = 0; i <= N; i++) { A.push(P2(i, c0)); B.push(P2(i, c1)); }
        p.poly(A.concat(B.reverse()), col);
      }
      band(-1.06, 1.06, cHull);
      band(-0.84, 0.84, cFace);
      band(shadowSide ? 0.18 : -0.84, shadowSide ? 0.84 : -0.18, cSh);
      band(-0.84, -0.28, cHi);
    }
    var tailCols = low ? [[PALE, LIT, GOLD], [GOLD, LIT, PALE]] : [[CREAM, WHITE, GOLD], [PALE, CREAM, LIT]];
    for (var ti = 0; ti < 2; ti++) {
      var sdT = ti === 0 ? -1 : 1;
      var mainA = 0, mainB = 1 - 0.30 * relax;
      tailRibbon(sdT, mainA, mainB, 0, 0, INK, tailCols[ti][0], tailCols[ti][1], tailCols[ti][2], ti === 1);
      if (relax > 0.07) {
        var dX = sdT * 0.26 * relax, dY = 0.44 * relax;
        tailRibbon(sdT, Math.max(mainB, 0.66), 1.0, dX, dY, INK, ti === 0 ? CREAM : PALE, ti === 0 ? PALE : CREAM, ti === 0 ? LIT : GOLD, ti === 1);
      }
    }

    /* ---------- the two ribbon wings: unfold, flap with tilt, splay and drop outer tips ---------- */
    for (var wi = 0; wi < 2; wi++) {
      var sd = wi === 0 ? -1 : 1;
      wpoly(sd, [[0.08, -0.10], [0.86, -0.46], [0.72, 0.00], [0.86, 0.42], [0.08, 0.25]], INK);
      wpoly(sd, [[0.13, -0.07], [0.79, -0.39], [0.65, -0.02], [0.79, 0.35], [0.13, 0.22]], wi === 0 ? PALE : CREAM);
      wpoly(sd, [[0.16, -0.07], [0.75, -0.37], [0.63, -0.02], [0.17, -0.01]], low ? CREAM : WHITE);
      wpoly(sd, [[0.16, 0.02], [0.63, -0.01], [0.75, 0.32], [0.16, 0.20]], wi === 0 ? LIT : GOLD);
      wpoly(sd, [[0.18, -0.01], [0.49, -0.02], [0.46, 0.05], [0.19, 0.06]], wi === 0 ? GOLD : LIT);
      if (!low) {
        wpoly(sd, [[0.20, 0.14], [0.43, 0.02], [0.41, 0.09], [0.22, 0.20]], wi === 0 ? RUST : MID);
        var ce = wpt(sd, 0.60, 0.27); p.cellW(ce[0], ce[1], 2, 1, BLUE_W);
      }
      /* detached wing tips drift outward/up while the rest of the wing droops */
      if (relax > 0.08) {
        var ex1 = sd * 0.30 * relax, ey1 = -0.20 * relax;
        var tipPts = [[0.68, -0.30], [0.86, -0.46], [0.79, -0.12], [0.72, -0.08]];
        var a2 = [];
        for (var q = 0; q < tipPts.length; q++) { var wp = wpt(sd, tipPts[q][0], tipPts[q][1]); a2.push([wp[0] + ex1 * R, wp[1] + ey1 * R]); }
        p.poly(a2, wi === 0 ? PALE : CREAM);
        var ex2 = sd * 0.38 * relax, ey2 = 0.34 * relax;
        var tipPts2 = [[0.64, 0.22], [0.86, 0.42], [0.72, 0.10], [0.66, 0.12]];
        var a3 = [];
        for (var q2 = 0; q2 < tipPts2.length; q2++) { var wq = wpt(sd, tipPts2[q2][0], tipPts2[q2][1]); a3.push([wq[0] + ex2 * R, wq[1] + ey2 * R]); }
        p.poly(a3, wi === 0 ? LIT : GOLD);
        if (!low) { p.cellW(a2[1][0] + sd * 3, a2[1][1] + 2, 1, 1, BLUE_W); }
      }
    }

    /* ---------- knot: diamond, white cross, spark that shrinks as the ribbons loosen ---------- */
    var ks = 0.42 + 0.58 * open;
    var krx = R * 0.19 * ks, kry = R * 0.23 * ks;
    function KP(x, y) { return [cx + x * krx, cy + y * kry]; }
    p.poly([KP(0, -1), KP(1, 0), KP(0, 1), KP(-1, 0)], INK);
    p.poly([KP(0, -0.72), KP(0.72, 0), KP(0, 0), KP(-0.72, 0)], PALE);
    p.poly([KP(0, 0), KP(0.72, 0), KP(0, 0.72), KP(-0.72, 0)], GOLD);
    p.rectW(cx - Math.max(1.5, krx * 0.16), cy - kry * 0.52, Math.max(3, krx * 0.32), kry * 1.0, CREAM);
    p.rectW(cx - krx * 0.52, cy - Math.max(1.5, kry * 0.14), krx * 1.0, Math.max(3, kry * 0.28), CREAM);
    p.rectW(cx - 1, cy - kry * 0.25, 2, kry * 0.5, WHITE);
    spark(p, cx, cy, low ? 2 : 2 + (relax < 0.35 ? 1 : 0), WHITE, CREAM, PALE);

    /* ---------- halo: expands, thins, splits into two drifting arcs ---------- */
    var hy = cy - R * (0.40 + 0.10 * open + 0.08 * relax);
    var hr = R * (0.16 + 0.30 * easeOut(clamp(u / 0.52, 0, 1)) + 0.06 * relax);
    var hth = 5.5 - 2.5 * smooth(0.2, 0.8, u);
    var hgap = 0.10 + 0.38 * relax;
    for (var hi2 = 0; hi2 < (low ? 1 : 2); hi2++) {
      var hc = hi2 === 0 ? PI * 1.28 : PI * 1.72;
      var hs = PI * 0.62 * (1 - 0.45 * relax);
      var ha0 = hc - hs, ha1 = hc + hs;
      if (!low) p.arc(cx + 1, hy + 3, hr, hr * 0.72, hth + 3, ha0, ha1, INK);
      if (hi2 === 0) p.arc(cx, hy, hr, hr * 0.72, hth, ha0, ha1, CREAM);
      if (hi2 === 1) p.arc(cx, hy, hr, hr * 0.72, hth, ha0, ha1, PALE);
      if (!low && hi2 === 0) p.arc(cx, hy, hr - 2, hr * 0.72 - 2, 2, ha0 + 0.24, ha1 - 0.18, WHITE);
      if (!low && hi2 === 1) p.arc(cx, hy + 3, hr * 0.88, hr * 0.62, 2, ha0 + 0.2, ha1 - 0.16, BLUE_W);
    }
    /* tiny halo sparks flying outward in the open->relax transition */
    if (!low) {
      for (var hi3 = 0; hi3 < 4; hi3++) {
        var ha = PI * 0.25 + hi3 * PI * 0.5 + 0.10;
        var hk = (u - 0.26 - hi3 * 0.03) / 0.36;
        if (hk <= 0 || hk >= 1) continue;
        var radh = hr * (0.85 + 0.20 * hk);
        p.cellW(cx + Math.cos(ha) * radh, hy + Math.sin(ha) * radh * 0.72, 1 + (hk < 0.5 ? 1 : 0), 1, hi3 % 2 ? PALE : CREAM);
      }
    }

    /* ---------- falling petals / motes once the spell loosens ---------- */
    if (relax > 0.02) {
      var nP = low ? 3 : 8;
      for (var pi = 0; pi < nP; pi++) {
        var kp = clamp(relax * (0.85 + 0.30 * hash(pi, 7)), 0, 1);
        var x0 = cx + (hash(pi, 21) - 0.5) * R * 1.55;
        var y0 = cy + R * (0.02 + 0.30 * hash(pi, 13));
        var fx2 = x0 + Math.sin(kp * 6 + pi * 1.3) * R * 0.08 + kp * R * 0.12 * (pi % 2 ? 1 : -1);
        var fy2 = y0 + kp * R * (0.82 + 0.36 * hash(pi, 3));
        var col2 = pi % 4 === 0 ? PALE : (pi % 4 === 1 ? CREAM : (pi % 4 === 2 ? GOLD : (low ? LIT : BLUE_W)));
        if (kp > 0.8) col2 = pi % 2 ? LIT : GOLD;
        p.cellW(fx2, fy2, (pi % 3 === 0) ? 2 : 1, (pi % 2 === 0) ? 2 : 1, col2);
        if (!low && pi % 2 === 0) p.cellW(fx2 + 3, fy2 + 4, 1, 1, LIT);
      }
    }
    /* a few upward motes during the open phase */
    if (!low && relax < 0.5) {
      for (var mi2 = 0; mi2 < 4; mi2++) {
        var mk2 = frac(u * 1.6 + mi2 / 4);
        if (mk2 > 0.7) continue;
        var ma2 = ph + mi2 * 2.39996 + 0.4, mrad = R * (0.50 + 0.38 * hash(mi2, 9));
        p.cellW(cx + Math.cos(ma2) * mrad, cy + Math.sin(ma2) * mrad * 0.55 - mk2 * R * 0.70, (mi2 % 2) ? 2 : 1, 1,
          mi2 % 3 === 0 ? PALE : (mi2 % 3 === 1 ? GOLD : BLUE_W));
      }
    }
    p.blit(ctx, life);
    return true;
  }


  /* =====================================================================
   * exports + registration (identical route metadata to the baseline)
   * ===================================================================== */
  var draw = {
    sweepFan: sweepFan, sweepLine: sweepLine, sweepRing: sweepRing,
    lightLine: lightLine, lightRing: lightRing,
    bellRing: bellRing, bellLine: bellLine,
    flagRing: flagRing, safeArea: safeArea, ward: ward, blessArea: blessArea
  };
  var routeIds = [
    'jeanne.sweep.fan', 'jeanne.sweep.line', 'jeanne.sweep.ring',
    'jeanne.light.line', 'jeanne.light.ring', 'jeanne.bell.ring', 'jeanne.bell.line',
    'jeanne.flag.ring', 'jeanne.safe.area', 'jeanne.ward.ring', 'jeanne.bless.area'
  ];

  AFX.register({
    id: 'jeanne.sweep.fan', ownerDef: 'jeanne', kinds: ['sweep'], shapes: ['fan'], match: {},
    tier: 'basic', priority: 260, replaceStock: true, suppressGlow: true, suppressSwing: true, draw: sweepFan
  });
  AFX.register({
    id: 'jeanne.sweep.line', ownerDef: 'jeanne', kinds: ['sweep'], shapes: ['line'], match: {},
    tier: 'basic', priority: 255, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: sweepLine
  });
  AFX.register({
    id: 'jeanne.sweep.ring', ownerDef: 'jeanne', kinds: ['sweep'], shapes: ['ring'], match: {},
    tier: 'skill', priority: 250, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: sweepRing
  });
  AFX.register({
    id: 'jeanne.light.line', ownerDef: 'jeanne', kinds: ['light'], shapes: ['line'], match: {},
    tier: 'skill', priority: 245, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: lightLine
  });
  AFX.register({
    id: 'jeanne.light.ring', ownerDef: 'jeanne', kinds: ['light'], shapes: ['ring'], match: {},
    tier: 'skill', priority: 245, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: lightRing
  });
  AFX.register({
    id: 'jeanne.bell.ring', ownerDef: 'jeanne', kinds: ['bell'], shapes: ['ring'], match: {},
    tier: 'skill', priority: 245, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: bellRing
  });
  AFX.register({
    id: 'jeanne.bell.line', ownerDef: 'jeanne', kinds: ['bell'], shapes: ['line'], match: {},
    tier: 'skill', priority: 245, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: bellLine
  });
  AFX.register({
    id: 'jeanne.flag.ring', ownerDef: 'jeanne', kinds: ['flag'], shapes: ['ring'], match: {},
    tier: 'field', priority: 240, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: flagRing
  });
  AFX.register({
    id: 'jeanne.safe.area', ownerDef: 'jeanne', kinds: ['safe'], shapes: ['ring'], match: {},
    tier: 'field', priority: 240, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: safeArea
  });
  AFX.register({
    id: 'jeanne.ward.ring', ownerDef: 'jeanne', kinds: ['ward'], shapes: ['ring', 'circle'], match: {},
    tier: 'np', priority: 265, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: ward
  });
  AFX.register({
    id: 'jeanne.bless.area', ownerDef: 'jeanne', kinds: ['bless'], shapes: ['ring'], match: {},
    tier: 'field', priority: 240, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: blessArea
  });

  root.AllFXHeroes = root.AllFXHeroes || {};
  root.AllFXHeroes.jeanne = { draw: draw, routeIds: routeIds, COL: CLR, CFG: CFG, PALETTE: CLR, GRID: 2, PURE: true };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.AllFXHeroes.jeanne;
})(typeof window !== 'undefined' ? window : globalThis);

 })(scope);
 if(Object.keys(picked).length!==chosen.size)throw Error('Missing approved effect: jeanne');
 const api=live.AllFX,reg=api.register;
 api.register=function(r){
   if(picked[r.id]){
     const base=r.draw,approved=picked[r.id];
     r.draw=r.id==='jeanne.ward.ring'?function(c,f,...args){return (f.radius>=130?approved:base)(c,f,...args)}:approved;
   }
   return reg(r)
 };
 try{
 /* AllFX hero module - jeanne (贞德) - round 2, self-contained pure render.
 * Motif family: six-winged battle standard (pennon feathers + banner pole + blue-white star points).
 * N/R/SR/NP share: 2px grid, white-hot head cap, gold cloth body with deep umber fold valleys,
 * ivory/white core stripe, pale-blue guard lines, 4-point star heads, torn cloth tails and rising flecks.
 * No RNG, clock or state writes. All shapes stay inside fx radius/width; every alpha reaches 0 at u=1.
 */
(function (root) {
  'use strict';
  var AFX = root.AllFX;
  if (!AFX || typeof AFX.register !== 'function') throw new Error('jeanne.js: load AllFX core first');
  var TAU = Math.PI * 2, PI = Math.PI, G = 2;
  var C = {
    ink: '#452b10', deep: '#764c1c', body: '#c78f36', tone: '#f8d782', rim: '#fceec6',
    core: '#fefdf3', white: '#ffffff', blue: '#c5eafc', blueDeep: '#7ba8cd',
    blueWhite: '#ecf9fe', blueDim: '#98c8e5', accent2: '#f4ebb9',
    /* La Pucelle (NP) white-gold flame ramp: deep umber edge -> gold body -> white core. */
    flameDeep: '#9c5a1a', flameGold: '#ffc84f', flamePale: '#ffe9a6'
  };
  /* Cast-shared NP nameplate spec: EN / CN+cast / border gold / pale name / id / NP name. */
  var NP_SPEC = { en: 'LA PUCELLE', sub: "红莲圣女  ·  JEANNE D'ARC", gold: '#f6cf7d', pale: '#fff6dd', name: 'jeanne', np: 'La Pucelle' };
  var CFG = {
    grid: 2, reach: 0.94, fanHead0: 0.56, fanHeadEnd: 0.28, fanTailDelay: 0.22, fanTailPow: 2.05,
    fanTailMax: 0.68, fanFadeStart: 0.78, fanFadeK: 0.84, fanWidthFrac: 0.195,
    lineHead0: 0.31, lineHeadEnd: 0.26, lineFadeStart: 0.66, lineFadeK: 0.86,
    lightHead0: 0.28, lightHeadEnd: 0.24, bellHead0: 0.26, bellHeadEnd: 0.24,
    ringFadeStart: 0.68, ringFadeK: 0.88, fieldFadeStart: 0.82, fieldFadeK: 0.86
  };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function isFiniteNum(v) { return typeof v === 'number' && Number.isFinite(v); }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 2.2); }
  function hash(i, k) {
    var h = (Math.imul(i | 0, 374761393) + Math.imul(k | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function frac(v) { return v - Math.floor(v); }
  function snap(v) { return Math.round(v / G) * G; }
  function seedOf(fx) { return ((fx.actionId | 0) * 0.37 + (fx.seed | 0) * 0.73); }
  function sweepSign(fx) {
    var s = fx.sweep;
    if (s === true) return 1;
    if (s === false) return -1;
    if (typeof s === 'string') {
      s = s.toLowerCase();
      if (s === 'cw' || s === '1' || s === '+1') return 1;
      if (s === 'ccw' || s === '-1') return -1;
    }
    s = +s;
    if (s > 0) return 1;
    if (s < 0) return -1;
    var f = fx.facing;
    if (f === true) return 1;
    if (f === false) return -1;
    f = +f;
    if (f > 0) return 1;
    if (f < 0) return -1;
    return ((fx.actionId | 0) & 1) ? 1 : -1;
  }
  function endFade(u) { return 1 - smooth(0.972, 1.0, u); }
  function resetState(ctx) {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
  }

  /* ---------- pixel primitives ---------- */
  function linePx(ctx, x0, y0, x1, y1, color, alpha, th) {
    if (alpha <= 0.004) return;
    var dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 0.5) return;
    th = th || 2;
    var n = Math.max(1, Math.ceil(len / G));
    ctx.fillStyle = color;
    ctx.globalAlpha = clamp(alpha, 0, 1);
    for (var i = 0; i <= n; i++) {
      var x = snap(x0 + dx * i / n), y = snap(y0 + dy * i / n);
      ctx.fillRect(x - th / 2, y - th / 2, th, th);
    }
  }
  function strokePx(ctx, pts, color, alpha, th) {
    if (alpha <= 0.004 || !pts || pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.strokeStyle = color;
    ctx.lineWidth = th || 2;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.stroke();
  }
  function fillRectSnap(ctx, x, y, w, h, color, alpha) {
    if (alpha <= 0.004) return;
    ctx.fillStyle = color;
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillRect(snap(x) - w / 2, snap(y) - h / 2, w, h);
  }
  /* top-left 2px-grid pixel used by the NP flame particles and nameplate icon */
  function px(ctx, x, y, w, h, color, alpha) {
    if (alpha <= 0.004) return;
    ctx.fillStyle = color;
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillRect(snap(x), snap(y), w, h);
  }
  function poly(ctx, pts, fill, alpha) {
    if (alpha <= 0.004 || !pts.length) return;
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var x = snap(pts[i][0]), y = snap(pts[i][1]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  /* Four-point star with gold under-star, white core arms and 2px petals. */
  function star4(ctx, x, y, r, ang, alpha, low, gold) {
    if (alpha <= 0.004 || r <= 1) return;
    var ca = Math.cos(ang || 0), sa = Math.sin(ang || 0);
    if (!low) {
      linePx(ctx, x - ca * (r + 2), y - sa * (r + 2), x + ca * (r + 2), y + sa * (r + 2), gold ? C.tone : C.blueDeep, alpha * 0.62, 4);
      linePx(ctx, x + sa * (r + 1), y - ca * (r + 1), x - sa * (r + 1), y + ca * (r + 1), gold ? C.deep : C.blue, alpha * 0.55, 4);
    }
    linePx(ctx, x - ca * r, y - sa * r, x + ca * r, y + sa * r, C.rim, alpha * 0.96, 2);
    linePx(ctx, x + sa * r * 0.84, y - ca * r * 0.84, x - sa * r * 0.84, y + ca * r * 0.84, C.core, alpha * 0.94, 2);
    linePx(ctx, x - ca * r * 0.74, y - sa * r * 0.74, x + ca * r * 0.74, y + sa * r * 0.74, C.core, alpha, 2);
    linePx(ctx, x + sa * r * 0.58, y - ca * r * 0.58, x - sa * r * 0.58, y + ca * r * 0.58, C.core, alpha * 0.92, 2);
    if (!low && r >= 4) {
      var d = r * 0.60, dg = 0.7071, k, ux, uy, px, py;
      ctx.fillStyle = gold ? C.tone : C.blueWhite;
      ctx.globalAlpha = clamp(alpha * 0.86, 0, 1);
      for (k = 0; k < 4; k++) {
        ux = (k < 2 ? 1 : -1) * dg; uy = (k % 2 ? 1 : -1) * dg;
        px = x + (ca * ux - sa * uy) * d; py = y + (sa * ux + ca * uy) * d;
        ctx.fillRect(snap(px) - 1, snap(py) - 1, 2, 2);
      }
    }
    ctx.fillStyle = C.core;
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillRect(snap(x) - 2, snap(y) - 2, 4, 4);
  }

  /* Raised diamond with two facet tones. */
  function crystal(ctx, x, y, rx, ry, ang, alpha, low, warm) {
    if (alpha <= 0.004) return;
    var ca = Math.cos(ang || 0), sa = Math.sin(ang || 0);
    function P(lx, ly) { return [x + ca * lx - sa * ly, y + sa * lx + ca * ly]; }
    var top = P(0, -ry), right = P(rx, 0), bottom = P(0, ry), left = P(-rx, 0);
    poly(ctx, [top, right, bottom, left], C.ink, alpha * 0.92);
    if (!low) {
      poly(ctx, [P(0, -ry + 1.2), P(rx - 1.2, 0), P(0, 0.4), P(-rx + 1.2, 0)], warm ? C.tone : C.blue, alpha * 0.86);
      poly(ctx, [P(0, 0.4), P(rx - 1.2, 0), P(0, ry - 1.2), P(-rx + 1.2, 0)], warm ? C.body : C.blueDeep, alpha * 0.82);
      linePx(ctx, top[0], top[1], bottom[0], bottom[1], warm ? C.rim : C.blueWhite, alpha * 0.88, 2);
      ctx.fillStyle = C.core; ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillRect(snap(x) - 1, snap(y) - 1, 2, 2);
    } else {
      poly(ctx, [P(0, -ry + 1), P(rx - 1, 0), P(0, ry - 1), P(-rx + 1, 0)], warm ? C.rim : C.blueWhite, alpha * 0.9);
    }
  }

  /* ---------- generic polar helpers ---------- */
  function arcRun(ctx, r, a0, a1, color, alpha, th) {
    if (alpha <= 0.004 || Math.abs(a1 - a0) < 0.002) return;
    var n = Math.max(3, Math.min(110, Math.ceil(Math.abs(a1 - a0) * Math.max(4, r) / 4)));
    var i, a, x, y;
    ctx.beginPath();
    for (i = 0; i <= n; i++) {
      a = a0 + (a1 - a0) * i / n;
      x = snap(Math.cos(a) * r); y = snap(Math.sin(a) * r);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.strokeStyle = color; ctx.lineWidth = th || 2; ctx.lineCap = 'butt'; ctx.stroke();
  }
  function ellipseRun(ctx, rx, ry, rot, a0, a1, color, alpha, th) {
    if (alpha <= 0.004 || Math.abs(a1 - a0) < 0.002) return;
    var cr = Math.cos(rot || 0), sr = Math.sin(rot || 0);
    var n = Math.max(4, Math.min(110, Math.ceil(Math.abs(a1 - a0) * Math.max(rx, ry) / 4)));
    var i, a, x, y, px, py;
    ctx.beginPath();
    for (i = 0; i <= n; i++) {
      a = a0 + (a1 - a0) * i / n;
      x = Math.cos(a) * rx; y = Math.sin(a) * ry;
      px = x * cr - y * sr; py = x * sr + y * cr;
      if (i === 0) ctx.moveTo(snap(px), snap(py)); else ctx.lineTo(snap(px), snap(py));
    }
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.strokeStyle = color; ctx.lineWidth = th || 2; ctx.lineCap = 'butt'; ctx.stroke();
  }
  function ellipsePoint(rx, ry, rot, a) {
    var cr = Math.cos(rot || 0), sr = Math.sin(rot || 0);
    var x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    return [x * cr - y * sr, x * sr + y * cr];
  }

  function fillBand(ctx, geo, q0, q1, tLo, tHi, fill, alpha, shiftX, shiftY) {
    if (alpha <= 0.004 || q1 <= q0 + 0.0005) return;
    var n = Math.max(2, Math.min(84, Math.ceil(geo.n * (q1 - q0))));
    var i, q, a, pt;
    var sx = shiftX || 0, sy = shiftY || 0;
    ctx.beginPath();
    for (i = 0; i <= n; i++) {
      q = q0 + (q1 - q0) * i / n;
      a = typeof tLo === 'function' ? tLo(q) : tLo;
      pt = geo.pt(q, clamp(a, 0, 1));
      if (i === 0) ctx.moveTo(pt[0] + sx, pt[1] + sy); else ctx.lineTo(pt[0] + sx, pt[1] + sy);
    }
    for (i = n; i >= 0; i--) {
      q = q0 + (q1 - q0) * i / n;
      a = typeof tHi === 'function' ? tHi(q) : tHi;
      pt = geo.pt(q, clamp(a, 0, 1));
      ctx.lineTo(pt[0] + sx, pt[1] + sy);
    }
    ctx.closePath();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  /* Fan geometry: q = 0 tail .. 1 head, t = 0 outer rim .. 1 inner rim. */
  function fanGeo(o) {
    var Rdraw = o.Rdraw, Roff = o.Roff, wMax = o.wMax, tailInset = o.tailInset;
    var aBase = o.aBase, s = o.s, arc = o.arc, p0 = o.p0, p1 = o.p1;
    var disp = p1 - p0, bevel = o.bevel, ph = o.ph, wobAmp = o.wobAmp;
    function prof(q) {
      q = clamp(q, 0, 1);
      if (q < 0.80) return Math.pow(q / 0.80, 1.38);
      return 1 - 0.68 * Math.pow((q - 0.80) / 0.20, 1.45);
    }
    function pt(q, t) {
      q = clamp(q, 0, 1); t = clamp(t, 0, 1);
      var pf = prof(q);
      var a = aBase + s * arc * (p0 + disp * q) + s * bevel * (0.5 - t) * smooth(0.74, 1, q);
      var wob = wobAmp * Math.sin(q * 11 + ph + t * 3.2);
      var ro = Rdraw - Roff - tailInset * Math.pow(1 - q, 1.5) + wob;
      if (ro > Rdraw) ro = Rdraw;
      var th = 1.5 + (wMax - 1.5) * pf;
      var r = ro - th * t;
      return [snap(Math.cos(a) * r), snap(Math.sin(a) * r)];
    }
    return {
      pt: pt, arc: arc, aBase: aBase, s: s, p0: p0, p1: p1, Rdraw: Rdraw, Roff: Roff,
      n: Math.max(8, Math.min(86, Math.ceil(Math.abs(disp) * arc * Rdraw / 6)))
    };
  }

  function drawFanFeather(ctx, g, o, life, low, ph) {
    var q0 = o.q0 == null ? 0 : o.q0;
    var q1 = 1, body = o.body, edge = o.edge, coreStart = o.coreStart;
    var coreHalf = o.coreHalf, rail = o.rail, isMain = o.isMain, seams = o.seams;
    if (q1 <= q0 + 0.01) return;
    var edgeTh = isMain ? 0.052 : 0.065;
    fillBand(ctx, g, q0, q1, 0, 1, C.ink, 0.97 * life);
    fillBand(ctx, g, q0 + 0.012, q1, 0.08, 0.90, body, 0.97 * life);
    /* raised cloth highlight and deep fold valley */
    fillBand(ctx, g, q0 + 0.05, q1, function (q) { return 0.20 + 0.055 * Math.sin(q * 12 + ph); },
      function (q) { return 0.30 + 0.055 * Math.sin(q * 12 + ph); }, C.tone, 0.80 * life);
    fillBand(ctx, g, q0 + 0.02, q1, function (q) { return 0.55 + 0.055 * Math.sin(q * 10 + ph + 1.4); },
      function (q) { return 0.65 + 0.055 * Math.sin(q * 10 + ph + 1.4); }, C.deep, 0.66 * life);
    fillBand(ctx, g, q0 + 0.10, q1, function (q) { return 0.725 + 0.04 * Math.sin(q * 9 + ph + 2.2); },
      function (q) { return 0.775 + 0.04 * Math.sin(q * 9 + ph + 2.2); }, edge, 0.60 * life);
    fillBand(ctx, g, q0 + 0.02, q1, 0.90, 0.995, C.ink, 0.72 * life);
    /* gold outer rim with white-heavy leading half */
    fillBand(ctx, g, q0, q1, 0, edgeTh, edge, 0.96 * life);
    fillBand(ctx, g, Math.max(q0, 0.46), q1, 0, edgeTh * 0.36, C.core, 0.86 * life);
    /* pale-blue guard rail, broken into 3 stitched runs */
    if (rail && !low) {
      var runs = [[0.16, 0.37], [0.42, 0.63], [0.68, 0.93]];
      for (var ri = 0; ri < runs.length; ri++) {
        var r0 = Math.max(q0, runs[ri][0]), r1 = runs[ri][1];
        if (r1 > r0 + 0.01) fillBand(ctx, g, r0, r1, 0.805, 0.855, C.blue, 0.82 * life);
      }
    }
    if (rail && low) fillBand(ctx, g, Math.max(q0, 0.30), 0.92, 0.805, 0.855, C.blue, 0.66 * life);
    /* white-hot core: starts slim, widens toward the head */
    var cs = Math.max(q0, coreStart);
    if (cs < 0.98) {
      fillBand(ctx, g, cs, q1, function (q) {
        var h = coreHalf * (0.12 + 0.88 * smooth(coreStart, 1, q)) * 1.8;
        return 0.44 + 0.03 * Math.sin(q * 13 + ph) - h;
      }, function (q) {
        var h = coreHalf * (0.12 + 0.88 * smooth(coreStart, 1, q)) * 1.8;
        return 0.44 + 0.03 * Math.sin(q * 13 + ph) + h;
      }, C.blueWhite, 0.32 * life);
      fillBand(ctx, g, cs, q1, function (q) {
        var h = coreHalf * (0.12 + 0.88 * smooth(coreStart, 1, q));
        return 0.44 + 0.03 * Math.sin(q * 13 + ph) - h;
      }, function (q) {
        var h = coreHalf * (0.12 + 0.88 * smooth(coreStart, 1, q));
        return 0.44 + 0.03 * Math.sin(q * 13 + ph) + h;
      }, C.core, 0.98 * life);
      fillBand(ctx, g, cs, q1, function (q) {
        var h = coreHalf * (0.12 + 0.88 * smooth(coreStart, 1, q)) * 0.50;
        return 0.44 + 0.03 * Math.sin(q * 13 + ph) - h;
      }, function (q) {
        var h = coreHalf * (0.12 + 0.88 * smooth(coreStart, 1, q)) * 0.50;
        return 0.44 + 0.03 * Math.sin(q * 13 + ph) + h;
      }, C.white, 0.98 * life);
    }
    /* white-gold head cap + bevelled cut */
    fillBand(ctx, g, Math.max(q0, 0.948), 1, 0.06, 0.88, C.core, 0.96 * life);
    fillBand(ctx, g, Math.max(q0, 0.975), 1, 0.14, 0.76, C.white, 0.96 * life);
    /* inner gilded edge */
    fillBand(ctx, g, Math.max(q0, 0.50), 1, 0.905, 0.972, C.tone, 0.78 * life);
    /* cloth seams / fold creases */
    if (seams && !low) {
      var qs = [0.265, 0.405, 0.545, 0.685, 0.815];
      for (var si = 0; si < qs.length; si++) {
        var sq = qs[si];
        if (sq < q0 + 0.05) continue;
        fillBand(ctx, g, sq - 0.005, sq + 0.005, 0.12 + 0.02 * (si % 2), 0.76, C.deep, 0.42 * life);
        fillBand(ctx, g, sq + 0.008, sq + 0.014, 0.16, 0.36, C.rim, 0.44 * life);
      }
    }
    /* 2px stitched teeth on the outer rim + inner hem */
    if (!low) {
      var step = Math.max(2, Math.round(g.n / 12)), ti, tq, tp;
      for (ti = 1; ti < g.n; ti += step) {
        tq = q0 + (q1 - q0) * ti / g.n;
        tp = g.pt(tq, 0.02);
        fillRectSnap(ctx, tp[0], tp[1], 2, 2, (ti % 3 === 0) ? C.blueWhite : C.core, 0.78 * life);
        if (ti % 2 === 0) {
          tp = g.pt(tq, 0.94);
          fillRectSnap(ctx, tp[0], tp[1], 2, 2, (ti % 4 === 0) ? C.blue : C.tone, 0.60 * life);
        }
      }
    }
  }

  /* Curved ribbon geometry for rings / feathers. */
  function arcGeo(o) {
    var rOut = o.rOut, rIn = o.rOut - o.width, a0 = o.a0, a1 = o.a1;
    var sgn = a1 >= a0 ? 1 : -1, span = Math.abs(a1 - a0);
    var bevel = Math.min(0.085, span * 0.11);
    function prof(q) {
      q = clamp(q, 0, 1);
      if (q < 0.82) return 0.13 + 0.87 * Math.pow(q / 0.82, 1.25);
      return 1 - 0.17 * Math.pow((q - 0.82) / 0.18, 1.5);
    }
    function pt(q, t) {
      q = clamp(q, 0, 1); t = clamp(t, 0, 1);
      var a = a0 + (a1 - a0) * q + sgn * bevel * (0.5 - t) * smooth(0.74, 1, q);
      var r = rOut - o.width * prof(q) * t;
      return [snap(Math.cos(a) * r), snap(Math.sin(a) * r)];
    }
    return { pt: pt, n: Math.max(8, Math.min(80, Math.ceil(span * rOut / 5))), sgn: sgn, a0: a0, a1: a1, rOut: rOut, width: o.width };
  }

  /* One cloth-feather arc; can start with 2 torn tail chips. */
  function drawArcFeather(ctx, o, life, low, ph) {
    var g = arcGeo(o);
    var qBody = o.breaks ? 0.075 : 0;
    var body = o.body || C.body, edge = o.edge || C.rim;
    if (o.breaks) {
      fillBand(ctx, g, 0, 0.022, 0.12, 0.86, C.ink, 0.86 * life);
      fillBand(ctx, g, 0, 0.022, 0.26, 0.74, edge, 0.82 * life);
      fillBand(ctx, g, 0.032, 0.052, 0.18, 0.80, C.ink, 0.84 * life);
      fillBand(ctx, g, 0.032, 0.052, 0.32, 0.68, C.blueWhite, 0.80 * life);
    }
    fillBand(ctx, g, qBody, 1, 0, 1, C.ink, 0.97 * life);
    fillBand(ctx, g, qBody + 0.01, 1, 0.07, 0.91, body, 0.97 * life);
    fillBand(ctx, g, Math.max(qBody, 0.14), 1, function (q) { return 0.20 + 0.055 * Math.sin(q * 14 + ph); },
      function (q) { return 0.31 + 0.055 * Math.sin(q * 14 + ph); }, C.tone, 0.82 * life);
    fillBand(ctx, g, Math.max(qBody, 0.05), 1, function (q) { return 0.56 + 0.05 * Math.sin(q * 11 + ph + 1.2); },
      function (q) { return 0.66 + 0.05 * Math.sin(q * 11 + ph + 1.2); }, C.deep, 0.64 * life);
    fillBand(ctx, g, Math.max(qBody, 0.32), 1, function (q) { return 0.67 + 0.045 * Math.sin(q * 13 + ph + 2.1); },
      function (q) { return 0.73 + 0.045 * Math.sin(q * 13 + ph + 2.1); }, edge, 0.62 * life);
    fillBand(ctx, g, qBody, 1, 0, 0.065, edge, 0.96 * life);
    fillBand(ctx, g, Math.max(qBody, 0.46), 1, 0, 0.024, C.core, 0.84 * life);
    fillBand(ctx, g, qBody, 1, 0.925, 1, C.ink, 0.72 * life);
    if (o.rail !== false && !low) {
      fillBand(ctx, g, Math.max(qBody, 0.18), 0.46, 0.80, 0.86, o.rail || C.blue, 0.80 * life);
      fillBand(ctx, g, Math.max(qBody, 0.57), 0.93, 0.80, 0.86, o.rail || C.blue, 0.74 * life);
    }
    /* white-hot core */
    var cs = Math.max(qBody, o.coreStart == null ? 0.38 : o.coreStart);
    fillBand(ctx, g, cs, 1, function (q) {
      var h = (o.coreHalf || 0.12) * (0.14 + 0.86 * smooth(cs, 1, q)) * 1.7;
      return 0.43 + 0.025 * Math.sin(q * 12 + ph) - h;
    }, function (q) {
      var h = (o.coreHalf || 0.12) * (0.14 + 0.86 * smooth(cs, 1, q)) * 1.7;
      return 0.43 + 0.025 * Math.sin(q * 12 + ph) + h;
    }, C.blueWhite, 0.30 * life);
    fillBand(ctx, g, cs, 1, function (q) {
      var h = (o.coreHalf || 0.12) * (0.14 + 0.86 * smooth(cs, 1, q));
      return 0.43 + 0.025 * Math.sin(q * 12 + ph) - h;
    }, function (q) {
      var h = (o.coreHalf || 0.12) * (0.14 + 0.86 * smooth(cs, 1, q));
      return 0.43 + 0.025 * Math.sin(q * 12 + ph) + h;
    }, C.core, 0.98 * life);
    fillBand(ctx, g, cs, 1, function (q) {
      var h = (o.coreHalf || 0.12) * (0.14 + 0.86 * smooth(cs, 1, q)) * 0.48;
      return 0.43 + 0.025 * Math.sin(q * 12 + ph) - h;
    }, function (q) {
      var h = (o.coreHalf || 0.12) * (0.14 + 0.86 * smooth(cs, 1, q)) * 0.48;
      return 0.43 + 0.025 * Math.sin(q * 12 + ph) + h;
    }, C.white, 0.98 * life);
    /* head cap */
    fillBand(ctx, g, 0.946, 1, 0.06, 0.89, C.core, 0.95 * life);
    fillBand(ctx, g, 0.974, 1, 0.14, 0.77, C.white, 0.95 * life);
    fillBand(ctx, g, Math.max(qBody, 0.52), 1, 0.905, 0.972, C.tone, 0.76 * life);
    /* seams and rim pixels */
    if (!low) {
      var qs = [0.25, 0.42, 0.59, 0.76, 0.88], si, sq;
      for (si = 0; si < qs.length; si++) {
        sq = qs[si];
        if (sq < qBody + 0.04) continue;
        fillBand(ctx, g, sq - 0.006, sq + 0.006, 0.13, 0.78, C.deep, 0.40 * life);
        fillBand(ctx, g, sq + 0.009, sq + 0.016, 0.17, 0.35, edge, 0.42 * life);
      }
      var step = Math.max(2, Math.round(g.n / 12)), ti, tq, tp;
      for (ti = 1; ti < g.n; ti += step) {
        tq = qBody + (1 - qBody) * ti / g.n;
        tp = g.pt(tq, 0.024);
        fillRectSnap(ctx, tp[0], tp[1], 2, 2, (ti % 3 === 0) ? C.blueWhite : C.core, 0.72 * life);
      }
    }
    /* leading star (white with gold underlay) */
    var hp = g.pt(1, 0.35);
    var hs = o.headStar == null ? 0.11 : o.headStar;
    if (hs > 0) star4(ctx, hp[0], hp[1], (low ? 4.6 : 5.8) + hs * g.width, Math.atan2(hp[1], hp[0]), 0.95 * life, low, true);
  }

  /* Radial feather / banner blade, drawn from inner to outer; used by wards & fields. */
  function radialFeather(ctx, ang, r0, r1, halfW, o, life, low, ph) {
    var n = 10, i, q, rr, hw, aL, aR, ptsL = [], ptsR = [];
    var body = o.body || C.body, edge = o.edge || C.rim;
    var profile = function (q) {
      if (q < 0.82) return Math.pow(q / 0.82, 0.62);
      return 1 - 0.88 * Math.pow((q - 0.82) / 0.18, 1.35);
    };
    for (i = 0; i <= n; i++) {
      q = i / n; rr = r0 + (r1 - r0) * q;
      hw = Math.max(1, halfW * profile(q) * (1 + 0.06 * Math.sin(q * 8 + ph)));
      aL = ang - Math.asin(clamp(hw / rr, -0.95, 0.95));
      aR = ang + Math.asin(clamp(hw / rr, -0.95, 0.95));
      ptsL.push([snap(Math.cos(aL) * rr), snap(Math.sin(aL) * rr)]);
      ptsR.push([snap(Math.cos(aR) * rr), snap(Math.sin(aR) * rr)]);
    }
    var all = ptsL.concat(ptsR.slice().reverse());
    poly(ctx, all, C.ink, 0.96 * life);
    /* inner body, offset slightly toward leading (upper) edge */
    var inL = [], inR = [];
    for (i = 1; i < n; i++) {
      q = i / n; rr = r0 + (r1 - r0) * q;
      hw = Math.max(0.5, halfW * profile(q) * 0.76);
      aL = ang - Math.asin(clamp(hw / rr, -0.95, 0.95));
      aR = ang + Math.asin(clamp(hw / rr, -0.95, 0.95));
      inL.push([snap(Math.cos(aL) * rr), snap(Math.sin(aL) * rr)]);
      inR.push([snap(Math.cos(aR) * rr), snap(Math.sin(aR) * rr)]);
    }
    if (inL.length) poly(ctx, inL.concat(inR.slice().reverse()), body, 0.97 * life);
    /* central gold-trimmed highlight */
    var hiL = [], hiR = [];
    for (i = 2; i <= n - 1; i++) {
      q = i / n; rr = r0 + (r1 - r0) * q;
      hw = Math.max(0.4, halfW * profile(q) * 0.25);
      aL = ang - Math.asin(clamp(hw / rr, -0.95, 0.95));
      aR = ang + Math.asin(clamp(hw / rr, -0.95, 0.95));
      hiL.push([snap(Math.cos(aL) * rr), snap(Math.sin(aL) * rr)]);
      hiR.push([snap(Math.cos(aR) * rr), snap(Math.sin(aR) * rr)]);
    }
    if (hiL.length) {
      poly(ctx, hiL.concat(hiR.slice().reverse()), o.hi || C.tone, 0.87 * life);
      if (!low) {
        strokePx(ctx, hiL, C.core, 0.78 * life, 2);
      }
    }
    /* bright leading edge + 2px serration */
    var edgePts = [];
    for (i = 1; i <= n; i++) {
      q = i / n; rr = r0 + (r1 - r0) * q;
      hw = Math.max(1, halfW * profile(q));
      aL = ang - Math.asin(clamp(hw / rr, -0.95, 0.95));
      edgePts.push([snap(Math.cos(aL) * rr), snap(Math.sin(aL) * rr)]);
    }
    strokePx(ctx, edgePts, edge, 0.92 * life, 2);
    strokePx(ctx, edgePts.slice(Math.floor(n * 0.5)), C.core, 0.80 * life, 2);
    /* feather barb ticks */
    if (!low) {
      for (i = 2; i < n - 1; i += 2) {
        q = i / n; rr = r0 + (r1 - r0) * q;
        hw = halfW * profile(q);
        linePx(ctx, Math.cos(ang) * rr - Math.sin(ang) * hw * 0.52, Math.sin(ang) * rr + Math.cos(ang) * hw * 0.52,
          Math.cos(ang) * rr, Math.sin(ang) * rr, i % 4 === 0 ? C.blueWhite : edge, 0.58 * life, 2);
      }
    }
    /* tip star */
    if (o.tipStar !== false) {
      var px = Math.cos(ang) * (r1 - 1), py = Math.sin(ang) * (r1 - 1);
      star4(ctx, px, py, (low ? 4.4 : 5.2) + (o.tipBoost || 0), ang + PI / 2, 0.94 * life, low, o.warm !== false);
    }
    /* trailing tatter */
    if (!low && o.tatter) {
      var tt = [Math.cos(ang + 0.3) * (r0 + (r1 - r0) * 0.35), Math.sin(ang + 0.3) * (r0 + (r1 - r0) * 0.35)];
      fillRectSnap(ctx, tt[0], tt[1], 2, 4, C.blueWhite, 0.80 * life);
    }
  }

  /* ---------- small bell glyph ---------- */
  function bellGlyph(ctx, x, y, s, alpha, low, warm) {
    if (alpha <= 0.004 || s <= 1) return;
    function P(lx, ly) { return [x + lx * s, y + ly * s]; }
    var top = P(0, -1.12), shL = P(-0.42, -0.92), midL = P(-0.58, -0.18), flL = P(-0.90, 0.72);
    var lipL = P(-1.0, 0.80), lipR = P(1.0, 0.80), flR = P(0.90, 0.72), midR = P(0.58, -0.18), shR = P(0.42, -0.92);
    var body = [top, shL, midL, flL, lipL, lipR, flR, midR, shR];
    poly(ctx, [P(-0.16, -1.16), P(0.16, -1.16), P(0.20, -0.96), P(-0.20, -0.96)], C.ink, alpha);
    poly(ctx, body, C.deep, alpha);
    poly(ctx, [P(0, -1.0), P(-0.34, -0.82), P(-0.49, -0.16), P(-0.78, 0.64), P(0, 0.64), P(0, -1.0)], warm ? C.tone : C.rim, alpha * 0.95);
    poly(ctx, [P(0, -1.0), P(0.34, -0.82), P(0.49, -0.16), P(0.78, 0.64), P(0, 0.64), P(0, -1.0)], C.body, alpha * 0.95);
    poly(ctx, [P(-0.86, 0.72), P(0.86, 0.72), P(0.98, 0.82), P(-0.98, 0.82)], C.rim, alpha * 0.96);
    linePx(ctx, x, y - 0.96 * s, x, y + 0.58 * s, C.ink, alpha * 0.52, 2);
    linePx(ctx, P(-0.22, -0.72)[0], P(-0.22, -0.72)[1], P(-0.40, 0.40)[0], P(-0.40, 0.40)[1], C.core, alpha * 0.82, 2);
    if (!low) linePx(ctx, P(0.28, -0.64)[0], P(0.28, -0.64)[1], P(0.48, 0.46)[0], P(0.48, 0.46)[1], C.deep, alpha * 0.72, 2);
    /* clapper star */
    star4(ctx, x, y + 0.90 * s, Math.max(2.4, s * 0.32), 0.0, alpha * 0.96, low, warm);
    /* top loop */
    arcRunLocal(ctx, x, y - 1.06 * s, s * 0.30, PI * 1.04, PI * 1.96, C.ink, alpha * 0.95, 3);
    arcRunLocal(ctx, x, y - 1.06 * s, s * 0.30, PI * 1.10, PI * 1.90, C.rim, alpha * 0.90, 1.6);
  }
  function arcRunLocal(ctx, cx, cy, r, a0, a1, color, alpha, th) {
    if (alpha <= 0.004) return;
    var n = 10, i, a;
    ctx.beginPath();
    for (i = 0; i <= n; i++) { a = a0 + (a1 - a0) * i / n; if (i === 0) ctx.moveTo(snap(cx + Math.cos(a) * r), snap(cy + Math.sin(a) * r)); else ctx.lineTo(snap(cx + Math.cos(a) * r), snap(cy + Math.sin(a) * r)); }
    ctx.globalAlpha = clamp(alpha, 0, 1); ctx.strokeStyle = color; ctx.lineWidth = th; ctx.lineCap = 'butt'; ctx.stroke();
  }

  /* ================================================================== */
  /* 1) sweep.fan - six-winged battle standard                           */
  /* ================================================================== */
  function sweepFan(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R0 = +fx.radius; if (!(R0 > 20)) R0 = 148;
    var arc = +fx.arc; if (!(arc > 0)) arc = PI;
    if (arc > PI + 0.001) arc = PI;
    var ang = +fx.angle; if (!isFinite(ang)) ang = 0;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var Rdraw = Math.floor(R0 * CFG.reach / G) * G;
    if (Rdraw < 24) return false;
    var s = sweepSign(fx), ph = seedOf(fx);
    var headT = CFG.fanHead0 + (1 - CFG.fanHead0) * easeOut(clamp(u / CFG.fanHeadEnd, 0, 1));
    var tailT = CFG.fanTailMax * Math.pow(clamp((u - CFG.fanTailDelay) / (1 - CFG.fanTailDelay), 0, 1), CFG.fanTailPow);
    if (tailT > headT - 0.045) tailT = headT - 0.045;
    var span = headT - tailT;
    var life = (1 - CFG.fanFadeK * smooth(CFG.fanFadeStart, 1, u)) * endFade(u);
    if (life <= 0.003) return true;
    var aBase = ang - s * arc * 0.5;
    var Wmain = Rdraw * CFG.fanWidthFrac;
    var qBody = Math.min(0.35, 0.055 + 0.26 * smooth(0.38, 0.96, u));
    var peel = smooth(0.44, 0.95, u);
    var gMain = fanGeo({
      Rdraw: Rdraw, Roff: 0, wMax: Wmain, tailInset: Rdraw * 0.085, aBase: aBase, s: s, arc: arc,
      p0: tailT, p1: headT, bevel: Math.min(0.14, span * arc * 0.19), ph: ph, wobAmp: Rdraw * 0.006
    });

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* localized head glow (bounded) */
    if (!low) {
      var gp = gMain.pt(0.96, 0.36);
      var gr = Math.min(R0 - Math.sqrt(gp[0] * gp[0] + gp[1] * gp[1]) - 2, Rdraw * 0.20);
      if (gr > 5) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var grd = ctx.createRadialGradient(gp[0], gp[1], 0, gp[0], gp[1], gr);
        grd.addColorStop(0, 'rgba(250,225,160,0.22)'); grd.addColorStop(0.55, 'rgba(202,144,55,0.10)'); grd.addColorStop(1, 'rgba(146,98,39,0)');
        ctx.fillStyle = grd; ctx.globalAlpha = clamp(life, 0, 1);
        ctx.beginPath(); ctx.arc(gp[0], gp[1], gr, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }

    /* secondary wings behind the main blade: mid then inner */
    var innerP0 = tailT + span * 0.42, innerP1 = headT - Math.min(0.07, span * 0.16);
    if (innerP1 > innerP0 + 0.04) {
      var gIn = fanGeo({
        Rdraw: Rdraw, Roff: Rdraw * 0.258, wMax: Rdraw * 0.056, tailInset: Rdraw * 0.045, aBase: aBase, s: s, arc: arc,
        p0: innerP0, p1: innerP1, bevel: 0.035, ph: ph + 1.7, wobAmp: Rdraw * 0.004
      });
      drawFanFeather(ctx, gIn, { q0: 0, body: C.deep, edge: C.tone, coreStart: 0.50, coreHalf: 0.13, rail: false, seams: false, isMain: false }, life * 0.91, low, ph + 1.7);
      if (!low) {
        var hpI = gIn.pt(1, 0.34);
        star4(ctx, hpI[0], hpI[1], 5.0, Math.atan2(hpI[1], hpI[0]), 0.88 * life, true, false);
      }
    }
    var midP0 = tailT + span * 0.20, midP1 = headT - Math.min(0.030, span * 0.075);
    if (midP1 > midP0 + 0.04) {
      var gMid = fanGeo({
        Rdraw: Rdraw, Roff: Rdraw * 0.148, wMax: Rdraw * 0.084, tailInset: Rdraw * 0.072, aBase: aBase, s: s, arc: arc,
        p0: midP0, p1: midP1, bevel: 0.07, ph: ph + 0.8, wobAmp: Rdraw * 0.005
      });
      drawFanFeather(ctx, gMid, { q0: 0, body: C.body, edge: C.rim, coreStart: 0.38, coreHalf: 0.115, rail: true, seams: true, isMain: false }, life * 0.96, low, ph + 0.8);
      if (!low) {
        var hpM = gMid.pt(1, 0.34);
        star4(ctx, hpM[0], hpM[1], 6.0, Math.atan2(hpM[1], hpM[0]), 0.92 * life, false, true);
      }
    }

    /* torn tail chips of the main wing (gap + drift as the cloth tears) */
    var tx = -Math.sin(aBase + s * arc * tailT) * s, ty = Math.cos(aBase + s * arc * tailT) * s;
    var rx = Math.cos(aBase + s * arc * tailT), ry = Math.sin(aBase + s * arc * tailT);
    var chips = [
      [0.0, 0.19 * qBody, C.rim, 1.0, 2.0],
      [0.28 * qBody, 0.44 * qBody, C.tone, 1.6, 1.2],
      [0.54 * qBody, 0.70 * qBody, C.blueWhite, 2.2, 0.7]
    ];
    for (var ci = 0; ci < chips.length; ci++) {
      var ch = chips[ci], dr = (2 + 3 * ci) * peel, dt = -(6 + 4 * ci) * peel;
      var dx = tx * dt + rx * dr, dy = ty * dt + ry * dr;
      fillBand(ctx, gMain, ch[0], ch[1], 0.02, 1.0, C.ink, 0.90 * life, dx, dy);
      fillBand(ctx, gMain, ch[0] + 0.01, ch[1] - 0.006, 0.12, 0.86, ch[2], 0.86 * life, dx, dy);
      var cp = gMain.pt(ch[1], 0.26);
      fillRectSnap(ctx, cp[0] + dx, cp[1] + dy, 2, 2, ci === 1 ? C.core : C.blue, 0.86 * life);
    }

    /* main blade */
    drawFanFeather(ctx, gMain, { q0: qBody, body: C.body, edge: C.rim, coreStart: 0.30, coreHalf: 0.135, rail: true, seams: true, isMain: true }, life, low, ph);

    /* small heraldic stars and blue-white crystals riding the main blade */
    if (!low) {
      var rideStars = [[0.26, 0.32, 3.6, 0], [0.52, 0.34, 4.2, 1], [0.74, 0.32, 4.6, 0], [0.90, 0.34, 5.0, 1]];
      for (var rsi = 0; rsi < rideStars.length; rsi++) {
        var rsd = rideStars[rsi];
        if (rsd[0] < qBody + 0.05) continue;
        var rsp = gMain.pt(rsd[0], rsd[1]);
        star4(ctx, rsp[0], rsp[1], rsd[2], Math.atan2(rsp[1], rsp[0]) + 0.3, 0.86 * life, false, rsd[3] === 1);
      }
      var rideCrystals = [[0.40, 0.68, 5.8, 2.6, 1], [0.64, 0.70, 6.6, 2.8, 0], [0.82, 0.68, 7.4, 3.0, 1]];
      for (var rci = 0; rci < rideCrystals.length; rci++) {
        var rcd = rideCrystals[rci];
        if (rcd[0] < qBody + 0.08) continue;
        var rcp = gMain.pt(rcd[0], rcd[1]);
        crystal(ctx, rcp[0], rcp[1], rcd[2], rcd[3], Math.atan2(rcp[1], rcp[0]) + (rci % 2 ? 0.5 : -0.4), 0.82 * life, false, rcd[4] === 1);
      }
    }

    /* three gold-blue tassel threads hanging from the torn tail, trailing backwards */
    if (!low) {
      for (var tsi = 0; tsi < 3; tsi++) {
        var tsq = clamp(qBody * (0.30 + 0.28 * tsi), 0.02, 0.95);
        var tsp = gMain.pt(tsq, 0.16 + tsi * 0.25);
        var tsa = aBase + s * arc * (tailT + span * tsq);
        var tdx = s * Math.sin(tsa), tdy = -s * Math.cos(tsa);
        var tsl = (12 + 4 * tsi) * (R0 / 148) * (1 - 0.25 * u);
        var tr = Math.sqrt(tsp[0] * tsp[0] + tsp[1] * tsp[1]);
        var tex = tsp[0] + tdx * tsl, tey = tsp[1] + tdy * tsl;
        var ter = Math.sqrt(tex * tex + tey * tey);
        if (ter > R0 - 4) { tex *= (R0 - 4) / ter; tey *= (R0 - 4) / ter; }
        linePx(ctx, tsp[0], tsp[1], tex, tey, tsi % 2 ? C.blue : C.tone, 0.70 * life, 2);
        fillRectSnap(ctx, tex, tey, 2, 2, C.core, 0.80 * life);
      }
    }

    /* tangent speed lines hanging off the trailing edge */
    var anchors = [0.08, 0.21, 0.35, 0.49, 0.63], useI = low ? [0, 2] : [0, 1, 2, 3, 4];
    for (var li = 0; li < useI.length; li++) {
      var idx = useI[li], qp = qBody + (1 - qBody) * anchors[idx];
      if (qp < 0.04) qp = 0.04;
      var ap = aBase + s * arc * (tailT + span * qp);
      var rp = Rdraw - Wmain * 0.38;
      var ax = Math.cos(ap) * rp, ay = Math.sin(ap) * rp;
      var ttx = -Math.sin(ap) * s, tty = Math.cos(ap) * s;
      var len = clamp((36 - 4 * idx) * (R0 / 148), 18, 40) * (1 - 0.38 * u);
      var bx = ax - ttx * len, by = ay - tty * len;
      var br = Math.sqrt(bx * bx + by * by);
      if (br > R0 - 6) { var f = (R0 - 6) / br; bx *= f; by *= f; }
      var la = (0.88 - 0.07 * idx) * (1 - 0.28 * u) * (1 - smooth(0.88, 0.995, u));
      linePx(ctx, ax, ay, bx, by, idx % 2 ? C.blueWhite : C.rim, la * life, 2);
      fillRectSnap(ctx, bx - ttx * 2, by - tty * 2, 2, 2, C.core, la * 0.86 * life);
    }

    /* sequential shed flecks: feather tatters + blue-white specks */
    var nF = low ? 3 : 11;
    for (var fi = 0; fi < nF; fi++) {
      var t0 = 0.20 + (0.62 / nF) * fi + 0.05 * hash(fi, ph * 11 + 3);
      var k = (u - t0) / (0.98 - t0);
      if (k <= 0 || k >= 1) continue;
      var aF = ang + (hash(fi, 23 + (fx.actionId | 0)) - 0.5) * arc * 0.84;
      var rF = Rdraw * (0.58 + 0.28 * hash(fi, 29 + (fx.actionId | 0)));
      var out = 4 + 16 * k;
      rF = Math.min(R0 - 5, rF + out);
      var px = Math.cos(aF) * rF + Math.cos(ang) * 10 * k;
      var py = Math.sin(aF) * rF + Math.sin(ang) * 10 * k;
      var pr = Math.sqrt(px * px + py * py);
      if (pr > R0 - 4) { px *= (R0 - 4) / pr; py *= (R0 - 4) / pr; }
      var fa = (1 - Math.pow(k, 1.9)) * (1 - smooth(0.94, 0.995, u)) * 0.92;
      var col = fi % 4 === 0 ? C.blueWhite : (fi % 3 === 0 ? C.core : (fi % 2 ? C.tone : C.rim));
      ctx.fillStyle = col; ctx.globalAlpha = clamp(fa * life, 0, 1);
      if (fi % 4 === 3) ctx.fillRect(snap(px) - 1, snap(py) - 2, 2, 4); else ctx.fillRect(snap(px) - 1, snap(py) - 1, 2, 2);
      if (!low && fi % 3 === 0) fillRectSnap(ctx, px - Math.cos(ang) * 3, py - Math.sin(ang) * 3, 2, 2, C.blue, fa * 0.55 * life);
    }

    /* head star + short forward spokes */
    var hk = 1 - smooth(0, 0.22, u);
    var hp = gMain.pt(1, 0.34);
    var hr = Math.sqrt(hp[0] * hp[0] + hp[1] * hp[1]);
    var hrA = Math.atan2(hp[1], hp[0]);
    var starA = (0.70 + 0.30 * hk) * (1 - smooth(0.86, 0.997, u)) * life;
    var maxR = Math.max(2, R0 - 4 - hr);
    var stR = Math.min((low ? 6.6 : 8.6) + 3.5 * hk, maxR);
    if (starA > 0.006 && stR > 2) star4(ctx, hp[0], hp[1], stR, hrA + PI / 2, starA, low, true);
    else if (starA > 0.006) star4(ctx, hp[0], hp[1], 2, hrA + PI / 2, starA, low, true);
    var rays = low ? 2 : 5;
    for (var ri = 0; ri < rays; ri++) {
      var ra = hrA + (ri - (rays - 1) / 2) * 0.32;
      var r1 = Math.min(R0 - 3, hr + 11 + 5 * hk + (ri % 2) * 3);
      linePx(ctx, Math.cos(ra) * (hr + 4), Math.sin(ra) * (hr + 4), Math.cos(ra) * r1, Math.sin(ra) * r1, ri === 2 ? C.core : (ri % 2 ? C.blueWhite : C.rim), starA * 0.86, 2);
    }
    /* tiny gold-blue head chips */
    if (!low) {
      var chipsH = [[1.0, -0.55, C.tone], [1.08, -0.20, C.blueWhite], [1.02, 0.48, C.rim], [0.92, 0.76, C.blue]];
      for (var hci = 0; hci < chipsH.length; hci++) {
        var rr0 = Math.min(R0 - 4, hr + chipsH[hci][0] * 5);
        var aa0 = hrA + chipsH[hci][1] * 0.34;
        fillRectSnap(ctx, Math.cos(aa0) * rr0, Math.sin(aa0) * rr0, 2, hci === 0 ? 4 : 2, chipsH[hci][2], starA * 0.84);
      }
    }

    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 2/4/7) banner rays: sweep.line / light.line / bell.line             */
  /* ================================================================== */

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
  function drawBannerRay(ctx, fx, u, low, mode) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var x = +fx.x, y = +fx.y, x2 = +fx.x2, y2 = +fx.y2;
    if (!isFinite(x2) || !isFinite(y2)) { x2 = x + 240; y2 = y; }
    var L = Math.sqrt((x2 - x) * (x2 - x) + (y2 - y) * (y2 - y));
    if (!(L > 2)) return false;
    var W = +fx.width; if (!(W > 4)) W = (mode === 'light' ? 38 : (mode === 'bell' ? 62 : 160));
    var ang = Math.atan2(y2 - y, x2 - x), ph = seedOf(fx);
    var hw = W * 0.5;
    var head0 = mode === 'sweep' ? CFG.lineHead0 : (mode === 'light' ? CFG.lightHead0 : CFG.bellHead0);
    var headEnd = mode === 'sweep' ? CFG.lineHeadEnd : (mode === 'light' ? CFG.lightHeadEnd : CFG.bellHeadEnd);
    var fadeStart = mode === 'sweep' ? CFG.lineFadeStart : (mode === 'light' ? 0.64 : 0.62);
    var headF = head0 + (1 - head0) * easeOut(clamp(u / headEnd, 0, 1));
    var maxHead = Math.max(4, L - 10);
    var head = Math.max(4, Math.min(maxHead, L * headF));
    var life = (1 - CFG.lineFadeK * smooth(fadeStart, 1, u)) * endFade(u);
    if (life <= 0.003) return true;
    var seed = (fx.actionId | 0) * 1.7 + (fx.seed | 0);
    var i, k;

    ctx.save(); resetState(ctx); ctx.translate(snap(x), snap(y)); ctx.rotate(ang);

    /* small bounded leading glow */
    if (!low) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var gg = Math.min(28, Math.max(8, hw * 0.48));
      var rg = ctx.createRadialGradient(head, 0, 0, head, 0, gg);
      rg.addColorStop(0, 'rgba(250,225,160,0.20)'); rg.addColorStop(0.55, 'rgba(202,144,55,0.08)'); rg.addColorStop(1, 'rgba(146,98,39,0)');
      ctx.fillStyle = rg; ctx.globalAlpha = clamp(life, 0, 1);
      ctx.beginPath(); ctx.ellipse(head, 0, gg, Math.min(gg, hw * 0.76 + 2), 0, 0, TAU); ctx.fill();
      ctx.restore();
    }

    /* The banner-arrow is composed of a central spear, inner veils and two torn flank feathers. */
    var defs;
    if (W >= 96 && !low) {
      defs = [
        { fr: -0.70, hf: 0.108, lag: 38, start: 0.30, tailFrag: 0.17, outer: true },
        { fr: -0.34, hf: 0.150, lag: 15, start: 0.11, tailFrag: 0.05, outer: false },
        { fr: 0, hf: 0.180, lag: 0, start: 0, tailFrag: 0, outer: false, center: true },
        { fr: 0.34, hf: 0.150, lag: 15, start: 0.13, tailFrag: 0.03, outer: false },
        { fr: 0.70, hf: 0.108, lag: 38, start: 0.33, tailFrag: 0.15, outer: true }
      ];
    } else {
      defs = [
        { fr: -0.58, hf: 0.200, lag: 12, start: low ? 0.16 : 0.22, tailFrag: low ? 0.05 : 0.13, outer: true },
        { fr: 0, hf: 0.240, lag: 0, start: 0, tailFrag: 0, outer: false, center: true },
        { fr: 0.58, hf: 0.200, lag: 12, start: low ? 0.18 : 0.24, tailFrag: low ? 0.05 : 0.12, outer: true }
      ];
    }

    function streamerGeom(d, idx) {
      var hi = Math.max(6, head - d.lag * Math.max(0.6, W / 160) * Math.min(1, head / 52));
      var amp = hw * (0.030 + 0.024 * hash(idx + 1, seed + 5));
      var freq = 0.025 + 0.009 * hash(idx + 2, seed + 9);
      var phase = ph * 0.7 + idx * 1.31;
      var fr = d.fr, halfMax = d.hf * hw;
      function center(q) {
        var spread = 0.64 + 0.39 * smooth(0, 0.46, q);
        return fr * hw * spread + amp * Math.sin(q * hi * freq + phase) * (0.28 + 0.72 * q);
      }
      function half(q) {
        var p = Math.pow(Math.sin(PI * clamp(q * 0.85 + 0.065, 0, 1)), 0.54);
        var tip = 1 - 0.95 * Math.pow(smooth(0.90, 1, q), 1.25);
        return Math.max(1.1, halfMax * (0.22 + 0.78 * p) * tip);
      }
      function pt(q, side, scale, shift) {
        return [snap(q * hi), snap(center(q) + side * half(q) * (scale == null ? 1 : scale) + (shift || 0))];
      }
      return { hi: hi, center: center, half: half, pt: pt, n: Math.max(6, Math.min(72, Math.ceil(hi / 7))) };
    }
    const mask=trailRamp(ctx,0,Math.min(60,head*.32));
    function ribbonRange(ctx, g, ws, fill, alpha, shift, qa, qb) {
      if (alpha <= 0.004 || qb <= qa + 0.003) return;
      var n = Math.max(2, Math.round(g.n * (qb - qa)));
      ctx.beginPath();
      for (var j = 0; j <= n; j++) {
        var q = qa + (qb - qa) * j / n, p = g.pt(q, -1, ws, shift);
        if (j === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
      }
      for (var j2 = n; j2 >= 0; j2--) {
        var q2 = qa + (qb - qa) * j2 / n, p2 = g.pt(q2, 1, ws, shift);
        ctx.lineTo(p2[0], p2[1]);
      }
      ctx.closePath(); ctx.globalAlpha = clamp(alpha, 0, 1); ctx.fillStyle = g.fade(fill); ctx.fill();
    }
    function edgeRange(ctx, g, side, scale, shift, qa, qb, color, alpha, th) {
      if (alpha <= 0.004 || qb <= qa + 0.003) return;
      var pts = [], n = Math.max(2, Math.round(g.n * (qb - qa)));
      for (var j = 0; j <= n; j++) {
        var q = qa + (qb - qa) * j / n;
        pts.push(g.pt(q, side, scale, shift));
      }
      strokePx(ctx, pts, g.fade(color), alpha, th);
    }

    var geoms = [];
    for (i = 0; i < defs.length; i++) geoms[i] = streamerGeom(defs[i], i);

    /* outer veins behind the center spear */
    var order = [];
    for (i = 0; i < defs.length; i++) order.push(i);
    order.sort(function (a, b) { return Math.abs(defs[b].fr) - Math.abs(defs[a].fr); });

    for (var oi = 0; oi < order.length; oi++) {
      i = order[oi];
      var d = defs[i], g = geoms[i], isC = !!d.center, isOuter = !!d.outer;
      var qa = d.start || 0;
      g.fade=mask;
      var bodyCol = isC ? C.body : (isOuter && mode === 'light' ? C.tone : C.body);
      var hiCol = isC ? C.tone : (isOuter ? C.rim : C.tone);

      /* torn tail fragment: each feather has its own short tail, leaving a real gap before the main vane */
      if (d.tailFrag) {
        var qbT = d.tailFrag;
        ribbonRange(ctx, g, 1.0, C.ink, 0.92 * life, 0, 0, qbT);
        ribbonRange(ctx, g, 0.74, bodyCol, 0.94 * life, 0, 0.004, qbT - 0.01);
        ribbonRange(ctx, g, 0.30, hiCol, 0.82 * life, -g.half(0.06) * 0.16, 0.01, qbT * 0.82);
        edgeRange(ctx, g, -1, 1, 0, 0.002, qbT * 0.80, C.tone, 0.82 * life, 2);
        edgeRange(ctx, g, 1, 1, 0, 0.002, qbT * 0.80, C.blue, 0.74 * life, 2);
        var tp0 = g.pt(0, 0, 0, 0), tp1 = g.pt(qbT * 0.82, -1, 0.9, 0);
        star4(ctx, tp1[0], tp1[1], low ? 2.4 : 3.2, 0.4, 0.82 * life * smooth(0,.22,qbT), false, i % 2 === 0);

      }

      if(qa>0)g.fade=trailRamp(ctx,g.hi*qa,Math.min(32,g.hi*.16));
      /* main body: deep hull + colored cloth + one highlight stripe */
      ribbonRange(ctx, g, 1.0, C.ink, 0.96 * life, 0, qa, 1);
      ribbonRange(ctx, g, 0.76, bodyCol, 0.96 * life, 0, qa + 0.004, 1);
      ribbonRange(ctx, g, 0.32, hiCol, 0.84 * life, -g.half(0.45) * 0.18, qa + 0.02, 1);
      if (!isC && !isOuter) {
        ribbonRange(ctx, g, 0.16, C.tone, 0.62 * life, g.half(0.56) * 0.30, qa + 0.02, 0.97);
      }
      /* color edges: gold top, blue under-rail */
      edgeRange(ctx, g, -1, 1, 0, qa + 0.01, 1, isC ? C.rim : C.tone, 0.90 * life, 2);
      edgeRange(ctx, g, 1, 1, 0, qa + 0.01, 1, C.blue, 0.80 * life, 2);
      if (!low && (isC || isOuter)) {
        edgeRange(ctx, g, -1, 0.45, -g.half(0.3) * 0.1, 0.55, 1, C.core, 0.62 * life, 1);
      }

      /* white-hot core on the center spear */
      if (isC) {
        ribbonRange(ctx, g, 0.34, C.blueWhite, 0.34 * life, 0, 0.18, 1);
        ribbonRange(ctx, g, 0.27 + (W > 160 ? 0.02 : 0), C.core, 0.97 * life, 0, 0.20, 1);
        ribbonRange(ctx, g, 0.12, C.white, 0.96 * life, 0, 0.28, 0.985);
        /* center gold underline stitch */
        if (!low) {
          var midStitch = [];
          for (k = 0; k <= g.n; k++) {
            var qm = 0.08 + 0.86 * k / g.n;
            var pm = g.pt(qm, 0, 0, 0);
            midStitch.push([pm[0], pm[1] + Math.max(2, g.half(qm) * 0.36)]);
          }
          strokePx(ctx, midStitch, mask(C.deep), 0.62 * life, 2);
        }
      }

      /* cross folds, cut as 2px oblique stitches — fewer on outer feathers */
      if (!low) {
        var folds = isC ? [0.16, 0.30, 0.44, 0.58, 0.72, 0.86] : (isOuter ? [0.34, 0.58, 0.82] : [0.22, 0.40, 0.58, 0.76]);
        for (k = 0; k < folds.length; k++) {
          var qf = folds[k];
          if (qf < qa + 0.04 || qf > 0.94) continue;
          var pa = g.pt(qf, -1, 0.86, 0), pb = g.pt(qf, 1, 0.86, 0);
          var shf = (k % 2 ? 1 : -1) * Math.min(6, g.hi * 0.040);
          linePx(ctx, pa[0] + shf, pa[1], pb[0] - shf, pb[1], k % 2 ? C.rim : C.deep, (k % 2 ? 0.58 : 0.50) * life, 2);
        }
      }

      /* gold-white star nodes on the streamers */
      if (!low) {
        var nNode = isC ? 4 : (isOuter ? 2 : 2);
        for (k = 0; k < nNode; k++) {
          var qn = isC ? 0.29 + k * 0.21 : (isOuter ? 0.50 + k * 0.28 : 0.42 + k * 0.34);
          if (qn > 0.94 || qn < qa + 0.05) continue;
          var pn = g.pt(qn, 0, 0, 0);
          var rn = Math.min(4.6, Math.max(2.6, g.half(qn) * (isC ? 0.36 : 0.42)));
          star4(ctx, pn[0], pn[1], rn, qn * 1.4 + i, 0.88 * life, false, (k + i) % 2 === 0);
        }
      }
    }

    /* an S-shaped pennon ribbon weaving across all streamers */
    if (!low) {
      var ampW = Math.min(hw * 0.52, 38);
      for (var sri = 0; sri < 2; sri++) {
        var wavePts = [];
        var q0w = 0.12 + sri * 0.10, q1w = 0.84 - sri * 0.06;
        var phW = ph * 0.7 + sri * 2.1;
        for (k = 0; k <= 26; k++) {
          var qw = q0w + (q1w - q0w) * k / 26;
          var xw = qw * head;
          var yw = Math.sin(qw * PI * (2.4 + sri * 0.5) + phW) * ampW * (0.30 + 0.70 * Math.sin(PI * qw));
          if (sri === 1) yw *= 0.72;
          yw = clamp(yw, -hw * 0.80, hw * 0.80);
          wavePts.push([snap(xw), snap(yw)]);
        }
        strokePx(ctx, wavePts, mask(C.deep), 0.56 * life, 2.8);
        strokePx(ctx, wavePts, mask(sri ? C.deep : C.tone), 0.78 * life, 1.4);
        var wEnd = wavePts[wavePts.length - 1];
        star4(ctx, wEnd[0], wEnd[1], 3.2, 0.3 + sri, 0.82 * life, false, sri === 0);
      }
    }

    /* flared flag feathers around the tip: deep hull, gold body, white core */
    var tipx = Math.min(L - 3, head + 1);
    var hh = Math.min(hw * 0.86, Math.max(10, W * 0.28));
    var finL = Math.min(38, Math.max(14, hw * 0.48));
    var fins = [
      [1.0, C.ink, 1.22, 0], [0.78, C.tone, 0.96, 0], [0.44, C.core, 0.66, 0],
      [1.0, C.ink, 1.22, 1], [0.78, C.body, 0.96, 1], [0.42, C.blueWhite, 0.64, 1]
    ];
    for (k = 0; k < fins.length; k++) {
      var sideF = fins[k][3] ? 1 : -1, fillF = fins[k][1], scF = fins[k][2];
      var backF = fins[k][0];
      var fpts = [
        [tipx, 0],
        [tipx - finL * 0.34, sideF * hh * scF],
        [tipx - finL * backF - (k % 2 ? 3 : 0), sideF * hh * scF * 0.78],
        [tipx - finL * backF * 0.56, sideF * hh * scF * 0.32],
        [tipx - finL * 0.28, sideF * hh * scF * 0.08]
      ];
      poly(ctx, fpts, fillF, (k < 3 ? 0.93 : 0.90) * life);
    }
    /* tiny gold tassels hanging from the fins */
    if (!low) {
      for (k = 0; k < 4; k++) {
        var sideT = k % 2 ? 1 : -1, baseT = tipx - finL * (0.62 + 0.10 * k);
        linePx(ctx, baseT, sideT * hh * 0.72, baseT - 8 - k * 2, sideT * (hh * 0.86 + 6), k % 2 ? C.tone : C.blueWhite, 0.74 * life, 2);
        fillRectSnap(ctx, baseT - 8 - k * 2, sideT * (hh * 0.86 + 6), 2, 2, C.core, 0.84 * life);
      }
    }

    /* speed lines trailing outward, 18-40px, 2px grid */
    var sAnchors = [0.18, 0.32, 0.46, 0.60, 0.74];
    for (k = 0; k < (low ? 2 : 5); k++) {
      var qA = sAnchors[k], sideS = k % 2 ? 1 : -1;
      var sx = head * qA, sy = sideS * (hw * 0.66 + 3 + k * 2);
      sy = clamp(sy, -hw * 0.98, hw * 0.98);
      var ln = clamp((40 - 4 * k) * Math.max(0.65, W / 160), 18, 42) * (1 - 0.36 * u);
      var ex = Math.max(2, sx - ln), ey = sy + sideS * 3 * Math.sin(k + ph);
      ey = clamp(ey, -hw * 0.99, hw * 0.99);
      linePx(ctx, sx, sy, ex, ey, k % 2 ? C.blueWhite : C.tone, (0.80 - 0.06 * k) * (1 - 0.28 * u) * life, 2);
      fillRectSnap(ctx, ex, ey, 2, 2, C.core, 0.78 * life);
    }

    /* tail tassels behind the flag root (inside the true strip) */
    if (!low) {
      for (k = 0; k < 4; k++) {
        var ty = (k - 1.5) * hw * 0.30;
        var tl = 16 + 8 * (k % 2);
        linePx(ctx, 3, ty, 3 + tl, ty + 3 * Math.sin(k * 2 + ph), mask(k % 2 ? C.tone : C.blue), 0.66 * life, 2);
        fillRectSnap(ctx, 3 + tl, ty + 3 * Math.sin(k * 2 + ph), 2, 2, mask(C.core), 0.80 * life);
      }
    }

    /* cloth / star flecks, including 2x4 tatter bits */
    var nF = low ? 3 : 12;
    for (k = 0; k < nF; k++) {
      var t0 = 0.14 + (0.70 / nF) * k + 0.04 * hash(k, seed + 19);
      var kk = (u - t0) / (0.96 - t0);
      if (kk <= 0 || kk >= 1) continue;
      var fy = (hash(k, seed + 31) - 0.5) * hw * 1.72 + 3 * Math.sin(kk * 5 + k);
      fy = clamp(fy, -hw + 2, hw - 2);
      var fxx = Math.min(L - 3, head + 4 + kk * (18 + 30 * hash(k, seed + 37)));
      var fa = (1 - Math.pow(kk, 2.0)) * (1 - smooth(0.93, 0.995, u)) * 0.92;
      var fc = k % 4 === 0 ? C.blueWhite : (k % 3 === 0 ? C.core : (k % 2 ? C.tone : C.rim));
      ctx.fillStyle = fc; ctx.globalAlpha = clamp(fa * life, 0, 1);
      if (k % 4 === 2) ctx.fillRect(snap(fxx) - 1, snap(fy) - 2, 2, 4); else ctx.fillRect(snap(fxx) - 1, snap(fy) - 1, 2, 2);
      if (!low && k % 3 === 0) fillRectSnap(ctx, fxx - 4, fy, 2, 2, C.body, fa * 0.5 * life);
    }

    /* bell motif at the tip for bell rays, otherwise the white-gold head star */
    if (mode === 'bell') {
      var bs = clamp(W * 0.22, 8, 17);
      bellGlyph(ctx, head - bs * 1.0, 0, bs * 0.72, life * 0.96, low, true);
      for (k = 0; k < 2; k++) {
        var sideB = k ? 1 : -1, waveB = [];
        for (var wb = 0; wb <= 12; wb++) {
          var qb = wb / 12;
          waveB.push([snap(head - 18 - qb * Math.min(64, L * 0.20)), snap(sideB * Math.sin(qb * PI) * Math.max(8, hw * 0.34))]);
        }
        strokePx(ctx, waveB, k ? C.blue : C.tone, 0.74 * life, 2);
      }
      star4(ctx, head - 5, 0, low ? 5.4 : 7.0, 0, 0.94 * life, low, true);
    } else {
      var hk = 1 - smooth(0, 0.22, u);
      var hs = (low ? 6.2 : 8.0) + 3.4 * hk;
      var starA = (0.70 + 0.30 * hk) * (1 - smooth(0.86, 0.997, u)) * life;
      if (starA > 0.006) {
        star4(ctx, Math.min(L - 5, head - 1), 0, Math.min(hs, Math.max(2, L - head - 2)), 0.0, starA, low, true);
        if (!low) {
          star4(ctx, Math.min(L - 5, head - hw * 0.32), -hw * 0.62, Math.min(4.6, Math.max(2.4, hw * 0.30)), 0.3, starA * 0.82, false, false);
          star4(ctx, Math.min(L - 5, head - hw * 0.40), hw * 0.60, Math.min(4.2, Math.max(2.2, hw * 0.26)), -0.2, starA * 0.78, false, true);
        }
        var rays = low ? 2 : 5;
        for (k = 0; k < rays; k++) {
          var ra = -0.70 + k * (1.40 / Math.max(1, rays - 1));
          var rlen = Math.min(Math.max(8, L - head - 2), (16 + 7 * (1 - smooth(0, 0.25, u))) * Math.max(0.75, W / 160));
          linePx(ctx, Math.min(L - 4, head), 0, Math.min(L - 2, head + Math.cos(ra) * rlen), Math.sin(ra) * rlen, k % 2 ? C.blueWhite : C.tone, starA * 0.84, 2);
        }
      }
    }

    ctx.restore();
    return true;
  }
  function sweepLine(ctx, fx, u, low, state, env) { return drawBannerRay(ctx, fx, u, low, 'sweep'); }
  function lightLine(ctx, fx, u, low, state, env) { return drawBannerRay(ctx, fx, u, low, 'light'); }
  function bellLine(ctx, fx, u, low, state, env) { return drawBannerRay(ctx, fx, u, low, 'bell'); }

  /* ================================================================== */
  /* 3) sweep.ring - four cloth feathers orbiting outward                */
  /* ================================================================== */
  function sweepRing(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 12)) R = 166;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var rr = R * (0.70 + 0.18 * easeOut(clamp(u / 0.42, 0, 1)));
    var life = (1 - CFG.ringFadeK * smooth(CFG.ringFadeStart, 0.98, u)) * endFade(u);
    if (life <= 0.003) return true;
    var arms = low ? 3 : 4;
    var rot = ph + dir * (0.25 + u * 0.95);
    var gap = 0.44;
    var width = Math.max(8, rr * 0.145);
    var i, a0, a1;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* broken inner orbit + central banner cross */
    var innerR = rr * 0.52;
    for (i = 0; i < 3; i++) {
      a0 = -rot * 0.8 + i * TAU / 3 + 0.18;
      a1 = a0 + TAU / 3 - 0.68;
      arcRun(ctx, innerR, a0, a1, C.blue, 0.56 * life, 1.6);
      if (!low) arcRun(ctx, innerR, a0 + 0.12, a1 - 0.16, C.core, 0.42 * life, 1);
    }
    linePx(ctx, 0, -innerR * 0.62, 0, innerR * 0.62, C.ink, 0.9 * life, 5);
    linePx(ctx, 0, -innerR * 0.62, 0, innerR * 0.62, C.rim, 0.96 * life, 2);
    linePx(ctx, -innerR * 0.46, -innerR * 0.12, innerR * 0.46, -innerR * 0.12, C.ink, 0.9 * life, 5);
    linePx(ctx, -innerR * 0.46, -innerR * 0.12, innerR * 0.46, -innerR * 0.12, C.rim, 0.96 * life, 2);
    star4(ctx, 0, 0, Math.max(5, innerR * 0.22), 0.3, 0.96 * life, low, true);

    for (i = 0; i < arms; i++) {
      a0 = rot + i * TAU / arms + gap * 0.52;
      a1 = rot + (i + 1) * TAU / arms - gap * 0.52;
      var rOut = rr + (i % 2 ? 3 : 0);
      var o = {
        rOut: Math.min(R * 0.86, rOut), width: width * (i % 2 ? 0.86 : 1), a0: a0, a1: a1,
        body: i % 2 ? C.tone : C.body, edge: C.rim, rail: C.blue, coreStart: 0.30, coreHalf: 0.11,
        breaks: !low, headStar: 0.13
      };
      drawArcFeather(ctx, o, life, low, ph + i * 0.8);
      /* short tangent wake from each leading tip */
      var hp = [Math.cos(a1) * o.rOut, Math.sin(a1) * o.rOut];
      var tx = -Math.sin(a1) * dir, ty = Math.cos(a1) * dir;
      linePx(ctx, hp[0] - tx * 4, hp[1] - ty * 4, hp[0] - tx * 20, hp[1] - ty * 20, C.blueWhite, (low ? 0.55 : 0.78) * life, 2);
      fillRectSnap(ctx, hp[0] - tx * 24, hp[1] - ty * 24, 2, 2, C.tone, 0.78 * life);
    }

    /* chipped cloth flecks all around, trailing the orbit */
    var nF = low ? 3 : 10;
    for (i = 0; i < nF; i++) {
      var t0 = 0.05 + 0.075 * i;
      var k = (u - t0) / (0.96 - t0);
      if (k <= 0 || k >= 1) continue;
      var a = ph + i * TAU / nF + dir * 0.45 + hash(i, ph * 5) * 0.28;
      var d = Math.min(R - 3, rr + 4 + 11 * k);
      var fa = (1 - k) * 0.92 * life;
      ctx.fillStyle = i % 3 === 0 ? C.blueWhite : (i % 2 ? C.tone : C.rim);
      ctx.globalAlpha = clamp(fa, 0, 1);
      if (i % 5 === 0) ctx.fillRect(snap(Math.cos(a) * d) - 1, snap(Math.sin(a) * d) - 2, 2, 4);
      else ctx.fillRect(snap(Math.cos(a) * d) - 1, snap(Math.sin(a) * d) - 1, 2, 2);
    }
    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 5) light.ring - six-petal pennant halo                              */
  /* ================================================================== */
  function lightRing(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 12)) R = 74;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var rr = R * (0.68 + 0.18 * easeOut(clamp(u / 0.42, 0, 1)));
    var life = (1 - CFG.ringFadeK * smooth(0.62, 0.98, u)) * endFade(u);
    if (life <= 0.003) return true;
    var petals = low ? 3 : 6;
    var rot = ph + dir * (0.1 + u * 0.75);
    var start = -dir * 0.2;
    var i;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* two broken astral arcs behind the petals (not closed circles) */
    for (i = 0; i < 2; i++) {
      var aA = rot + i * PI + 0.22;
      arcRun(ctx, rr * 0.94, aA, aA + PI * 0.72, C.blue, (i ? 0.42 : 0.62) * life, 1.4);
      arcRun(ctx, rr * 0.94, aA + 0.2, aA + PI * 0.66, C.core, 0.38 * life, 1);
    }

    /* six radial feather pennants, each with its own sweep delay */
    for (i = 0; i < petals; i++) {
      var a = rot + start + i * TAU / petals;
      var rStart = rr * 0.26, rEnd = Math.min(R * 0.88, rr * (0.78 + 0.08 * (i % 2)));
      if (rEnd - rStart < 6) continue;
      radialFeather(ctx, a, rStart, rEnd, Math.max(3.2, R * 0.095), {
        body: i % 2 ? C.body : C.tone, hi: i % 2 ? C.rim : C.tone, edge: C.rim,
        tipStar: i % 3 === 0, tatter: true, warm: i % 2 === 0, tipBoost: i === 0 ? 1.2 : 0
      }, life * (0.84 + 0.16 * (i === 0 ? 1 : 0)), low, ph + i * 0.9);
      /* blue-white guard wisp along one flank */
      if (!low) {
        var w1 = Math.cos(a - 0.24) * rEnd * 0.38, w2 = Math.sin(a - 0.24) * rEnd * 0.38;
        var w3 = Math.cos(a - 0.17) * rEnd * 0.84, w4 = Math.sin(a - 0.17) * rEnd * 0.84;
        linePx(ctx, w1, w2, w3, w4, C.blueWhite, 0.58 * life, 2);
      }
    }

    /* central cross-star, small and bright */
    var cs = Math.max(6, R * 0.20);
    linePx(ctx, 0, -cs, 0, cs, C.ink, 0.92 * life, 5);
    linePx(ctx, 0, -cs, 0, cs, C.rim, 0.95 * life, 2);
    linePx(ctx, -cs * 0.58, -cs * 0.14, cs * 0.58, -cs * 0.14, C.ink, 0.92 * life, 5);
    linePx(ctx, -cs * 0.58, -cs * 0.14, cs * 0.58, -cs * 0.14, C.rim, 0.95 * life, 2);
    star4(ctx, 0, 0, Math.max(4.2, cs * 0.44), rot * 0.6, 0.96 * life, low, true);

    /* rising gold and blue flecks */
    var nF = low ? 2 : 8;
    for (i = 0; i < nF; i++) {
      var t0 = 0.06 + 0.08 * i;
      var kk = (u - t0) / (0.95 - t0);
      if (kk <= 0 || kk >= 1) continue;
      var aa = ph + i * 2.39996, dd = rr * (0.34 + 0.48 * hash(i, ph * 7 + 2));
      var fx0 = Math.cos(aa) * dd, fy0 = Math.sin(aa) * dd - (8 + 4 * (i % 3)) * kk;
      ctx.fillStyle = i % 3 === 0 ? C.blueWhite : (i % 2 ? C.tone : C.rim);
      ctx.globalAlpha = clamp(Math.sin(PI * kk) * 0.86 * life, 0, 1);
      ctx.fillRect(snap(fx0) - 1, snap(fy0) - 1, 2, 2);
    }
    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 6) bell.ring - asymmetric chime cloth arcs + bell glyph             */
  /* ================================================================== */
  function bellRing(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 10)) R = 92;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var rr = R * (0.62 + 0.24 * easeOut(clamp(u / 0.44, 0, 1)));
    var life = (1 - CFG.ringFadeK * smooth(0.58, 0.98, u)) * endFade(u);
    if (life <= 0.003) return true;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* main toll wave: one asymmetric ribbon, open at the lower-left */
    var a0 = -2.34 + ph * 0.1, span = 3.66;
    drawArcFeather(ctx, {
      rOut: Math.min(R * 0.86, rr), width: Math.max(7, R * 0.095), a0: a0, a1: a0 + span,
      body: C.body, edge: C.rim, rail: C.blue, coreStart: 0.28, coreHalf: 0.11, breaks: !low, headStar: 0.13
    }, life, low, ph);
    /* second and third echoes, shorter and counter-set */
    if (!low) {
      drawArcFeather(ctx, {
        rOut: Math.min(R * 0.72, rr * 0.78), width: Math.max(5, R * 0.055), a0: a0 + span + 0.52, a1: a0 + span + 0.52 + 1.55,
        body: C.tone, edge: C.rim, rail: C.blue, coreStart: 0.38, coreHalf: 0.10, breaks: false, headStar: 0.10
      }, life * 0.88, true, ph + 1.1);
      drawArcFeather(ctx, {
        rOut: Math.min(R * 0.54, rr * 0.56), width: Math.max(4, R * 0.04), a0: a0 - 1.28, a1: a0 - 0.18,
        body: C.blueDim, edge: C.blueWhite, rail: C.blue, coreStart: 0.34, coreHalf: 0.10, breaks: false, headStar: 0.09
      }, life * 0.82, true, ph + 2.3);
    }
    /* a few radiating pennant spikes from the wave head */
    for (var i = 0; i < (low ? 3 : 6); i++) {
      var aa = a0 + span + 0.16 + i * 0.26;
      var r1 = Math.min(R - 3, rr + 8 + (i % 2 ? 6 : 11));
      linePx(ctx, Math.cos(aa) * (rr - 2), Math.sin(aa) * (rr - 2), Math.cos(aa) * r1, Math.sin(aa) * r1, i % 2 ? C.rim : C.tone, 0.76 * life, 2);
      fillRectSnap(ctx, Math.cos(aa) * r1, Math.sin(aa) * r1, 2, 2, i % 3 === 0 ? C.blueWhite : C.core, 0.86 * life);
    }

    /* central bell with white clapper star */
    var bs = Math.max(9, Math.min(30, R * 0.26));
    bellGlyph(ctx, 0, -bs * 0.08, bs, life, low, true);

    /* falling chime flecks */
    var nF = low ? 2 : 9;
    for (i = 0; i < nF; i++) {
      var t0 = 0.06 + 0.08 * i, k = (u - t0) / (0.95 - t0);
      if (k <= 0 || k >= 1) continue;
      var aF = ph + i * TAU / nF + dir * 0.4 * k;
      var dF = Math.min(R - 3, rr * 0.72 + 8 * k + 4 * hash(i, ph * 3));
      ctx.fillStyle = i % 3 === 0 ? C.blueWhite : (i % 2 ? C.tone : C.rim);
      ctx.globalAlpha = clamp((1 - k) * 0.88 * life, 0, 1);
      ctx.fillRect(snap(Math.cos(aF) * dF) - 1, snap(Math.sin(aF) * dF) - 1, 2, 2);
    }
    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 8) flag.ring - small pennant spark at the banner foot              */
  /* ================================================================== */
  function flagRing(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 8)) R = 36;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var rr = R * (0.68 + 0.22 * easeOut(clamp(u / 0.34, 0, 1)));
    var life = (1 - CFG.fieldFadeK * smooth(0.70, 0.98, u)) * endFade(u);
    if (life <= 0.003) return true;
    var i;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));
    /* 2-3 small cloth feathers peeled around the flag foot */
    var arms = low ? 2 : 3;
    var rot = ph + dir * (0.2 + u * 0.9);
    for (i = 0; i < arms; i++) {
      var a0 = rot + i * TAU / arms + 0.22, a1 = a0 + TAU / arms - 0.66;
      drawArcFeather(ctx, {
        rOut: Math.min(R - 3, rr), width: Math.max(4, R * 0.20), a0: a0, a1: a1,
        body: i % 2 ? C.tone : C.body, edge: C.rim, rail: C.blue, coreStart: 0.32, coreHalf: 0.11, breaks: false, headStar: 0.10
      }, life * 0.94, low, ph + i * 0.9);
    }
    /* tiny banner pole with swallow-tail pennant */
    var poleH = R * 0.56, pw = R * 0.34;
    linePx(ctx, -R * 0.16, -poleH, -R * 0.16, poleH * 0.58, C.deep, 0.9 * life, 4);
    linePx(ctx, -R * 0.16, -poleH, -R * 0.16, poleH * 0.58, C.rim, 0.96 * life, 2);
    var p0 = [-R * 0.16, -poleH], p1 = [R * 0.12, -poleH + R * 0.16], p2 = [-R * 0.16, -poleH + R * 0.38];
    poly(ctx, [p0, [p0[0] + pw, p0[1] + R * 0.12], [p0[0] + pw * 0.84, p0[1] + R * 0.26], [p0[0] + pw * 0.58, p0[1] + R * 0.26], p1, p2, p0], C.ink, 0.92 * life);
    poly(ctx, [[p0[0] + 2, p0[1] + 2], [p0[0] + pw - 3, p0[1] + R * 0.14], [p0[0] + pw * 0.58, p0[1] + R * 0.25], [p0[0] + 2, p0[1] + R * 0.36]], C.tone, 0.9 * life);
    star4(ctx, -R * 0.16, -poleH, Math.max(3.6, R * 0.17), 0.2, 0.95 * life, low, true);
    /* gold-blue chips around */
    for (i = 0; i < (low ? 2 : 7); i++) {
      var t0 = 0.03 + 0.1 * i, k = (u - t0) / (0.95 - t0);
      if (k <= 0 || k >= 1) continue;
      var aa = ph + i * 2.39996 + dir * 0.25, dd = Math.min(R - 2, rr * 0.55 + 6 * k + 2 * hash(i, ph + 3));
      fillRectSnap(ctx, Math.cos(aa) * dd, Math.sin(aa) * dd - 3 * k, 2, 2, i % 3 === 0 ? C.blueWhite : (i % 2 ? C.tone : C.rim), (1 - k) * 0.9 * life);
    }
    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 9) safe.area - sanctuary field of inward-leaning banner feathers     */
  /* ================================================================== */
  function safeArea(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 10)) R = 138;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var life = (1 - CFG.fieldFadeK * smooth(CFG.fieldFadeStart, 1, u)) * endFade(u);
    if (life <= 0.003) return true;
    var appear = 0.66 + 0.34 * smooth(0, 0.12, u);
    var rr = R * (0.84 + 0.09 * easeOut(clamp(u / 0.22, 0, 1)));
    var rot = ph * 0.4 + dir * (0.15 + u * 0.48);
    var big = R >= 100;
    var i, a;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* faint ground halo, strictly below readable lines */
    ctx.globalAlpha = clamp(0.055 * life * appear, 0, 1);
    ctx.fillStyle = C.tone;
    ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.fill();

    /* outer ring split into 12 gapped arcs with gold ends */
    var segs = low ? 6 : 12;
    for (i = 0; i < segs; i++) {
      var a0 = rot + i * TAU / segs + 0.075, a1 = rot + (i + 1) * TAU / segs - 0.075;
      arcRun(ctx, rr, a0, a1, C.deep, 0.84 * life * appear, 4);
      arcRun(ctx, rr, a0, a1, i % 2 ? C.tone : C.blue, 0.84 * life * appear, 2);
      if (!low) arcRun(ctx, rr - 2, a0 + 0.05, a1 - 0.05, C.core, 0.52 * life * appear, 1);
      var ep = [Math.cos(a0) * rr, Math.sin(a0) * rr];
      star4(ctx, ep[0], ep[1], low ? 2.4 : 3.0 + (i % 3 === 0 ? 0.8 : 0), a0, 0.82 * life * appear, low, i % 2 === 0);
    }

    /* inward-leaning pennants: 8 markers (4 tall, 4 short) */
    var markers = low ? 4 : 8;
    for (i = 0; i < markers; i++) {
      a = rot + PI / 8 + i * TAU / markers;
      var long = (i % 2 === 0);
      var rO = Math.min(R - 4, rr * (long ? 0.92 : 0.80));
      var rI = R * (long ? 0.46 : 0.60);
      radialFeather(ctx, a + PI, rI, rO, R * (long ? 0.060 : 0.040), {
        body: long ? C.body : C.tone, hi: long ? C.tone : C.rim, edge: C.rim,
        tipStar: long, tatter: !low, warm: long, tipBoost: long ? 0.5 : 0
      }, life * appear, low, ph + i * 0.9);
    }

    /* inner tilted orbit + 2 partial arcs */
    ellipseRun(ctx, rr * 0.52, rr * 0.25, rot * 0.8, -0.44, 2.35, C.deep, 0.54 * life * appear, 3);
    ellipseRun(ctx, rr * 0.52, rr * 0.25, rot * 0.8, -0.36, 2.22, C.blue, 0.62 * life * appear, 1.6);
    ellipseRun(ctx, rr * 0.52, rr * 0.25, rot * 0.8, 2.75, 4.08, C.tone, 0.60 * life * appear, 1.4);
    for (i = 0; i < (low ? 2 : 4); i++) {
      var ae = rot + i * TAU / 4 + 0.5;
      var ep2 = ellipsePoint(rr * 0.52, rr * 0.25, rot * 0.8, ae);
      star4(ctx, ep2[0], ep2[1], low ? 2.6 : 3.6, ae + 0.2, 0.82 * life * appear, low, i % 2 === 0);
    }

    /* center: cross-and-standard crest */
    var cs = Math.max(8, R * 0.13);
    linePx(ctx, 0, -cs, 0, cs, C.ink, 0.92 * life * appear, 6);
    linePx(ctx, 0, -cs, 0, cs, C.rim, 0.96 * life * appear, 2);
    linePx(ctx, -cs * 0.62, -cs * 0.14, cs * 0.62, -cs * 0.14, C.ink, 0.92 * life * appear, 6);
    linePx(ctx, -cs * 0.62, -cs * 0.14, cs * 0.62, -cs * 0.14, C.rim, 0.96 * life * appear, 2);
    star4(ctx, 0, 0, Math.max(4.2, cs * 0.40), rot * 0.6, 0.96 * life * appear, low, true);
    if (!low) crystal(ctx, 0, -cs * 0.72, 3.2, 5.6, 0, 0.84 * life * appear, false, false);

    /* blessing flecks rising */
    var nF = low ? 2 : (big ? 10 : 7);
    for (i = 0; i < nF; i++) {
      var t0 = i / nF, kk = (u + t0) % 1;
      a = ph + i * 2.39996;
      var dd = rr * (0.28 + 0.58 * hash(i, ph * 9 + 1));
      var xx2 = Math.cos(a) * dd, yy2 = Math.sin(a) * dd - 7 * ((i % 3) + 1) * kk - 2;
      ctx.fillStyle = i % 3 === 0 ? C.core : (i % 2 ? C.tone : C.blueWhite);
      ctx.globalAlpha = clamp(Math.sin(PI * kk) * 0.80 * life * (0.65 + 0.35 * appear), 0, 1);
      ctx.fillRect(snap(xx2) - 1, snap(yy2) - 1, 2, 2);
      if (!low && i % 2 === 0) ctx.fillRect(snap(xx2) - 1, snap(yy2) - 3, 2, 2);
    }
    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* La Pucelle NP shared pieces: cast-shared plate + white-gold flash   */
  /* ================================================================== */
  /* ================================================================== */
  /* Cast-shared NP nameplate + bounded screen-centre release flash.      */
  /* Same geometry / type stack as artoria/alter/castoria/jalter/kiyohime */
  /* /elizabeth: 1024-space top-centre, Georgia EN + Microsoft YaHei sub. */
  /* ================================================================== */
  function fillDiamond(ctx, x, y, rx, ry, color, alpha) {
    if (alpha <= 0.004 || rx <= 0.2) return;
    ctx.beginPath();
    ctx.moveTo(snap(x), snap(y - ry));
    ctx.lineTo(snap(x + rx), snap(y));
    ctx.lineTo(snap(x), snap(y + ry));
    ctx.lineTo(snap(x - rx), snap(y));
    ctx.closePath();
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

  /* Bounded screen-centre release flash (canvas space): no full-screen wash, low tier keeps ~half. */
  function centerFlash(ctx, alpha, k, low, spec) {
    if (alpha <= 0.004) return;
    var cw = (ctx.canvas && +ctx.canvas.width) || 1024, ch = (ctx.canvas && +ctx.canvas.height) || 576;
    var cx = cw * 0.5, cy = ch * 0.5;
    var W = Math.min(cw * (0.30 + 0.24 * k), cw * 0.62), H = Math.min(ch * (0.16 + 0.16 * k), ch * 0.44);
    ctx.save();
    if (ctx.setTransform) ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = spec.pale || '#fff';
    ctx.globalAlpha = clamp(alpha * (low ? 0.30 : 0.62), 0, 1);
    ctx.fillRect(snap(cx - W * 0.5), snap(cy - H * 0.5), Math.round(W / 2) * 2, Math.round(H / 2) * 2);
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = clamp(alpha * (low ? 0.22 : 0.50), 0, 1);
    var w2 = W * 0.42, h2 = H * 0.34;
    ctx.fillRect(snap(cx - w2 * 0.5), snap(cy - h2 * 0.5), Math.round(w2 / 2) * 2, Math.round(h2 / 2) * 2);
    var sw = Math.min(cw * 0.86, cw * (0.5 + 0.3 * k)), sh = Math.max(4, Math.round((low ? 6 : 10) * (1 - 0.4 * k) / 2) * 2);
    ctx.globalAlpha = clamp(alpha * (low ? 0.20 : 0.46), 0, 1);
    ctx.fillStyle = spec.gold || '#fff';
    ctx.fillRect(snap(cx - sw * 0.5), snap(cy - sh * 0.5), Math.round(sw / 2) * 2, sh);
    ctx.restore();
  }

  /* Bounded white-gold release flash: normal = radial core + 8-point star; low = flat core. */
  function npFlash(ctx, x, y, R, k, low, mid, outer) {
    if (k <= 0.01) return;
    k = clamp(k, 0, 1);
    var rr = R * (0.50 + 0.60 * k), st = rr * (low ? 0.72 : 0.96), i, aa, ca, sa;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (!low) {
      var gr = ctx.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.24, mid); gr.addColorStop(0.60, outer); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr; ctx.globalAlpha = clamp(k * 0.92, 0, 1);
      ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = clamp(k * 0.44, 0, 1);
      ctx.beginPath(); ctx.arc(x, y, rr * 0.42, 0, TAU); ctx.fill();
      ctx.fillStyle = outer; ctx.globalAlpha = clamp(k * 0.22, 0, 1);
      ctx.beginPath(); ctx.arc(x, y, rr * 0.80, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = clamp(k * (low ? 0.62 : 0.94), 0, 1);
    ctx.beginPath();
    ctx.moveTo(x, y - st); ctx.lineTo(x + st * 0.09, y - st * 0.09); ctx.lineTo(x + st, y); ctx.lineTo(x + st * 0.09, y + st * 0.09);
    ctx.lineTo(x, y + st); ctx.lineTo(x - st * 0.09, y + st * 0.09); ctx.lineTo(x - st, y); ctx.lineTo(x - st * 0.09, y - st * 0.09);
    ctx.closePath(); ctx.fill();
    if (!low) {
      for (i = 0; i < 4; i++) {
        aa = i * TAU / 4 + PI / 4; ca = Math.cos(aa); sa = Math.sin(aa);
        linePx(ctx, x + ca * st * 0.18, y + sa * st * 0.18, x + ca * st * 0.72, y + sa * st * 0.72, i % 2 ? mid : '#ffffff', k * 0.70, 2);
      }
    }
    ctx.restore();
  }

  /* White-gold flame lobe: deep-umber hull -> gold body -> pale belly -> white core. */
  function flameTongue(ctx, bx, by, dir, len, wid, bend, a, low) {
    if (a <= 0.012 || len < 5 || wid < 2) return;
    var dx = Math.cos(dir), dy = Math.sin(dir), nx = -dy, ny = dx, i, t, hw, q, px0, py0;
    var seg = 7;
    function prof(t) { return 2.2 * Math.pow(t, 0.46) * Math.pow(1 - t, 0.86); }
    function layer(t0, t1, wf, col, al) {
      var L = [], R = [];
      for (i = 0; i <= seg; i++) {
        t = t0 + (t1 - t0) * i / seg;
        hw = wid * wf * prof(t);
        px0 = bx + dx * len * t + nx * bend * len * t * t;
        py0 = by + dy * len * t + ny * bend * len * t * t;
        L.push(snap(px0 + nx * hw), snap(py0 + ny * hw));
        R.push(snap(px0 - nx * hw), snap(py0 - ny * hw));
      }
      ctx.beginPath();
      ctx.moveTo(L[0], L[1]);
      for (q = 2; q < L.length; q += 2) ctx.lineTo(L[q], L[q + 1]);
      for (q = R.length - 2; q >= 0; q -= 2) ctx.lineTo(R[q], R[q + 1]);
      ctx.closePath();
      ctx.fillStyle = col; ctx.globalAlpha = clamp(al, 0, 1); ctx.fill();
    }
    layer(0, 1, 1.08, C.flameDeep, 0.82 * a);
    layer(0.03, 0.99, 0.84, C.flameGold, 0.96 * a);
    if (!low) layer(0.10, 0.90, 0.50, C.flamePale, 0.92 * a);
    layer(0.18, 0.72, 0.24, '#ffffff', 0.97 * a);
    if (!low) {
      px0 = bx + dx * len * 0.985 + nx * bend * len * 0.985; py0 = by + dy * len * 0.985 + ny * bend * len * 0.985;
      px(ctx, px0 - 1, py0 - 1, 2, 2, C.white, 0.9 * a);
    }
  }

  /* La Pucelle holy banner: ink pole, white-gold spear finial, unfurling cloth with
   * cross emblem, flame-burnt top edge and swallow-tail ribbons. */
  function pucelleBanner(ctx, ox, oy, R, u, a, low, dir, aid) {
    if (a <= 0.012) return;
    var x0 = ox + 14, footY = oy + R * 0.58, topY = oy - R * 1.04;
    var i, s, n, bx, edge, drop, yT, yB, yy;
    linePx(ctx, x0, footY, x0, topY, C.ink, 0.94 * a, 8);
    linePx(ctx, x0, footY, x0, topY, C.deep, 0.96 * a, 5);
    linePx(ctx, x0 - 1, footY, x0 - 1, topY, C.flamePale, 0.90 * a, 2);
    linePx(ctx, x0 - R * 0.16, footY - R * 0.02, x0 + R * 0.16, footY - R * 0.02, C.ink, 0.9 * a, 6);
    linePx(ctx, x0 - R * 0.16, footY - R * 0.02, x0 + R * 0.16, footY - R * 0.02, C.flameGold, 0.95 * a, 2);
    /* spear finial: white-gold flame diamond + cross star */
    poly(ctx, [[x0, topY - R * 0.22], [x0 + R * 0.075, topY - R * 0.07], [x0, topY + R * 0.02], [x0 - R * 0.075, topY - R * 0.07]], C.ink, 0.96 * a);
    poly(ctx, [[x0, topY - R * 0.18], [x0 + R * 0.05, topY - R * 0.07], [x0, topY], [x0 - R * 0.05, topY - R * 0.07]], C.flameGold, 0.97 * a);
    linePx(ctx, x0, topY - R * 0.16, x0, topY - R * 0.01, C.white, 0.96 * a, 2);
    star4(ctx, x0, topY - R * 0.06, low ? 4.4 : 6.0, 0.2, 0.96 * a, low, true);
    /* cloth unfurl (0.02 -> 0.15) */
    var uf = easeOut(clamp((u - 0.015) / 0.13, 0, 1));
    if (uf < 0.04) return;
    var len = R * 0.92 * uf, hgt = R * 0.52, top = topY + R * 0.10;
    var flut = 1 - 0.55 * smooth(0.70, 0.94, u);
    n = low ? 5 : 8;
    var ptsT = [], ptsB = [];
    for (i = 0; i <= n; i++) {
      s = i / n;
      bx = x0 + dir * len * s * 0.96;
      edge = Math.sin(s * 5.2 - u * 9.5 + (aid & 3) * 0.4) * R * 0.05 * s * flut;
      drop = R * 0.05 * Math.sin(s * 3.3 + 0.7 + u * 3.1) * s * flut + s * s * R * 0.10;
      yT = top + edge + s * R * 0.03;
      yy = hgt * (1 - 0.34 * Math.pow(s, 2.4));
      yB = yT + yy * (0.94 + 0.06 * Math.sin(s * 4.0 + 1.2)) + drop;
      ptsT.push([bx, yT]); ptsB.push([bx, yB]);
    }
    var hull = [], inner = [], bodyPts = [];
    for (i = 0; i <= n; i++) { hull.push([ptsT[i][0], ptsT[i][1] - 4]); bodyPts.push([ptsT[i][0], ptsT[i][1] - 1]); }
    for (i = n; i >= 0; i--) { hull.push([ptsB[i][0], ptsB[i][1] + 4]); bodyPts.push([ptsB[i][0], ptsB[i][1] + 1]); }
    poly(ctx, hull, C.ink, 0.94 * a);
    poly(ctx, bodyPts, C.flameGold, 0.95 * a);
    /* white-hot band across the upper cloth */
    for (i = 1; i <= n; i++) inner.push([ptsT[i][0], ptsT[i][1] + (ptsB[i][1] - ptsT[i][1]) * 0.16]);
    for (i = n; i >= 1; i--) inner.push([ptsT[i][0], ptsT[i][1] + (ptsB[i][1] - ptsT[i][1]) * 0.42]);
    poly(ctx, inner, C.flamePale, 0.62 * a);
    /* NP polish: clean 2px rim light along both cloth edges + white-hot hoist line */
    var edgeTop = [], edgeBot = [];
    for (i = 1; i <= n; i++) {
      edgeTop.push([ptsT[i][0], ptsT[i][1] + 4]);
      edgeBot.push([ptsB[i][0], ptsB[i][1] - 4]);
    }
    strokePx(ctx, edgeTop, C.flamePale, 0.74 * a, 2);
    if (!low) strokePx(ctx, edgeBot, C.white, 0.62 * a, 2);
    linePx(ctx, x0 + dir * 4, top + 6, x0 + dir * 4, top + hgt * 0.70, C.white, 0.62 * a, 2);
    /* fold lines */
    if (!low) {
      for (i = 1; i < n; i += 2) {
        linePx(ctx, ptsT[i][0], ptsT[i][1] + 4, ptsB[i][0], ptsB[i][1] - 4, C.deep, 0.42 * a, 2);
      }
    }
    /* white-gold cross near the hoist */
    var ei = Math.max(1, Math.round(n * 0.36));
    var ex = ptsT[ei][0], ey = (ptsT[ei][1] + ptsB[ei][1]) * 0.5, eh = (ptsB[ei][1] - ptsT[ei][1]);
    linePx(ctx, ex, ey - eh * 0.30, ex, ey + eh * 0.30, C.ink, 0.9 * a, 6);
    linePx(ctx, ex, ey - eh * 0.30, ex, ey + eh * 0.30, C.white, 0.96 * a, 2);
    if (!low) {
      linePx(ctx, ex - eh * 0.22, ey - eh * 0.06, ex + eh * 0.22, ey - eh * 0.06, C.ink, 0.9 * a, 6);
      linePx(ctx, ex - eh * 0.22, ey - eh * 0.06, ex + eh * 0.22, ey - eh * 0.06, C.white, 0.96 * a, 2);
    }
    /* swallow-tail ribbons off the fly */
    var tB = ptsB[n];
    for (i = 0; i < (low ? 1 : 2); i++) {
      linePx(ctx, tB[0] - 2, tB[1] - 4 - i * 6, tB[0] + dir * R * (0.14 + 0.05 * i), tB[1] + R * (0.05 + 0.06 * i) + 3 * Math.sin(u * 8 + i), i ? C.flamePale : C.rim, 0.86 * a, 2);
    }
    /* burning fringe along the top edge */
    if (!low) {
      for (i = 1; i < n; i += 2) {
        var tT = ptsT[i];
        flameTongue(ctx, tT[0], tT[1] - 1, -PI / 2 + dir * 0.45 + 0.16 * Math.sin(u * 6 + i), R * (0.14 + 0.05 * hash(i, aid + 33)), R * 0.035, dir * 0.25, 0.92 * a, low);
      }
    }
  }

  /* ================================================================== */
  /* 10-NP) ward.ring @ R >= 130 — La Pucelle five-stage NP              */
  /* 1 charge sigil -> 2 white-gold flash + ground shock ring -> 3 holy  */
  /* banner + white-gold flame pillar + six-wing fan -> 4 ground fire     */
  /* ring, dust, embers -> 5 afterglow + nameplate.                       */
  /* Pure render: deterministic hash(i, aid), no state writes, ctx save.  */
  /* ================================================================== */
  function laPucelleWard(ctx, fx, u, low) {
    if (u >= 0.9995) return true;
    var R = clamp(+fx.radius || 145, 130, 190);
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var aid = fx.actionId | 0, ph = seedOf(fx), dir = sweepSign(fx), endA = endFade(u);
    var chargeA = (0.55 + 0.45 * smooth(0, 0.04, u)) * (1 - smooth(0.15, 0.34, u));
    var surge = easeOut(clamp((u - 0.03) / 0.19, 0, 1));
    var nPil = low ? 3 : 6;   /* main/residual flame-column count shared by main + afterglow */
    var mainA = surge * (1 - smooth(0.66, 0.92, u));
    var flashK = Math.max(0, 1 - Math.abs(u - 0.115) / 0.085);
    var shockK = smooth(0.07, 0.135, u) * (1 - smooth(0.28, 0.44, u));
    var agl = smooth(0.66, 0.78, u) * (1 - smooth(0.94, 1, u)) * endA;
    var i, a, a0, a1, k, t, x, y, rr, ang, len, wid, side, tier;
    if (chargeA + mainA + flashK + shockK + agl < 0.008) return true;
    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* ---------- 1) charge: ground sigil condensing inward + foretoken ---------- */
    if (chargeA > 0.01) {
      var gr = R * (1.02 - 0.15 * smooth(0, 0.24, u));
      var rotC = ph * 0.5 + dir * u * 1.5;
      var segC = low ? 4 : 8;
      for (i = 0; i < segC; i++) {
        a0 = rotC + i * TAU / segC + 0.12; a1 = a0 + TAU / segC - 0.28;
        arcRun(ctx, gr, a0, a1, C.ink, 0.84 * chargeA, 6);
        arcRun(ctx, gr, a0, a1, i % 2 ? C.flameGold : C.tone, 0.95 * chargeA, 2.4);
        if (!low) arcRun(ctx, gr - 3, a0 + 0.06, a1 - 0.08, C.white, 0.55 * chargeA, 1);
        star4(ctx, Math.cos(a1) * gr, Math.sin(a1) * gr, low ? 3 : 4.4, a1, 0.9 * chargeA, low, true);
      }
      arcRun(ctx, gr * 0.62, -rotC * 1.4 + 0.4, -rotC * 1.4 + 4.6, C.tone, 0.72 * chargeA, 2);
      if (!low) arcRun(ctx, gr * 0.62 - 2, -rotC * 1.4 + 0.8, -rotC * 1.4 + 4.2, C.white, 0.5 * chargeA, 1);
      var nTick = low ? 4 : 8;
      for (i = 0; i < nTick; i++) {
        a = rotC + i * TAU / nTick;
        linePx(ctx, Math.cos(a) * gr * 1.28, Math.sin(a) * gr * 1.28, Math.cos(a) * gr * 1.08, Math.sin(a) * gr * 1.08, i % 2 ? C.flamePale : C.flameGold, 0.9 * chargeA, 2);
        px(ctx, Math.cos(a) * gr * 1.26 - 2, Math.sin(a) * gr * 1.26 - 2, 4, 4, C.white, 0.86 * chargeA);
      }
      var cs = R * 0.14;
      linePx(ctx, 0, -cs * 1.25, 0, cs * 0.8, C.ink, 0.9 * chargeA, 6);
      linePx(ctx, 0, -cs * 1.25, 0, cs * 0.8, C.flamePale, 0.96 * chargeA, 2);
      if (!low) {
        linePx(ctx, -cs * 0.72, -cs * 0.34, cs * 0.72, -cs * 0.34, C.ink, 0.9 * chargeA, 6);
        linePx(ctx, -cs * 0.72, -cs * 0.34, cs * 0.72, -cs * 0.34, C.white, 0.96 * chargeA, 2);
      }
      star4(ctx, 0, -cs * 0.3, Math.max(4, R * 0.045), 0.3, 0.95 * chargeA, low, true);
      flameTongue(ctx, 0, -cs * 0.9, -PI / 2 + 0.10 * Math.sin(u * 8 + ph), R * (0.30 + 0.34 * surge), R * 0.075, 0.18, chargeA * 0.9, low);
      /* NP polish: 2px rim arc + converging motes with tails (charge pulls inward) */
      if (!low) arcRun(ctx, gr + 3, rotC + 0.20, rotC + 1.55, C.rim, 0.6 * chargeA, 2);
      for (i = 0; i < (low ? 2 : 6); i++) {
        k = frac(u * 1.25 + hash(i, aid + 101));
        a = rotC + i * TAU / (low ? 2 : 6) + 0.25 * Math.sin(ph + i * 1.3);
        var pd = gr * (1.86 - 1.02 * k);
        linePx(ctx, Math.cos(a) * pd * 1.16, Math.sin(a) * pd * 0.72 * 1.16, Math.cos(a) * pd, Math.sin(a) * pd * 0.72,
          i % 2 ? C.flamePale : C.blueWhite, chargeA * Math.sin(PI * clamp(k, 0.04, 0.96)) * 0.78, 2);
        px(ctx, Math.cos(a) * pd - 1, Math.sin(a) * pd * 0.72 - 1, 2, 2, i % 3 === 0 ? C.white : C.rim,
          chargeA * Math.sin(PI * clamp(k, 0.04, 0.96)) * 0.92);
      }
    }

    /* ---------- 2) release shock ring, flattened to the ground plane ---------- */
    if (shockK > 0.01) {
      rr = R * (0.66 + 0.72 * easeOut(clamp((u - 0.07) / 0.34, 0, 1)));
      ctx.save();
      ctx.strokeStyle = C.ink; ctx.globalAlpha = clamp(0.72 * shockK, 0, 1); ctx.lineWidth = 7;
      ctx.beginPath(); ctx.ellipse(0, R * 0.10, rr, rr * 0.62, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = C.flameGold; ctx.globalAlpha = clamp(0.92 * shockK, 0, 1); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, R * 0.10, rr, rr * 0.62, 0, 0, TAU); ctx.stroke();
      if (!low) {
        ctx.strokeStyle = C.white; ctx.globalAlpha = clamp(0.62 * shockK, 0, 1); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, R * 0.10, rr * 0.985, rr * 0.62 * 0.985, 0, 0, TAU); ctx.stroke();
      }
      ctx.restore();
    }
    /* 2b) NP polish: 2px echo ellipse peels off the shock and settles into the anchored ring */
    var echoK = smooth(0.18, 0.34, u) * (1 - smooth(0.56, 0.78, u));
    if (echoK > 0.01) {
      var echoR = R * (0.86 + 0.06 * surge) * (1 + 0.34 * smooth(0.18, 0.78, u));
      ctx.save();
      ctx.strokeStyle = C.ink; ctx.globalAlpha = clamp(0.34 * echoK, 0, 1); ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(0, R * 0.12, echoR, echoR * 0.62, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = C.flamePale; ctx.globalAlpha = clamp(0.58 * echoK, 0, 1); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, R * 0.12, echoR, echoR * 0.62, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }

    /* ---------- 3) main body: flame ring (rear half), pillar, wing fan, flash, banner ---------- */
    if (mainA > 0.01) {
      var ringRR = R * (0.86 + 0.06 * surge);
      var gcy = R * 0.12;
      /* ground fire ring: flattened white-gold ellipse anchoring the ring flames */
      ctx.save();
      ctx.strokeStyle = C.ink; ctx.globalAlpha = clamp(0.50 * mainA, 0, 1); ctx.lineWidth = 7;
      ctx.beginPath(); ctx.ellipse(0, gcy, ringRR, ringRR * 0.62, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = C.flameGold; ctx.globalAlpha = clamp(0.85 * mainA, 0, 1); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, gcy, ringRR, ringRR * 0.62, 0, 0, TAU); ctx.stroke();
      if (!low) {
        ctx.strokeStyle = C.white; ctx.globalAlpha = clamp(0.48 * mainA, 0, 1); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(0, gcy, ringRR * 0.97, ringRR * 0.62 * 0.97, 0, 0, TAU); ctx.stroke();
      }
      ctx.restore();
      var nRing = low ? 4 : 8, iR;
      for (iR = 0; iR < nRing; iR++) {
        a = iR * TAU / nRing + 0.15 + 0.05 * Math.sin(ph + iR * 1.7);
        if (Math.sin(a) > 0.02) continue;
        len = R * (0.50 + 0.16 * hash(iR, aid + 7)) * surge * (0.45 + 0.55 * mainA);
        wid = R * (0.075 + 0.026 * hash(iR, aid + 9));
        flameTongue(ctx, Math.cos(a) * ringRR, gcy + Math.sin(a) * ringRR * 0.62, -PI / 2 + 0.16 * Math.sin(u * 5 + iR * 1.7 + ph), len, wid, 0.28 * Math.sin(iR * 2.1 + u * 3.6), mainA, low);
      }
      for (iR = 0; iR < (low ? 2 : 4); iR++) {
        a = 0.6 + iR * TAU / (low ? 2 : 4) + 0.06 * Math.sin(ph + iR * 2.1);
        if (Math.sin(a) > 0.02) continue;
        flameTongue(ctx, Math.cos(a) * ringRR * 0.5, gcy + Math.sin(a) * ringRR * 0.5 * 0.62, -PI / 2 + 0.2 * Math.sin(u * 4.4 + iR), R * 0.48 * surge * (0.4 + 0.6 * mainA), R * 0.07, -0.24 * Math.sin(iR * 1.9 + u * 3.1), mainA, low);
      }
      /* central flame column behind the banner */
      var nPil = low ? 3 : 6;
      var lateM = smooth(0.72, 0.95, u);   /* late taper shared with the afterglow hand-off */
      for (i = 0; i < nPil; i++) {
        var fpx = (i - (nPil - 1) / 2) * R * 0.16 + R * 0.05;
        var pLen = R * (i === (nPil - 1) / 2 ? 1.30 : (0.98 + 0.26 * hash(i, aid + 13))) * (0.50 + 0.50 * surge) * (0.30 + 0.70 * mainA) * (1 - 0.42 * lateM);
        var pWid = R * (0.125 + 0.04 * hash(i, aid + 15)) * (1 - 0.28 * lateM);
        var lean = (i - (nPil - 1) / 2) * 0.055 + 0.10 * Math.sin(u * 5.2 + i * 1.3 + (aid & 7) * 0.2);
        flameTongue(ctx, fpx, R * 0.34, -PI / 2 + lean, pLen, pWid, 0.22 * Math.sin(u * 4.6 + i * 1.9), mainA, low);
      }
      /* NP polish: 2px spark leaders lifting off the central flame column, tails trailing down */
      var pLead = low ? 2 : 6;
      for (i = 0; i < pLead; i++) {
        k = frac(u * 1.5 + hash(i, aid + 111));
        var lpx = R * 0.05 + (i - (pLead - 1) / 2) * R * 0.085 + 4 * Math.sin(k * 5 + i);
        var lpy = R * 0.26 - R * (1.02 + 0.18 * hash(i, aid + 113)) * (0.50 + 0.50 * surge) - k * R * 0.36;
        linePx(ctx, lpx, lpy + 9, lpx, lpy, i % 2 ? C.flamePale : C.white, mainA * Math.sin(PI * clamp(k, 0.04, 0.96)) * 0.74, 2);
        px(ctx, lpx - 1, lpy - 2, 2, 2, i % 3 === 0 ? C.white : C.flameGold, mainA * Math.sin(PI * clamp(k, 0.04, 0.96)));
      }
      /* six-wing fan behind the banner */
      var wingN = low ? 2 : 6;
      for (i = 0; i < wingN; i++) {
        side = i % 2 ? 1 : -1;
        tier = Math.floor(i / 2);
        ang = -PI / 2 + side * (0.42 + tier * 0.26 + 0.05 * Math.sin(u * 4.4 + i));
        radialFeather(ctx, ang, R * 0.20, R * (0.90 - tier * 0.07) * (0.86 + 0.14 * surge), R * (0.075 - tier * 0.012), {
          body: tier === 0 ? C.body : C.tone, hi: tier === 0 ? C.rim : C.tone, edge: C.rim,
          tipStar: !low && tier < 2, tatter: !low, warm: true, tipBoost: tier === 0 ? 0.8 : 0.2
        }, mainA, low, ph + 3 + i);
        /* NP polish: 2px white-hot spine on the two lead wings (kept in low) */
        if (tier === 0) linePx(ctx, Math.cos(ang) * R * 0.26, Math.sin(ang) * R * 0.26,
          Math.cos(ang) * R * 0.80 * (0.86 + 0.14 * surge), Math.sin(ang) * R * 0.80 * (0.86 + 0.14 * surge), C.white, mainA * 0.55, 2);
      }
      /* release flash, drawn over the flames/wings but under the banner so the crest stays readable */
      if (flashK > 0.01) npFlash(ctx, 0, -R * 0.32, R * 1.75, flashK, low, C.flamePale, C.flameGold);
      if (flashK > 0.004) centerFlash(ctx, flashK, clamp((u - 0.04) / 0.30, 0, 1), low, NP_SPEC);
      pucelleBanner(ctx, 0, 0, R, u, mainA, low, dir, aid);
      /* NP polish: 2px sparks lifting off the spear finial, fine tails */
      for (i = 0; i < (low ? 2 : 5); i++) {
        k = frac(u * 1.35 + hash(i, aid + 117));
        var fsx = 14 + (hash(i, aid + 119) - 0.5) * R * 0.14 + (i - 2) * 3;
        var fsy = -R * 1.30 - k * R * 0.30;
        linePx(ctx, fsx, fsy + 8, fsx, fsy, i % 2 ? C.flamePale : C.white, mainA * Math.sin(PI * clamp(k, 0.05, 0.95)) * 0.7, 2);
        px(ctx, fsx - 1, fsy - 2, 2, 2, i % 3 === 0 ? C.white : C.flameGold, mainA * Math.sin(PI * clamp(k, 0.05, 0.95)));
      }
    }

    /* ---------- 4) environment: front ring flames, rising embers, dust, feather chips ---------- */
    if (mainA > 0.01) {
      var nFront = low ? 4 : 8;
      for (i = 0; i < nFront; i++) {
        a = i * TAU / nFront + 0.15 + 0.05 * Math.sin(ph + i * 1.7);
        if (Math.sin(a) <= 0.02) continue;
        len = R * (0.44 + 0.14 * hash(i, aid + 47)) * surge * (0.45 + 0.55 * mainA);
        flameTongue(ctx, Math.cos(a) * ringRR, gcy + Math.sin(a) * ringRR * 0.62, -PI / 2 + 0.2 * Math.sin(u * 5 + i * 1.9), len, R * 0.075, 0.26 * Math.sin(i * 2.3 + u * 3.4), mainA, low);
      }
      /* dust puffs at the ground ring (2px stepped, blown outward) */
      var nDust = low ? 4 : 12;
      for (i = 0; i < nDust; i++) {
        k = frac((u - 0.10) * 1.9 + hash(i, aid + 51));
        a = hash(i, aid + 53) * TAU;
        var dd = R * (0.62 + 0.62 * k);
        x = Math.cos(a) * dd; y = Math.sin(a) * dd * 0.62 + R * 0.10 - k * R * 0.10;
        px(ctx, x, y, 2 + (i % 2) * 2, 2, i % 2 ? C.rim : C.blueDim, mainA * (1 - k) * 0.55);
      }
      /* heat sparks rising from the flame ring, plus 2px feather chips */
      var nEmb = low ? 4 : 16;
      for (i = 0; i < nEmb; i++) {
        k = frac((u - 0.08) * 1.25 + hash(i, aid + 61));
        a = hash(i, aid + 63) * TAU;
        dd = R * (0.32 + 0.62 * hash(i, aid + 65));
        x = Math.cos(a) * dd + 6 * Math.sin(k * 6 + i);
        y = Math.sin(a) * dd * 0.7 - k * R * 0.95 + R * 0.1;
        var eCol = i % 4 === 0 ? C.white : (i % 3 === 0 ? C.flamePale : (i % 2 ? C.flameGold : C.tone));
        px(ctx, x, y, 2, i % 5 === 0 ? 4 : 2, eCol, Math.sin(PI * clamp(k, 0.04, 0.96)) * (0.55 + 0.40 * mainA));
        if (!low && i % 3 === 0) px(ctx, x - 2, y + 3, 2, 2, C.flameGold, (1 - k) * 0.55 * mainA);
        /* NP polish: 2px fine ember tail (normal only) */
        if (!low && i % 2 === 0) linePx(ctx, x, y + 4, x, y + 9, i % 4 === 0 ? C.flamePale : C.flameGold, mainA * (1 - k) * 0.5, 2);
      }
    }

    /* ---------- 5) afterglow: residual flame wisps, ember column, ring ghosts, cross ---------- */
    if (agl > 0.01) {
      var agS = 1 - 0.25 * smooth(0.80, 1, u);
      /* NP polish: residual column keeps the exact main pillar bases, only shorter/narrower —
       * reads as the main six flames contracting while their alpha hands off to the afterglow */
      for (i = 0; i < (low ? 2 : 5); i++) {
        var ax = (i - (nPil - 1) / 2) * R * 0.16 + R * 0.05;
        var alen = R * (0.85 + 0.22 * hash(i, aid + 71)) * agS;
        flameTongue(ctx, ax, R * 0.34, -PI / 2 + 0.12 * Math.sin(u * 5.6 + i * 1.4 + ph), alen, R * 0.075, 0.24 * Math.sin(u * 4.2 + i * 1.7), agl * 0.82, low);
      }
      var agRing = R * (0.86 + 0.06 * surge) * (1 - 0.08 * smooth(0.66, 1, u));
      for (i = 0; i < (low ? 2 : 6); i++) {
        a = ph + i * TAU / 6 + 0.2;
        arcRun(ctx, agRing * (0.985 + 0.035 * Math.sin(u * 5 + i)), a, a + 0.74, i % 2 ? C.flameGold : C.tone, 0.72 * agl, 2);
        if (!low) arcRun(ctx, agRing * 0.985 + 2, a + 0.08, a + 0.66, C.white, 0.5 * agl, 2);
      }
      var nAg = low ? 4 : 18;
      for (i = 0; i < nAg; i++) {
        k = frac((u - 0.62) * 1.05 + hash(i, aid + 81));
        a = hash(i, aid + 83) * TAU;
        dd = R * (0.16 + 0.80 * hash(i, aid + 85));
        y = -k * R * 1.35 + R * 0.25 + Math.sin(a) * dd * 0.35;
        x = Math.cos(a) * dd + 5 * Math.sin(k * 7 + i);
        px(ctx, x, y, 2, i % 4 === 0 ? 4 : 2, i % 3 === 0 ? C.white : (i % 2 ? C.flameGold : C.flamePale), Math.sin(PI * clamp(k, 0.05, 0.95)) * agl * 0.85);
        if (!low && i % 2 === 0) linePx(ctx, x, y + 4, x, y + 9, i % 3 === 0 ? C.white : C.flameGold, agl * (1 - k) * 0.45, 2);
      }
      /* residual cross star and a needle halo */
      star4(ctx, 0, -R * 0.1, (low ? 8 : 14) * (0.7 + 0.3 * agS), u * 0.6, 0.90 * agl, low, true);
      linePx(ctx, 0, -R * 1.02 * agS, 0, R * 0.55 * agS, C.flamePale, 0.55 * agl, 2);
    }

    /* ---------- 5b) readable nameplate above the caster-side anchor ---------- */
    drawNpPlate(ctx, NP_SPEC, smooth(0.01, 0.06, u) * (1 - smooth(0.93, 1, u)), low);

    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 10) ward.ring - banner sanctuary / NP peak                           */
  /*     R >= 130 = La Pucelle NP (five-stage); small wards stay as-is.   */
  /* ================================================================== */
  function ward(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 10)) R = 59;
    if (R >= 130) return laPucelleWard(ctx, fx, u, low);
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var big = R >= 110;
    var life = (1 - 0.84 * smooth(big ? 0.76 : 0.70, 0.99, u)) * endFade(u);
    if (life <= 0.003) return true;
    var appear = 0.64 + 0.36 * smooth(0, 0.12, u);
    var reveal = 0.60 + 0.40 * easeOut(clamp(u / 0.22, 0, 1));
    var rot = ph * 0.5 + dir * (0.12 + u * 0.50);
    var i, a;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* outer boundary: 12 (low 6) gapped arcs, alternating blue and gold */
    var nArc = low ? 6 : (big ? 12 : 8);
    var outerR = R * 0.935;
    for (i = 0; i < nArc; i++) {
      var a0 = rot + i * TAU / nArc + 0.06, a1 = rot + (i + 1) * TAU / nArc - 0.06;
      arcRun(ctx, outerR, a0, a1, C.ink, 0.88 * life * appear, 5);
      arcRun(ctx, outerR, a0, a1, i % 2 ? C.blue : C.tone, 0.90 * life * appear, 2);
      if (!low) arcRun(ctx, outerR - 2, a0 + 0.05, a1 - 0.08, C.core, 0.50 * life * appear, 1);
      var aEnd = rot + (i + 1) * TAU / nArc - 0.06;
      star4(ctx, Math.cos(aEnd) * outerR, Math.sin(aEnd) * outerR, low ? 2.8 : 3.6 + (big ? 0.8 : 0), aEnd, 0.86 * life * appear, low, i % 2 === 0);
      if (big && !low) {
        var aMid = (a0 + a1) * 0.5;
        crystal(ctx, Math.cos(aMid) * outerR, Math.sin(aMid) * outerR, 3.2, 6.2, aMid, 0.74 * life * appear, false, i % 3 === 0);
      }
    }

    /* two tilted star orbits (no concentric ring stack) */
    var orbA = { rx: R * 0.70, ry: R * 0.30, rot: rot * 0.7 + 0.35, a0: -0.5, a1: 2.70 };
    var orbB = { rx: R * 0.58, ry: R * 0.28, rot: -rot * 0.55 - 0.60, a0: 2.65, a1: 5.75 };
    ellipseRun(ctx, orbA.rx, orbA.ry, orbA.rot, orbA.a0, orbA.a1, C.ink, 0.72 * life * appear, 4);
    ellipseRun(ctx, orbA.rx, orbA.ry, orbA.rot, orbA.a0, orbA.a1, C.blue, 0.76 * life * appear, 1.6);
    ellipseRun(ctx, orbB.rx, orbB.ry, orbB.rot, orbB.a0, orbB.a1, C.ink, 0.66 * life * appear, 3);
    ellipseRun(ctx, orbB.rx, orbB.ry, orbB.rot, orbB.a0, orbB.a1, C.tone, 0.72 * life * appear, 1.4);
    for (i = 0; i < (low ? 2 : 5); i++) {
      var ae = -0.35 + i * 0.69;
      var pA = ellipsePoint(orbA.rx, orbA.ry, orbA.rot, ae);
      if (i % 2 === 0) star4(ctx, pA[0], pA[1], low ? 2.8 : 3.7, ae, 0.82 * life * appear, low, i % 4 === 0);
      else crystal(ctx, pA[0], pA[1], 2.6, 4.8, ae + orbA.rot, 0.78 * life * appear, low, false);
    }
    for (i = 0; i < (low ? 2 : 4); i++) {
      var ae2 = 2.95 + i * 0.70;
      var pB = ellipsePoint(orbB.rx, orbB.ry, orbB.rot, ae2);
      if (i % 2 === 0) star4(ctx, pB[0], pB[1], low ? 2.6 : 3.3, ae2, 0.82 * life * appear, low, true);
      else crystal(ctx, pB[0], pB[1], 2.4, 4.4, ae2, 0.74 * life * appear, low, false);
    }

    /* diagonal short blue-white wing feathers, behind the cardinal blades */
    var diagN = low ? 2 : 4;
    for (i = 0; i < diagN; i++) {
      a = rot + PI / 4 + i * TAU / 4;
      var rOdiag = R * 0.84 * reveal;
      radialFeather(ctx, a, R * 0.43, rOdiag, R * 0.052, {
        body: C.blueDim, hi: C.blueWhite, edge: C.blueWhite, tipStar: !low, tatter: big, warm: false, tipBoost: big ? 0.3 : 0
      }, life * appear, low, ph + 1.1 + i);
    }

    /* cardinal banner blades */
    var cardN = low ? 2 : 4;
    for (i = 0; i < cardN; i++) {
      a = rot + i * TAU / 4;
      var rOcard = R * 0.93 * reveal;
      radialFeather(ctx, a, R * 0.19, rOcard, R * (big ? 0.088 : 0.105), {
        body: C.body, hi: C.tone, edge: C.rim, tipStar: true, tatter: true, warm: true, tipBoost: big ? 1.6 : 0.8
      }, life * appear, low, ph + 2.0 + i);
      /* blue guard line along one flank of the blade */
      if (!low) {
        var ag = a - 0.10;
        linePx(ctx, Math.cos(ag) * R * 0.30, Math.sin(ag) * R * 0.30, Math.cos(ag) * R * 0.78 * reveal, Math.sin(ag) * R * 0.78 * reveal, C.blue, 0.74 * life * appear, 2);
      }
    }
    /* four small inner pennants between cardinal blades */
    if (!low) {
      for (i = 0; i < 4; i++) {
        a = rot + PI / 4 + i * TAU / 4 + 0.2;
        var r1i = R * 0.43;
        radialFeather(ctx, a, R * 0.16, r1i, R * 0.032, {
          body: C.tone, hi: C.rim, edge: C.rim, tipStar: false, tatter: false, warm: true
        }, life * appear * 0.88, true, ph + 3.1 + i);
      }
    }

    /* center crest: white-gold cross with flared tips + blue diamond heart */
    var cs = Math.max(7, R * 0.16);
    function crestArm(angle, len, halfW) {
      var ca = Math.cos(angle), sa = Math.sin(angle);
      var nx = -sa, ny = ca;
      var pA = [ca * len * 0.82, sa * len * 0.82], pB = [ca * len * 1.12, sa * len * 1.12];
      var pts = [
        [nx * halfW * 0.50, ny * halfW * 0.50],
        [ca * len * 0.76 + nx * halfW, sa * len * 0.76 + ny * halfW],
        [ca * len * 1.06 + nx * halfW * 0.34, sa * len * 1.06 + ny * halfW * 0.34],
        [ca * len * 1.24, sa * len * 1.24],
        [ca * len * 1.06 - nx * halfW * 0.34, sa * len * 1.06 - ny * halfW * 0.34],
        [ca * len * 0.76 - nx * halfW, sa * len * 0.76 - ny * halfW],
        [-nx * halfW * 0.50, -ny * halfW * 0.50]
      ];
      poly(ctx, pts, C.ink, 0.94 * life * appear);
      var ptsIn = pts.map(function (p, idx2) { return [p[0] * 0.82, p[1] * 0.82]; });
      poly(ctx, ptsIn, C.tone, 0.94 * life * appear);
      linePx(ctx, ca * len * 0.26, sa * len * 0.26, ca * len * 1.04, sa * len * 1.04, C.core, 0.90 * life * appear, 2);
    }
    for (i = 0; i < 4; i++) crestArm(rot * 0.5 + i * TAU / 4, cs, cs * 0.25);
    if (!low) {
      for (i = 0; i < 4; i++) {
        a = rot * 0.5 + PI / 4 + i * TAU / 4;
        linePx(ctx, Math.cos(a) * cs * 0.35, Math.sin(a) * cs * 0.35, Math.cos(a) * cs * 0.70, Math.sin(a) * cs * 0.70, C.blue, 0.82 * life * appear, 2);
        crystal(ctx, Math.cos(a) * cs * 0.70, Math.sin(a) * cs * 0.70, 2.6, 4.8, a, 0.82 * life * appear, false, false);
      }
    }
    crystal(ctx, 0, 0, cs * 0.42, cs * 0.58, 0, 0.96 * life * appear, low, false);
    star4(ctx, 0, 0, Math.max(4.6, cs * 0.46), rot * 0.6, 0.97 * life * appear, low, true);
    if (big && !low) star4(ctx, 0, 0, Math.max(3.2, cs * 0.28), rot * 0.6 + PI / 4, 0.84 * life * appear, true, false);

    /* orbiting gold/blue motes and vertical feather chips */
    var nF = low ? 3 : (big ? 14 : 8);
    for (i = 0; i < nF; i++) {
      var t0 = 0.03 + 0.075 * i;
      var kk = (u - t0) / (0.97 - t0);
      if (kk <= 0 || kk >= 1) continue;
      var aa = ph + i * 2.39996 + dir * 0.3 * kk;
      var dd = R * (0.34 + 0.52 * hash(i, ph * 5 + 4)) + (big ? 3 : 1) * kk;
      var px = Math.cos(aa) * dd, py = Math.sin(aa) * dd - 5 * kk;
      ctx.fillStyle = i % 4 === 0 ? C.blueWhite : (i % 3 === 0 ? C.core : (i % 2 ? C.tone : C.rim));
      ctx.globalAlpha = clamp((1 - kk) * 0.90 * life * appear, 0, 1);
      if (i % 6 === 0) ctx.fillRect(snap(px) - 1, snap(py) - 2, 2, 4); else ctx.fillRect(snap(px) - 1, snap(py) - 1, 2, 2);
    }

    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 11) bless.area - compact blessing feather-knot                      */
  /* ================================================================== */
  function blessArea(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 8)) R = 32;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var life = (1 - CFG.fieldFadeK * smooth(0.72, 1, u)) * endFade(u);
    if (life <= 0.003) return true;
    var appear = 0.70 + 0.30 * smooth(0, 0.12, u);
    var rr = R * (0.70 + 0.25 * easeOut(clamp(u / 0.30, 0, 1)));
    var rot = ph + dir * (0.15 + u * 0.75);
    var i;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* two broken arcs, never a closed stock ring */
    var arcN = low ? 2 : 3;
    for (i = 0; i < arcN; i++) {
      var a0 = rot + i * TAU / arcN + 0.16, a1 = a0 + TAU / arcN - 0.50;
      arcRun(ctx, rr, a0, a1, C.ink, 0.78 * life * appear, 4);
      arcRun(ctx, rr, a0, a1, i % 2 ? C.tone : C.blue, 0.84 * life * appear, 2);
    }
    /* four tiny pennant petals */
    for (i = 0; i < (low ? 2 : 4); i++) {
      var a = rot + PI / 4 + i * TAU / 4;
      radialFeather(ctx, a, rr * 0.28, rr * 0.90, R * 0.115, {
        body: i % 2 ? C.tone : C.body, hi: i % 2 ? C.rim : C.tone, edge: C.rim,
        tipStar: i === 0, tatter: true, warm: true, tipBoost: 0.3
      }, life * appear, low, ph + i * 0.7);
    }
    /* center cross + star */
    var cs = Math.max(5, R * 0.32);
    linePx(ctx, 0, -cs, 0, cs, C.ink, 0.92 * life * appear, 5);
    linePx(ctx, 0, -cs, 0, cs, C.rim, 0.96 * life * appear, 2);
    linePx(ctx, -cs * 0.62, -cs * 0.14, cs * 0.62, -cs * 0.14, C.ink, 0.92 * life * appear, 5);
    linePx(ctx, -cs * 0.62, -cs * 0.14, cs * 0.62, -cs * 0.14, C.rim, 0.96 * life * appear, 2);
    star4(ctx, 0, 0, Math.max(3.4, cs * 0.40), rot, 0.95 * life * appear, low, true);

    for (i = 0; i < (low ? 1 : 6); i++) {
      var t0 = i / (low ? 1 : 6);
      var kk = (u * 1.15 + t0) % 1;
      var aa = ph + i * 2.39996, dd = rr * (0.30 + 0.52 * hash(i, ph * 3 + 2));
      var yy2 = Math.sin(aa) * dd - (8 + 4 * (i % 3)) * kk;
      ctx.fillStyle = i % 3 === 0 ? C.blueWhite : (i % 2 ? C.tone : C.core);
      ctx.globalAlpha = clamp(Math.sin(PI * kk) * 0.84 * life * appear, 0, 1);
      ctx.fillRect(snap(Math.cos(aa) * dd) - 1, snap(yy2) - 1, 2, 2);
    }
    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* exports + registration                                             */
  /* ================================================================== */
  var draw = {
    sweepFan: sweepFan, sweepLine: sweepLine, sweepRing: sweepRing,
    lightLine: lightLine, lightRing: lightRing,
    bellRing: bellRing, bellLine: bellLine,
    flagRing: flagRing, safeArea: safeArea, ward: ward, blessArea: blessArea
  };
  var routeIds = [
    'jeanne.sweep.fan', 'jeanne.sweep.line', 'jeanne.sweep.ring',
    'jeanne.light.line', 'jeanne.light.ring', 'jeanne.bell.ring', 'jeanne.bell.line',
    'jeanne.flag.ring', 'jeanne.safe.area', 'jeanne.ward.ring', 'jeanne.bless.area'
  ];

  AFX.register({
    id: 'jeanne.sweep.fan', ownerDef: 'jeanne', kinds: ['sweep'], shapes: ['fan'], match: {},
    tier: 'basic', priority: 260, replaceStock: true, suppressGlow: true, suppressSwing: true, draw: sweepFan
  });
  AFX.register({
    id: 'jeanne.sweep.line', ownerDef: 'jeanne', kinds: ['sweep'], shapes: ['line'], match: {},
    tier: 'basic', priority: 255, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: sweepLine
  });
  AFX.register({
    id: 'jeanne.sweep.ring', ownerDef: 'jeanne', kinds: ['sweep'], shapes: ['ring'], match: {},
    tier: 'skill', priority: 250, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: sweepRing
  });
  AFX.register({
    id: 'jeanne.light.line', ownerDef: 'jeanne', kinds: ['light'], shapes: ['line'], match: {},
    tier: 'skill', priority: 245, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: lightLine
  });
  AFX.register({
    id: 'jeanne.light.ring', ownerDef: 'jeanne', kinds: ['light'], shapes: ['ring'], match: {},
    tier: 'skill', priority: 245, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: lightRing
  });
  AFX.register({
    id: 'jeanne.bell.ring', ownerDef: 'jeanne', kinds: ['bell'], shapes: ['ring'], match: {},
    tier: 'skill', priority: 245, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: bellRing
  });
  AFX.register({
    id: 'jeanne.bell.line', ownerDef: 'jeanne', kinds: ['bell'], shapes: ['line'], match: {},
    tier: 'skill', priority: 245, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: bellLine
  });
  AFX.register({
    id: 'jeanne.flag.ring', ownerDef: 'jeanne', kinds: ['flag'], shapes: ['ring'], match: {},
    tier: 'field', priority: 240, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: flagRing
  });
  AFX.register({
    id: 'jeanne.safe.area', ownerDef: 'jeanne', kinds: ['safe'], shapes: ['ring'], match: {},
    tier: 'field', priority: 240, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: safeArea
  });
  AFX.register({
    id: 'jeanne.ward.ring', ownerDef: 'jeanne', kinds: ['ward'], shapes: ['ring', 'circle'], match: {},
    tier: 'np', priority: 265, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: ward
  });
  AFX.register({
    id: 'jeanne.bless.area', ownerDef: 'jeanne', kinds: ['bless'], shapes: ['ring'], match: {},
    tier: 'field', priority: 240, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: blessArea
  });

  root.AllFXHeroes = root.AllFXHeroes || {};
  root.AllFXHeroes.jeanne = { draw: draw, routeIds: routeIds, COL: C, CFG: CFG };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.AllFXHeroes.jeanne;
})(typeof window !== 'undefined' ? window : globalThis);

 }finally{api.register=reg}
})(window);