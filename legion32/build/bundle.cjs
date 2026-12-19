const fs=require('fs'),crypto=require('crypto'),assert=require('assert'),path=require('path'),zlib=require('zlib');
const base=__dirname+'/../',out=base,read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
const manifest=require('./manifest.json'),files=Object.keys(manifest.assets),m=manifest.assets;
const scripts=require('./scripts.json');
const digest=b=>crypto.createHash('sha256').update(b).digest();
const build=(name,s)=>{
 new Function(s);
 const hash=digest(s),src='fast/'+name+'.'+hash.toString('hex').slice(0,12)+'.js';
 fs.writeFileSync(out+src,s);
 const size=zlib.gzipSync(s).length;
 return {src,sri:'sha256-'+hash.toString('base64'),size}
};
fs.mkdirSync(out+'fast/',{recursive:true});
const fx=scripts.filter(f=>f.startsWith('allfx/')).map(f=>read(base+f)).join('\n;\n');
manifest.fx=build('effects',fx);

const group=scripts.filter(f=>!f.startsWith('allfx/')).map(f=>read(out+f)).join('\n;\n');
const main=build('play','window.fastManifest='+JSON.stringify(manifest)+';\n'+read(out+'boot.js')+'\n;'+group);
const styles=read(out+'style.css').replaceAll('assets/fgo/orleans/map_orleans_101.png',m.map.src)+read(__dirname+'/load.css');
const doc=read(__dirname+'/shell.html').replace('{{styles}}',()=>styles).replace('{{map}}',m.map.src).replace('{{play}}',main.src).replace('{{sri}}',main.sri);
for(const asset of Object.values(m))assert.equal(digest(fs.readFileSync(out+asset.src)).toString('hex'),asset.hash,asset.src);
fs.writeFileSync(out+'index.html',doc);
console.log(main.src,manifest.fx.src);
