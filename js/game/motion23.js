(function(CS){
'use strict';
const db=CS.frames23,ids=Object.keys(db),imgs={},height=[102,102,104,106,106,105,106,133,106],bar=[115,116,128,131,148,114,124,135,155];
const corrected=CS.frames26;
const ready=Promise.all(ids.concat(Object.keys(corrected).map(id=>id+'26')).map(id=>{const img=imgs[id]=new Image;img.src=window.asset27?asset27('assets/motion23/'+id+'.png'):'assets/motion23/'+id+'.png';return img.decode()}));
const round=Math.round;
const effects=[['#58c6ff','#fff4b4'],['#ed265e','#e58bff'],['#3ee1d4','#fff5ab'],['#ff59a4','#f8b5ff'],['#ffce65','#fff8df'],['#ff7627','#fff986'],['#7ee0ff','#ffafcd'],['#c991ff','#e8faff'],['#a92455','#ffd295']];
let fx=true;
function gleam(c,i,f,x,y,z){
 if(!fx||f===0)return;
 const [a,b]=effects[i],power=[0,.5,1,.22][f];
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(z,z);
 const dot=(x,y,w,h,color,alpha=1)=>{c.globalAlpha=alpha;c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
 const sparkle=(xx,yy,u=1)=>{dot(xx-2,yy-2,5,5,a,.28*u);dot(xx-2,yy,5,1,b,.92*u);dot(xx,yy-3,1,7,b,.92*u);dot(xx,yy,1,1,'white',u)};
 function arc(cx,cy,rx,ry,start,end,weight,col,opacity){
  for(let r=start;r<end;r+=.7/rx)dot(cx+rx*Math.cos(r),cy+ry*Math.sin(r),weight,weight,col,opacity)
 }
 const speed=[0,1.7,2.8,4][f];
 if(i===0||i===1){
  arc(0,-49,34,46,.3+speed,3.5+speed,2,a,.65*power);
  sparkle(29*Math.cos(speed),-47+40*Math.sin(speed),power);
 }else if(i===2||i===4){
  arc(0,-2,56,8,0,Math.PI*2,1,a,.7*power);arc(0,-2,49,6,.7,3.5,1,b,.8*power);
  arc(0,-59,52,56,3.25+speed,6.85+speed,1,a,power*.66);
  for(let n=0;n<6;n++){let r=n*Math.PI/3+speed;sparkle(51*Math.cos(r),-59+55*Math.sin(r),power)}
 }else if(i===3){
  for(let n=0;n<3;n++)arc(35,-63,18+12*n,20+9*n,-.8,.8,2,n===1?b:a,power*.82)
 }else if(i===5){
  for(let j=0;j<17;j++){let yy=-78-j*1.85;dot(30+Math.sin(j*.4)*5,yy,Math.ceil(10-j*.5),3,a,.48*power);dot(32+Math.sin(j*.4)*4,yy,3,2,b,.86*power)}
 }else if(i===6){arc(0,-52,51,42,-.8+speed,2.9+speed,1,a,.8*power)}
 else if(i===7){for(let m=0;m<5;m++)dot(-71+m%3*6,-30-m*14,14+m*3,1,m%2?a:b,power*.75)}
 for(let n=0;n<16;n++){let p=n*2.4+.21*speed,xx=Math.sin(p)*(29+n*1.46),yy=-9-(n*17+f*9)%101;
 if(n%5===1)sparkle(xx,yy,power*.85);else dot(xx,yy,2,n%2?2:3,n%3?a:b,power*.9)}
 c.restore()
}
const worldScale=.76;
const strideFor=id=>worldScale*[180,176,168,176,178,165,180,204,180][ids.indexOf(id)];
function advance(m,x,y){
 const dx=m.x-x,dy=m.y-y,d=Math.hypot(dx,dy);
 m.moving=d>.0001;
 if(!m.moving)return;
 let dir=(8+round(Math.atan2(dy,dx)*4/Math.PI))%8;
 if(m.dir23!=null&&Math.cos(Math.atan2(dy,dx)-m.dir23*Math.PI/4)>.9)dir=m.dir23;
 m.dir23=dir;if(dir!==2&&dir!==6)m.flip23=dir>=3&&dir<=5;
 const stride=strideFor(m.defId);
 m.phase23=((m.phase23||0)+d/stride)%1;
}
function run(id,dir,f){
 const vertical=dir===2||dir===6,back=dir>=5;
 let tag=vertical?'vertical':dir%2?'diag':'side',n=f+(back&&dir!==0?8:0);
 if(tag==='diag'&&id==='medusa')n=(back?8:0)+((f+1)%8);
 if(vertical&&id==='medusa'){tag=back?'back':'front';n=f}
 return {tag,n,flip:dir>=3&&dir<=5}
}
const HURT=.235,DOWN=.56;
function signal(b,m,kind){
 if(kind===2){
  m.npFx25={at:b.time,flip:Math.cos(m.aimAngle||0)<0};
  return;
 }
 if(kind===3){
  m.npFx25=null;
  m.action23={kind,at:b.time,end:b.time+DOWN,flip:!!m.flip23};
  return;
 }
 if(kind!==1||m.state==='down')return;
 // Leave both pulses visible, even if several enemies hit during the same step.
 if(m.action23?.kind===1&&b.time-m.action23.at<.34)return;
 m.action23={kind,at:b.time,end:b.time+HURT,flip:!!m.flip23};
}
function pose(b,m){
 const id=m.defId,a=m.action23,now=Math.max(0,b.time+(b.downElapsed23||0));
 if(a&&now<a.end){
  const age=now-a.at;
  if(a.kind===3)return {tag:'combat',n:age<.07?12:age<.17?13:age<.29?14:15,flip:a.flip};
  if(a.kind===1)return {tag:'combat',n:5,flip:a.flip,pulse:age<.060?1:age>=.117&&age<.182?2:0};
 }
 if(m.moving)return run(id,m.dir23||0,Math.floor((m.phase23||0)*8));
 const idle=db[id].idle;
 return {tag:idle?'idle':'combat',n:idle?Math.floor(now*7)%idle.length:7,flip:!!m.flip23};
}
// V26. Values are distances above each atlas ground pivot, in battle pixels.
// Each pair gives a source and destination height. The first ten pixels
// stay 1:1 where possible. Straight segments above the last key translate.
// Never normalize by opaque bounds: cloth, lifted boots and flags move.
function fit26(id,tag,n){
 const rear=n>=8;
 if(id==='jeanne'){
  // Make room below the belt. Keep the face intact and shorten only the
  // empty shaft and the banner above the hair in the diagonal views.
  if(tag==='diag')return rear?[.97,8,8,54,n===15?60:58,101,n===15?107:105,139,134]:
    [.93,8,8,54,59,78,83,101,105,141,135];
  if(tag==='vertical')return rear?[1,106,106,125,130]:[1,108,108,128,132];
 }
 if(id==='castoria'){
  if(tag==='vertical'&&rear){
   // The two compressed landings and the following lift need a little
   // extra space below the hem. Keep hat, head and torso scale constant.
   const rise=[8,5,4,4,9,6,4,4][n-8];
   return [1.07,5,5,37,37+rise-2,61,61+rise];
  }
  if(tag==='vertical')return [1.035,7,7,46,49];
  if(tag==='diag')return rear?[.98,6,6,50,51]:[.97,56,56,99,98];
 }
 if(id==='artoria'){
  if(tag==='side'){
   const lift=n===3?3:n===7?2:0;
   return [1.025,6,6,45,48+lift,72,76+lift];
  }
  if(tag==='diag')return rear?[.985,6,6,56,54]:[.98,6,6,56,55];
  if(tag==='vertical')return [1,6,6,52,53];
 }
 if(id==='medusa'){
  if(tag==='diag')return rear?[.965,7,7,66,68]:[.935,7,7,66,69,105,107,129,130];
  if(tag==='front'&&(n===2||n===6))return [1,8,8,66,69];
  if(tag==='side')return [1,7,7,66,68];
  if(tag==='back')return [.985,7,7,66,64];
 }
 if(id==='kiyohime'){
  if(tag==='vertical'&&rear)return [.97,6,6,55,53,100,97];
  if(tag==='diag'&&rear)return [1,6,6,49,51];
  if(tag==='side')return [1,6,6,49,50];
 }
 if(id==='alter'){
  if(tag==='side'&&n===7)return [1,6,6,52,55];
  if(tag==='diag')return rear?[.98,7,7,49,51]:[.945,7,7,50,53,74,77,95,96];
  if(tag==='vertical'&&rear)return [1,6,6,52,51];
 }
 return null;
}
// Map effect origins with the same pivot and vertical keys as the running art.
function grip26(id,p,point){
 const fit=fit26(id,p.tag,p.n);if(!fit)return point;
 const y=-point[1],x=round(point[0]*fit[0]);
 let a=0,b=0;
 for(let i=1;i<fit.length;i+=2){
  if(y<=fit[i])return [x,-round(b+(y-a)*(fit[i+1]-b)/(fit[i]-a))];
  a=fit[i];b=fit[i+1]
 }
 return [x,-(y-a+b)]
}


function stamp(c,id,p,x,y,original=false){
 const fixed=!original&&corrected[id]?.[p.tag]?.[p.n];
 const [l,t,w,h,px,py]=fixed||db[id][p.tag][p.n];
 c.save();c.translate(round(x),round(y));if(p.flip)c.scale(-1,1);c.imageSmoothingEnabled=false;
 // Match the cool side-view armor under the field light. Hit flash takes priority.
 if(id==='alter'&&p.tag==='diag'&&c.filter==='none')c.filter='hue-rotate(-8deg) saturate(1.22) brightness(.96)';
 c.drawImage(imgs[fixed?id+"26":id],l,t,w,h,-px,-py,w,h);c.restore()
}
function shadow(c,b,m){
 const lift=m.moving&&!(m.action23?.kind===1&&b.time<m.action23.end)?Math.sin((m.phase23||0)*Math.PI*2)**2:0;
 c.save();c.fillStyle='rgba(8,12,26,'+(.44-lift*.13)+')';c.beginPath();
 c.ellipse(round(m.x),round(m.y)+1,(m.defId==='medusa'?24:21)-4*lift,5-lift,0,0,Math.PI*2);c.fill();c.restore()
}
function draw(c,b,m){
 const id=m.defId,i=ids.indexOf(id),p=pose(b,m);m.pose23=p;
 c.save();
 if(m.state==='down')c.globalAlpha=Math.min(1,Math.max(0,(m.action23.end-b.time-(b.downElapsed23||0))/.18));
 if(p.pulse)c.filter=p.pulse===1?'brightness(2.15) saturate(.56)':'brightness(1.88) saturate(.65)';
 stamp(c,id,p,m.x,m.y);c.restore();
 const a=m.npFx25;
 if(a&&b.time-a.at<.52&&m.state!=='down'){
  const u=b.time-a.at;
  c.save();c.translate(round(m.x),round(m.y));if(a.flip)c.scale(-1,1);
  gleam(c,i,u<.09?1:u<.31?2:3,0,0,height[i]/105);c.restore()
 }
 return height[i];
}
function overlay(c,b,m){
 const a=m.duoAct,p=m.pose23;if(!a||!p||b.time-a.start>.9)return;
 const post=a.at==null?-1:b.time-a.at;if(post>.26)return;
 const rider=m.defId==='medusa';
 if(rider&&!a.melee){
  const k=post<0?Math.min(1,(b.time-a.start)/a.delay):Math.max(0,1-Math.max(0,post-.095)/.165);
  const f=p.n%8;
  const d=p.flip?-1:1;
  let hand=[22,-78];
  if(p.tag==='diag')hand=p.n<8?[[27,-82],[24,-84],[26,-89],[28,-90],[26,-83],[24,-84],[26,-88],[28,-88]][f]:[[27,-82],[25,-91],[28,-91],[26,-90],[27,-85],[25,-90],[28,-91],[26,-87]][f];
  if(p.tag==='side')hand=[19,-88];
  if(p.tag==='front'||p.tag==='back')hand=[14*a.dir,-79];
  if(p.tag==='idle')hand=[3,-58];
  if(p.tag==='combat')hand=[6,-70];
  hand=grip26(m.defId,p,hand);
  let origin={x:m.x+hand[0]*d,y:m.y+hand[1]},i=0;
  for(const e of a.hits.length?a.hits:[a.target]){
   const q=CS.Duo.contact(e),t={x:origin.x+(q.x-origin.x)*k,y:origin.y+(q.y-origin.y)*k};
   CS.Duo.links(c,origin,t,(i++?-1:1)*(6+14*(1-k)),b.time-a.start,k,a.dir);origin=t;
  }
 }
 if(post>=0&&post<.114)for(const e of a.hits)CS.Duo.spark(c,CS.Duo.contact(e),post,rider)
}
CS.Motion23={strideFor,worldScale,grip27:grip26,HURT,DOWN,ready,advance,pose,run,draw,overlay,shadow,stamp,signal,ids,bar:m=>bar[ids.indexOf(m.defId)]};
})(window.CS);

