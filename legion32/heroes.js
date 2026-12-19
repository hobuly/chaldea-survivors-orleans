/* 奥尔良 · 英灵行为。定时事件只保存数据，防止读档后漏掉延迟命中。 */
(function(G){
'use strict';
const PI=Math.PI, TAU=2*PI, B=32;
const cfg={
 jalter:[.74,270,145,'#b66cff','黑旗烙印','咆哮吧，吾之愤怒'],
 medusa:[.65,300,120,'#ce94fc','锁链','骑英之缰绳'],
 artoria:[.62,125,120,'#ffe58e','风王斩','誓约胜利之剑'],
 alter:[.82,155,150,'#e85b8c','魔力溢出','誓约胜利之剑·黑色极光'],
 kiyohime:[.8,320,115,'#ff9862','追踪火','转身火生三昧'],
 elizabeth:[.66,300,122,'#ff7cbf','音符','鲜血魔女'],
 jeanne:[.68,148,142,'#f7ecb2','展旗','吾主在此'],
 castoria:[.72,350,114,'#90d6ff','随手一笔','环抱着你的希望之星'],
 marie:[.60,330,117,'#ffc7df','王统的音色','愿百合王冠荣光永在']
};
const pools={},finals={};
function cards(id,normal,final){
 const list=(text,base)=>text.trim().split('\n').map((row,i)=>{
  const [title,desc,pre]=row.split('|'); const a={id:id+'_'+(base+i),title,desc,max:1};
  if(pre)a.need=id+'_'+pre;return a;
 });
 pools[id]=list(normal,1);finals[id]=list(final,22);
}
cards('medusa',`
解除自我封印|摘眼罩。正前方90°、260内石化，转开后残留0.6秒。
拖曳|每条锁链拖住一人，移动带着走。转弯可带着它撞开追兵。
双重锁链|再向第二目标出链。敌人落单时两链齐击。
贯穿|单链可贯穿的目标从3个增加到11个。
无限延伸|锁链射程翻倍。也可能把远处的威胁拉近。
束缚|普通敌人中链后不能自行走动，仍可进攻。
怪力 B|每第三击甩飞一人。急转时也能将拖曳目标甩出。
回收|出链后0.24秒，从链端向现在的位置回扫。
蛇怪变生 B|重击受控敌人。击倒它时追加一击，不连锁。
凝视|视线最远可达520。|1
视野解放|魔眼扩大到正面180°。|1
残留的视线|普通目标移出视线后仍保持石化3秒。|1
魔力压制|魔眼减慢精英，凝视首领时追加压制伤害。|1
石像破碎|石像击碎时向旁边迸出碎片。|1
鲜血神殿 B|每18秒在脚下布阵8秒，定时吸取范围内魔力。
血之供奉|神殿吸食有血目标时恢复生命。|15
魔力汲取|神殿每次命中都获得额外NP。|15
结界扩张|神殿内每击倒一人，结界向外扩张。|15
持续的献祭|阵内有血目标倒下可延长神殿，允许重叠。|15
骑乘解放|持续移动后冲开身边轻敌，短暂免除它的碰撞。
天马显现|宝具过后天马追加两轮贯穿。`,`
目光所及|解开封印，转身留下两道仍能石化的视线。
无形之岛|自动布置鲜血神殿。阵内有敌人就能继续维持。
天马与缰绳|立刻充满NP。宝具后6秒移动加速，沿途冲撞。`);
cards('artoria',`
风王结界|剑风延长近斩，命中把敌人向外推开。
风王铁槌|每三击吹开前方两侧，劈出一条路。
余风|强化斩留下两次残风，减缓追兵。
逆风|每两击向背后发出断后风压。
风的回流|强化斩把附近的经验卷到脚边。
风暴中心|身边挤满敌人时释放推离旋风。
直觉深化|优先斩击正在蓄势的敌人，额外追击一次。
毫厘之间|刚从预告边缘移开时获得一次强化斩。
预见反击|躲过特殊攻击，向出手者回敬一发剑光。
闪耀之路 EX|周期在前方留下三颗星，踩中充能并强化下一击。
不服输的王|第一次跌到四成生命时回收45 NP，急速挥剑6秒。
最后一道防线|被包围时挥出完整圆斩，冷却2秒。
魔力放出·强化|每两次挥剑就有一次强化斩。
魔力放出·连续|强化斩击中三人，下一击仍是强化斩。
龙之炉心 B|每16秒进入4秒爆发期，每一击都强化。
魔力奔流|持续跑动加快充能，奔跑中的强化斩更宽。
余剩魔力|强化斩沿原方向迟一拍飞出第二道光。
魔力铠甲|用12 NP挡下一击，冷却7秒，会推迟宝具。
领袖气质 B|击倒精英或一击命中四人，全队强化4秒。
光之归还|宝具回收20 NP，每多命中一个再回收2 NP。
王所开辟的道路|宝具留下8秒光路。站上去提速，压制地表并牵引经验。`,`
龙之炉心·完全运转|每12秒进入8秒强化，连斩延长爆发。
胜利的循环|立即释放宝具，之后每次宝具回收48 NP并触发强化斩。
风王领域|随身风压不停推开轻敌，卷回掉落。`);
cards('alter',`
魔力放出·逆鳞 A|每次重斩回收2 NP，冲击额外烧穿一层敌阵。
毫不节制|每击留下两团残留魔力，保留时间翻倍。
再次碾碎|每次残留爆开后迟一拍再震一次。
重甲|行进挤开轻敌，每隔3秒抵挡一次近身轻击。
黑夜之星 A|残留附近有敌人倒下时收回魔力星，增加NP。
不允许后退|沿一个方向向前推进，重斩越来越宽。转弯后重蓄。
此地由我支配|多次引爆同一区域，留下持续脉冲并为其中的自己充能。
黑色极光|宝具吸收路上的残留，片刻后在终点爆发。
终局|面对少量目标时，残留逐步向最强敌人靠近。
王之足迹|踩过自己的暗纹立刻引爆，适合折返。
余震|残留爆开时每隔0.12秒引爆相邻暗纹。
沉默的威压|站定2秒阻滞轻敌，3秒后重斩附带环震。
魔力炉心·全开|连续攻击八次进入6秒过载。扩大斩击并追加远程冲击。
没有必要冷却|过载结束后每秒消耗8 NP维持。耗尽才冷却。|13
不留余力|每击花掉当前NP的8%扩大重斩，宝具会推迟。
黑色重铠|阻挡攻击时储存冲力，下一击加倍。|4
无路可退|周围敌人越多，重斩额外覆盖越远。
黑色太阳|周期在原地聚集附近暗纹，2秒后按吸收数爆开。
黑色极光·逆流|宝具向你当前的位置回扫，额外回收12 NP。
不再保留|宝具吞没附近所有残留，换取成倍扩张的射程宽度。
暴君的行军|行进时每隔一段距离震地并留下暗纹。`,`
魔力放出·无限|开启炉心，过载时追加两次远程冲击。
黑色极光·极限|立即充满NP。宝具扩大并引爆沿途残留，再回扫。
王之行军·终极|落脚留下裂纹，离开后也会自行爆发。`);
cards('kiyohime',`
沿途的足迹|追踪火沿途也能烧伤其他敌人。执念目标走过的路延迟起火。
您要去哪里？|与执念目标距离越远，追踪火越强。
我会找到您的|执念目标在650以内都能继续追踪。
请不要逃跑|目标远离时额外追击，靠近时每三轮也追击。
下一个|目标倒下后飞火转向，继承一半执念。
超级积极的跟踪者 A+|击中灼烧目标增伤并回收NP。
三昧之火|每次挥扇的追踪火由三团增至七团。
余烬|追踪火命中后留下野外火场，小心回头。
延烧|灼烧能传给相邻的敌人。
不肯熄灭的火|燃烧的目标倒下后点燃它倒下的位置。
焰色接吻 A|周期净化异常，近身爆出火环。
火势渐盛|持续灼烧同一个目标，火伤逐渐升高，入水归零。
变化 C|每10秒获得一层龙鳞，挡下一次直接伤害。
变化·火龙 C+|有鳞时加重灼烧，鳞甲破裂时喷火。|13
龙息|每三次挥扇喷出随朝向移动的扇形龙息。
蛇行|每四轮加速两秒，穿过轻敌时震开追兵。
蜕皮|遭受重击时留下引敌空壳并免伤，冷却15秒。
龙尾|每两轮横扫身后并击退追兵。
道成寺之钟|周期在执念目标处落钟困敌4秒，持续灼烧。
钟内之火|钟里的火逐次升温，钟散时向外爆开。|19
盘绕|宝具追打执念目标，在它身旁追加三轮火环。`,`
恋之火，生生不息|火焰寻找新目标，首次命中后还能跳向另一人。
道成寺再现|自动召钟，钟散后再向附近落下一口。
此身即是龙|周期进入龙化，连续喷吐龙息并缩短挥扇间隔。`);
cards('elizabeth',`
欢迎来到我的演唱会！|开唱前的吸引半径翻倍。观众也可能来得太多。
不许提前退场！|第一次离开会场的观众会被音波点名。
请坐到前排来|登场时将远处听众拉进前排，近处歌声更烈。
越唱越起劲|场内每击倒一人，本场多唱0.25秒。
安可！|谢幕时仍有观众，再唱2秒，听歌进度保留。
万人迷|本场观众越多，舞台越大。每人只计一次。
高音|每第三击飞出一道贯穿高音。
低音|每三击震动地面，打断地面普通敌人。
回音|谢幕时舞台发出回声，靠近树木、城墙或建筑时再响一次。
走音|每两击音符折向旁边，再震出一圈音浪。
共鸣|同一敌人反复听到歌声，自己也会向外发出音波。
龙之吐息|每五击向前发出强音，打断普通敌人。
属于我的舞台|开唱位置留下独立演唱的固定舞台。
聚光灯|每场演唱集中照顾一位观众，离场后仍追击。
恰赫季斯城的回廊|两侧拱门接力放出音波。
贵宾席|场内生命最多的敌人额外承受一轮歌声。
巡回演出|边唱边移动，每走一段路留下小舞台。
恰赫季斯之夜 B|每场开唱削弱附近敌人，受到更多伤害。
尾巴也要上场|每两次攻击向后甩尾，扫开追兵。
本小姐才不会认输|生命低于四成时紧急开唱驱散近敌，冷却25秒。
嗜虐的魅力 A|听得越久，敌人受到全队攻击越痛。`,`
世界巡回演唱会|每次谢幕留下能继续独自演唱的舞台。
私人演唱会|观众不超过三人时，原本分散的歌声集中到他们身上。
永不谢幕|还有观众就不停唱，听众会更急着逃走。`);
cards('jeanne',`
请站在我的身后|旗光折出两翼，侧向进攻也能拦下。
旗到，人到|追上扫出去的旗尾，免费再展一面。每旗限一次。
此处便是城门|站定0.55秒把旗留在原地4秒，再往前走仍能作战。
侧翼展开|横向经过旗面会将它拉长，最宽十身位。
一步也不让|每次截住进攻都加长下一道旗光的推进距离。
先我一步|挥旗末端射出窄光，先找远程敌人。
重整阵线|退回推出旗光的位置，扫开身后追兵。
晨祷|开局三颗星，展旗耗一星沿途回扫。每三击补一颗。
冲破包围|三个方向有敌人时展旗改成近身圆环，正面推进缩短。
两岸|远端也有一道窄旗相向夹扫。
旗帜不倒|未挡住进攻的旗到期后留下后方保护，最多两面。
敲响晨钟|每第三击在命中处敲钟，第二声追打原目标。
启示的方向|挥旗时额外照亮并攻击正在蓄势的敌人。
审视|连扫同一人显露进攻方向并减缓行动。
止步|每第六次挥旗，压住普通敌人起手。
仍有人在|首次低于四成生命时，沿来路向外推出三旗。每节点一次。
圣女的号召|周期性从两侧推出相向行进的旗。附近已获救的守军可随旗支援，无人可来时两面旗也会完整扫过战线。
无人掉队|拦截后落下光圈，踏入治疗，满血改为护旗。
护送至此|宝具结束后在最后的位置留下五秒地表保护。
不熄的祈祷|挥旗在旧旗处留下一束光，每四束一齐横扫。
再向前一步|旗光推出后下一击按旗宽扫出，退步时从原处发出。`,`
前线在此|每次推出旗光原地补一面。补旗不能再生。
全境钟鸣|宝具点亮最近三处旗迹，结束时三道光朝队长收拢。
孤身举旗|多展一面后旗，拦截后向另一侧释放。`);
cards('castoria',`
连起来试试|旧阵与杖尖连线伤敌。相距不足一身位则化为光环。
留一页|旧阵延迟一拍再扇扫一次。
随身工房|每两次补完，从肩边向最近威胁发出一束光。
页边空白|旧阵旁无人时，在主目标落点补完。
双份作业|每第三次在目标脚下额外画一道阵。
迟到的星星|杖光飞到尽头，等下一次补完沿途倒飞回来。
小小的偏差|扇光分成两弧，在远端交会爆开。近处覆盖变窄。
这次写大一点|前后两阵很近时合成大阵，击中周围所有目标。
这次写长一点|相邻两阵越远，补完越长，改为细线贯穿。
被追的时候才好用|补完时弹开追兵，无追兵则弹开贴身目标。
工房的门|补完挡一次普通飞弹，若未挡到则回收NP。
雨天练习|旧阵留下水镜。杖光经过水面会折射。
湖面的祝福|每两次补完掉一颗露珠，踩中充能，过期散为星光。
先借明天的|第四次挥杖多补一阵，随后空一拍，只护身边。
预习|周期提前在精英或远处敌人脚下写阵。
找到你了|连续锁定同一人，第四次从四个方向收束。
希望的接力|每四次补完，下一位攻击者多打一束星光。自己也能接。
一声余响|星盾消耗时最近补完的阵再次亮起并扫开敌人。
挂在杖尖|停步时收起旧阵，开始移动或一拍后向前展开。
漏了一笔|补完落空后，向最近的目标滑过去再补一次。
今天做到了|杖光与补完命中同一人，下次以它为圆心补完。`,`
卡文南 · 踏影|旧阵困住普通敌人的脚步，重敌的影子也承受一次补完。
斯普梅达 · 闪电|最近三处落笔连成闪电，阵位重合则集中落雷。
玛米亚德兹 · 大得有点过分|第三次补完改成巨大横扫。`);
cards('marie',`
另一边也来啦|白马对向再跑一匹，交会处震出蹄光。
请陪我一程|白马到达后陪跑，转弯前沿旧方向冲出，最多等两秒。
带上这首歌|每三枚音符留一枚在身边，白马带着歌声再冲一次。
王后的回礼|音符折返，沿回到身旁的路线穿过敌人。
路中央的百合|在白马路线中点留花，下一次从花上再唱。
一起散步|周期召来守护骑士，清开近处的轻敌。
舞伴交换|音符记录落点，白马经过附近时多冲出一道马影。
花瓣铺路|白马沿路再袭两侧，踏上花路解除减速。
还请让一让|音符把目标旁的两名轻敌推向两侧。
此刻请看着我|令有感知的远程怪短暂停手，否则在脚下再奏。
玻璃鞋跟|白马经过时，原地震出一圈蹄光。
迟到的掌声|每第四击，前三个落点各自回响。
踏水而过|白马沿路留下涟漪，在水面多响一次。
窗边的问候|白马起点发出额外音符。
神之恩宠|周期获一枚抵挡命中的花瓣。碎裂时向近敌反击。
舞会的空位|两名敌人之间开出空地，独处首领时落在它身边。
路过也好|宝具沿路留下花束。踩中回复，满血变为音符。
不必等我|白马改为追打最危险的敌人，放弃身前固定突围线。
盛装巡游|相邻两次马路相交，交点激起音浪。
最后一个音|目标死亡后多余音符改追下一人，无人时储存。
祝福传给你|受到治疗或释放宝具时，额外奏响一枚音符。`,`
百合巡礼|每两匹白马，反向重跑上一条路线。
整个春天都来了|最近三个终点的百合轮流随你歌唱。
赴约|锁定后离开，终点多一匹横穿白马。留下则并肩前冲。`);
cards('jalter',`
两面黑旗|再刺另一人并烙印。队长移动96或印满三层就炸开。
复仇回响|引爆时向最近的另一人射出咒矢。无人则追击原目标。
断罪引线|出手后，最近两枚咒印之间拉起一道伤敌黑线。
余烬不熄|引爆时在原地留下灰烬，减缓追兵并灼伤2秒。
逼近憎恨|朝敌人移动时，旗刺追加前方横扫。刺中带印者时再加一段。
别追了|背向有印的敌人撤离时，向身后冲出黑焰逼退追兵。
黑旗护身|走位引爆时凝成一面黑旗，能挡一次近身轻击。冷却8秒。
诅咒扩散|带印者死亡时给最近两名敌人烙印。传递的印不再扩散。
复仇者|敌人伤到队长后，给它刻两层印，回敬一记旗刺。冷却2秒。
双重烙印|每隔一次旗刺多刻一层。第二击就能引爆同一目标。
恶意集束|引爆前把附近轻敌拉向爆心，迟一拍震出第二圈火光。
自我回复·魔力|走位引爆后回收3 NP。0.8秒内限一次。
龙之魔女|每三击向最强敌人发出一道龙焰。对龙种再落一簇火。
终焉倒数|给咒印周围的敌人减速。印主落单时减速更久。
深渊回响|引爆后延迟0.35秒，原地再爆一次。
短暂之梦|每12秒内的首次走位引爆使队长无敌0.65秒。
旗帜余波|每两击向身后扫出短弧。弧中第一人也会被烙印。
凝视处刑|优先刺向层数最多的目标，刺中带印者追加伤害。
复仇审判|每三击在目标两侧各降一根黑桩，三点之间连线伤敌。
烧尽退路|宝具炸开的地方持续燃烧4秒，火柱每半秒再升起一次。
行刑者步伐|持续走动每0.8秒留下一簇咒火。首次踩中的敌人受伤并被烙印。`,`
黑旗游行|走位引爆所需距离减半。每次走位引爆都向身后横扫。
无尽复仇|每三击直接引爆所有咒印，在仍存活的目标上再刻一层。
焚身的圣女|立即充满NP。每次宝具后，黑焰追着最强敌人再爆三次。`);
// 重复选中直接修改招式行为。卡面仅展示本级新增效果。
const ranks={
 jalter:{
  1:['副旗再增加一面，能同时烙印三个目标。','副旗刺出后，会向队长当前位置回扫。'],
  4:['灰烬熄灭前再向外炸开一圈。','灰烬熄灭时还会向你脚下扫出一条火路。'],
  6:['退步时再向左右两侧轰出两道斜焰。','退步的黑焰命中时，给最近的追兵烙印。'],
  10:['每击都能多刻一层印。','第三击直接刻满三层，立刻引爆。']},
 medusa:{
  1:['视线向远处延伸90，扇面再向两边展开。','转身时旧朝向继续凝视0.8秒，最多保留两道。'],
  2:['每条锁链能同时拖走前两人。','拖曳结束时把目标甩向前方，再撞开一排敌人。'],
  3:['向第三名敌人出链。落单者会被三链齐击。','相邻链头之间绷起横链，横扫夹在中间的敌人。'],
  8:['回扫前，先在链尾震出一圈碎光。','回扫抵达身边时再震开贴身追兵。']},
 artoria:{
  2:['铁槌再分出两道斜风，把两侧敌人推开。','风压远端留下旋风，阻滞后续敌人。'],
  13:['强化斩同时向背后斩出一道短光。','强化斩向左右岔出两道剑光。'],
  17:['第二道光抵达后沿原路返回。','折返时追向你现在的位置，横移能扫开侧敌。']},
 alter:{
  3:['余震前先把周围敌人吸向爆心。','余震同时向四面冲出十字暗光。'],
  10:['踩爆时魔力向外扩散，震开更远的敌人。','踩爆后，前方四身位再生一处可引爆的暗纹。'],
  21:['行军落脚时向身后震出扇形暗刃。','每三步让第一和第三步的足迹连成暗沟。']},
 kiyohime:{
  1:['被追踪火擦过的敌人也会持续灼烧。','前一处脚印再次燃起，截住后排。'],
  7:['最外两团火在命中点炸开。','两团外火会各自跳往另一名敌人，留下灼烧。'],
  19:['收钟时向周围三人各弹出一团火。','落钟前将轻敌聚向钟心。']},
 elizabeth:{
  1:['迎宾时加一座侧舞台助唱，开场音浪更强。','谢幕后，侧舞台在原地回放歌声4秒。'],
  7:['高音分出两道侧音，一起贯穿。','三道高音在尽头各响起一声回音。'],
  13:['固定舞台散场时再响一圈谢幕音。','谢幕音从旧舞台向你所在的位置扫来。']},
 jeanne:{
  1:['旗光推出时，背后也扫出半圈短光。','推出之后，脚下留下两秒隔绝地表的光圈。'],
  6:['末端再射一束光，优先照顾另一名敌人。','两束窄光在命中的最后一人处溅开。'],
  12:['第二声过后，在身边再响第三声。','第三声与第一声落点连成一道震波。']},
 castoria:{
  1:['旧阵和杖尖的中点绽出一簇星光。','从中点向附近两名敌人各放一道星线。'],
  3:['肩上的阵每次补完都发出杖光。','肩阵向背后再放一束，优先迎击追兵。'],
  5:['每两次补完就在目标脚下再画一阵。','副阵绽放时放出一道星光连回你身边。']},
 marie:{
  1:['双马相遇后，交点再震出一圈蹄光。','一匹白马横穿交点，扫开两侧敌人。'],
  5:['路中央的百合能连唱两次。','唱完第二声，百合在原地绽开。'],
  12:['第四枚音符的落点也会回响。','四个落点依次连线，沿路响起乐声。']}
};
for(const [id,rs] of Object.entries(ranks))for(const [n,levels] of Object.entries(rs)){
 const q=pools[id][Number(n)-1];q.max=3;q.levels=[q.desc,...levels];
}
const tier=(m,n)=>m.cards[m.defId+'_'+n]||0;
const groundLife=(s,d)=>s.gear?.some(q=>q.id==='hearth')?d*1.4:d;
const D=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y),A=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),P=p=>({x:p.x,y:p.y}),
 shift=(p,a,r)=>({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r}),diff=(a,b)=>Math.acos(Math.max(-1,Math.min(1,Math.cos(a-b)))),
 dot=(a,b,t)=>(b.x-a.x)*Math.cos(t)+(b.y-a.y)*Math.sin(t),living=e=>e&&e.hp>0&&!e.retired,
 has=(m,n)=>!!m.cards[m.defId+'_'+n]||m.final===m.defId+'_'+n,
 now=(m,n)=>m.clock[n]||0;
function seg(p,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,u=Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(p.x-a.x-u*dx,p.y-a.y-u*dy);
}
function init(c,m){
 const hp=cfg[m.defId][2];m.hp=m.maxHp=hp;
 Object.assign(m,{clock:{},pending:[],areas:[],trail:[{...P(m),t:c.s.time}],marks:[],stars:0,petals:0,casts:0,walk:0,idle:0,straight:0,prior:c.s.party[0]?.angle||0,actionAt:-999,actionKind:'',aimAngle:0,speedMulHero:1,carry:[],roads:[],places:[],lilies:[],memory:[],chainLinks:[],gazes:[],started:c.s.time});
 m.clock.horse=c.s.time+1;
 if(m.defId==='jalter')m.jmarks=[];
}
function onPick(c,m,id){
 if(m.defId==='jeanne'&&has(m,8)&&id==='jeanne_8')m.prayers=3;
 if(m.defId==='medusa'&&has(m,1))m.unsealed=true;
 if(id===m.final&&['artoria_23','alter_23','medusa_24'].includes(id))m.np=100;
 if(id==='jalter_24')m.np=100;
 if(id===m.final)m.clock.temple=m.clock.bell=m.clock.furnace=0;
}
// 每个事件只碰撞一次。延时动作按原点和绝对时刻重建，不引用已消失的实体。
function kit(c,m,attackScale=1){
 const s=c.s,t=s.time,p=s.party[0],id=m.defId,h=n=>has(m,n),enemy=uid=>s.enemies.find(e=>e.uid===uid&&living(e)),
 color=cfg[id][3], R=m.rangeMul||1, W=G.O27World, attack=attackScale*m.atk*(m.power||1)*((s.cheerUntil||0)>t?1.22:1),
 np=v=>m.np=Math.min(100,Math.max(0,m.np+v*(m.npMul||1))),
 due=(key,d)=>{if(now(m,key)>t)return false;m.clock[key]=t+d;return true},
 near=(a,r,f)=>s.enemies.filter(e=>living(e)&&D(a,e)<=r+e.r&&(!f||f(e))).sort((e,b)=>D(a,e)-D(a,b)),
 fx=(kind,a,params={})=>{const f=c.fx(kind,{owner:m.uid,x:a.x,y:a.y,color,shape:'circle',radius:20,end:t+.28,...params});if(m.actionKind==='np'&&Number.isFinite(m.npAt)&&t-m.npAt>=0&&t-m.npAt<1.8&&f.end<t+.9)f.end=t+.9;return f},
 ray=(kind,a,b,w,l=.25,opts={})=>fx(kind,a,{shape:'line',x2:b.x,y2:b.y,width:w,angle:A(a,b),end:t+l,...opts}),
 later=(d,k,v)=>m.pending.push({at:t+d,k,...v,...(attackScale!==1?{attackScale}:{})}),
 push=(e,a,d)=>{if(!e.boss&&!e.retired){const x=d*(e.elite?.2:e.traits.heavy?.46:1);e.pullX=(e.pullX||0)+Math.cos(a)*x;e.pullY=(e.pullY||0)+Math.sin(a)*x}},
 stun=(e,d)=>{if(!e.boss)e.stunUntil=Math.max(e.stunUntil||0,t+(e.elite?Math.min(.22,d):d))},
 hit=(e,v,k,f)=>{if(!living(e))return 0;
 const bonus=(e.openUntil>t?1.19:1)*(e.obsessionUntil>t?1.12:1)*(e.charmUntil>t?1+e.audience*.32:1);
 return c.hit(e,v*attack*bonus,m,{origin:'hero',kind:k,reason:cfg[id][4],x:e.x,y:e.y,actionId:f?.actionId,fire:k==='fire'})},
 blast=(a,r,v,k='pulse',imp=0)=>{const f=fx(k,a,{radius:r,shape:'ring'}),xs=near(a,r);
 for(const e of xs){hit(e,v,k,f);if(imp)push(e,A(a,e),imp)}return xs},
 line=(a,b,w,v,k='light',limit=999,imp=0)=>{const f=ray(k,a,b,w),xs=near(a,D(a,b)+w,e=>seg(e,a,b)<=w/2+e.r).slice(0,limit);
 for(const e of xs){hit(e,v,k,f);if(imp)push(e,A(a,b)+(Math.sin(A(a,e)-A(a,b))<0?-1:1)*PI/2,imp)}return xs},
 fan=(a,angle,r,arc,v,k='sweep',imp=0)=>{const f=fx(k,a,{shape:'fan',angle,arc,radius:r}),xs=near(a,r,e=>diff(A(a,e),angle)<=arc/2||D(a,e)<20);
 for(const e of xs){hit(e,v,k,f);if(imp)push(e,A(a,e),imp)}return xs},
 area=(k,a,r,life,v=0,gap=1,extra={})=>{const z={k,...P(a),r,end:t+groundLife(s,life),next:t+gap,v:v*attackScale,gap,...extra};m.areas.push(z);const f=fx(k,a,{radius:r,end:z.end,shape:'ring'});if(z.trap)z.fxId=f.actionId;return z},
 cleanse=()=>{for(const field of ['slowUntil','poisonUntil','burnUntil','weakUntil','frailUntil'])p[field]=0},
 aim=(a,r)=>near(a,r)[0],strong=(a,r)=>near(a,r).sort((x,y)=>y.maxHp-x.maxHp)[0],
 mark=(key,a,n)=>{m[key].push(P(a));if(m[key].length>n)m[key].shift()},
 hold=(e,k,d)=>e[k]=Math.max(t+d,e[k]||0),
 urgent=e=>s.fx.some(f=>f.danger&&f.owner===e.uid&&f.hit>=t),
 buff=d=>s.cheerUntil=Math.max(s.cheerUntil||0,t+d);
 return {c,s,m,p,t,h,id,enemy,R,W,attack,np,due,near,fx,ray,later,push,stun,hit,blast,line,fan,area,cleanse,aim,strong,mark,hold,urgent,buff};
}
function rider(g,dt){
 const {m,p,t,s,due,aim,fx,ray,h,hold,hit,enemy,blast,push,near,area,np,line}=g;
 const a=p.angle||0;
 m.speedMulHero+=Math.min(.08,m.walk*.035);
 if(h(1)||h(22)){
  m.unsealed=true;
  const old=m.eyeAngle,wide=tier(m,1)>=2;
  const angle=m.eyeArc=h(11)?PI:(wide?PI*2/3:PI/2),r=m.eyeRange=(h(10)?520:260)+(wide?90:0);
  if(p===m)m.eyeAngle=a;
  else if(due('turnEye',.42)){
   // 队友瞄准威胁队长的扇区。短暂停留后再选方向，避免目标交替时反复转头。
   const candidates=near(m,r,x=>!x.boss&&!(x.eyeResist>t));
   let best=0;m.eyeAngle=a;
   const ranked=candidates.map(x=>({d:A(m,x),v:(x.elite?2:1)+(g.urgent(x)?5:0)+Math.max(0,3-D(p,x)/80)}));
   for(const q of ranked){
    let w=0;for(const other of ranked)if(diff(q.d,other.d)<=angle/2)w+=other.v;
    if(w>best){best=w;m.eyeAngle=q.d}
   }
   if(!best){const e=aim(m,r);if(e)m.eyeAngle=A(m,e)}
  }
  const da=m.eyeAngle??a;
  m.gazes=m.gazes.filter(z=>z.end>t);
  if(tier(m,1)>=3&&Number.isFinite(old)&&diff(da,old)>.28&&due('leftEye',.12)){
   m.gazes.push({...P(m),angle:old,end:t+.8});if(m.gazes.length>(h(22)?4:2))m.gazes.shift()
  }
  if(h(22)&&due('afterEye',.28)){m.gazes.push({...P(m),angle:da,end:t+.8});if(m.gazes.length>(tier(m,1)>=3?4:2))m.gazes.shift()}
  for(const e of s.enemies){
   if(!living(e))continue;
   const seen=(D(m,e)<=r&&diff(A(m,e),da)<=angle/2)||m.gazes.some(v=>t<v.end&&D(v,e)<=r&&diff(A(v,e),v.angle)<=angle/2);
   if(!seen){e.gaze=0;continue}
   e.gaze=Math.min(1,(e.gaze||0)+dt/1.2);
   if(e.boss){
    if(e.gaze>=1&&!(e.eyeResist>t)){e.eyeResist=t+6;e.eyeDelay=.35;hold(e,'slowUntil',.35);hit(e,h(13)?1.8:.45,'gaze');fx('gaze',e,{radius:e.r+8})}
    continue
   }
   if(e.elite&&h(13))hold(e,'slowUntil',.3);
   if(e.eyeResist>t)continue;
   if(!(e.stoneUntil>t))fx('gaze',e,{radius:e.r+6});
   if(e.elite){e.stoneUntil=t+(e.type==='shade'||e.type==='shadow'?.4:.8);e.eyeResist=e.stoneUntil+3}
   else hold(e,'stoneUntil',h(12)?3:.6);
  }
 }
 m.chainLinks=m.chainLinks.filter(z=>{
  const e=enemy(z.uid);if(!e||e.boss)return false;
  if(z.end<=t){
   if(tier(m,2)>=3){line(e,shift(e,a,143),48,.72,'chain',6,18);push(e,a,76)}
   return false;
  }
  const d=D(m,e),b=A(e,m);
  if(h(7)&&diff(a,z.angle)>1.05&&p.moving){push(e,z.angle,90);line(e,shift(e,z.angle,140),50,1.1,'chain',8,22);return false}
  if(e.traits.heavy&&p.moving)m.speedMulHero*=.97;
  if(d>68)push(e,b,Math.min(dt*345,(d-68)*.3));
  if(!(z.next>t)){ray('chain',m,e,4,.13,{target:e.uid});z.next=t+.11;
   if(p.moving)for(const q of near(e,30,v=>v!==e)){hit(q,.32,'chain');push(q,A(e,q),11)}
  }return true;
 });
 if((h(15)||h(23))&&due('temple',18))area('temple',m,148,8,.31,.55);
 if((h(20)&&m.walk>.65||m.rideUntil>t)&&due('ram',.25)){
  for(const e of near(m,m.rideUntil>t?97:55)){hit(e,m.rideUntil>t?.87:.4,'pegasus');if(!e.elite&&!e.boss){push(e,A(m,e),49);e.ramUntil=t+.32}}
 }
 if(m.rideUntil>t)m.speedMulHero+=.24;
}
function chain(g,e){
 const {m,p,t,h,aim,hit,near,push,hold,line,later,ray,R}=g;
 const r=(h(5)?600:300)*R;
 const targets=[e];let last=null;
 if(h(3)){
  const others=near(m,r,b=>b!==e);
  targets.push(others[0]||e);
  if(tier(m,3)>=2)targets.push(others[1]||e)
 }
 for(const target of targets){
  const angle=A(m,target),tip=shift(m,angle,r);
  const xs=near(m,r,b=>seg(b,m,tip)<16+b.r).slice(0,h(4)?11:3);
  const end=xs.length?P(xs.at(-1)):P(target),f=ray('chain',m,end,7,.24,{target:xs.at(-1)?.uid});
  for(const b of xs){
   if(h(6)&&!b.elite&&!b.boss)hold(b,'bindUntil',.72);
   const disabled=h(9)&&(b.stoneUntil>t||b.bindUntil>t||b.stunUntil>t);
   hit(b,disabled?2.1:1.25,'chain',f);
   if(!b.boss&&b.traits.fly&&b.height>0&&!b.fallAt&&!(b.stoneUntil>t)){g.c.crowd.altitude(b,0);hold(b,'lowUntil',1.2)}
   if(disabled&&!living(b))later(.08,'extra',{a:P(b)});
  }
  if(last&&tier(m,3)>=3&&D(last,end)>12)line(last,end,17,.41,'chain');
  last=end;
  if(h(8)){
   if(tier(m,8)>=2)g.blast(end,64,.37,'chain');
   later(.24,'back',{a:end,knd:'chain',v:.74,w:26,shock:tier(m,8)>=3})
  }
  const b=xs.find(x=>living(x)&&!x.boss);
  if(h(2))for(const q of xs.filter(x=>living(x)&&!x.boss).slice(0,tier(m,2)>=2?2:1)){
   if(!m.chainLinks.some(z=>z.uid===q.uid))m.chainLinks.push({uid:q.uid,angle:p.angle,end:t+.72})
  }
  if(b&&h(7)&&m.casts%3===0){line(b,shift(b,angle,140),50,.85,'chain',7,18);push(b,angle,86)}
 }
}
function saber(g,e){
 const {s,m,p,t,h,due,fan,near,aim,line,area,blast,later,np,W,c,buff,urgent,R}=g;
 const a=A(m,e),n=m.casts,close=near(m,125),move=dot(m,e,p.angle||0);
 let enhanced=n%(h(13)?2:3)===0||m.boost||m.furnace>t;
 m.boost=false;
 const r=(125+(h(1)?52:0)+(enhanced&&h(16)&&m.walk>.7?70:0))*R;
 const arc=h(12)&&close.length>=3&&due('ring',2)?TAU:PI*130/180;
 const xs=fan(m,a,r,arc,1.04,'light',h(1)?15:0);
 if(h(7)&&urgent(e))blast(e,46,.64,'light');
 if(h(4)&&n%2===0)fan(m,p.angle+PI,203,2.7,.7,'wind',56);
 if(h(6)&&close.length>=4&&due('storm',2))blast(m,158,.8,'wind',64);
 if(h(2)&&n%3===0){
  line(m,shift(m,a,335),115,.86,'wind',99,80);W.wind?.(c,m.x,m.y,225,a);
  if(tier(m,2)>=2)for(const d of [-1,1])line(m,shift(m,a+d*.61,264),71,.49,'wind',99,42);
  if(tier(m,2)>=3)area('wind',shift(m,a,304),115,1.7,.29,.5);
 }
 if(h(19)&&xs.length>=4)buff(4);
 if(enhanced){
  const b=shift(m,a,move<0&&p.moving?300:396);
  const ns=line(m,b,p.moving?93:142,1.14,'light',99,14);
  if(h(3))area('wind',shift(m,a,117),107,1.18,.27,.5);
  if(h(5))for(const q of s.drops)if(D(q,p)<360)Object.assign(q,P(p));
  if(h(14)&&Math.max(ns.length,xs.length)>=3)m.boost=true;
  if(tier(m,13)>=2)line(m,shift(m,a,-155),82,.63,'light');
  if(tier(m,13)>=3)for(const d of [-1,1])line(m,shift(m,a+d*.55,275),55,.48,'light');
  if(h(17)){
   const far=shift(m,a,570);
   later(.2,'line',{a:P(m),b:far,w:70,v:.68,knd:'light'});
   if(tier(m,17)>=2)later(.46,tier(m,17)>=3?'back':'line',{a:far,b:P(m),w:73,v:.54,knd:'light'});
  }
  if(h(20))np(4);
  if(h(22)&&m.furnace>t&&xs.length>=2)m.furnace+=.42;
  if(move<0&&p.moving)later(.29,'back',{a:b,w:75,v:.55,knd:'light'});
 }
}
function crack(g,z,chain){
 const {m,t,h,p,blast,later,area,np}=g;
 if(z.used)return;z.used=true;
 blast(z,78+z.n*10,.43*z.n,'black',27);
 if(h(3)){
  if(tier(m,3)>=2)for(const e of g.near(z,150))g.push(e,A(e,z),Math.min(64,D(e,z)));
  later(.23,'blast',{a:P(z),r:105,v:.53,knd:'black',cross:tier(m,3)>=3});
 }
 if(h(7)&&z.n>=2)area('court',z,130,4,.27,.62);
 if(h(11)&&chain)for(const q of m.marks)if(!q.used&&D(z,q)<175&&!q.trigger)q.trigger=t+.12;
}
function deposit(g,a,n=1){
 const {m,t,h,fx}=g;
 const z={...P(a),n,end:t+groundLife(g.s,h(2)?12:6),born:t};m.marks.push(z);
 if(m.marks.length>36)m.marks.shift();
}
function dark(g,e){
 const {m,t,p,R,h,line,blast,fan,near,np,W,c,later}=g,a=A(m,e),full=m.overload>t;
 const spent=h(15)?.08*m.np:0;
 if(spent)m.np-=spent;
 const r=(155+(h(6)?Math.min(m.straight*32,95):0)+(full?90:0)+spent*11+(h(17)?Math.min(90,near(m,150).length*12):0))*R;
 fan(m,a,r,2.56,1.45+spent*.07+(m.hardened?1.3:0),'black',9);
 m.hardened=false;
 line(m,shift(m,a,r+52),92,.46,'black');
 for(const z of m.marks)if(D(z,m)<r+48&&diff(A(m,z),a)<1.55)crack(g,z,true);
 const prior=m.marks.filter(z=>z.used&&D(z,e)<100);
 deposit(g,e,Math.min(3,1+prior.length));
 if(h(2))deposit(g,shift(m,a,68));
 if(h(1)){line(m,shift(m,a,330),34,.31,'black');np(2)}
 if(h(12)&&m.idle>=3)blast(m,188,.7,'black',24);
 if((h(13)||h(22))&&m.casts%8===0)m.overload=t+6;
 if(full)for(let i=0;i<(h(22)?3:1);i++)later(.1*(i+1),'line',{a:P(m),b:shift(m,a,415),w:73,v:.48,knd:'black'});
}
function flame(g,e){
 const {m,t,h,s,near,strong,enemy,fx,line,fan,area,later,blast,hold,mark,due,np}=g;
 const focus=enemy(m.fix)||e,candidates=near(m,320*g.R),n=m.casts;
 let count=h(7)?7:3;
 if(h(4)&&(n%3===0||D(m,focus)>m.priorRange))count++;
 m.priorRange=D(m,focus);
 for(let j=0;j<count;j++){
  const target=j===0||j>=3&&j%2===0?focus:candidates[j%candidates.length]||focus;
  let v=(j===0?.62:.31)*(target===focus?1+Math.min(12,m.focusTime||0)*.023+(h(2)?Math.min(.86,D(m,target)/470):0):1);
  if(h(6)&&target.scorch>t){v*=1.2;np(.54)}
  const a=shift(m,A(m,target)+PI/2,10*(j-count/2));
  const duration=.1+D(m,target)/1200+.035*j;
  g.ray('flame',a,target,7,duration,{target:target.uid,hit:t+duration});
  later(duration,'burn',{a,uid:target.uid,v,outer:tier(m,7)>=2&&(j===0||j===count-1)});
 }
 if(h(15)&&n%3===0||h(24)&&n%8<3)m.breath=t+1;
 if(h(16)&&n%4===0)m.snake=t+2;
 if(h(18)&&n%2===0)fan(m,g.p.angle+PI,151,2.8,.71,'flame',62);
 if((h(19)||h(23))&&due('bell',h(23)?6:13)){
  if(tier(m,19)>=3)for(const q of near(focus,190,x=>!x.elite&&!x.traits.heavy))g.push(q,A(q,focus),Math.min(99,D(q,focus)));
  area('bell',focus,99,4,.35,.5);
 }
}
function sing(g,e){
 const {m,t,h,s,near,hit,ray,fan,blast,line,hold,stun,due,urgent}=g,a=A(m,e),n=m.casts;
 if(D(m,e)<104)fan(m,a,124,2.5,1.15,'note');else hit(e,1.01,'note',ray('note',m,e,11));
 if(h(7)&&n%3===0)for(const d of (tier(m,7)>=2?[-.42,0,.42]:[0])){
  const b=shift(m,a+d,490);line(m,b,d?44:63,d?.51:1,'note');
  if(tier(m,7)>=3)g.later(.17,'blast',{a:b,r:107,v:.66,knd:'note'});
 }
 if(h(8)&&n%3===0)for(const b of blast(m,160,.52,'concert'))if(!b.height)stun(b,.45);
 if(h(10)&&n%2===0){const b=shift(e,a+PI/2,38);line(e,b,32,.35,'note');blast(b,75,.48,'note')}
 if(h(12)&&n%5===0)for(const b of fan(m,a,290,2.1,.99,'concert'))stun(b,.53);
 if(h(19)&&n%2===0)fan(m,g.p.angle+PI,160,2.7,.86,'note',42);
}
function concert(g,dt){
 const {s,p,m,t,h,near,hit,fx,hold,blast,ray,stun,area,due,push}=g;
 if(h(20)&&p.hp<p.maxHp*.4&&due('emergency',25)){blast(p,200,.8,'concert',62);m.show=null;m.clock.show=0}
 if(!m.show&&due('show',8)){
  m.show={id:g.c.uid(),at:t,live:t+1.5,end:t+5.5,count:0,base:P(m),tour:P(m),r:180*g.R};
  fx('concert',m,{radius:180*g.R,end:t+.65,shape:'ring'});
 }
 const z=m.show;if(!z)return;
 if(t<z.live){
  if(due('lure',.17))for(const e of near(m,z.r*(h(1)?2.7:1.35)))if(e.traits.sense&&!e.boss){e.lureX=m.x;e.lureY=m.y;hold(e,'lureUntil',.26);if(h(3)&&D(m,e)>97)push(e,A(e,m),18)}
  return
 }
 if(!z.open){z.open=true;
  if(tier(m,1)>=2){
   blast(m,z.r+18,.78,'concert');
   z.side=shift(m,p.angle+PI/2,130);area('stage',z.side,101,4,.28,.64)
  }
  if(h(13))area('stage',z.base,151,5,.32,.55,{fixed:true});
  if(h(15))for(const d of [-110,110])area('stage',shift(m,0,d),90,4,.23,.66);
  if(h(18))for(const e of near(m,228))hold(e,'openUntil',5);
 }
 z.r=(180+(h(6)?Math.min(130,z.count*6):0))*g.R;
 const inside=near(m,z.r);
 if(tier(m,1)>=3&&due('lure',.29))for(const e of near(m,z.r*1.82,x=>x.traits.sense&&!x.boss&&D(x,m)>z.r&&x.showId!==z.id)){
  e.lureX=m.x;e.lureY=m.y;hold(e,'lureUntil',.38)
 }
 if(t>=z.end){
  if(inside.length&&(h(24)||h(5)&&!z.encore)){z.end+=h(24)?.7:2;z.encore=true}
  else {
   if(h(9)){blast(m,z.r+30,.86,'concert');if(g.s.world.objects.some(o=>!o.broken&&Math.hypot(o.x-m.x,o.y-m.y)<150))blast(m,z.r,.54,'concert')}
   if(h(22))area('stage',m,192,7,.45,.53);
   if(tier(m,1)>=3&&z.side)area('stage',z.side,154,4,.47,.5);
   for(const e of s.enemies)if(e.showId===z.id)e.audience=0;
   m.show=null;m.clock.show=t+2.5;return;
  }
 }
 if(h(17)&&D(z.tour,m)>225){area('stage',m,104,3,.34,.53);z.tour=P(m)}
 const pulse=due('song',.5);
 if(pulse)fx('concert',m,{radius:z.r,shape:'ring'});
 const vip=h(16)?inside.reduce((b,e)=>!b||b.hp<e.hp?e:b,null):null;
 if(h(14)&&pulse){
  const spot=g.enemy(z.spot)||vip||inside[0];
  if(spot){z.spot=spot.uid;hit(spot,.51,'note',ray('note',m,spot,7))}
 }
 for(const e of inside){
  if(e.showId!==z.id){e.showId=z.id;e.listen=0;e.escaped=false;z.count++;if(e.traits.sense)stun(e,.1)}
  e.listen+=dt;e.audience=e.traits.sense?Math.min(1,e.listen/4):0;
  if(e.traits.sense&&!e.boss){if(e.listen>=2)hold(e,'fearUntil',h(24)?1.25:.45);else if(e.listen>=1)hold(e,'slowUntil',.32)}
  if(h(21))hold(e,'charmUntil',.7);
  if(pulse){
   const v=(.29+Math.min(4,e.listen)*.09)*(e.traits.sense?1:.52)*(e===vip?1.7:1)*(h(3)&&D(m,e)<100?1.5:1)*(h(23)&&inside.length<=3?2.1:1);
   hit(e,v,'concert');
   if(h(11)&&Math.floor(e.listen*2)%3===2)blast(e,68,.45,'note');
  }
 }
 for(const e of s.enemies)if(e.showId===z.id&&living(e)&&D(e,m)>z.r+e.r){
  e.audience=0;if(h(2)&&!e.escaped){hit(e,1.2,'note',ray('note',m,e,8));e.escaped=true}
 }
}
function makeFlag(g,at,extra=false){
 const {m,p,t,h,near,fx,blast}=g;
 const radius=h(1)?7*B:5*B;
 const z=m.flag={...P(at),angle:p.angle||0,width:radius,end:t+1.4,caught:false,extra,at:t,advance:0,reach:6*B};
 if(h(9)&&new Set(near(p,168).map(e=>Math.floor((A(p,e)+PI)/(PI/2))%4)).size>=3){blast(p,166,1.12,'sweep',36);z.reach=110}
 fx('flag',z,{shape:'ring',radius:36});
}
function launch(g,z,back=false){
 const {m,p,t,h,line,mark,fx,later,ray}=g,a=back?z.angle+PI:z.angle,b=shift(z,a,z.reach),v=z.caught?1.76:.91;
 line(z,b,z.width,v,'sweep',99,43);
 if(tier(m,1)>=2)g.fan(z,a+PI,132,PI,.65,'sweep',32);
 if(tier(m,1)>=3)g.area('safe',p,87,2);
 mark('places',z,3);
 if(h(2)&&!z.extra)m.beacon={...b,end:t+1.35};
 if(h(7))m.rally={...P(z),end:t+3,angle:a};
 if(h(8)&&m.prayers>0){m.prayers--;later(.23,'line',{a:b,b:P(z),w:z.width,v:.85,knd:'sweep'})}
 if(h(10))line(b,z,76,.79,'sweep',99,15);
 if(h(21))m.wide={...P(p),angle:a,width:z.width};
 if(h(22)&&!z.extra)m.fixed={...z,caught:false,extra:true,end:t+1.4};
}
function pennant(g,dt){
 const {p,m,t,h,near,blast,area,fan,due,line,mark,c,s}=g,a=p.angle||0;
 if(h(16)&&p.hp<=p.maxHp*.4&&m.lastNode!==Math.floor(t/72)){
  m.lastNode=Math.floor(t/72);
  for(let j=0;j<3;j++)fan(m.trail[Math.max(0,m.trail.length-1-j*5)]||p,a+PI*(j-1)*.56,192,PI,1.64,'sweep',42);
 }
 if(h(17)&&due('troops',9)){
  for(let d of [-1,1])line(shift(p,a+PI/2,d*204),p,128,1.25,'sweep',99,26);
  // 圣女号召：曾经被贞德救下且仍存活、正在营地的守军，响应到最近 2 人；无人时仅两旗照常扫过。
  const home=(s.world?.soldiers||[]).filter(z=>z.hp>0&&z.state==='home'&&z.jeanneSaved).sort((x,y)=>D(x,p)-D(y,p)).slice(0,2);
  if(home.length){
   for(const z of home){z.state='help';z.until=Math.max(z.until||0,t+8);z.calledAt=t}
   c.log('jeanneCall',{count:home.length,at:t});
  }
 }
 if(m.beacon&&m.beacon.end>t&&D(m.beacon,p)<40){m.beacon=null;makeFlag(g,p,true)}
 if(m.rally&&m.rally.end>t&&D(m.rally,p)<40&&diff(m.rally.angle,a)>2&&p.moving){blast(p,132,.91,'sweep',47);m.rally=null}
 if(m.fixed&&m.fixed.end<=t){const z=m.fixed;m.fixed=null;launch(g,z)}
 const z=m.flag;if(!z)return;
 if(z.caught)z.advance+=Math.max(0,dot(m.lastP||p,p,z.angle));
 if(diff(z.angle,a)>.12){if(!z.turn)z.turn=t+.15;if(t>=z.turn){z.angle=a;z.turn=0}}else z.turn=0;
 if(h(4)&&p.moving)z.width=Math.min(B*10,z.width+Math.abs(Math.sin(a-z.angle))*p.speed*dt);
 Object.assign(z,shift(p,z.angle,25));
 if(h(3)&&m.idle>=.55&&!z.extra){if(m.fixed)launch(g,m.fixed);m.fixed={...z,end:t+4,extra:true};m.flag=null;return}
 if(z.advance>=B*1.2||z.end<=t){
  if(h(11)&&!z.caught)m.rearguard=Math.min(2,(m.rearguard||0)+1);
  m.flag=null;launch(g,z,h(24)&&z.caught&&!z.rear);
 }
}
function banner(g,e){
 const {m,p,t,h,fan,near,aim,blast,urgent,hold,line,stun,later,mark}=g,n=m.casts,a=A(m,e);
 const xs=fan(m,a,148*g.R,PI,1.11,'sweep',10);
 if(h(6)){
  const first=near(m,395,x=>/bow|archer/i.test(x.type))[0]||e;
  const targets=[first];
  if(tier(m,6)>=2)targets.push(near(m,395,x=>x!==first)[0]||e);
  for(const q of targets){
   const beam=line(m,shift(m,A(m,q),406),38,.56,'sweep');
   if(tier(m,6)>=3&&beam.length)blast(beam.at(-1),71,.36,'light')
  }
 }
 if(h(12)&&n%3===0){
  blast(e,92,.58,'bell');later(.29,'bell',{uid:e.uid,a:P(e)});
  if(tier(m,12)>=2)later(.58,'thirdBell',{a:P(e)})
 }
 if(h(13)){let b=near(p,420,urgent)[0];if(b)blast(b,74,.72,'light')}
 if(h(14)&&e.uid===m.lastVictim){hold(e,'slowUntil',1.1);g.ray('light',e,shift(e,e.angle||0,125),4,.75)}
 if(h(15)&&n%6===0)for(const b of xs)stun(b,.72);
 if(h(20)){mark('memory',m.places.at(-1)||m,4);if(m.memory.length>=4){for(const b of m.memory)line(b,shift(b,a,266),92,.42,'light');m.memory=[]}}
 if(m.wide){let z=m.wide;m.wide=null;const o=diff(p.angle,z.angle)>2?z:m;line(o,shift(o,a,183),z.width,.93,'sweep')}
 if(h(8)&&n%3===0)m.prayers=(m.prayers||0)+1;
 if(n%3===0&&!m.flag)makeFlag(g,p);
}
function cast(g,e){
 const {m,p,t,h,fx,area,fan,near,aim,blast,hold,line,stun,later,mark,R,s,due,W}=g,n=m.casts,a=A(m,e);
 if(h(14)&&n%5===0){blast(m,125,1.06,'star',31);return}
 let old=m.rune||P(m);
 const b=shift(m,a,356*R);
 if(D(m,e)<=62)blast(m,68,.33,'star',21);
 const xs=line(m,b,26,.83,'star',3);
 if(h(6)&&m.tail)line(m.tail,m,27,.5,'star');
 m.tail=b;
 if(h(12)){
  s.mirrors??=[];
  if(s.mirrors.some(q=>seg(q,m,b)<q.radius&&q.end>t)||W?.water?.(m.x,m.y,s.world))line(m,shift(m,a+.24,366),53,.52,'star');
  s.mirrors.push({...P(old),end:t+3.5,radius:66});fx('mirror',old,{radius:66,end:t+3.5});
 }
 const at=aim(old,248),target=at||e,dist=D(old,m),angle=A(old,target);
 if(h(4)&&!at)old=P(e);
 let ys=[];
 if(h(19)&&!p.moving){m.stash={a:P(old),b:P(target),end:t+.64}}
 else if(h(24)&&n%3===0)ys=line(old,shift(old,angle,480),355,2.8,'star');
 else if(h(8)&&dist<75)ys=blast(old,242,1.18,'star');
 else if(h(9)&&dist>90)ys=line(old,shift(old,angle,357+dist),52,1.06,'star');
 else if(h(7)){for(const d of [-1,1])ys.push(...fan(old,angle+d*.47,287,1.13,.49,'star'));blast(shift(old,angle,225),72,.92,'star')}
 else ys=fan(old,angle,270,1.9,.71,'star');
 if(h(1)){
  dist<B?blast(m,107,.44,'star'):line(old,m,40,.72,'star');
  if(tier(m,1)>=2){
   const mid=shift(old,A(old,m),D(old,m)/2);
   blast(mid,84,.38,'star');
   if(tier(m,1)>=3)for(const q of near(mid,280).slice(0,2))line(mid,q,22,.31,'star');
  }
 }
 if(h(2))later(.26,'fan',{a:P(old),angle,r:235,arc:1.9,v:.48,knd:'star'});
 if(h(3)&&(tier(m,3)>=2||n%2===0)){
  line(m,e,37,.72,'star');
  if(tier(m,3)>=3){
   const q=near(m,315,x=>dot(m,x,p.angle)<0)[0];
   line(m,q||shift(m,p.angle,-255),37,.54,'star')
  }
 }
 if(h(5)&&n%(tier(m,5)>=2?2:3)===0){
  later(.63,'blast',{a:P(e),r:100,v:.81,knd:'rune'});
  if(tier(m,5)>=3)later(.63,'back',{a:P(e),w:46,v:.5,knd:'star'});
 }
 if(h(10)){const q=near(p,179,x=>dot(p,x,p.angle)<0)[0]||aim(p,64);if(q){stun(q,.57);blast(q,75,.42,'star',24)}}
 if(h(11)){if(m.door)g.np(1.5);m.door=true}
 if(h(13)&&n%2===0)area('dew',old,33,2,.6,3);
 if(h(14)&&n%5===4)blast(e,140,1.5,'rune');
 if(h(15)&&due('pre',5)){const q=g.strong(m,470);if(q)area('rune',q,110,1,.81,.6)}
 if(h(16)){m.locked=m.lastVictim===e.uid?(m.locked||1)+1:1;if(m.locked%4===0)for(let j=0;j<4;j++)line(shift(e,j*PI/2,156),e,21,.42,'star')}
 if(h(17)&&n%4===0)s.relay=true;
 if(h(20)&&!ys.length&&!m.stash)later(.22,'blast',{a:P(target),r:130,v:.7,knd:'star'});
 if(h(21)&&ys.some(q=>xs.includes(q)))m.rune=P(ys.find(q=>xs.includes(q)));else m.rune=P(m);
 m.past=P(old);mark('places',m.rune,3);fx('rune',m.rune,{radius:49,end:t+.72});
 if(h(22))for(const q of ys){if(q.boss||q.elite)g.hit(q,.71,'star');else hold(q,'bindUntil',.91)}
 if(h(23)&&m.places.length===3){
  if(D(m.places[0],m)<40)blast(e,78,1.28,'star');
  else m.places.forEach((q,i)=>line(q,m.places[i+1]||e,48,.59,'star'));
 }
 if(!ys.length&&D(old,target)>270)m.savedStar=true;
 else if(m.savedStar){blast(target,95,.77,'star');m.savedStar=false}
}
function horse(g){
 const {m,p,t,h,aim,strong,ray,mark,fx,later,near}=g;
 const past=m.trail.find(q=>q.t>=t-1.6)||m.trail[0]||p;
 let a=P(past),b=P(m),threat=aim(p,510),angle=D(a,b)<64?(threat?A(p,threat):p.angle):A(a,b);
 if(D(a,b)<64)a=shift(b,angle,-194);
 const target=strong(m,448);
 b=h(18)&&target?P(target):shift(b,angle,96);
 ray('horse',a,b,5,.24,{hit:t+.24});
 later(.24,'horse',{a,b,v:1.62,main:true,home:P(p),angle});
 if(h(1))later(.38,'horse',{a:b,b:a,v:.95});
 if(h(22)&&m.roads.length&&m.horses%2===1){const q=m.roads.at(-1);later(.55,'horse',{a:q.b,b:q.a,v:1.4})}
 if(h(19)&&m.roads.length){
  let q=m.roads.at(-1);
  for(let i=0;i<=24;i++){
   let pt=shift(a,A(a,b),D(a,b)*i/24);
   if(seg(pt,q.a,q.b)<36){g.blast(pt,143,1.12,'bloom');break}
  }
 }
 m.horses=(m.horses||0)+1;m.roads.push({a,b});if(m.roads.length>3)m.roads.shift();
}
function melody(g,e){
 const {m,p,t,h,line,ray,hit,hold,mark,stun,push,near,blast,due,aim,urgent}=g,n=m.casts;
 const ys=near(e,163,b=>b!==e),a=P(e);
 hit(e,.81+(m.savedNotes||0)*.27,'note',ray('note',m,e,7));m.savedNotes=0;
 for(let j=0;j<2;j++){
  let q=ys[j]||e;
  if(h(20)&&!living(q))q=aim(m,367);
  if(!q){m.savedNotes=Math.min(3,(m.savedNotes||0)+1);continue}
  hit(q,.25,'note',ray('note',a,q,5));if(h(4))line(q,m,16,.19,'note');
  if(h(7))m.note=P(q);
 }
 if(e.traits.sense&&n%3===0){stun(e,.2);push(e,A(m,e)+PI/2,22)}
 if(h(3))m.notes=Math.min(4,(m.notes||0)+1);
 if(h(6)&&due('knight',4))blast(p,127,.97,'bloom',51);
 if(h(9))ys.slice(0,2).forEach((q,i)=>push(q,A(m,e)+PI*(i-.5),44));
 if(h(10)){const q=near(m,410,x=>x.traits.sense&&urgent(x)&&!x.boss)[0];if(q)stun(q,.42);else blast(e,48,.41,'note')}
 if(h(12)){
  if(n%4===0){
   if(tier(m,12)>=2)m.memory.push(a);
   for(const [i,q] of m.memory.entries()){
    blast(q,90,.62,'note');
    if(i&&tier(m,12)>=3)line(m.memory[i-1],q,37,.44,'note')
   }
   m.memory=[]
  }else mark('memory',a,3)
 }
 if(h(16)&&due('dance',2)){let q=near(p,152);if(q.length>1)blast(shift(q[0],A(q[0],q[1]),D(q[0],q[1])*.5),110,.84,'bloom',40);else if(e.boss)blast(shift(e,p.angle,32),105,.94,'bloom')}
 if(m.lilies.length){
  const j=h(23)?n%m.lilies.length:0,q=m.lilies[j];line(q,aim(q,450)||e,25,.65,'note');
  if(q.uses&&--q.uses===0){
   if(tier(m,5)>=3)blast(q,112,.59,'bloom');
   m.lilies.splice(j,1)
  }
 }
 if(h(21)&&p.hp>m.lastLife)line(m,e,20,.88,'note');
 m.lastLife=p.hp;
}
// 咒印锁定敌人，但以队长落印时的脚点测量位移。被击倒后记住最后坐标，落在地上仍可引爆。
// 印记与延时动作只存值，读档后通过 uid 重新找到敌人。
function jMark(g,e,stacks=1,inherited=false){
 const {m,p,t,h,fx}=g;
 if(!living(e))return;
 let z=m.jmarks.find(v=>v.uid===e.uid);
 if(!z){
  if(m.jmarks.length>=12)return;
  z={uid:e.uid,...P(e),origin:P(p),born:t,end:t+2.4,stacks:0,inherited,threshold:h(22)?48:96};
  m.jmarks.push(z);
 }
 if(!inherited)z.inherited=false;
 z.stacks=Math.min(3,z.stacks+stacks);
 fx('curse',e,{target:e.uid,radius:16+z.stacks*3,end:t+.22,shape:'ring',stacks:z.stacks});
 return z
}
function jDetonate(g,z,cause){
 const {m,p,t,h,enemy,near,blast,line,later,area,hit,ray,due,np,fx,push}=g;
 const i=m.jmarks.indexOf(z);if(i<0)return;
 m.jmarks.splice(i,1);
 const e=enemy(z.uid),at=P(e||z),r=81+z.stacks*13,step=cause==='step';
 const power=(.54+.31*z.stacks)*(cause==='timeout'?.65:1);
 // 线路与爆心分开结算。超时只在落点产生弱爆，不奖励位移。
 if(step){
  line(z.origin,p,52,.48,'curseLine');
  if(h(7)&&due('darkGuard',8)){m.blackGuard=1;fx('ward',p,{radius:54})}
  if(h(12)&&due('refund',.8))np(3);
  if(h(16)&&due('dream',12)){p.invUntil=Math.max(p.invUntil||0,t+.65);fx('ward',p,{radius:88,end:t+.65})}
  if(h(22))g.fan(p,A(p,z.origin),168,2.6,.51,'curse',31);
 }
 if(h(11)){
  for(const b of near(at,146,x=>!x.boss&&!x.elite&&!x.traits.heavy))push(b,A(b,at),Math.min(74,D(at,b)));
  later(.18,'blast',{a:at,r:115,v:.35,knd:'curseBurst'});
 }
 blast(at,r,power,'curseBurst');
 if(h(2)){
  const b=near(at,230,q=>q!==e)[0]||e;
  if(living(b))hit(b,.47,'curse',ray('curse',b===e?shift(at,0,42):at,b,7));
 }
 if(h(4))area('brand',at,89,2,.21,.45,{ash:true});
 if(h(15))later(.35,'blast',{a:at,r:r+12,v:.51,knd:'curseBurst'});
}
function jStrike(g,e){
 const {m,p,s,h,line,ray,hit,near,fan,blast,enemy,later,hold,t}=g,a=A(m,e),n=m.casts;
 const old=m.jmarks.find(q=>q.uid===e.uid);
 let stacks=h(10)&&(tier(m,10)>=2||n%2===0)?2:1;
 if(tier(m,10)>=3&&n%3===0)stacks=3;
 const toward=h(5)&&p.moving&&dot(p,e,p.angle)>0;
 // 在主刺伤害前写入印记，保证击杀低血量普通敌人后仍能炸到后排。
 jMark(g,e,stacks);
 hit(e,1.03+(old&&h(18)?.44:0),'curse',ray('curse',m,e,11,.19,{target:e.uid}));
 if(toward){
  fan(m,a,291*g.R,2.15,.68,'curse',14);
  if(old)later(.14,'fan',{a:P(m),angle:a,r:291*g.R,arc:2.15,v:.47,knd:'curse'});
 }
 if(h(1)){
  const others=near(m,270*g.R,x=>x!==e);
  for(let j=0;j<(tier(m,1)>=2?2:1);j++){
   const b=others[j]||e,tip=P(b);
   if(b!==e)jMark(g,b);
   hit(b,.46,'curse',ray('curse',b===e?shift(b,a,58):m,b,7,.21,{target:b.uid}));
   if(tier(m,1)>=3)later(.22,'jReturn',{a:tip});
  }
 }
 if(h(17)&&n%2===0){
  const b=near(p,165,x=>dot(p,x,p.angle)<0)[0];
  if(b)jMark(g,b);
  fan(p,p.angle+PI,165,PI,.57,'curse',26);
 }
 if(h(13)&&n%3===0){
  const q=g.strong(m,390)||e;
  line(m,q,59,.76,'curseLine');
  if(q.traits.dragon)blast(q,84,.6,'curseBurst');
 }
 if(h(19)&&n%3===0){
  const l=shift(e,a-PI/2,115),r=shift(e,a+PI/2,115);
  for(const b of [l,r])blast(b,76,.53,'curseBurst');
  line(l,r,43,.58,'curseLine')
 }
 if(h(3)&&m.jmarks.length>=2){
  const points=m.jmarks.map(v=>enemy(v.uid)||v).sort((x,y)=>D(m,x)-D(m,y));
  line(points[0],points[1],43,.57,'curseLine')
 }
 if(h(23)&&n%3===0){
  const before=m.jmarks.slice();
  for(const z of before)jDetonate(g,z,'final');
  for(const z of before)jMark(g,enemy(z.uid));
 }else for(const z of m.jmarks.slice())if(z.stacks>=3)jDetonate(g,z,'full');
}
function jTick(g){
 const {m,p,t,h,near,hit,ray,enemy,hold,blast,area,due,fan,line,s}=g;
 if(h(9)){
  const loss=s.damageLog?.at(-1);
  if(loss&&loss.time>=m.started&&loss.time!==m.avenged){
   m.avenged=loss.time;
   const source=enemy(loss.uid);
   if(source&&due('revenge',2)){
    jMark(g,source,2);hit(source,.91,'curse',ray('curse',m,source,9,.25));
   }
  }
 }
 for(const z of m.jmarks.slice()){
  const e=enemy(z.uid);if(e)Object.assign(z,P(e));
  z.threshold=h(22)?48:96;
  if(z.stacks>=3)jDetonate(g,z,'full');
  else if(D(p,z.origin)>=z.threshold)jDetonate(g,z,'step');
  else if(t>=z.end)jDetonate(g,z,'timeout');
  else if(h(14)&&!(z.nextSlow>t)){
   z.nextSlow=t+.16;
   const xs=near(z,101,q=>!q.boss);
   for(const b of xs)hold(b,'slowUntil',b===e&&xs.length===1?.62:.24)
  }
 }
 if(h(6)&&p.moving&&m.jmarks.some(z=>dot(p,z,p.angle)<0)&&due('retreat',.65)){
  const xs=fan(p,p.angle+PI,179,2.1,.54,'curse',35);
  if(tier(m,6)>=2)for(const d of [-1,1])xs.push(...line(p,shift(p,p.angle+PI+d*.97,221),43,.34,'curseLine'));
  if(tier(m,6)>=3)jMark(g,xs.filter(living).sort((x,y)=>D(x,p)-D(y,p))[0]);
 }
 if(h(21)&&p.moving&&due('curseTrail',.8))area('brand',p,50,2.5,0,.3,{trap:true});
}
function release(g,e){
 const {c,m,p,id,s,t,h,near,line,blast,fan,fx,W,area,later,cleanse,hold,ray,buff,np}=g;
 const a=id==='medusa'?(p.angle||0):A(m,e),o=P(m),b=shift(o,a,842);
 m.npCount=(m.npCount||0)+1;m.np=0;m.actionAt=t;m.actionKind='np';m.aimAngle=a;m.npAt=t;m.readyAt=null;
 G.CS?.Motion23?.signal?.(s,m,2);
 c.log('np',{hero:id,by:m.uid,reason:cfg[id][5]});
 if(id==='jalter'){
  for(const z of m.jmarks.slice())jDetonate(g,z,'np');
  const center=P(e);
  fx('curseBurst',center,{radius:198,hit:t+.28,end:t+.28,shape:'ring'});
  later(.28,'jNoble',{a:center,uid:e.uid});
  if(h(24))for(let i=1;i<=3;i++)later(.28+i*.45,'jHunt',{a:center,uid:e.uid});
 }else if(id==='medusa'){
  // 队长亲自冲刺，队友只让天马探路。分段撞停，伤害证据和渲染均取真实终点。
  const mount=m===p?m:{...o,r:14,uid:m.uid};
  const dx=Math.cos(a),dy=Math.sin(a);
  for(let i=0;i<50;i++){
   const ox=mount.x,oy=mount.y,stop=c.move(mount,dx*10,dy*10);
   if(stop||(mount.x-ox)*dx+(mount.y-oy)*dy<.01)break;
  }
  const end=P(mount);
  if(D(o,end)>1)line(o,end,100,4.2,'pegasus',999,46);
  blast(end,160,1.7,'pegasus',38);
  if(h(21))for(let i=1;i<=2;i++)later(i*1.25,'pony',{});
  if(h(24))m.rideUntil=t+6;
 }else if(id==='jeanne'){
  p.invUntil=t+2.6;cleanse();c.heal(6);m.prayUntil=t+2.6;
  fx('ward',p,{radius:145,end:t+2.6,shape:'ring'});s.friendlyWard=t+2.6;
  if(h(23))for(const q of m.places){area('safe',q,144,2.6);later(2.6,'back',{a:q,w:116,v:1.52,knd:'light'})}
 }else if(id==='castoria'){
  cleanse();m.stars=2;buff(6);fx('ward',p,{radius:112,end:t+2.1});
 }else if(id==='marie'){
  c.heal(18);cleanse();
  for(let i=0;i<3;i++){const q=m.roads[i];later(.1+i*.18,'horse',q?{...q,v:1.5}:{a:shift(m,a+i,220),b:shift(m,a+i,-220),v:1.5})}
  blast(m,475,2.6,'bloom');if(h(17))area('bouquet',m,35,6);
  if(h(21))blast(e,90,1,'note');
 }else if(id==='elizabeth'){
  blast(m,427,4.9,'concert');
  area('stage',m,265,3.1,.62,.72);
 }else if(id==='kiyohime'){
  for(const z of line(o,b,194,5.18,'fire'))g.stun(z,.7);
  m.breath=t+1.25;
  if(h(21))for(let j=1;j<=3;j++)later(.39*j,'coil',{uid:e.uid,a:P(e)});
 }else{
  const dark=id==='alter',knd=dark?'black':'light';
  let w=dark?202:231;
  if(dark&&(h(20)||h(23))){w+=h(23)?110:0;if(h(20))for(const q of m.marks)if(!q.used){q.used=true;w+=17}}
  w=Math.min(w,410);
  const charge=ray(knd,o,b,6,.4,{hit:t+.4});charge.end=charge.hit;later(.4,'beam',{a:o,b,w,knd,dark,angle:a});
 }
}
function runEvent(g,z){
 const {m,p,s,h,t,c,aim,near,enemy,hold,ray,W,line,blast,hit,fx,area,later,np,mark}=g;
 const a=z.a,b=z.b;
 switch(z.k){
 case 'jReturn':return line(a,p,35,.33,'curseLine');
 case 'jNoble':{
  const spot=a;
  blast(spot,198,6.3,'curseBurst',35);
  if(h(20))area('brand',spot,139,4,.34,.5);
  return
 }
 case 'jHunt':return blast(g.strong(m,715)||enemy(z.uid)||a,137,1.31,'curseBurst');
 case 'line':return line(a,b,z.w,z.v,z.knd);
 case 'blast':{
  blast(a,z.r,z.v,z.knd);
  if(z.cross)for(const ang of [0,PI/2])line(shift(a,ang,-152),shift(a,ang,152),38,.19,'black');
  return;
 }
 case 'fan':return g.fan(a,z.angle,z.r,z.arc,z.v,z.knd);
 case 'footprint':{
  if(Number.isFinite(a.x+a.y))deposit(g,a);
  return;
 }
 case 'extra':{let e=aim(a,346);if(e)line(m,e,22,1,'chain');return}
 case 'bell':return blast(enemy(z.uid)||a,56,.95,'bell');
 case 'thirdBell':blast(m,125,.66,'bell');if(tier(m,12)>=3)line(m,a,62,.5,'bell');return;
 case 'back':line(a,m,z.w,z.v,z.knd);if(z.shock)blast(m,88,.27,'chain',27);return;
 case 'pony':{const e=g.strong(m,532);if(e)line(m,shift(m,A(m,e),615),83,2.3,'pegasus',99,30);return}
 case 'coil':return blast(enemy(z.uid)||a,124,1.32,'fire');
 case 'burn':{
  let q=enemy(z.uid)||((h(5)||h(22))&&aim(a,551));if(!q)return;
  if(h(1))for(const e of near(a,D(a,q),x=>x!==q&&seg(x,a,q)<x.r+15)){
   hit(e,.21,'flame');if(tier(m,1)>=2)hold(e,'scorch',1.6)
  }
  if(z.outer){
   blast(q,66,.22,'flame');
   if(tier(m,7)>=3){
    const b=near(q,225,x=>x!==q)[0];
    if(b){hit(b,.22,'flame',ray('flame',q,b,6));hold(b,'scorch',2)}
   }
  }
  hit(q,z.v,h(8)?'fire':'flame');hold(q,'scorch',3);
  if(h(22)){let e=near(q,193,x=>x!==q)[0];if(e){hit(e,.38,'flame',ray('flame',q,e,10));hold(e,'scorch',3)}}
  return
 }
 case 'horse':{
  const xs=line(a,b,65,z.v,'horse',999,19);if(xs.length>=10)c.record('她绕了远路');
  if(!z.main)return;
  const mid=shift(a,A(a,b),D(a,b)/2);
  if(h(1)){
   blast(mid,75,.77,'bloom');
   if(tier(m,1)>=2)later(.31,'blast',{a:mid,r:115,v:.51,knd:'bloom'});
   if(tier(m,1)>=3)later(.46,'horse',{a:shift(mid,z.angle-PI/2,195),b:shift(mid,z.angle+PI/2,195),v:.86});
  }
  if(h(2))m.escort={a:z.angle,end:t+2};
  if(h(3)&&m.notes){line(a,b,115,m.notes*.3,'note');m.notes=0}
  if(h(5)){
   mark('lilies',mid,3);
   m.lilies.at(-1).uses=tier(m,5)>=2?2:1;
  }
  if(h(23))mark('lilies',b,3);
  if(h(7)&&m.note&&seg(m.note,a,b)<132){const e=aim(m.note,350);if(e)line(m.note,e,54,.91,'horse')}
  if(h(8)){m.path={a,b,end:t+groundLife(s,2)};line(a,b,140,.42,'bloom')}
  if(h(11))blast(z.home,131,.69,'bloom',45);
  if(h(13))for(const q of [a,mid,b])blast(q,73,W.water?.(q.x,q.y,s.world)?.81:.42,'bloom');
  if(h(14)){const e=aim(a,431);if(e)line(a,e,22,.65,'note')}
  if(h(24)){let angle=z.angle+(D(z.home,p)>42?PI/2:0);line(shift(z.home,angle,-210),shift(z.home,angle,212),76,1.5,'horse')}
  return
 }
 case 'beam':{
  const xs=line(a,b,z.w,z.dark?7.8:7.55,z.knd);
  for(let i=0;i<6;i++){let q=shift(a,z.angle,i*123);W.breakAt?.(c,q.x,q.y,z.w*.46,z.angle,'hero')}
  if(!z.dark){
   np((h(20)?20+Math.min(28,xs.length*2):9)+(h(23)?48:0));if(h(23))m.boost=true;
   const len=h(21)?groundLife(s,8):1.5;
   m.path={a,b,w:z.w,end:t+len};ray('light',a,b,29,len);
   later(.67,'back',{a:b,w:103,v:1.15,knd:'light'});
  }else{
   if(h(8)||h(23)){let n=0;for(const q of m.marks)if(seg(q,a,b)<z.w&&!q.used){crack(g,q,true);n++}
    later(.51,'blast',{a:xs.length?P(xs.at(-1)):shift(a,z.angle,245),r:175,v:1.5+.46*n,knd:'black'})}
   if(h(19)||h(23)){later(.47,'back',{a:b,w:136,v:2.04,knd:'black'});np(12)}
  }
  return
 }
 }
}
function zones(g){
 const {m,p,s,t,h,area,blast,hold,near,hit,push,np,c,fx}=g;
 m.areas=m.areas.filter(z=>{
  if(z.end<=t){
   if(z.k==='brand'&&z.ash&&tier(m,4)>=2){
    blast(z,113,.42,'curseBurst');
    if(tier(m,4)>=3)g.line(z,p,55,.38,'curseLine')
   }
   if(z.k==='bell'){
    if(h(20))blast(z,143,1.51,'fire');
    if(tier(m,19)>=2)for(const e of near(z,260).slice(0,3)){hit(e,.48,'flame',g.ray('flame',z,e,8));hold(e,'scorch',2)}
    if(h(23)&&!z.copy){const q=g.aim(z,220);if(q)g.later(.1,'secondBell',{a:P(q)})}
   }
   if(z.k==='dew')blast(z,118,.72,'star');
   if(z.k==='stage'&&z.fixed&&tier(m,13)>=2){
    blast(z,z.r+45,.77,'concert');
    if(tier(m,13)>=3)g.line(z,m,108,.8,'concert');
   }
   return false
  }
  if(z.k==='safe'&&D(p,z)<z.r)p.safeUntil=t+.1;
  if(['dew','bless','bouquet','wish'].includes(z.k)&&D(p,z)<z.r+13){
   if(z.k==='dew')np(6);
   else if(z.k==='bless'){if(p.hp<p.maxHp)c.heal(5);else m.rearguard=Math.min(2,(m.rearguard||0)+1)}
   else if(z.k==='wish'){np(5);m.boost=true}
   else if(p.hp<p.maxHp)c.heal(8);else blast(p,145,1,'bloom');
   return false
  }
  if(z.trap){
   const b=g.aim(z,z.r);
   if(!b)return true;
   jMark(g,b);blast(z,z.r,.46,'curseBurst');
   const f=s.fx.find(v=>v.actionId===z.fxId);if(f)f.end=t;
   return false
  }
  if(z.next>t||!z.v)return true;
  z.next=t+z.gap;
  const xs=near(z,z.r);
  for(const e of xs){
   hit(e,z.v,z.k);
   if(z.ash&&!e.boss)hold(e,'slowUntil',.56);
   if(z.k==='temple'){
    if(h(16)&&e.traits.blood)c.heal(e.boss?.41:.81);
    np(h(17)?1.5:.18);if(h(23))z.end=Math.max(z.end,t+4)
   }
   if(z.k==='bell'){if(!e.elite&&!e.boss)hold(e,'bindUntil',.62);hold(e,'scorch',1)}
   if(z.k==='wind'){hold(e,'slowUntil',.57);push(e,A(z,e),13)}
  }
  if(z.k==='bell'&&h(20))z.v+=.07;
  if(z.k==='court'&&D(z,m)<z.r)np(2);
  return true;
 });
}
function tick(g,dt){
 const {p,m,s,t,h,near,enemy,hold,hit,aim,strong,area,fx,blast,fan,ray,line,push,stun,due,np,cleanse,later,W,c}=g;
 const a=p.angle||0;
 m.walk=p.moving?m.walk+dt:0;m.idle=p.moving?0:m.idle+dt;
 m.straight=p.moving&&diff(a,m.prior)<.32?m.straight+dt:0;m.prior=a;m.speedMulHero=1;
 if(due('sample',.075)){m.trail.push({...P(p),t});if(m.trail.length>27)m.trail.shift()}
 const ready=m.pending.filter(z=>z.at<=t);m.pending=m.pending.filter(z=>z.at>t);
 for(const z of ready)if(z.k==='secondBell')area('bell',z.a,100,4,.36,.5,{copy:true});else runEvent(z.attackScale?kit(c,m,z.attackScale):g,z);
 zones(g);
 if(m.defId==='medusa')rider(g,dt);
 if(m.defId==='jalter')jTick(g);
 if(m.defId==='jeanne'){
  if(!m.raised){makeFlag(g,p);m.raised=true}
  pennant(g,dt);
  if(m.prayUntil>t){if(due('pray',.55))c.heal(2.2)}
  else if(m.prayUntil){if(h(19))area('safe',p,138,5);m.prayUntil=0}
 }
 if(m.defId==='alter'){
  if(h(4)&&p.moving&&due('armor',.15))for(const e of near(p,48))push(e,A(p,e),20);
  if((h(21)||h(24))&&p.moving&&due('march',.42)){
   blast(p,73,.48,'black');deposit(g,p);
   if(tier(m,21)>=2)fan(p,a+PI,153,1.96,.39,'black');
   if(tier(m,21)>=3){
    m.marching=(m.marching||0)+1;
    if(m.marching%3===1)m.foot=P(p);
    if(m.marching%3===0)line(m.foot,p,82,.72,'black');
   }
  }
  if(h(12)&&m.idle>=2&&due('silent',.17))for(const e of near(m,155))hold(e,'slowUntil',.3);
  if(h(14)&&m.overload&&m.overload<=t){
   if(m.np<=dt*8){m.np=0;m.overload=0}
   else{m.np-=dt*8;m.overload=t+dt*.5}
  }
  if(h(18)&&m.marks.length>=2&&due('sun',6)){
   const z=m.marks[0],ns=m.marks.filter(q=>D(z,q)<232&&!q.used);
   for(const q of ns)q.used=true;fx('black',z,{radius:65,end:t+2});later(2,'blast',{a:P(z),v:1.6+ns.length*.42,r:194,knd:'black'});
  }
  const target=h(9)&&s.enemies.length<7?strong(m,450):null;
  for(const q of m.marks){
   if(q.used)continue;
   if(target&&D(target,q)>8)Object.assign(q,shift(q,A(q,target),dt*133));
   const stepped=h(10)&&p.moving&&D(q,m)<48&&t-q.born>.23;
   if(stepped&&tier(m,10)>=2){
    blast(q,154,.31,'black',40);
    if(tier(m,10)>=3)later(.15,'footprint',{a:shift(q,a,4*B)});
   }
   if(q.trigger<=t||stepped||h(24)&&t-q.born>1.37)crack(g,q,true);
  }
  m.marks=m.marks.filter(q=>q.end>t&&!q.used)
 }
 if(m.defId==='artoria'){
  if((h(15)||h(22))&&due('furnace',h(22)?12:16))m.furnace=t+(h(22)?8:4);
  if(h(10)&&due('wish',10))for(const d of [60,132,204])area('wish',shift(p,a,d),27,5);
  if(h(11)&&!m.pride&&p.hp<p.maxHp*.4){m.pride=t+6;np(45)}
  if(h(24)&&due('wind',.4)){blast(m,130,.39,'wind',26);for(const q of s.drops)if(D(q,m)<285)Object.assign(q,P(p))}
  if(h(16)&&m.walk>.75)np(dt*1.71);
  if(h(21)&&m.path?.end>t&&seg(p,m.path.a,m.path.b)<97){
   m.speedMulHero+=.17;p.safeUntil=t+.12;
   if(due('path',.5)){line(m.path.a,m.path.b,173,.44,'light');for(const q of s.drops)if(seg(q,m.path.a,m.path.b)<115)Object.assign(q,P(p))}
  }
  if(h(8)||h(9))for(const f of s.fx)if(f.danger&&f.hit<t&&f.hit>t-.06&&m.evaded!==f.actionId&&!(p.hitAt>=f.hit-.05)&&D(p,f)<270){
   m.evaded=f.actionId;
   if(h(8)&&p.moving)m.boost=true;
   const e=enemy(f.owner);if(h(9)&&e&&due('counter',.42))line(m,e,42,.88,'light')
  }
 }
 if(m.defId==='kiyohime'){
  let z=enemy(m.fix),r=h(3)?650:390;
  if(!z||D(z,m)>r){
   if(m.fix)m.focusTime=h(5)?(m.focusTime||0)*.5:0;
   z=strong(m,320*g.R);m.fix=z?.uid||0;
  }
  if(z){hold(z,'obsessionUntil',.22);m.focusTime=(m.focusTime||0)+dt;
   if(h(1)&&due('trail',.8)){
    later(.42,'blast',{a:P(z),r:49,v:.33,knd:'fire'});
    if(tier(m,1)>=3&&m.ember)later(.67,'blast',{a:m.ember,r:61,v:.32,knd:'fire'});
    m.ember=P(z);
   }
  }
  if(h(11)&&due('kiss',11)){cleanse();blast(m,132,1,'fire')}
  if(h(13)&&due('scale',10))m.scales=1;
  if(m.snake>t){m.speedMulHero+=.26;if(due('slip',.3))blast(m,50,.24,'flame',32)}
  if(m.breath>t&&due('breath',.24))fan(m,a,251,1.9,.5,'fire');
  if(due('burn',.55))for(const e of s.enemies)if(living(e)&&e.scorch>t){
   if(W.water?.(e.x,e.y,s.world)){e.scorch=0;e.heat=0;continue}
   e.heat=(e.heat||0)+1;hit(e,.103+(h(12)?Math.min(.5,e.heat*.026):0)+(h(14)&&m.scales?.09:0),'burn');
   if(h(9))for(const q of near(e,42,x=>!(x.scorch>t)))hold(q,'scorch',1.4)
  }
 }
 if(m.defId==='elizabeth')concert(g,dt);
 if(m.defId==='marie'){
  if(due('horse',2.4))horse(g);
  if(h(15)&&due('petal',13))m.petals=1;
  if(m.escort&&(t>=m.escort.end||diff(a,m.escort.a)>.68)){line(m,shift(m,m.escort.a,285),78,1.27,'horse');m.escort=null}
  if(m.path?.end>t&&seg(p,m.path.a,m.path.b)<77)p.slowUntil=0;
 }
 if(m.defId==='castoria'&&m.stash&&(m.stash.end<=t||p.moving)){fan(m,p.moving?a:A(m,m.stash.b),259,1.88,.89,'star');m.stash=null}
 m.lastP=P(p);
}
function step(c,dt){
 const {s}=c,t=s.time;
 if(s.mirrors)s.mirrors=s.mirrors.filter(q=>q.end>t);
 for(const m of s.party){
  const g=kit(c,m),{id,h,aim,strong,p,np,near,R,urgent}=g;
  tick(g,dt);
  np(dt*(id==='medusa'&&!m.unsealed?3.1:2.6));
  const [interval,reach]=cfg[id];
  if(m.np>=99.999&&s.enemies.length){
   const b=strong(m,715);
   if(b){
    m.readyAt??=t;
    if(id!=='jeanne'||t-m.readyAt>=2||aim(p,75)||near(p,360,urgent).length){
     release(g,b);m.clock.atk=Math.max(now(m,'atk'),t+.32);continue
    }
   }
  }
  if(now(m,'atk')>t||!s.enemies.length)continue;
  let r=reach*R;if(id==='medusa'&&h(5))r*=2;
  if(id==='artoria'&&h(1))r+=51;
  let e=aim(m,r);
  if(id==='artoria'&&h(7))e=near(m,r,urgent)[0]||e;
  if(id==='kiyohime')e=g.enemy(m.fix)||e;
  if(id==='jalter'&&h(18)){
   const z=m.jmarks.filter(q=>g.enemy(q.uid)&&D(q,m)<=r).sort((a,b)=>b.stacks-a.stacks)[0];
   if(z)e=g.enemy(z.uid);
  }
  if(!e)continue;
  const n=++m.casts;
  // 恐惧仅作用于本次真正出手的普攻，延时命中沿用发招时的倍率。
  const strike=m.weakUntil>t?kit(c,m,.85):g;
  if(m.weakUntil)m.weakUntil=0;
  m.actionAt=t;m.actionKind='attack';m.aimAngle=A(m,e);
  m.clock.atk=t+interval*(m.cdMul||1)*(m.overload>t||m.pride>t||id==='kiyohime'&&h(24)&&n%8<3?.69:1);
  if(s.relay){g.line(m,e,25,.68,'star');s.relay=false}
  ({medusa:chain,artoria:saber,alter:dark,jeanne:banner,kiyohime:flame,elizabeth:sing,castoria:cast,marie:melody,jalter:jStrike})[id](strike,e);
  if(m.echoEvery&&n%m.echoEvery===0)g.later(.17,'line',{a:P(m),b:P(e),v:1,w:51,knd:'echo'});
  m.lastVictim=e.uid;
 }
}
function block(c,source,amount,meta={}){
 const s=c.s,p=s.party[0],t=s.time;
 if(meta.ground)return p.safeUntil>t;
 if(meta.touch&&p.touchBlockUntil>t||p.blockUntil>t||source?.ramUntil>t)return true;
 function accept(){if(!meta.touch)p.blockUntil=t+.39;else p.touchBlockUntil=t+.39;return true}
 for(const m of s.party)if(m.defId==='jeanne'){
  const g=kit(c,m),a=source?A(p,source):p.angle;
  for(const z of [m.flag,m.fixed]){
   if(!z||z.end<=t||D(p,z)>z.width*.75)continue;
   const d=diff(a,z.angle);if(d>(has(m,1)?2.28:1.47)&&!has(m,24))continue;
   z.caught=true;z.rear=d>PI*.5;g.fx('ward',p,{radius:59});
   if(has(m,5))z.reach+=94;
   if(has(m,18))g.area('bless',p,32,2);
   return accept()
  }
  if(m.rearguard&&diff(a,p.angle)>1.5){m.rearguard--;return accept()}
 }
 for(const m of s.party)if(m.stars>0){
  m.stars--;const g=kit(c,m);
  if(has(m,18))g.blast(m.past||p,134,.96,'star',52);
  g.fx('ward',p,{radius:71});return accept()
 }
 for(const m of s.party)if(m.petals>0){m.petals--;kit(c,m).blast(p,125,1.38,'bloom');return accept()}
 for(const m of s.party){
  const g=kit(c,m),{h,due,blast,near}=g;
  if(m.defId==='jalter'&&m.blackGuard&&source&&D(source,p)<89&&amount<=10){
   m.blackGuard=0;g.fx('ward',p,{radius:62});return accept()
  }
  if(m.defId==='castoria'&&m.door&&source&&!source.elite&&!source.boss&&D(source,p)>110){m.door=false;return accept()}
  if(m.defId==='artoria'&&h(18)&&m.np>=12&&due('armored',7)){m.np-=12;return accept()}
  if(m.defId==='alter'&&h(4)&&source&&D(source,p)<85&&amount<=10&&due('heavy',3)){if(h(16))m.hardened=true;return accept()}
  if(m.defId==='kiyohime'){
   if(m.scales){m.scales=0;if(h(14))blast(m,111,1.07,'fire');return accept()}
   if(h(17)&&amount>=7&&due('peel',15)){for(const e of near(p,156,x=>!x.boss)){e.lureX=p.x;e.lureY=p.y;e.lureUntil=t+1.5}g.cleanse();g.fx('ward',p,{radius:32,end:t+1.5});return accept()}
  }
 }
 const idol=s.party.find(m=>m.defId==='elizabeth'&&!m.saved);
 if(idol&&amount>=(p.shield||0)+p.hp){idol.saved=true;p.hp=Math.max(1,p.maxHp*.1);p.invUntil=t+1.65;kit(c,idol).blast(p,141,1,'concert',55);return true}
 return false
}
function onDeath(c,e){
 for(const m of c.s.party){
  const {h,id,t,np,blast,fx,W}=kit(c,m);
  if(id==='jalter'){
   const z=m.jmarks.find(q=>q.uid===e.uid);
   if(z){
    Object.assign(z,P(e));z.dead=true;
    if(h(8)&&!z.inherited){
     const g=kit(c,m);
     for(const b of g.near(e,185).slice(0,2))jMark(g,b,1,true);
    }
   }
  }
  if(id==='medusa'){
   if(h(14)&&e.stoneUntil>t)blast(e,86,.69,'gaze');
   for(const z of m.areas)if(z.k==='temple'&&D(e,z)<z.r){
    if(h(18))z.r+=7;if(h(19)&&e.traits.blood)z.end+=.8;
   }
  }
  if(id==='kiyohime'&&h(10)&&e.scorch>t)W.ignite(c,e.x,e.y,47,'hero');
  if(id==='elizabeth'&&h(4)&&m.show&&e.showId===m.show.id&&m.show.live<=t)m.show.end+=.25;
  if(id==='artoria'&&h(19)&&e.elite)c.s.cheerUntil=t+4;
  if(id==='alter'&&h(5)&&m.marks.some(q=>D(q,e)<115)){np(2);fx('star',e,{radius:16})}
 }
}
G.O27Heroes={init,onPick,onDeath,step,block,pools,finals};
})(window);
