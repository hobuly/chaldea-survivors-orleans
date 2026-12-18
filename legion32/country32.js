// Orléans countryside. Everything is specified in the same world units as the old town.
// The map has a separate seed stream. No scenery generation uses combat IDs or RNG.
(function(g){
'use strict';
const {abs,min,max,sin,cos,sqrt,hypot,floor,ceil,round}=Math;
const S=800, bounds={x:-6400,y:-1600,w:12000,h:8000};
const inside=(i,j)=>i>=-8&&i<7&&j>=-2&&j<8;
const town=(i,j)=>i>=0&&i<3&&j>=0&&j<2;
const clamp=(a,l,h)=>a<l?l:a>h?h:a;
const points=[
 ['camp','旧井营地',1200,860],['grain','北境麦田',1020,-810],
 ['fort','奥尔良西堡',-3700,2280],['lake','镜湖石桥',-1360,1180],
 ['market','拉沙里泰',-1030,3430],['village','蒂耶尔',-2650,5320],
 ['wood','汝拉密林',2080,3580],['pond','林间湖',2280,4310],
 ['mill','风车农庄',3260,-390],['gate','里昂废街',1820,1180]
].map(([id,name,x,y])=>({id,name,x,y}));
// Each row of a lake is a pair of actual banks. Both drawing and the shallow-water
// test sample the same pairs. At the narrow neck a dry stone bridge spans the water.
const lakes=[
 {id:'mirror',x:-1360,y:1180,span:344,top:72,bottom:2570,
  banks:[[72,-1610,0],[150,-1580,260],[315,-1490,428],[475,-1320,610],
   [679,-1290,640],[814,-1374,476],[948,-1280,356],[1064,-1340,229],
   [1130,-1360,124],[1180,-1360,121],[1230,-1360,130],[1315,-1335,228],
   [1470,-1390,425],[1640,-1510,577],[1890,-1570,639],[2050,-1500,574],
   [2240,-1380,580],[2400,-1244,425],[2500,-1250,245],[2570,-1280,0]]},
 {id:'wood',x:3100,y:4060,top:3520,bottom:4610,
  banks:[[3520,3350,0],[3630,3270,256],[3780,3180,423],[3900,3100,497],
   [4020,3060,502],[4170,2940,420],[4300,3000,529],[4430,2890,388],
   [4540,2850,283],[4610,2820,0]]}
];
function shore(l,y){
 const a=l.banks;let i=1;while(i<a.length-1&&a[i][0]<y)i++;
 const p=a[i-1],q=a[i],f=(y-p[0])/(q[0]-p[0]);
 const w=p[2]+(q[2]-p[2])*f,m=p[1]+(q[1]-p[1])*f;
 const k=min(1,w/180,l.span?max(0,(abs(y-l.y)-48)/110):1);
 const warp=n=>k*(22*sin(n*.023)+11*sin(n*.047)+5*cos(n*.095)+2.5*sin(n*.41));
 return [round((m-w+warp(y))/2)*2,round((m+w+warp(y+321))/2)*2]
}
for(const l of lakes){
 l.rows=[];l.left=Infinity;l.right=-Infinity;
 for(let y=l.top;y<=l.bottom;y+=2){
  const a=shore(l,y);l.left=min(a[0],l.left);l.right=max(a[1],l.right);l.rows.push(a)
 }
}
function lakeRow(l,y){return l.rows[floor((y-l.top)/2)]}
function wet(x,y){
 for(const l of lakes){
  if(x<l.left||x>=l.right||y<l.top||y>=l.bottom||l.span&&y>=l.y-66&&y<l.y+66)continue;
  const q=lakeRow(l,y);if(x>=q[0]&&x<q[1])return true
 }
 return false
}
function bankClear(x,y,r){
 for(const l of lakes){
  if(x<l.left-r||x>l.right+r||y<l.top-r||y>l.bottom+r)continue;
  for(let k=-r;k<=r;k+=max(2,r/3)){
   const a=lakeRow(l,y+k);if(a&&x>=a[0]-r&&x<=a[1]+r)return false
  }
 }
 return true
}
// A chain of unequal, slightly curved strips follows each slope. The different
// harvests share the same furrow convention but use different stubble heights.
const farms=[];
function parcel(cx,cy,rx,ry,a,phase,crop=1){
 rx*=1.35;ry*=1.35;
 const co=cos(a),si=sin(a),w=abs(co)*rx+abs(si)*ry+40,h=abs(co)*ry+abs(si)*rx+40;
 farms.push({cx,cy,rx,ry,co,si,w,h,phase,crop})
}
for(const a of [
 [-3630,-1050,521,305,-.44,8,2],[-3190,-580,538,207,-.43,5],[-2510,-1210,460,330,.18,3],
 [-2220,-567,376,265,.24,6,3],[-1630,-1316,360,202,-.28,5,2],[-1240,-904,562,293,-.26,6],
 [-1160,-375,500,164,-.24,1],[-421,-1180,278,303,-.24,5,3],[-272,-540,336,327,-.3,2],
 [251,-1170,361,293,-.27,4],[358,-514,427,251,-.16,3,2],[956,-1240,245,240,.13,7,2],
 [1030,-605,312,368,.08,5],[1665,-1131,370,319,.32,9],[1719,-426,375,226,.31,2,3],
 [2380,-1235,268,295,-.17,2,3],[2480,-493,342,342,-.26,1],[3180,-1070,335,406,.26,8,2],
 [3514,-348,422,234,.08,4],[4054,-1031,415,382,-.35,2],[4483,-440,481,190,-.38,1,2],
 [3970,252,473,259,-.075,7,3],[3100,296,379,258,.25,4],
 [-1910,3624,318,370,.4,2,3],[-1850,4310,382,221,.34,9],[-1566,4930,365,269,.4,1,2],
 [-3820,5350,470,343,.32,1],[-3340,5952,479,239,.28,6,3],[-2290,5990,323,212,-.16,9],
 [152,3904,410,260,-.34,4,3],[-5220,3120,388,320,.23,3,2],[-5430,3700,542,186,.19,8]
])parcel(...a);
function cropAt(x,y,list=farms){
 for(let i=0;i<list.length;i++){
  const p=list[i],dx=x-p.cx,dy=y-p.cy;
  if(abs(dx)>p.w||abs(dy)>p.h)continue;
  const v=dy*p.co-dx*p.si,b=v/p.ry;
  if(abs(b)>1.07)continue;
  const u=dx*p.co+dy*p.si+16*sin(v*.009+p.phase)+v*.056,a=u/p.rx;
  const a2=a*a,b2=b*b;
  if(a2*a2*a2+b2*b2>.978+.045*sin(v*.032+p.phase)+.064*cos(.016*u+p.phase))continue;
  const strip=(u+2048+v*.07+6*sin(v*.014+p.phase))%86;
  if(strip<6)return 0;
  return (p.crop-1)*3+(strip<14?1:strip<62?2:3)
 }
 return 0
}
// C1 smooth tracks with exactly shared junctions and endpoints. The small road
// heads along the old map match its eight existing pathfinding entrances.
const paths=[];
function path(width,pts){
 const a=[];
 for(let i=1;i<pts.length;i++){
  const u=pts[i-2]||pts[0],p=pts[i-1],q=pts[i],v=pts[i+1]||q;
  const steps=ceil(hypot(q[0]-p[0],q[1]-p[1])/64);
  for(let k=0;k<steps;k++){
   const f=k/steps;
   a.push([0,1].map(d=>p[d]+.5*f*(q[d]-u[d]+f*(2*u[d]-5*p[d]+4*q[d]-v[d]+f*(3*(p[d]-q[d])+v[d]-u[d])))))
  }
 }
 a.push(pts.at(-1));paths.push({width,pts:a})
}
const N=[1020,-810],T=[-1030,3430],V=[-2650,5320],F=[-3700,1780],P=[2080,3580],
 B=[-1360,1180],E=[-520,1180],D=[-2460,1180],J=[-3570,310],H=[-1300,2830],
 G=[-2250,-185],A=[-3310,3270],Q=[-2590,4630],R=[2070,5260],M=[3260,-390];
function roads(){
 const lane=g.Wild30.lane;
 const west=j=>[-6400,800*j+lane(-6400,7+j)],east=j=>[5600,800*j+lane(5600,7+j)];
 const north=i=>[800*i+lane(-1600,2+i),-1600],south=i=>[800*i+lane(6400,2+i),6400];
 const top=i=>[800*i+lane(0,2+i),0],bottom=i=>[800*i+lane(1600,2+i),1600];
 const left=j=>[0,800*j+lane(0,7+j)],right=[2400,lane(2400,7)];
 path(57,[west(0),[-5820,330],[-5090,92],[-4520,204],J,[-3100,330],[-2670,780],D,[-2010,1160],[-1610,1180],B,[-1100,1180],[-825,1170],E,left(1)]);
 path(46,[left(0),[-285,425],[-416,703],E,[-538,1590],[-714,2160],[-618,2530],[-972,2874],T]);
 path(40,[E,[-235,1500],[-63,1770],[400,1867],bottom(0)]);
 path(55,[F,[-3270,1780],[-2890,1721],[-2640,1470],D,[-2416,631],G,[-1335,-156],[-650,-129],[-120,-159],[285,-206],top(0)]);
 path(46,[F,[-3700,1350],[-3695,932],J,[-3650,-324],[-3800,-931],north(-5)]);
 path(54,[F,[-3700,2190],[-3590,2700],A,[-2840,3722],[-2780,4160],Q,V,[-2460,5870],south(-3)]);
 path(43,[west(2),[-5620,1930],[-4950,1660],[-4230,1780],F]);
 path(50,[G,[-1955,-720],[-1220,-737],[-800,-1030],[-155,-958],[435,-875],N,[1580,-853],[2090,-765],[2760,-814],M,[3970,-343],[4800,-255],east(-1)]);
 path(48,[north(1),[1214,-1290],N,[1138,-460],top(1)]);
 path(39,[[435,-875],[337,-454],[285,-206]]);
 path(44,[top(2),[2048,-340],[2090,-765],[2190,-1320],north(2)]);
 path(45,[right,[2777,305],[3130,205],M,[2990,-918],north(3)]);
 path(41,[M,[3620,-4],[3720,763],[3990,1580],[4560,2250],[5230,2040],east(2)]);
 path(50,[A,[-2650,3070],[-1846,2940],H,[-972,2874],[-535,3080],[-230,3280],T]);
 path(39,[D,[-2480,1840],[-2200,2380],[-1846,2940]]);
 path(52,[bottom(1),[1068,1955],[582,2240],[32,2670],[-535,3080]]);
 path(44,[[400,1867],[360,2080],[582,2240],[1309,2310],[1720,2580],[1970,3100],P]);
 path(51,[T,[-663,3490],[45,3311],[541,3370],[1340,3650],P,[2620,3400],[3350,3170],[4050,3310],[4690,2930],east(3)]);
 path(39,[[2777,305],[3200,735],[3280,1400],[2920,1770],[2370,2260],[1720,2580]]);
 path(36,[[3990,1580],[3830,2160],[3350,3170]]);
 path(37,[[2920,1770],[3760,1660],[3990,1580]]);
 path(52,[T,[-1080,3820],[-1470,4240],[-2095,4564],Q]);
 path(45,[V,[-2210,5345],[-1510,5480],[-990,5300],[-125,5190],[659,5420],[1490,5474],R,[2980,4890],[3610,4750],[4810,5120],east(6)]);
 path(42,[P,[2275,4020],[2080,4480],R,[1960,5730],south(2)]);
 path(42,[[4050,3310],[3910,3900],[4100,4490],[3610,4750],[3570,5540],south(4)]);
 path(40,[west(6),[-5550,5140],[-4720,4880],[-4040,4990],[-3270,5260],V]);
 path(37,[west(4),[-5490,3493],[-4685,3570],[-4100,3160],A]);
 path(36,[[-5090,92],[-5230,798],[-4950,1660],[-4790,2640],[-4685,3570],[-4720,4880],[-4560,5590],south(-6)]);
 path(34,[[-663,3490],[-573,4220],[-957,4720],[-990,5300],[-677,5790],south(-1)]);
 path(34,[[541,3370],[850,4250],[598,4800],[659,5420]]);
 // Narrow farm accesses; follow the side of a plot before reaching the road.
 path(27,[north(-3),[-1880,-1160],[-1955,-720]]);
 path(27,[[4800,-255],[4644,-1000],north(5)]);
 path(27,[[-155,-958],[-286,-591],[-120,-159]]);
 path(29,[[-3800,-931],[-3190,-986],[-2570,-940],[-1955,-720]]);
 path(32,[[-3570,310],[-2710,32],G]);
 path(31,[[-2650,3070],[-2180,3280],[-2095,4564]]);
 path(29,[[2370,2260],[2800,2680],[2620,3400]]);
 // Anchor the remaining edge trails to the next section of open countryside.
 for(const [fn,lo,hi] of [[west,-2,8],[east,-2,8],[north,-8,7],[south,-8,7]]){
  const major=paths.filter(p=>p.width>=34);
  for(let i=lo;i<hi;i++){
   const p=fn(i);let best=Infinity,q;
   for(const line of major)for(const a of line.pts){
    const d=(p[0]-a[0])**2+(p[1]-a[1])**2;if(d<best){q=a;best=d}
   }
   if(best<120**2)continue;
   const f=.16*sin(i*19+q[0]);
   path(30,[p,[(p[0]+q[0])*.5+(p[1]-q[1])*f,(p[1]+q[1])*.5-(p[0]-q[0])*f],q])
  }
 }
}
const fixed=[],homes=[],props=[],lamps=[],mills=[],segments=[],plans=new Map();
const forest=[
 [2580,3250,1840,1280,1.03],[3720,4270,1500,1140,1.15],[1770,4550,1220,775,1],
 [4690,2410,950,1060,.82],[1600,2640,1040,730,.74],[4540,5500,970,650,.63],
 [410,5782,1230,490,.43],[-5030,-554,1020,815,.95],[-3950,-540,780,486,.57],
 [-5360,1302,770,355,.32],[-4940,2310,640,620,.6],[-5620,5730,730,650,.91],
 [-3050,3710,590,640,.5],[-180,4665,503,401,.45],[670,2810,431,447,.56],
 [-380,500,259,375,.74],[-1730,2140,460,700,.27],[-2780,44,518,481,.5],
 [-1980,705,436,533,.47],[-951,2070,635,608,.48],[4700,478,681,731,.5]
];
function canopy(x,y){
 let k=0;
 for(const a of forest){
  if(abs(x-a[0])>a[2]*1.15||abs(y-a[1])>a[3]*1.15)continue;
  const r=((x-a[0])/a[2])**2+((y-a[1])/a[3])**2;
  if(r<1.2)k=max(k,a[4]*min(1,1.22-r))
 }
 return k
}
function fixture(type,x,y,r,opts){
 fixed.push({x,y,r,type,uid:-72000000-fixed.length,out:true,broken:false,...opts})
}
function house(x,y,style=0){
 homes.push({x,y,style});
 for(const dx of [-76,0,76])fixture('house',x+dx,y-25,43,{fixture:true})
}
function mill(x,y,k=1){
 mills.push({kind:'mill',x,y,k});fixture('house',x,y-24,40,{fixture:true})
}
function keep(){
 // Closed masonry courses and four open portals. Only ordinary tower/wall
 // pieces from the old gate are used. This landmark has no boss trigger.
 const x=F[0],y=F[1];
 for(const sign of [-1,1]){
  for(let i=-10;i<=10;i++)if(abs(i)>=3)fixture('wall',x+58*i,y+sign*440,29,{axis:'h'});
  for(let i=-7;i<=7;i++)if(abs(i)>=3)fixture('wall',x+sign*580,y+55*i,29,{axis:'v'});
  for(const d of [-1,1]){
   fixture('tower',x+sign*580,y+d*440,56);
   fixture('tower',x+sign*153,y+d*440,52)
  }
 }
 for(const sign of [-1,1]){
  house(x+sign*325,y-194,0);
  house(x+sign*331,y+260,1);
  for(const h of [-115,112])lamps.push({x:x+sign*162,y:y+h-90});
  props.push({x:x+sign*476,y:y+85,i:14})
 }
}
function settlements(){
 keep();
 // The market square has long ranks of gables. The southern village is
 // more scattered, with a mill, hay ricks and a little yard behind the houses.
 for(const [x,y,k] of [
  [-1532,3200,1],[-1217,3213,0],[-820,3170,1],[-193,3096,0],
  [-796,3760,0],[-1338,3734,1],[-1652,3696,0],[-345,3810,1],
  [-3220,5020,0],[-2910,5064,1],[-2380,5100,1],[-2052,5126,0],
  [-3090,5672,1],[-2755,5740,0],[-1960,5698,1],
  [3528,-607,0],[3046,-81,1],[-929,-432,0],[-3160,-346,1],
  [-4658,2060,0],[-4330,2150,1],[-5310,4760,0],[4620,1153,1],[865,5160,0]
 ])house(x,y,k);
 mill(694,-1020,1.17);mill(3665,-164,1.08);mill(-1567,5326,1.13);mill(-5124,3333);
 for(const [x,y,i] of [
  [-1485,3374,7],[-1405,3770,14],[-580,3258,12],[-440,3265,14],[-1710,3400,14],
  [-3214,5110,12],[-2180,5125,14],[-2870,5490,7],[-1865,5525,12],
  [826,-1008,12],[560,-1040,7],[1463,-600,12],[2690,-695,12],[3422,22,12],
  [-352,-430,7],[-1020,-380,12],[-5328,3257,12],[-4620,2075,14],
  [-3904,2542,13],[-2725,2450,14],[2170,3790,14],[2510,3710,14],
  [3836,3266,14],[531,2470,14],[1303,2770,14],[-1952,385,14],[-715,2024,14]
 ]){
  props.push({x,y,i});
  if(i===12)fixture('hay',x,y-6,29,{fixture:true});
  if(i===7){props.pop();fixture('cart',x,y,33,{fallAt:0,fallUntil:0})}
  if(i===13)for(const dx of [-56,56])fixture('arch',x+dx,y-5,23,{fixture:true})
 }
 for(const [x,y] of [
  [-1270,3335],[-808,3355],[-1229,3598],[-860,3605],[-3070,5175],[-2450,5195],[-2350,5470],
  [930,-905],[3230,-503],[-2414,1284],[-566,1009],[2100,3460],[2040,5210],
  [3720,4640],[-3024,380],[-3100,3454],[-4977,1591],[-3745,2600],[708,2345]
 ])lamps.push({x,y:y-90});
 for(const x of [-1504,-1216])for(const y of [1115,1245])lamps.push({x,y:y-70,bridge:true})
}
function squareDist(x,y,e){
 const u=x-e.x,v=y-e.y,f=clamp((u*e.dx+v*e.dy)*e.inv,0,1);
 return (u-f*e.dx)**2+(v-f*e.dy)**2
}
function roadGap(x,y,list,cap=300){
 let d=cap;
 for(let k=0;k<list.length;k++){
  const e=list[k],r=d+e.width;
  if(x<e.x0-r||x>e.x1+r||y<e.y0-r||y>e.y1+r)continue;
  const sq=squareDist(x,y,e);if(sq<r*r)d=sqrt(sq)-e.width
 }
 return d
}
function linkDoors(){
 const trunk=paths.slice();
 for(const h of [...homes,...mills]){
  let best=Infinity,b;
  for(const line of trunk)for(const a of line.pts){
   const d=(h.x-a[0])**2+(h.y+52-a[1])**2;
   if(d>=best||a[1]<h.y-18&&abs(a[0]-h.x)<165)continue;
   let clear=true;
   for(let j=0;j<=10;j++){
    const x=h.x+(a[0]-h.x)*j/10,y=h.y+48+(a[1]-h.y-48)*j/10;
    if(wet(x,y)||fixed.some(o=>(o.x-x)**2+(o.y-y)**2<(o.r+20)**2)){clear=false;break}
   }
   if(clear){best=d;b=a}
  }
  if(b&&best<550**2)path(23,[[h.x,h.y+3],[h.x,h.y+48],b])
 }
}
function feature(x,y){
 if(x>=0&&x<2400&&y>=0&&y<1600)return '奥尔良';
 if(y<-110&&x>-3980&&x<4730)return x>2860&&y>-790?'风车农庄':'北境麦田';
 if(x<-2920&&x>-4510&&y>1070&&y<2530)return '奥尔良西堡';
 if(x<-300&&x>-2490&&y>0&&y<2740)return '镜湖';
 if(x>-1910&&x<-185&&y>2840&&y<4140)return '拉沙里泰';
 if(x>-3520&&x<-1390&&y>4640&&y<5940)return '蒂耶尔';
 if(x>2340&&x<3830&&y>3410&&y<4740)return '林间湖';
 if(x>1060&&y>2140&&x<5300&&y<5620)return '汝拉密林';
 if(canopy(x,y)>.18)return '橡树林';
 if(cropAt(x,y))return '长麦垄';
 if(x<-4500)return '西境草野';
 if(y>4200)return '南方驿道';
 if(x>2400)return '东郊';
 return '行军草甸'
}
function build(){
 roads();settlements();linkDoors();
 for(const r of paths)for(let k=1;k<r.pts.length;k++){
  const [x,y]=r.pts[k-1],[u,v]=r.pts[k],dx=u-x,dy=v-y;
  if(!dx&&!dy)continue;
  segments.push({x,y,dx,dy,inv:1/(dx*dx+dy*dy),x0:min(x,u),x1:max(x,u),y0:min(y,v),y1:max(y,v),width:r.width})
 }
 for(let j=-2;j<8;j++)for(let i=-8;i<7;i++){
  if(town(i,j))continue;
  const x=i*S,y=j*S,key=i+','+j,here=o=>o.x>=x&&o.x<x+S&&o.y>=y&&o.y<y+S;
  const cuts=(a,b,c,d,k)=>a<x+S+k&&b>x-k&&c<y+S+k&&d>y-k;
  const plan={i,j,x,y,key,objects:fixed.filter(here),homes:homes.filter(here),props:props.filter(here),
   lamps:lamps.filter(here),mills:mills.filter(here),
   roads:segments.filter(q=>cuts(q.x0,q.x1,q.y0,q.y1,212)),
   farms:farms.filter(p=>cuts(p.cx-p.w,p.cx+p.w,p.cy-p.h,p.cy+p.h,12)),
   lakes:lakes.filter(l=>cuts(l.left,l.right,l.top,l.bottom,64)),
   forest:forest.filter(f=>cuts(f[0]-f[2]*1.16,f[0]+f[2]*1.16,f[1]-f[3]*1.16,f[1]+f[3]*1.16,0))};
  plans.set(key,plan)
 }
}
const cache=new WeakMap();
function place(w,p){
 let tiles=cache.get(w);if(!tiles){tiles=new Map();cache.set(w,tiles)}
 if(tiles.has(p.key))return tiles.get(p.key);
 const h=g.Wild30.hash,{i,j,x:X,y:Y}=p,seed=w.seed;
 const objects=p.objects.slice(),deco=p.props.slice();
 const avoid=fixed.filter(o=>abs(o.x-X-400)<622&&abs(o.y-Y-400)<692);
 const blocked=(x,y,k)=>avoid.some(o=>(x-o.x)**2+(y-o.y)**2<(o.r+k)**2);
 const fid=-81000000-((i+8)*10+j+2)*1000;
 // Families of trees. Overlapping crowns leave broad lanes between groups.
 // Position within a global jittered lattice, so loading order never changes it.
 for(let gy=0;gy<8;gy++)for(let gx=0;gx<8;gx++){
  const a=i*8+gx,b=j*8+gy;
  const x=X+gx*100+19+floor(h(a,b,seed+3)*63),y=Y+gy*100+23+floor(h(b,a,seed+5)*55);
  const u=canopy(x,y),patch=.5+.21*sin(x*.011+y*.003)+.21*cos(y*.013-x*.004)+.13*sin(x*.023+y*.014);
  const chance=.013+.18*max(0,patch-.57)+u*(.33+.57*patch);
  if(h(a,b,seed+601)>chance||!bankClear(x,y,48)||blocked(x,y,130))continue;
  if((x>-134&&x<2534&&y>-120&&y<1720)||abs(x-2800)<390&&y>936&&y<1240)continue;
  if(p.farms.length&&cropAt(x,y,p.farms)||roadGap(x,y,p.roads,105)<(u>.5?70:88))continue;
  if(points.some(o=>(x-o.x)**2+(y-o.y)**2<125**2))continue;
  if(abs(x+3700)<714&&abs(y-1780)<564||abs(x+1030)<765&&abs(y-3430)<405||abs(x+2600)<665&&abs(y-5310)<380)continue;
  if(objects.some(o=>(x-o.x)**2+(y-o.y)**2<96**2))continue;
  const uid=fid-gy*8-gx;
  objects.push({x,y,uid,type:'tree',r:27,variant:h(a,b,seed+319)<(.09+.17*patch)?4:3,out:true,fallAt:0,fallUntil:0,broken:false})
 }
 for(let n=0;n<5;n++){
  const x=X+round(58+h(n+55,i*77+j,seed+17)*684),y=Y+round(60+h(j*911+i,n,seed+51)*680);
  if(roadGap(x,y,p.roads,65)<46||!bankClear(x,y,29)||blocked(x,y,90)||cropAt(x,y,p.farms))continue;
  if(objects.some(o=>(x-o.x)**2+(y-o.y)**2<83**2))continue;
  deco.push({i:14,x,y})
 }
 const tile={...p,objects,props:deco};tiles.set(p.key,tile);return tile
}
function tile(w,i,j){
 const p=plans.get(i+','+j);return p&&place(w,p)
}
function planAt(x,y){return plans.get(floor(x/S)+','+floor(y/S))}
function field(x,y){
 const p=planAt(x,y);if(!p||!p.farms.length)return 0;
 const k=cropAt(x,y,p.farms);
 return k&&k<=6&&roadGap(x,y,p.roads,27)>14?k:0
}
function scenery(w,i,j){
 return tile(w,i,j).objects.map(o=>({...o,broken:!!w.felled?.[o.uid]}))
}
// Grass/lawn is burnable too: keep tracks, buildings and water out, leave every other open countryside cell to the fire.
function burnable(x,y){
 if(wet(x,y))return false;
 const p=planAt(x,y);if(!p)return false;
 if(p.roads?.length&&roadGap(x,y,p.roads,24)<=10)return false;
 if(p.objects?.some(o=>o.type!=='tree'&&(o.x-x)**2+(o.y-y)**2<(o.r+8)**2))return false;
 if(p.homes?.some(h=>Math.abs(h.x-x)<46&&Math.abs(h.y-y)<38))return false;
 return true;
}
build();
g.Country32={bounds,points,inside,town,lakes,lakeRow,wet,bankClear,farms,paths,plans,canopy,roadGap,feature,tile,planAt,field,cropAt,scenery,burnable};
})(window);
