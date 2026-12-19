const fs=require('fs'),sharp=require('sharp'),crypto=require('crypto'),path=require('path');
const dir=__dirname+'/../',out=dir+'fast/';
fs.mkdirSync(out,{recursive:true});
const files=[
  "assets/banner_torn.png",
  "assets/bestiary.png",
  "assets/brazier.png",
  "assets/bridge.png",
  "assets/cart_wreck.png",
  "assets/church_far.png",
  "assets/column_ruin.png",
  "assets/dead_tree.png",
  "assets/dragon.png",
  "assets/fgo/orleans/map_orleans_101.png",
  "assets/motion23/alter.png",
  "assets/motion23/alter26.png",
  "assets/motion23/artoria.png",
  "assets/motion23/artoria26.png",
  "assets/motion23/castoria.png",
  "assets/motion23/castoria26.png",
  "assets/motion23/elizabeth.png",
  "assets/motion23/jalter.png",
  "assets/motion23/jeanne.png",
  "assets/motion23/jeanne26.png",
  "assets/motion23/kiyohime.png",
  "assets/motion23/kiyohime26.png",
  "assets/motion23/marie.png",
  "assets/motion23/medusa.png",
  "assets/motion23/medusa26.png",
  "assets/orleans.png",
  "assets/portraits/alter.png",
  "assets/portraits/artoria.png",
  "assets/portraits/castoria.png",
  "assets/portraits/elizabeth.png",
  "assets/portraits/jalter.png",
  "assets/portraits/jeanne.png",
  "assets/portraits/kiyohime.png",
  "assets/portraits/marie.png",
  "assets/portraits/medusa.png",
  "assets/props.png",
  "assets/ruin_arch.png",
  "assets/stone_wall.png",
  "assets/village.png"
];
const data={},stamp=buf=>crypto.createHash('sha256').update(buf).digest('hex');
function put(id,b,ext='webp'){
 const h=stamp(b),src=id+'.'+h.slice(0,12)+'.'+ext;
 fs.writeFileSync(out+src,b);
 return {src:'fast/'+src,size:b.length,hash:h}
}
global.window={CS:{}};require(dir+'js/data/motion23.js');
const {frames23:db,frames26:fix}=window.CS;
async function pack(id){
 const frames={},queue=[];
 for(let [tag,list] of Object.entries(db[id])){
  if(['before','v24','reach'].includes(tag))continue;
  frames[tag]=[];
  for(let n=0;n<list.length;n++){
   const corrected=fix[id]?.[tag]?.[n],src=id+(corrected?'26':'');
   if(!corrected&&!list[n])continue;let [l,t,w,h,px,py]=corrected||list[n];queue.push({tag,n,l,t,w,h,px,py,src})
  }
 }
 const decoded={};
 for(let src of new Set(queue.map(f=>f.src)))decoded[src]=await sharp(dir+'assets/motion23/'+src+'.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
 let x=2,y=2,row=0,W=1184;
 for(let f of queue.sort((a,b)=>b.h-a.h)){
  if(x+f.w+2>W){y+=row+4;x=2;row=0}
  f.x=x;f.y=y;frames[f.tag][f.n]=[x,y,f.w,f.h,f.px,f.py];x+=f.w+4;row=Math.max(row,f.h)
 }
 let H=y+row+2,raw=Buffer.alloc(W*H*4);
 for(let f of queue){
  const {data:b,info}=decoded[f.src];if(f.l+f.w>info.width||f.t+f.h>info.height)throw Error(id);
  for(let j=0;j<f.h;j++){let o=((f.t+j)*info.width+f.l)*4;b.copy(raw,((f.y+j)*W+f.x)*4,o,o+f.w*4)}
 }
 let asset=sharp(raw,{raw:{width:W,height:H,channels:4}});
 const b=await asset.clone().webp({lossless:true,effort:4}).toBuffer();
 const decodedWebp=await sharp(b).ensureAlpha().raw().toBuffer();
 for(let j=0;j<raw.length;j+=4)if(raw[j+3]!==decodedWebp[j+3]||raw[j+3]&&raw.readUInt32LE(j)!==decodedWebp.readUInt32LE(j))throw Error('pixels '+id);
 data[id]={...put(id,b),frames};
}
(async()=>{
 await Promise.all(Object.keys(db).map(pack));
 let world=[];
 for(let file of files){
  if(file.includes('motion23'))continue;
  let id=path.basename(file,'.png'),b=fs.readFileSync(dir+file);
  if(file.includes('/portraits/')){data['face_'+id]=put('face_'+id,await sharp(b).webp({quality:90,smartSubsample:true}).toBuffer());continue}
  if(file.includes('map_orleans')){data.map=put('map',await sharp(b).resize(1280).webp({quality:84,smartSubsample:true}).toBuffer());continue}
  world.push(id);
  data[id]=b.length>20000?put(id,await sharp(b).webp({quality:93,smartSubsample:true,effort:5}).toBuffer()):{src:file,size:b.length,hash:stamp(b)}
 }
 fs.writeFileSync(__dirname+'/manifest.json',JSON.stringify({world,assets:Object.fromEntries(Object.entries(data).sort(([a],[b])=>a<b?-1:1))})+'\n');
 console.log(Object.entries(data).map(([id,v])=>id+'='+Math.round(v.size/1000)).join(' '));
})()
