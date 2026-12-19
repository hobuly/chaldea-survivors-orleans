(function(){
'use strict';
const $=id=>document.getElementById(id),canvas=$('field'),sheet=$('sheet'),hud=$('hud'),N=O27Core.names,H=O27Heroes,heroes=['medusa','jeanne','artoria','alter','kiyohime','elizabeth','castoria','marie','jalter'],key='orleans32_trial_',qs=new URLSearchParams(location.search);
const tags={jalter:['AVENGER','旗刺叠加，引爆咒印。'],medusa:['RIDER','拖近敌人，石化飞龙。'],jeanne:['RULER','截住冲锋，推出旗光。'],artoria:['SABER','贯穿敌阵，调整剑势。'],alter:['SABER','留下黑焰，折返引爆。'],kiyohime:['BERSERKER','绕行引火，扫过人群。'],elizabeth:['LANCER','架起舞台，吸引敌人。'],castoria:['CASTER','布下星阵，离场成术。'],marie:['RIDER','弧线疾跑，白马穿行。']};
const read=(a,def=null)=>{try{return JSON.parse(localStorage.getItem(key+a))??def}catch{return def}};
let noSave=false,adaptiveLow=false,slowFrames=0,lastDrawFrame=-1,calmFrames=0,burstUntil=0,drawAt=0;
function store(a,obj){try{if(obj)localStorage.setItem(key+a,JSON.stringify(obj));else localStorage.removeItem(key+a)}catch{noSave=true}}
// Keep visual load shedding separate from the user's saved quality selection.
// Count only up to the threshold; use game time so the hold survives a pause.
function reduced(s){
 if(settings.low)return true;
 let n=0,hot=s.fx.length>70||s.world.fires.length>30;
 if(!hot)for(const e of s.enemies)if(e.stoneUntil>s.time&&++n>12){hot=true;break}
 if(hot)burstUntil=s.time+.68;
 return adaptiveLow||s.time<burstUntil
}
let game,s,mode,hero='medusa',skill='',difficulty='story',settings=read('prefs',{low:matchMedia('(pointer:coarse)').matches,silent:false,right:false,fixed:false}),ac,keys=new Set,stick=null,prev=0,lastSave=-1,lastHud=-1,first=!read('history')?.runs,seen=0,hit=0,history=read('history',{records:[],runs:0,won:0}),inspect=qs.has('debug');
const jalterOpen=()=>history.won>0||history.jalterUnlocked===true;
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const sec=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
const face=id=>'<img class="avatar" src="'+asset27('assets/portraits/'+id+'.png')+'" alt="'+N[id]+'">';
const button=(cmd,txt,cls='',disable=false)=>'<button data-act="'+cmd+'" class="'+cls+'" '+(disable?'disabled':'')+'>'+txt+'</button>';
const bar=(n,cls='')=>'<div class="bar '+cls+'"><i style="width:'+Math.max(0,Math.min(100,n))+'%"></i></div>';
function sound(f=440,d=.08,type='sine',volume=.035,to=0){
 if(!ac||settings.silent||ac.state!=='running')return;let osc=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;
 osc.type=type;osc.frequency.value=f;osc.frequency.exponentialRampToValueAtTime(to||f*.65,t+d);g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);osc.connect(g);g.connect(ac.destination);osc.start(t);osc.stop(t+d)
}
function unlock(){if(settings.silent)return;try{if(!ac)ac=new AudioContext();if(ac.state==='suspended')ac.resume()}catch{}}
function clear(){keys.clear();stick=null;$('joy').style.display='none'}
function show(kind,body,cls=''){
 clear();mode=kind;sheet.hidden=kind==='run';sheet.className=cls;sheet.innerHTML=body;syncScreen();sheet.scrollTop=0;hud.hidden=kind!=='run';if(kind==='run'){lastHud=-1;prev=performance.now();updateHud()}
}
settings.sunlight??=true;
const prefs=()=>'<div class="row compact">'+[['sunlight','云影日照'],['low','精简特效'],['silent','静音'],['right','右手摇杆'],['fixed','固定摇杆']].map(([k,n])=>button('toggle:'+k,(settings[k]?'✓ ':'')+n,settings[k]?'on':'quiet')).join('')+'</div>';
function home(){
 if(mode==='walk'||mode==='route')tour=null;if(mode==='sun'){sunScene=null;frozenAt=null}if(mode==='gallery'){settings.classic=beforeGallery;study=null}let save=read('save');s=null;game=null;show('home','<div class="sheetwide"><header class="row between"><div class="logo">迦勒底幸存者</div><div class="row"><span class="mark">非官方同人　/　军团试炼 · 32</span>'+fullButton()+'</div></header><div class="intro"><div class="label">第一特异点　 ·　 A.D. 1431</div><h1>邪龙百年战争<br><span class="goldtext">奥尔良</span></h1><p>百人军团压境。向左突围，八分钟内击破三位首领。</p><small class="phonehint">左侧突围 · 贴身会掉血</small><div class="row">'+[['story','剧情'],['training','修炼'],['hell','炼狱']].map(([k,v])=>button('difficulty:'+k,v,k===difficulty?'on':'')).join('')+'</div><div class="gap"></div><small>'+({story:'标准 · 完整章节',training:'敌血 +15% · 直伤 +10%',hell:'敌血 +30% · 直伤 +20%'})[difficulty]+'</small><div class="row">'+button('select','选择队长　›','gold big')+button('drills','战斗练习','on')+(save?button('load','继续 '+N[save.party[0].defId]+' · '+sec(save.time),'big'):'')+'</div></div><footer class="row between"><div class="row">'+button('log','记录 '+history.records.length)+button('guide','情报')+button('walk','跑图','on')+button('world','地图','on')+button('sun','云影')+button('gallery','预览')+button('duel','黑贞','on')+'</div>'+prefs()+'</footer></div>','home')
}
const observations={'桥下那声响':'飞龙化石坠入浅水，砸中了另一只敌人。','雾散的时候':'热石在水中裂开，击伤了引燃它的首领。','被借走的路':'狼人沿你打开的缺口追了过来。','少了一边':'魔女再次举旗时，空中少了一只护卫。','井边那盏灯':'离开时空荡荡的井边，现在有人等你。','不必等我':'救下的守军已升任小队长，在终战带队归来。','今天换条路':'你躲开整轮墨点，还把书页引到了吉尔脚下。','独自抵达':'两次拒绝招募，独自击败最后的首领。','她绕了远路':'玛丽的白马一次穿过了至少十个目标。'};
function info(log){
 const content=log?'<p>已出击 '+history.runs+' 局　·　通关 '+history.won+' 局</p><div class="list">'+(history.records.map(x=>'<div><b>'+esc(x)+'</b>　'+esc(observations[x])+'</div>').join('')||'<p class="sub">暂无记录。</p>')+'</div>':'<div class="list"><div><b>操作</b>　WASD/方向键/单指拖动；自动攻击。</div><div><b>军团</b>　先向左突围，留意四周散兵；贴身会掉血。</div><div><b>同伴</b>　30 秒和 130 秒可招同伴，或换强化。</div><div><b>救援</b>　靠近青色标记救人；守军可跟随或回营。</div><div><b>首领</b>　4:00 法夫纳　·　5:10 吉尔　·　6:00 黑贞。</div><div><b>出场者</b>　'+Object.values(Art.enemies).join(' · ')+'</div></div>';
 show('info','<div class="panel"><div class="row between"><h2>'+(log?'观测记录':'章节情报')+'</h2>'+button('home','返回')+'</div><div class="rule"></div>'+content+'</div>')
}
const drills32=[
 ['stone','石像连爆','30 秒','面向人群击碎石像。'],
 ['fafnir','法夫纳','冲撞','引向障碍，红线锁定后横移。'],
 ['gillesCaster','吉尔','墨迹','引他踩墨，见「封」转向。'],
 ['rulerAlter','黑贞','双火环','半血后过两道环缺口，再躲冲锋。']
];
function drills(){
 clear();s=null;game=null;
 const cards=drills32.map(([id,title,tag,hint])=>button('drill:'+id,'<span>'+tag+'</span><strong>'+title+'</strong><small>'+hint+'</small>','drillCard')).join('');
 show('drills','<div class="panel drillPanel"><div class="row between"><h2>战斗练习</h2><div class="row">'+fullButton()+button('home','返回章节')+'</div></div><p>限时两分钟 · 不影响存档</p><div class="drillGrid">'+cards+'</div></div>')
}
function select(reset=false){
 OrleansBoot.warm([hero]);OrleansBoot.prefetch();
 if(reset)skill='';
 const pool=H.pools[hero].filter(o=>!o.need),item=pool.find(k=>k.id===skill)||pool[0];skill=item.id;
 let roster=heroes.map(id=>{const locked=id==='jalter'&&!jalterOpen();return button('hero:'+id,'<img src="'+asset27('assets/portraits/'+id+'.png')+'"><span>'+N[id]+(locked?' · 通关解锁':'')+'</span>','face '+(hero===id?'on':'')+(locked?' locked':''),locked)}).join('');
 let list=pool.map((o,i)=>button('skill:'+i,esc(o.title),skill===o.id?'on':'')).join('');
 show('select','<div class="sheetwide"><div class="row between"><div><div class="label">出击编成</div><h2>选择队长</h2></div><div class="row">'+fullButton()+button('home','返回章节')+'</div></div><div class="columns"><div><div class="roster">'+roster+'</div><div class="row between"><small>'+(jalterOpen()?'九位从者已开放':'通关一次解锁黑贞')+'</small>'+button('random','随机组合','quiet')+'</div></div><div><div class="sample"><canvas id="sample" width="214" height="191" style="background:url('+asset27('assets/portraits/'+hero+'.png')+') center / 96px 96px no-repeat"></canvas><div><span class="label">'+tags[hero][0]+'</span><h2>'+N[hero]+'</h2><p>'+tags[hero][1]+'</p></div></div><b>起始能力</b> <small>任选一项</small><div class="shelf">'+list+'</div><div class="description"><b>'+esc(item.title)+'</b><span>'+esc(item.desc)+'</span></div></div></div><footer class="row between"><small>'+(read('save')?'出击会替换本章的临时存档。':'WASD/拖动移动 · 自动攻击')+'</small>'+button('start','出击　›','gold big')+'</footer></div>','setup')
}
let resizeFrame=0;
function resize(){
 const v=window.visualViewport,fit=v&&Math.abs(v.scale-1)<.01;
 const w=Math.max(1,Math.round(fit?v.width:innerWidth)),h=Math.max(1,Math.round(fit?v.height:innerHeight));
 root.style.setProperty('--viewWidth',w+'px');
 root.style.setProperty('--viewHeight',h+'px');
 const coarse=matchMedia('(pointer:coarse)').matches;
 let k=Math.min(1.5,Math.max(1,1280/w),1920/w,1080/h);
 // Desktop browsers render the same pixel world at a smaller internal canvas. CSS scales it back up, preserving the pixel look.
 if(!coarse){const q=Math.min(1024/w,576/h);if(q<1)k=Math.min(k,q)}
 const width=Math.max(1,Math.round(w*k)),height=Math.max(1,Math.round(h*k));
 if(canvas.width===width&&canvas.height===height)return;
 canvas.width=width;canvas.height=height;
 if(mode==='sun'&&sunScene)paintSun();else if(s&&mode!=='run')Art.render(canvas,s,{...settings,debug:inspect})
}
function queueResize(){
 if(!resizeFrame)resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;resize()})
}
function save(){if(s?.drill)return;if(game&&!['victory','dead','timeout'].includes(s.phase)){store('save',game.save());lastSave=s.time;if(s.records.some(v=>!history.records.includes(v))){history.records=[...new Set([...history.records,...s.records])];store('history',history)}}}
function launch(opt){
 const snap=typeof opt.snapshot==='string'?JSON.parse(opt.snapshot):opt.snapshot;
 let ids;
 if(snap)ids=snap.party.map(m=>m.defId);
 else if(opt.drill)ids=opt.drill==='stone'?['medusa']:['medusa','artoria','jalter'];
 else ids=[{A:'medusa',B:'jeanne',C:'medusa'}[opt.scenario]||(heroes.includes(opt.leader)?opt.leader:'medusa')];
 if(snap?.time>=300||opt.drill&&opt.drill!=='stone')ids.push('alter','jalter');
 return OrleansBoot.gate(ids,()=>enterBattle(opt))
}
function enterBattle(opt){
 adaptiveLow=false;slowFrames=0;lastDrawFrame=-1;calmFrames=0;burstUntil=0;drawAt=0;
 game=O27Core.create({...opt,mobile:matchMedia('(pointer:coarse)').matches});s=game.state;hero=s.party[0].defId;difficulty=s.difficulty;notes={};if(!s.drill)first=false;s.startSkill??=Object.keys(s.party[0].cards)[0];seen=s.seq;hit=-1;lastSave=-1;
 if(!opt.snapshot&&!s.drill){history.runs++;store('history',history);save()}
 Art.render(canvas,s,{...settings,low:reduced(s),debug:inspect});sync()
}
function updateHud(){
 let m=s.party[0],time=Math.ceil((s.drillEnd||480)-s.time),b=s.enemies.find(e=>e.boss&&e.hp>0);
 if(lastHud>=0&&s.time-lastHud<.064)return;lastHud=s.time;
 $('clock').innerHTML='<strong>'+sec(time)+'</strong><small>'+esc(s.waveName)+' · '+Wild30.name(s.world,m)+' · '+s.kills+' 斩'+'</small>';
 $('status').innerHTML=face(m.defId)+'<div style="min-width:92px">'+Math.ceil(m.hp-1e-7)+' / '+Math.round(m.maxHp)+(m.shield>0?' +'+Math.ceil(m.shield):'')+bar(100*m.hp/m.maxHp)+bar(m.np,'np')+'</div>'+s.party.slice(1).map(a=>'<span class="badge" style="background:conic-gradient(#6fe3fc '+a.np+'%,#25334b 0)">'+face(a.defId)+'</span>').join('');
 if(!$('pause').dataset.ready||$('pause').dataset.ready!==String(s.seals)){$('pause').dataset.ready=String(s.seals);$('pause').innerHTML='<span class="seal">'+'◆'.repeat(s.seals)+'</span>　Ⅱ 暂停'}
 let pending=s.fx.find(o=>o.boss&&o.danger&&o.start<=s.time&&o.hit>s.time);
 const skillName=b?.vulnerableUntil>s.time?'破绽 +35%　'+(b.vulnerableUntil-s.time).toFixed(1)+'s':({ram:'横移诱撞',blackRush:'龙旗突进 · 横移',swing:'绕进缺口',poison:'离开毒环',breath:'避开吐息',scorch:'旗焰',fury:'穿过断弧',ink:'引他踩墨',brand:'离开焚路'})[pending?.kind];
 const bossTitle=b?.type==='rulerAlter'?'龙之魔女 · 黑贞':b?Art.enemies[b.type]:'';
 $('boss').innerHTML=b?bossTitle+(b.empowered?' · 灵脉觉醒':b.state==='absorb'?' · 吸收中':'')+(skillName?'　·　'+skillName:'')+bar(100*b.hp/b.maxHp,'red'):'';
 $('ailments').textContent=[m.poisonUntil>s.time?'中毒':'',m.weakUntil>s.time?'普攻减弱':'',m.frailUntil>s.time?'易伤':'',m.slowUntil>s.time?'减速':''].filter(Boolean).join(' · ');
 $('signal').textContent=b?.empowered&&s.signalUntil>s.time&&s.signal?.includes('正在吸收')?'灵脉觉醒　·　留意下一道缺口':s.signalUntil>s.time?s.signal:(s.time<3?'← 左侧突围　·　避开贴身挤压':s.time<6?s.world.weather+'　·　'+s.world.branch:s.world.rescue?.downUntil>s.time?'靠近救起守军':s.world.rescue?.start?s.world.rescue.note:'');
 if(inspect)$('signal').textContent=sec(s.time)+' · '+s.enemies.length+' 敌 / '+s.kills+' 击败 · '+s.party.map(a=>a.defId+' '+a.dir23).join(' / ')
}
function choices(){
 if(!OrleansBoot.slow)OrleansBoot.warm(s.choices.filter(o=>o.action==='join').map(o=>o.hero));
 let cards='',other='';
 s.choices.forEach((v,j)=>{
  let m=s.party[v.index],level=m?.cards?.[v.id]||0;
  if(['heal','refuse','refresh','reroll','cancel'].includes(v.action))other+=button('pick:'+j,v.title+' · '+v.desc,'quiet');
  else cards+=button('pick:'+j,'<div class="row">'+(v.hero?face(v.hero):'<em>◆</em>')+'<small>'+(v.hero?N[v.hero]:'概念礼装')+'</small></div><strong>'+esc(v.title)+'</strong><small>'+esc(v.desc)+'</small><span class="label">'+(level?'强化 '+level+' → '+(level+1):v.action==='join'?'加入队伍':v.action==='replace'?'换下此件':v.action==='pick'?'获得新能力':'选择')+'</span>','card')
 });
 show('choice','<div class="panel"><div class="row between"><h2>'+esc(s.prompt)+'</h2><b>'+sec((s.drillEnd||480)-s.time)+'　·　时间暂停</b></div><div class="grid">'+cards+'</div><div class="row compact">'+other+'</div>'+abilities()+'</div>');save()
}
function abilities(){
 let rows=s.party.map(m=>{
  const pool=H.pools[m.defId].concat(H.finals[m.defId]);
  const cards=Object.entries(m.cards).concat(m.final?[[m.final,1]]:[]);
  return '<b>'+N[m.defId]+'</b><div class="list">'+cards.map(([id,n])=>{
   const k=pool.find(o=>o.id===id);if(!k)return '';
   return '<div><b>'+esc(k.title)+(n>1?' ×'+n:'')+'</b>　'+esc(k.levels?.[n-1]||k.desc)+'</div>'
  }).join('')+'</div>'
 }).join('<div class="gap"></div>');
 return '<details><summary>已选能力与礼装效果</summary>'+rows+'<div class="list">'+s.gear.map(o=>'<div><b>'+esc(o.title)+'</b>　'+esc(o.desc)+'</div>').join('')+'</div></details>'
}
function partyView(){
 return s.party.map(m=>{const pool=H.pools[m.defId].concat(H.finals[m.defId]);return '<div class="row">'+face(m.defId)+'<span><b>'+N[m.defId]+'</b>　再临 '+m.asc+'　NP '+Math.floor(m.np)+'%<br><small>'+Object.entries(m.cards).map(([k,v])=>(pool.find(x=>x.id===k)?.title||k)+' ×'+v).join('　')+' '+(m.final?'◆ '+pool.find(x=>x.id===m.final)?.title:'')+'</small></span></div>'}).join('')+'<p class="sub">礼装　'+(s.gear.map(v=>v.title).join(' · ')||'无')+'</p>'
}
function damageView(){
 return s.damageLog.slice().reverse().map(o=>'<details><summary>'+sec(o.time)+'　'+esc(Art.enemies[o.source]||o.reason)+'　−'+o.amount.toFixed(1)+'</summary>'+esc(o.reason)+' · '+(o.origin==='hero'?'己方连锁':o.origin==='enemy'?'敌方':'战场')+' · 坐标 '+Math.round(o.x)+', '+Math.round(o.y)+'</details>').join('')||'<small>本局暂无受伤记录</small>'
}
function pausePage(){
 const m=s.party[0],can=(k,i=0)=>s.seals&& !s.pendingSeals.some(o=>o.type===k&&o.index===i);
 const seal=(k,title,disable,i=0)=>button('seal:'+k+':'+i,title,'',!can(k,i)||disable);
 let res=s.world.rescue;
 show('paused','<div class="panel"><div class="row between"><h2>暂停　'+sec((s.drillEnd||480)-s.time)+'</h2><div class="row">'+fullButton()+button('leave',s.drill?'结束练习':'保存并返回','quiet',!s.drill&&noSave)+button('resume','继续战斗　›','gold')+'</div></div><div class="rule"></div><div class="row between"><b>令咒　<span class="seal">'+'◆'.repeat(s.seals)+'</span>　剩余 '+s.seals+' 划</b><small>点击消耗一划，继续时生效</small></div><div class="gap"></div><div class="row compact">'+seal('heal','修复 55% 并净化',m.hp>=m.maxHp&&![m.poisonUntil,m.burnUntil,m.slowUntil,m.frailUntil,m.weakUntil].some(v=>v>s.time))+seal('push','重整 · 推开轻敌',false)+s.party.map((a,i)=>seal('np',N[a.defId]+' · 满 NP',a.np>=100,i)).join('')+'</div><p class="sub">'+(s.pendingSeals.length?'已确认　'+s.pendingSeals.map(o=>({heal:'修复',push:'重整',np:'充能 · '+N[s.party[o.index].defId]})[o.type]).join('，'):'')+'</p><div class="rule"></div>'+prefs()+'<div class="gap"></div>'+partyView()+abilities()+'<details><summary>附近地图 · 营地 '+s.world.camp.count+' 人　/　'+esc(O27World.climate(s.world,s.time).hour+' '+O27World.climate(s.world,s.time).sky+' · '+s.world.branch)+'</summary><div class="overview"><canvas id="map" width="600" height="400"></canvas></div><p>'+esc(res?res.name+' · '+res.note:'暂无救援信号')+'</p>'+s.records.map(esc).join(' · ')+'</details><details><summary>最近三次伤害</summary>'+damageView()+'</details><small>'+(s.drill?'练习进度不会写入章节存档':noSave?'存储空间不足，未能写入存档':'已保存　·　种子 '+s.seed)+'</small></div>');miniMap()
}
function miniMap(){
 const q=$('map').getContext('2d'),w=s.world;
 q.fillStyle='#081c35';q.fillRect(0,0,600,400);q.font='bold 15px Microsoft YaHei';q.textAlign='center';
 const m=s.party[0],px=m.x/4,py=m.y/4;
 q.save();q.translate(300-px,200-py);
 for(let z of w.cells||[]){
  if(z.country)continue;
  let x=z.x/4,y=z.y/4;
  q.fillStyle=['#163c3a','#514734','#244847','#393d45'][z.type];q.fillRect(x,y,200,200);
  q.strokeStyle='#92816a';q.lineWidth=5;
  for(let k=0;k<2;k++){q.beginPath();for(let d=0;d<=200;d+=4)if(k)q.lineTo(x+d,y+Wild30.lane(z.x+4*d,7+z.j)/4);else q.lineTo(x+Wild30.lane(z.y+4*d,2+z.i)/4,y+d);q.stroke()}
  if(z.lamp){q.fillStyle='#ffb756';q.fillRect(z.lamp.x/4-2,z.lamp.y/4+20,5,5)}
  if(z.house){q.fillStyle='#bd9070';q.fillRect(z.house.x/4-8,z.house.y/4-10,16,10)}
 }
 if(w.country)Atlas32.nearby(q,m);
 for(let y=0;y<710;y+=2){if(y>=314&&y<446)continue;
  const x=1040+55*Math.sin((y-380)/115),r=O27World.riverWidth(y,w);
  q.fillStyle='#236088';q.fillRect((x-r)/4,y/4,r/2,1)
 }
 for(const [a,b] of w.roads){
  const trail=a==='forest'&&b==='camp';
  q.lineWidth=trail?3:6;q.strokeStyle=trail?'#8fba89':'#66758b';q.beginPath();
  for(let i=0;i<=70;i++){const [x,y]=O27World.roadAt(a,b,i/70,w);q.lineTo(x/4,y/4)}q.stroke()
 }
 for(const lane of w.lanes||[]){q.beginPath();q.strokeStyle='#627081';q.lineWidth=2;for(const [x,y] of lane)q.lineTo(x/4,y/4);q.stroke()}
 const end=Math.round(O27World.riverWidth(380,w)/2+29)*2;
 q.fillStyle='#ccae77';q.fillRect(260-end/4,314/4,end/2,132/4);
 for(const o of w.objects)if(!o.broken){if(o.type==='wall'||o.type==='crack'){q.fillStyle=o.type==='crack'?'#9b7180':'#786f73';const vertical=o.axis==='v';q.fillRect((o.x-(vertical?8:29))/4,(o.y-(vertical?29:8))/4,(vertical?16:58)/4,(vertical?58:16)/4)}else{q.fillStyle=o.type==='tree'?'#41735d':o.type==='house'?'#876057':'#555465';q.beginPath();q.arc(o.x/4,o.y/4,o.r/5,0,Math.PI*2);q.fill()}}
 for(let z of w.zones){const yy=z.y/4-(z.id==='bridge'?24:12);q.strokeStyle='#081c35';q.lineWidth=4;q.strokeText(z.name,z.x/4,yy);q.fillStyle='#e2f1ff';q.fillText(z.name,z.x/4,yy)}for(let a of [...s.party,w.rescue,...s.enemies.filter(e=>e.boss)])if(a){q.fillStyle=a.boss?'#ff7764':a===w.rescue?'#64fdd0':'#ffda81';q.fillRect(a.x/4-4,a.y/4-4,8,8)}q.restore();q.strokeStyle='#ffdc88';q.lineWidth=2;q.beginPath();q.arc(300,200,9,0,Math.PI*2);q.stroke();for(const [p,txt,col] of [[w.camp,'营地','#ffcb66'],[w.rescue,'救援','#64fdd0'],[s.enemies.find(e=>e.boss),'首领','#ff8f75']])if(p){let x=(p.x-m.x)/4,y=(p.y-m.y)/4,k=Math.max(Math.abs(x)/268,Math.abs(y)/175);if(k>1){q.fillStyle=col;q.fillText(txt,300+x/k,203+y/k)}}}
function report(){
 return '<details><summary>战斗统计与救援经过</summary><div class="list">'+s.party.map(m=>'<div><b>'+N[m.defId]+'</b>　普攻 '+m.casts+' 次　宝具 '+(m.npCount||0)+' 次　伤害 '+Math.round(m.damageDealt||0)+'　击败 '+(m.lastHits||0)+'</div>').join('')+
 s.world.history.map(o=>'<div>'+sec(o.at)+'　救下 '+o.count+' 人　'+esc(o.reward)+'</div>').join('')+'</div><p class="sub">全队承受 '+Math.round(s.stats.damageTaken)+' 点伤害　·　剩余令咒 '+s.seals+' 划　·　'+esc(s.world.weather)+'，'+esc(s.world.branch)+'</p></details>'
}
function result(){
 let win=s.phase==='victory',cause=s.damageLog.at(-1),stats=s.stats,w=s.world;
 if(s.drill){
  const label=drills32.find(d=>d[0]===s.drill)[1],duration=sec(Math.round(s.time-s.drillStart));
  const note=win?(s.drill==='stone'?'守住了三十秒':'击败了'+label):s.phase==='dead'?'队长倒下了':'练习时间到';
  show('result','<div class="panel drillPanel"><div class="label">战斗练习　/　'+label+'</div><h2>'+note+'</h2><p>'+duration+'　·　'+s.kills+' 斩　·　承伤 '+Math.round(stats.damageTaken)+'</p>'+report()+'<div class="row">'+button('drill:'+s.drill,'再练一次','gold')+button('drills','换个对手')+button('home','返回章节')+'</div></div>');
  return
 }
 if(win){history.won++;if(s.boss?.defeated?.rulerAlter!=null)history.jalterUnlocked=true;}
 history.records=[...new Set([...history.records,...s.records])];store('history',history);store('save',null);
 const title=win?'特异点修复':s.phase==='dead'?'队长倒下了':'作战超时';
 const detail=win?'龙旗落下，灵脉归于平静。':s.phase==='dead'?'最后一击　'+(cause?esc(Art.enemies[cause.source]||cause.reason)+'　−'+cause.amount.toFixed(1):'来源未记录'):'八分钟已过，终战仍未结束。';
 show('result','<div class="panel"><div class="label">奥尔良　/　'+sec(s.time)+'　·　种子 '+s.seed+'</div><h2>'+title+'</h2><p>'+detail+'</p><div class="rule"></div><div class="row between"><span>击败 <b>'+s.kills+'</b>　格挡 <b>'+stats.blocked+'</b>　伤害 <b>'+Math.round(stats.damage)+'</b></span><span>守军幸存 <b>'+w.soldiers.filter(o=>o.hp>0).length+'</b> / '+w.soldiers.length+'　营地 <b>'+w.camp.level+'</b> 阶　地物破坏 <b>'+w.objects.filter(o=>o.broken).length+'</b></span></div><div class="list">'+s.records.slice(-3).map(o=>'<div>◆ '+esc(o)+'</div>').join('')+'</div>'+report()+'<details><summary>队伍与首领战</summary>'+partyView()+'<div class="list">'+Object.entries(s.boss.spawned).map(([k,v])=>'<div>'+Art.enemies[k]+'　'+sec(v)+' → '+(s.boss.defeated[k]!=null?sec(s.boss.defeated[k]):'尚未击败')+'</div>').join('')+'</div></details><details><summary>伤害记录</summary>'+damageView()+'</details><div class="row">'+button('retry','同一种子重开','gold')+button('select','换队长')+button('home','章节页')+button('freeze','查看最后一帧')+'</div></div>');
 sound(win?810:180,.7)
}
function sync(){
 if(s.phase==='choice'){sound(740,.3,'sine',.04,990);choices()}
 else if(s.phase==='paused'){save();pausePage()}
 else if(s.phase==='running'){show('run','');save()}
 else result()
}
function pause(){if(!s)return;if(mode==='run'&&game.pause(true))sync();else if(mode==='paused'&&game.pause(false))sync()}
const root=document.documentElement;
const fullElement=()=>document.fullscreenElement||document.webkitFullscreenElement;
const inApp=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
function fullButton(){
 return button('fullscreen',fullElement()?'退出全屏':'全屏','screenToggle');
}
let pendingFull=false, locked=false, settleTimer;
function syncScreen(){
 const active=!!fullElement();
 if(!active&&locked){try{screen.orientation.unlock()}catch{}locked=false}
 for(const el of document.querySelectorAll('[data-act="fullscreen"]')){
  el.textContent=active?'退出全屏':'全屏';
  el.setAttribute('aria-label',active?'退出全屏':'进入全屏');
  el.setAttribute('aria-pressed',String(active));
  el.hidden=!active&&inApp();
 }
}
function screenHelp(){
 if(fullElement())return;
 if(mode==='run')pause();
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 $('screenGuide').textContent=ios?
 '当前浏览器没有开启全屏。用 Safari 打开，点「分享」→「添加到主屏幕」，再从主屏幕启动游戏。':
 '当前浏览器没有开启全屏。可以在浏览器菜单中选择「安装应用」或「添加到主屏幕」，再从桌面图标打开。';
 $('screenHelp').hidden=false;
 $('closeHelp').focus({preventScroll:true});
}
function screenChanged(){
 clearTimeout(settleTimer);
 if(fullElement())$('screenHelp').hidden=true;
 syncScreen();queueResize()
}
async function fullscreen(){
 if(pendingFull)return;
 pendingFull=true;
 try{
  if(fullElement()){
   const leave=document.exitFullscreen||document.webkitExitFullscreen;
   if(leave)await leave.call(document)
  }else{
   if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'});
   else if(root.webkitRequestFullscreen)await root.webkitRequestFullscreen();
   else return screenHelp();
   if(!fullElement())settleTimer=setTimeout(screenHelp,1200);
   if(fullElement()&&matchMedia('(pointer:coarse)').matches&&screen.orientation?.lock){
    screen.orientation.lock('landscape').then(()=>{
     if(fullElement())locked=true;
     else screen.orientation.unlock()
    }).catch(()=>{})
   }
  }
 }catch{if(!fullElement())screenHelp()}
 finally{pendingFull=false;syncScreen();queueResize()}
}

function toggle(id){if(id==='classic'&&mode==='gallery'){settings[id]=!settings[id];gallery(true);return}settings[id]=!settings[id];if(s)Art.render(canvas,s,{...settings,debug:inspect});store('prefs',settings);if(mode==='home')home();else if(mode==='paused')pausePage()}
function act(str){
 if(!$('prepare').hidden)return;
 if(['gallery','duel','world','sun','walk'].includes(str)||str.startsWith('row:')||str.startsWith('scene:')){
  const [cmd,id]=str.split(':');
  const ids=cmd==='sun'?['medusa']:cmd==='duel'||cmd==='scene'&&id==='6'?['jalter']:cmd==='row'?[id]:cmd==='scene'?[galleryId]:[hero];
  if(cmd==='row'&&scenery===6)ids.push('jalter');
  unlock();return OrleansBoot.gate(ids,()=>perform(str))
 }
 return perform(str)
}
function perform(str){
 if(str==='fullscreen')return fullscreen();
 if(str==='walk')return walkStart();
 if(str==='route'&&tour)return routePage();
 if(str==='backWalk'&&tour)return walkPage();
 if(str==='tourLight'&&tour){
  tour.sun=(tour.sun+1)%3;
  tour.from=tour.light;tour.to=[119,232,343][tour.sun];
  if(tour.to<tour.light)tour.to+=480;
  tour.at=tour.sim.state.time;
  const b=sheet.querySelector('[data-act="tourLight"]');
  b.textContent=['白昼','黄昏','夜间'][tour.sun];
  return
 }
 if(str==='tourWeather'&&tour){
  tour.sky=(tour.sky+1)%3;
  tour.atSky=tour.sim.state.time;tour.fromSky={...tour.air};
  const b=sheet.querySelector('[data-act="tourWeather"]');
  b.textContent=['晴朗','阵雨','薄雾'][tour.sky];
  return
 }
 if(str.startsWith('visit:')&&tour){
  const p=Country32.points.find(p=>p.id===str.slice(6));
  if(p)tour.sim.visit(p);
  return walkPage()
 }
 unlock();sound(595,.07);let [k,v,z]=str.split(':');
 if(k==='toggle')toggle(v);
 else if(k==='home')home();
 else if(k==='load'){const snapshot=read('save');if(snapshot)launch({snapshot})}
 else if(k==='drills')drills();
 else if(k==='drill'&&drills32.some(d=>d[0]===v))launch({drill:v,seed:1217,difficulty});
 else if(k==='select')select(true);
 else if(k==='log'||k==='guide')info(k==='log');
 else if(k==='sun')sunView()
 else if(k==='lightCompare'&&mode==='sun'){
  comparison=!comparison;syncSun();paintSun()
 }
 else if(k==='holdSun'&&mode==='sun'){
  if(frozenAt==null)frozenAt=lightTime;else{epoch=performance.now()-frozenAt*1000;frozenAt=null}
  syncSun();paintSun()
 }
 else if(k==='location'&&mode==='sun'){
  spot=+v;syncSun();paintSun()
 }
 else if(k==='world'){scenery=7;mapSeed=1217;clockOverride=null;gallery()}
 else if(k==='newland'){mapSeed=mapSeed===1217?1276:mapSeed===1276?1262:mapSeed===1262?1269:(Date.now()>>>0)||1217;clockOverride=null;study=null;epoch=performance.now();gallery(true)}
 else if(k==='clock'){clockOverride=v==='auto'?null:+v;epoch=performance.now();gallery(true)}
 else if(k==='atlasRun'){if(galleryId==='jalter'&&!jalterOpen())return;hero=galleryId;settings.classic=false;study=null;launch({leader:hero,seed:mapSeed,difficulty,scenario:'free'})}
 else if(k==='gallery'){scenery=0;gallery()}else if(k==='duel'){scenery=6;galleryId='jalter';gallery()}
 else if(k==='scene'){scenery=+v;epoch=performance.now();if(scenery===6){galleryId='jalter';settings.classic=false;clockOverride=null}if(scenery>=7)settings.classic=false;gallery(true)}
 else if(k==='row'){galleryId=v;gallery(true)}
 else if(k==='difficulty'){difficulty=v;home()}
 else if(k==='hero'){if(v==='jalter'&&!jalterOpen())return;hero=v;select(true)}
 else if(k==='random'){const open=heroes.filter(id=>id!=='jalter'||jalterOpen());hero=open[Math.floor(Math.random()*open.length)];const p=H.pools[hero].filter(k=>!k.need);skill=p[Math.floor(Math.random()*p.length)].id;select()}
 else if(k==='skill'){skill=H.pools[hero].filter(o=>!o.need)[+v].id;const h=document.querySelector('.shelf').scrollTop,k=sheet.scrollTop;select();document.querySelector('.shelf').scrollTop=h;sheet.scrollTop=k}
 else if(k==='start'){if(hero==='jalter'&&!jalterOpen()){hero='medusa';skill='';select(true);return}launch({leader:hero,skill,difficulty,seed:first?1217:Date.now()>>>0,scenario:'free'})}
 else if(k==='retry')launch({leader:hero,skill:s.startSkill||skill,difficulty,seed:s.seed,scenario:s.scenario});
 else if(k==='resume')pause();
 else if(k==='leave'&&s.drill)drills();
 else if(k==='leave'){save();if(noSave)pausePage();else home()}
 else if(k==='pick'){
   const o=s.choices[+v],join=o?.action==='join';
   if(join)return OrleansBoot.gate([o.hero],()=>{if(s.choices[+v]===o&&game.choose(+v))sync()},false);
   if(game.choose(+v))sync()
 }
 else if(k==='seal'){if(game.seal(v,+z)){save();pausePage()}}
 else if(k==='freeze'){sheet.classList.add('freeze');sheet.querySelector('.panel').hidden=true;sheet.insertAdjacentHTML('beforeend',button('back','返回结算','gold'))}
 else if(k==='back'){sheet.classList.remove('freeze');sheet.querySelector('.panel').hidden=false;sheet.lastChild.remove()}
}
sheet.onclick=e=>{const el=e.target.closest('button[data-act]');if(el&&!el.disabled)act(el.dataset.act)};
window.addEventListener('resize',queueResize);
window.visualViewport?.addEventListener('resize',queueResize);
document.addEventListener('fullscreenchange',screenChanged);
document.addEventListener('webkitfullscreenchange',screenChanged);
$('fullscreen').onclick=fullscreen;
$('closeHelp').onclick=()=>{$('screenHelp').hidden=true};
resize();syncScreen();
onkeydown=e=>{
 if(!$('prepare').hidden){if(e.code==='Escape')$('cancelLoad').click();return}
 if(e.repeat)return;
 if(!$('screenHelp').hidden){if(e.code==='Escape')$('screenHelp').hidden=true;return}
 if(mode==='walk'||mode==='route'){
  if(e.code==='Escape'||e.code==='KeyP'){
   if(mode==='route')walkPage();else home();return
  }
  if(e.code==='KeyM'||e.code==='Tab'){
   e.preventDefault();if(mode==='route')walkPage();else routePage();return
  }
  if(mode==='walk'&&/^(Key[WASD]|Arrow)/.test(e.code)){keys.add(e.code);e.preventDefault()}
  return
 }
 if(e.code==='KeyP'||e.code==='Escape'){if(mode==='run'||mode==='paused')pause();else if(mode==='info'||mode==='select'||mode==='gallery'||mode==='drills'||mode==='sun')home();return}
 if(mode==='sun'&&(e.code==='KeyV'||e.code==='Space')){e.preventDefault();act(e.code==='KeyV'?'lightCompare':'holdSun');return}
 if(e.code==='KeyL'&&(mode==='run'||mode==='paused'))return toggle('sunlight');
 if(e.code==='KeyV'&&mode==='gallery'&&scenery<7){toggle('classic');return}
 if(e.code==='KeyM')return toggle('silent');
 if(mode==='choice'&&/^[123456]$/.test(e.key)){act('pick:'+(+e.key-1));return}
 if(mode!=='run')return;keys.add(e.code);if(e.code.startsWith('Arrow'))e.preventDefault()
};
onkeyup=e=>keys.delete(e.code);
function background(){clear();if(mode==='run')pause()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)background()});window.addEventListener('blur',background);window.addEventListener('pagehide',save);
canvas.onpointerdown=e=>{
 if(mode!=='run'&&mode!=='walk'||stick)return;
 if(mode==='run')unlock();
 canvas.setPointerCapture(e.pointerId);
 const x=settings.fixed?(settings.right?canvas.clientWidth-100:100):e.clientX,y=settings.fixed?canvas.clientHeight-98:e.clientY;
 stick={id:e.pointerId,x,y,dx:0,dy:0};$('joy').style.cssText='display:block;left:'+(x-57)+'px;top:'+(y-57)+'px';canvas.onpointermove(e)
};
canvas.onpointermove=e=>{
 if(stick?.id!==e.pointerId)return;
 const x=e.clientX-stick.x,y=e.clientY-stick.y,r=Math.hypot(x,y),scale=Math.max(r,38);
 stick.dx=r<6?0:x/scale;stick.dy=r<6?0:y/scale;
 $('joy').firstChild.style.transform='translate('+stick.dx*38+'px,'+stick.dy*38+'px)'
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(stick?.id===e.pointerId)clear()};
function vector(){
 if(stick)return {x:stick.dx,y:stick.dy};
 const hit=(a,b)=>+(keys.has(a)||keys.has(b));
 return {x:hit('KeyD','ArrowRight')-hit('KeyA','ArrowLeft'),y:hit('KeyS','ArrowDown')-hit('KeyW','ArrowUp')}
}
// Same ground, clock, camera and hero for both sides of the comparison.
const sunSpots=[['旧井',1200,860],['林缘',476,423],['浅滩',1130,496],['麦田',529,1100],['外野',-1210,1250],['城门',2050,800]];
let comparison=true,spot=0,frozenAt=null,sunScene=null,lightTime=0;
function sunView(){
 comparison=true;spot=0;frozenAt=null;lightTime=0;
 sunScene=O27Core.create({leader:'medusa',seed:1217}).state;
 sunScene.enemies=[];sunScene.fx=[];sunScene.drops=[];sunScene.world.camp.lit=true;
 const buttons=sunSpots.map(([txt],i)=>button('location:'+i,txt)).join('');
 show('sun','<div class="skyTop">'+button('home','返回章节')+'<div class="locations">'+buttons+'</div>'+fullButton()+'</div><div class="skyBottom">'+button('lightCompare','')+button('holdSun','定格')+'<small>V 切换光影　空格定格</small></div>','gallery sunView');
 epoch=performance.now();syncSun();paintSun()
}
function syncSun(){
 for(const el of sheet.querySelectorAll('.locations button')){
  const on=el.dataset.act==='location:'+spot;
  el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on))
 }
 const compare=sheet.querySelector('[data-act="lightCompare"]'),freeze=sheet.querySelector('[data-act="holdSun"]');
 compare.textContent=comparison?'云影日照 · 看原画面':'原画面 · 看云影日照';
 compare.classList.toggle('on',comparison);
 compare.setAttribute('aria-pressed',String(comparison));
 freeze.textContent=frozenAt==null?'定格':'播放';
 freeze.setAttribute('aria-pressed',String(frozenAt!=null))
}
function paintSun(){
 const [,x,y]=sunSpots[spot],m=sunScene.party[0];
 sunScene.cameraFocus={x,y};m.x=x;m.y=y;m.moving=false;m.angle=0;m.dir23=0;
 // Hold daylight in the study while the cloud clock keeps advancing.
 const first=123+lightTime;
 sunScene.time=first;Wild30.stream(sunScene);
 Art.render(canvas,sunScene,{low:settings.low,sunlight:comparison,studyDay:true});
}
const views=[['浅滩',1086,520,163],['旧井',1216,863,11],['麦田',529,1100,50],['林缘',476,423,101],['双塔',2050,800,185],['废街',1830,1150,328],['灵脉',1140,478,370],['城郊',1200,860,18],['外野',-1210,1250,112]];
let mapSeed=1217,clockOverride=null,scenery=0,galleryId='medusa',study,epoch=0,beforeGallery=false;
function gallery(keep=false){
 if(!keep){epoch=performance.now();beforeGallery=settings.classic;clockOverride=null;mapSeed=1217;settings.classic=false;galleryId=scenery===6?'jalter':hero}
 if(!study||study.seed!==mapSeed||study.party[0].defId!==galleryId){
  study=O27Core.create({leader:galleryId,seed:mapSeed}).state;
  study.enemies=[];study.fx=[];study.drops=[];study.world.camp.lit=true;study.world.camp.level=3
 }
 const atlas=scenery>=7;
 const hourRain=study.world.weather==='昨夜下雨'?18:study.world.weather==='旱天'?342:200;
 const hourFog=study.world.weather==='昨夜下雨'?100:study.world.weather==='旱天'?185:18;
 const foot=atlas?'<div class="row maprow">'+button('newland','更换种子')+button('clock:auto','自动昼夜',clockOverride==null?'on':'')+[[hourFog,'薄雾'],[123,'白昼'],[hourRain,'阵雨'],[239,'黄昏'],[355,'深夜']].map(([v,title])=>button('clock:'+v,title,clockOverride===v?'on':'')).join('')+button('atlasRun','从营地出击','on')+'</div><small id="worldInfo"></small>':'';
 show('gallery','<div class="studyLine top">'+button('home','返回章节')+'<div class="studyNav">'+views.map(([name],i)=>button('scene:'+i,name,scenery===i?'on':'')).join('')+'</div>'+(atlas?'':button('toggle:classic',settings.classic?'V27　→　看新版':'V32　→　看旧版'))+'</div><div class="studyLine bottom">'+(atlas?foot:'<div class="studyNav">'+heroes.map(id=>button('row:'+id,face(id),id===galleryId?'on':'')).join('')+'</div><small>'+N[galleryId]+(scenery===6?'　·　左侧我方　/　右侧首领　·　半血吸收灵脉':'　·　环境预览　/　V 对照')+'</small>')+'</div>','gallery')
}
function playStudy(ms){
 const sec=Math.max(0,(ms-epoch)*.001),[,x,y,start]=views[scenery],m=study.party[0];
 const ph=sec%6.4,run=ph>3.3&&ph<5.1;
 study.cameraFocus={x,y};study.time=start+sec;m.x=x;m.y=y;m.angle=0;m.moving=run;m.dir23=0;m.phase23=(sec*1.8)%1;
 Wild30.stream(study);if(scenery>=7){
  m.moving=false;study.enemies=[];study.time=clockOverride==null?(sec*16)%480:clockOverride+sec%10;
  const air=O27World.climate(study.world,study.time);
  $('worldInfo').textContent='种子 '+mapSeed+'　·　'+study.world.branch+'　·　'+air.hour+' '+air.phase+' / '+air.sky+'　·　'+N[galleryId];
  Art.render(canvas,study,{...settings,overview:scenery===7,debug:false});return
 }
 if(clockOverride!=null&&scenery!==6)study.time=clockOverride+sec%10;
 if(run){let a=(ph-3.3)*Math.PI*2/1.8;m.x+=78*Math.sin(a);m.y+=35*(1-Math.cos(a));m.angle=Math.atan2(35*Math.sin(a),78*Math.cos(a));m.dir23=(8+Math.round(m.angle*4/Math.PI))%8;let dist=0;for(let i=0;i<32;i++){const b=(i+.5)*a/32;dist+=Math.hypot(78*Math.cos(b),35*Math.sin(b))*a/32}m.phase23=dist/CS.Motion23.strideFor(galleryId)%1}
 study.enemies=[];
 if(scenery===6){
  const u=Math.max(0,sec%12);
  const delta=Math.PI/4, length=86, stride=CS.Motion23.strideFor(galleryId);
  const laps=Math.min(4,Math.max(0,(u-.7)*(m.speed||310)/(8*length)));let dir=Math.min(7,Math.floor((laps%1)*8)),v=(laps%1)*8-dir;
  let dx=0,dy=0;for(let i=0;i<=dir;i++){let d=length*(i===dir?v:1);dx+=Math.cos(i*delta)*d;dy+=Math.sin(i*delta)*d}
  m.x=x-177+dx-length*.5;m.y=y+17+dy-length*1.2071;
  m.dir23=dir;m.flip23=dir>=3&&dir<=5;m.moving=laps>0&&laps<4;m.phase23=(laps*8*length/stride)%1;
  study.enemies=[{type:'rulerAlter',uid:778,boss:true,hp:u<4?100:49,maxHp:100,state:u>=4&&u<5.8?'absorb':'walk',angle:Math.PI,x:x+161,y:y+45,moving:false,absorbAt:u>=4?study.time-u+4:null,empowered:u>=5.8}];
 }
 m.np=42;m.unsealed=false;Art.render(canvas,study,{...settings,debug:false})
}
// One short synthesized sample per material/intensity, shared across targets.
const impactClips=new Map();
function impactAudio(v){
 if(!v||!ac||settings.silent||ac.state!=='running')return;
 const {voice,force,seed,lead,kill,group}=v;
 const key=voice+force;
 let buf=impactClips.get(key);
 if(!buf){
  const hz=ac.sampleRate,dur=.21+.048*force,n=Math.ceil(dur*hz);
  buf=ac.createBuffer(1,n,hz);const data=buf.getChannelData(0);
  const [pitch,tone,ring,grit]={
   edge:[168,1630,2410,.63],spike:[146,930,2110,.54],
   chain:[185,2310,3470,.45],fire:[128,380,730,.78],
   glass:[205,1310,2090,.27],stone:[144,710,1640,.82]
  }[voice];
  const metal=voice==='chain',glass=voice==='glass',flame=voice==='fire',stone=voice==='stone';
  let rng=717,lp=0,hp=0,phase=0;
  for(let i=0;i<n;i++){
   const t=i/hz,k=1+.23*(force-1),a=t/k;
   const noise=((rng=Math.imul(rng,1664525)+1013904223|0)/2147483648);
   lp+=.32*(noise-lp);hp+=.079*(lp-hp);
   phase+=Math.PI*2*(pitch*.48/k+pitch*1.55*Math.exp(-a*116))/hz;
   const body=(Math.sin(phase)+.32*Math.sin(phase*2.02))*Math.exp(-a*28);
   const snap=(noise-lp)*Math.exp(-t*220)+2.2*(lp-hp)*Math.exp(-a*(flame?21:65));
   const ping=(Math.sin(6.283*t*tone)+.58*Math.sin(6.283*t*ring))*Math.exp(-a*(metal?29:glass?22:60));
   let tail=0;
   if(metal||stone||glass){
    const u=t-(metal?.048:.032);
    if(u>0)tail=Math.min(1,u*1400)*Math.exp(-u*40)*(stone?lp*1.55:Math.sin(6.283*u*ring*.76)*.28)
   }
   data[i]=Math.min(1,t*2300,(dur-t)*250)*Math.tanh((.82*body+grit*snap+(metal||glass?.46:.21)*ping+tail)*1.24)
  }
  impactClips.set(key,buf)
 }
 const src=ac.createBufferSource(),gain=ac.createGain();
 src.buffer=buf;src.playbackRate.value=.955+(seed%13)*.007;
 gain.gain.value=(lead?1:.63)*(kill?1.1:1)*(group?1.11:1)*[0,.138,.185,.228][force];
 src.connect(gain);gain.connect(ac.destination);src.start(ac.currentTime)
}


let notes={};
function feedback(){
 impactAudio(window.Impact32?.take(s));
 const now=s.time;
 for(const o of s.fx){
  if(o.actionId<=seen||o.start>now)continue;
  let id=o.danger?'danger':o.kind;
  if(now-(notes[id]??-1)<.12)continue;
  notes[id]=now;
  if(o.kind==='poison')sound(119,.53,'sine',.051,192);
  else if(o.kind==='breath')sound(334,.42,'triangle',.05,73);
  else if(o.danger)sound(226,.17,'triangle',.044,480);
  else if(id==='chain')sound(1380,.068,'sine',.012,520);
  else if(id==='heal'||id==='rescue'||id==='ascend')sound(667,.42,'sine',.04,1100);
  else if(id==='pegasus'||id==='ward'||id==='light')sound(390,.24,'triangle',.014,840);
  else sound(260,.08,'triangle',.009,80)
 }
 seen=s.seq;
 if(s.party[0].hitAt>hit){hit=s.party[0].hitAt;sound(106,.17,'sawtooth',.04,36)}
}
// Non-combat field trip. The chapter game, autosave and score counters stay null.
let tour=null;
function walkStart(){
 game=null;s=null;
 tour={sim:O27Core.create({walk:true,leader:hero,seed:1217}),sun:0,sky:0,light:119,air:{rain:0,fog:0},stamp:0,started:performance.now()};
 walkPage()
}
function walkPage(){
 const hint=matchMedia('(pointer:coarse)').matches?'拖动移动　·　点总图可前往地标':'WASD / 方向键移动　·　M 打开总图';
 show('walk','<div class="tourHud"><div class="tourBadge"><b id="tourArea"></b><small id="tourTime"></small></div><div class="tourActions">'+button('route','总图','on')+button('tourWeather',['晴朗','阵雨','薄雾'][tour.sky])+button('tourLight',['白昼','黄昏','夜间'][tour.sun])+fullButton()+button('home','返回')+'</div></div><button id="tourCompass" data-act="route" aria-label="打开总图"><canvas width="192" height="128" id="tourMap"></canvas></button><div id="tourHint">'+hint+'</div>','walkView');
 prev=performance.now();tour.stamp=0;
 paintWalk(prev)
}
function paintWalk(ms){
 const sim=tour.sim,st=sim.state,m=st.party[0];
 sim.walk((ms-prev)/1000,vector());
 const turn=(start,d)=>{const u=Math.max(0,Math.min(1,(st.time-start)/d));return u*u*(3-2*u)};
 if(tour.at!=null){
  const f=turn(tour.at,1.1);tour.light=(tour.from*(1-f)+tour.to*f)%480;
  if(f===1)tour.at=null
 }
 if(tour.atSky!=null){
  const f=turn(tour.atSky,1.35);
  tour.air.rain=tour.fromSky.rain*(1-f)+(tour.sky===1?f:0);
  tour.air.fog=tour.fromSky.fog*(1-f)+(tour.sky===2?f:0);
  if(f===1)tour.atSky=null
 }
 Art.render(canvas,st,{...settings,classic:false,walk:true,skyTime:tour.light,skyPreview:tour.air});
 if(!tour.stamp||ms-tour.stamp>91){
  const area=Country32.feature(m.x,m.y);
  const inside=Country32.inside(Math.floor(m.x/800),Math.floor(m.y/800));
  $('tourArea').textContent=inside?(Math.hypot(m.x-1200,m.y-860)<304?'旧井营地':area):'远郊';
  $('tourTime').textContent=inside?'自由跑图　·　'+O27World.climate(st.world,tour.light).hour:'扩展区外　·　点总图返回';
  Atlas32.locator($('tourMap').getContext('2d'),st.world,m);
  $('tourHint').hidden=ms-tour.started>6000;
  tour.stamp=ms
 }
}
function routePage(){
 show('route','<div class="routeHead"><strong>奥尔良</strong><span>点地名前往　·　青圈为当前位置</span>'+button('backWalk','继续跑图','on')+'</div><div id="tourPins">'+Country32.points.map(z=>button('visit:'+z.id,z.name,'tourPin')).join('')+'</div>','walkView routeView');
 tour.dim='';paintRoute()
}
function paintRoute(){
 const st=tour.sim.state,ww=canvas.clientWidth,hh=canvas.clientHeight;
 const size=ww+'/'+hh+'/'+canvas.width+'/'+canvas.height;
 if(!ww||!hh||tour.dim===size)return;
 const top=($('sheet').querySelector('.routeHead').getBoundingClientRect().bottom+6)*canvas.height/hh;
 const bottom=12*canvas.height/hh,fit=Atlas32.fit(canvas,top,bottom),b=Country32.bounds;
 Art.render(canvas,st,{...settings,overview:true,classic:false,top,bottom,hideLabels:true,you:true,skyTime:tour.light,skyPreview:tour.air});
 for(const a of Country32.points){
  const el=$('tourPins').querySelector('[data-act="visit:'+a.id+'"]');
  el.style.left=(fit.x+(a.x-b.x)*fit.z)*ww/canvas.width+'px';
  el.style.top=(fit.y+(a.y-b.y)*fit.z)*hh/canvas.height+'px'
 }
 tour.dim=size
}
const lateWarm=new WeakSet();
function frame(ms){
 if(mode==='run'){
  if(s.time>=290&&!s.drill&&!lateWarm.has(s)){
    lateWarm.add(s);OrleansBoot.warm(['alter','jalter'])
  }
  if(s.time>=329&&!s.drill&&(!OrleansBoot.has('alter')||!OrleansBoot.has('jalter'))){
   game.pause(true);sync();OrleansBoot.gate(['alter','jalter'],()=>{if(mode==='paused'&&!document.hidden)pause()});
   prev=ms;requestAnimationFrame(frame);return
  }
  s.viewW=canvas.width;s.viewH=canvas.height;game.step(Math.max(0,Math.min(.12,(ms-prev)/1000)),vector());
  // The simulation is fixed at 60 Hz. Do not repaint the same state three times on a 180 Hz display.
  if(s.frame!==lastDrawFrame){
   const drawLow=reduced(s);
   const begin=performance.now();Art.render(canvas,s,{...settings,low:drawLow,debug:inspect});
   const spent=performance.now()-begin;
   const gap=ms-drawAt;drawAt=ms;
   // Canvas can return quickly while the compositor is still behind.
   if(!settings.low&&(spent>13||gap>24&&gap<110)){slowFrames++;calmFrames=0}else{slowFrames=Math.max(0,slowFrames-1);calmFrames++}
   if(slowFrames>=3)adaptiveLow=true;
   if(adaptiveLow&&calmFrames>180&&s.fx.length<45&&s.enemies.length<115)adaptiveLow=false;
   lastDrawFrame=s.frame;feedback();updateHud();
  }
  if(s.phase==='victory'&&!s.drill){store('save',null);
    mode='outro';const start=ms,final=s;
    const fall=stamp=>{if(mode!=='outro'||s!==final)return;const age=Math.max(0,(stamp-start)/1000);Art.render(canvas,s,{...settings,fall:age});if(age<.64)requestAnimationFrame(fall);else{sync();requestAnimationFrame(frame)}};
    requestAnimationFrame(fall);return
  }else if(s.phase!=='running')sync();else if(!s.drill&&s.time-lastSave>12)save()
 }else if(mode==='walk')paintWalk(ms);
 else if(mode==='route')paintRoute();
 else if(mode==='sun'){
  if(frozenAt==null){lightTime=Math.max(0,(ms-epoch)/1000);paintSun()}
 }else if(mode==='select'&&OrleansBoot.has(hero)){const cv=$('sample');if(cv.style.background)cv.style.background='';Art.preview(cv,hero,ms/1000)}else if(mode==='gallery')playStudy(ms)
 prev=ms;requestAnimationFrame(frame)
}
window.APP={pause,launch,act,fullscreen,get game(){return game},get mode(){return mode},get state(){return s}};
Art.ready.then(()=>{home();const id=qs.get('hero'),test=qs.get('scenario');if(qs.get('scene')==='walk'||window.START_WALK32)act('walk');else if(qs.get('scene')==='sun')act('sun');else if(drills32.some(d=>d[0]===qs.get('drill')))launch({drill:qs.get('drill'),seed:1217,difficulty});else if(heroes.includes(id)&&(id!=='jalter'||jalterOpen())||['A','B','C'].includes(test))launch({leader:id,skill:qs.get('card'),seed:+qs.get('seed')||1217,difficulty,scenario:test||'free'});else if(!OrleansBoot.slow)setTimeout(()=>{if(mode==='home')OrleansBoot.prefetch()},350);
 requestAnimationFrame(frame)}).catch(OrleansBoot.fatal);
})();
