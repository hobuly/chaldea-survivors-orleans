// One shared queue for both renderers. Progress is measured in PNG bytes.
(() => {
  'use strict';
  const files = [
 [
  "assets/banner_torn.png",
  1136,
  "d46eae8cfb566339185ae4db507894352efc1811ee06d7241ff25e3b9d5ad3d1"
 ],
 [
  "assets/bestiary.png",
  2679051,
  "790137b5b223c7277c07432d151e291aa99e49917562e3dd2f5a3ae6422fc71d"
 ],
 [
  "assets/brazier.png",
  1101,
  "a1e281ee8e07d64b1d94037521d45ed6089504a571849a92f2f242ac813f208c"
 ],
 [
  "assets/bridge.png",
  2276833,
  "eee18e80e4e68b3b333075be5cc0f7184f661e4b02670ef546404a4275cae78a"
 ],
 [
  "assets/cart_wreck.png",
  1375,
  "50073739b7b6ecb2c18cb182d7bcabc66f78e00a359f87ab99de9789925b4036"
 ],
 [
  "assets/church_far.png",
  3057,
  "c0451c8b0b1d33861aeb23fb76b7f9e4405a9bc1a02fc3a5e095c9cb768b4c9f"
 ],
 [
  "assets/column_ruin.png",
  1160,
  "a2d971bb4520c595b380715d2bc64d0284e8c27ee38f3e1bd075046c5b52ab8f"
 ],
 [
  "assets/dead_tree.png",
  1739,
  "974e755a09126e8daf8110ea571a44fd37eef5c14524f23bfac039c9b64eff27"
 ],
 [
  "assets/dragon.png",
  9758,
  "05e6abcbaa338d92d19b64d355fed91e07d19fd43e4439b03a17061e4314adfb"
 ],
 [
  "assets/fgo/orleans/map_orleans_101.png",
  3736303,
  "d3c46da7c188f8a1f943e37d4997cb6e9f530568b2c0a6354aeadebcb6095524"
 ],
 [
  "assets/motion23/alter.png",
  971785,
  "6ba45a8d88ff7e159ea05274037cbfae4741bc27b399bd88218ea452c7003178"
 ],
 [
  "assets/motion23/alter26.png",
  334574,
  "252508ae4949e0f3468da13d9911a0316ca761cbc8c744ca2a8034a97cd3e5fe"
 ],
 [
  "assets/motion23/artoria.png",
  776958,
  "510aff688d6aec39778d07fd3f834edfafec93fadabcf16e2f4bff47911375dd"
 ],
 [
  "assets/motion23/artoria26.png",
  578225,
  "0ed3b828f485d7b310bbab21fbb4cfff0abfba96f5d52e54560275cb518d7ca2"
 ],
 [
  "assets/motion23/castoria.png",
  945563,
  "7e40c4ef1409dd4f45ff07337e0b976599fba7ae11052ba1df44843ee012e842"
 ],
 [
  "assets/motion23/castoria26.png",
  513890,
  "0d5a21a8197e183bd3e8c9448242d7aca1eb543b398da2fbc5d85711ee06c699"
 ],
 [
  "assets/motion23/elizabeth.png",
  1131772,
  "3738f74fd38d8b59d2d6ccccd0a969f285682978f9765edb5eae548d38214116"
 ],
 [
  "assets/motion23/jalter.png",
  1153030,
  "766fe9fee94c4b63c51a9a175cb177a51ecd73fe033fad7d5d1ded3baa1a5e27"
 ],
 [
  "assets/motion23/jeanne.png",
  1594342,
  "57139b55acf6939a589b593e658665462959c3739cb580a8da6be9e3254a5511"
 ],
 [
  "assets/motion23/jeanne26.png",
  615850,
  "2ef8d7564ce3ea152cc0a1752aec27b3224e275502c7fa44b33193ddd49a8aa0"
 ],
 [
  "assets/motion23/kiyohime.png",
  1021452,
  "8f6c9077e6ad868536932525ed9a7dc35a6dd98689388058c77393b05a0a1729"
 ],
 [
  "assets/motion23/kiyohime26.png",
  351058,
  "526572d7f5b57748b0946ce6b2c10628ac4597d05de35689be157041d71e104d"
 ],
 [
  "assets/motion23/marie.png",
  800968,
  "43df4b3cd229c3707e55b20f1583515432d249b911352ceb55becb44ab9abfc1"
 ],
 [
  "assets/motion23/medusa.png",
  1620631,
  "dc09f754a9ac8e12ce7de1e1cd985356b605a2652582621207cec84dae406267"
 ],
 [
  "assets/motion23/medusa26.png",
  605342,
  "f52dff6a7deffadb84e86c69c489782cff476554ecc60e28a022a17144864e60"
 ],
 [
  "assets/orleans.png",
  2396748,
  "2a2aba2d60dc7e2574634f31ba9f54a08075e006f625e2bd4bd99e69a763e5ee"
 ],
 [
  "assets/portraits/alter.png",
  32937,
  "841cecd1477c07d92e3322b14e3e7d0b6851fefc660afa7d2e3fdbd5026078b9"
 ],
 [
  "assets/portraits/artoria.png",
  36226,
  "2ecd28628b35497880262057930a4e3249efc2eb591264e3511f981e43aa540f"
 ],
 [
  "assets/portraits/castoria.png",
  38647,
  "c1992ff22cb8b4a4535dae7cf986f04b9b447804c55b28fbf854de24cc90c5f3"
 ],
 [
  "assets/portraits/elizabeth.png",
  40633,
  "0cb5131566c6fddef7c2a8769d83a5e77d5d558596a3c30898aa67260f45bdea"
 ],
 [
  "assets/portraits/jalter.png",
  140601,
  "1f94a28cbc383c358f7711e7cf6874b61534e5c3f850b6b78824fdb43088af7d"
 ],
 [
  "assets/portraits/jeanne.png",
  32563,
  "a75b4d46274cfa56cf1f8e28d4cc96044418d1602d016db2207fd3267e24bdb0"
 ],
 [
  "assets/portraits/kiyohime.png",
  38314,
  "74de216ebf8328d0cb3cc0338635d27f50fd5b14ecd64c3038faac2187e78e31"
 ],
 [
  "assets/portraits/marie.png",
  39381,
  "87cda40604f08f950c16c07ee3c899e202eb43b81a1c2dae5d687b06afb58951"
 ],
 [
  "assets/portraits/medusa.png",
  37690,
  "89fdc32b253ca1fbf9317e65fbc43dd8623a617895629db5260516edc4435b79"
 ],
 [
  "assets/props.png",
  2415224,
  "1f8ebc0c3850453acece0b5485f482e2b33ccdba1fe986e469db8531912916f6"
 ],
 [
  "assets/ruin_arch.png",
  1512,
  "ae2f418e74f99647a53b09c5b592e17e36eeeed490112a7cde7fcf0ba0cb8ccf"
 ],
 [
  "assets/stone_wall.png",
  1400,
  "c88c1095987416a8a8083eee33b5ab4d1678475210e48dcc4dc41d3a74f4a4b9"
 ],
 [
  "assets/village.png",
  2466580,
  "b796a0c55abf797471224528dd31d1ae2ec1f331e6b410cb9cd347705368e4bb"
 ]
];
  const $ = id => document.getElementById(id);
  const total = files.reduce((n,r)=>n+r[1],0);
  const entries = files.map(([path,size,digest])=>({path,size,digest,loaded:0,attempt:0}));
  const images = new Map(), urls = new Map();
  const local = location.protocol==='file:';
  const wait = ms=>new Promise(done=>setTimeout(done,ms));
  const map = 'assets/fgo/orleans/map_orleans_101.png';
  let finish;
  const ready = new Promise(done=>{finish=done});
  const text = (id,s)=>{if($(id))$(id).textContent=s};
  const mb = n=>(n/1000000).toFixed(1);
  const isOptional = f=>f.path===map||f.path.startsWith('assets/portraits/');
  function progress(){
    const loaded=entries.reduce((n,f)=>n+f.loaded,0);
    const done=images.size, pct=done===entries.length?100:Math.min(99,Math.floor(loaded*100/total));
    $('download').value=pct;
    text('percent',pct+'%');
    text('bytes',mb(loaded)+' / '+mb(total)+' MB');
    text('count','已就绪 '+done+' / '+entries.length);
    const retrying=entries.find(f=>f.busy&&f.attempt>1);
    text('stage', retrying?'正在重试 '+retrying.path.split('/').pop():loaded===total?'正在检查图片':'正在加载游戏资源');
  }
  function fetchPNG(f){
    return new Promise((resolve,reject)=>{
      const xhr=new XMLHttpRequest();
      const src=f.attempt===1?f.path:f.path+'?retry='+Date.now();
      xhr.open('GET',src);xhr.responseType='arraybuffer';
      let timer;
      function arm(){clearTimeout(timer);timer=setTimeout(()=>xhr.abort(),22000)}
      xhr.onprogress=e=>{
        arm();
        f.loaded=Math.min(e.loaded,f.size);progress();
      };
      xhr.onloadend=()=>clearTimeout(timer);
      xhr.onabort=()=>reject(Error('下载超时'));
      xhr.onerror=()=>reject(Error('网络中断'));
      xhr.onload=()=>{
        if(xhr.status!==200)return reject(Error('服务器响应 '+xhr.status));
        if(!xhr.response||xhr.response.byteLength!==f.size)return reject(Error('文件不完整'));
        resolve(xhr.response)
      };
      arm();xhr.send();
    });
  }
  async function verify(bytes,f){
    const h=new Uint8Array(bytes,0,8);
    if(h.join(',')!=='137,80,78,71,13,10,26,10')throw Error('图片格式错误');
    if(window.crypto?.subtle){
      const digest=await crypto.subtle.digest('SHA-256',bytes);
      const hex=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
      if(hex!==f.digest)throw Error('文件校验失败');
    }
  }
  function openImage(src){
    return new Promise((resolve,reject)=>{
      const im=new Image();
      const timer=setTimeout(()=>end(false),18000);
      function end(ok){
        clearTimeout(timer);im.onload=im.onerror=null;
        if(!ok||!im.naturalWidth||!im.naturalHeight)return reject(Error('图片解码失败'));
        resolve(im);
      }
      im.onload=()=>end(true);im.onerror=()=>end(false);im.src=src
    });
  }
  async function bounded(task){
    let timer;
    try{
      return await Promise.race([task,new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(Error('图片解码超时')),15000);
      })])
    }finally{clearTimeout(timer)}
  }
  async function load(f){
    let src=f.path, blob, image;
    if(!local){
      const bytes=await fetchPNG(f);
      await verify(bytes,f);
      blob=new Blob([bytes],{type:'image/png'});
      src=URL.createObjectURL(blob);
    }
    try{
      try{
        image=await openImage(src);
        // A rejected decode() is not fatal when the loaded image can actually be drawn.
        if(image.decode)try{await bounded(image.decode())}catch{
          const probe=document.createElement('canvas');probe.width=probe.height=1;
          probe.getContext('2d').drawImage(image,0,0,1,1);
        }
      }catch{
        if(!blob||!window.createImageBitmap||isOptional(f))throw Error('图片解码失败');
        try{image=await bounded(createImageBitmap(blob))}catch{throw Error('图片解码失败')}
      }
      images.set(f.path,image);
      if(isOptional(f))urls.set(f.path,src);
      f.loaded=f.size;f.error=null
    }finally{
      if(blob&&!urls.has(f.path))URL.revokeObjectURL(src);
    }
  }
  async function batch(pending){
    $('retry').hidden=true;$('partial').hidden=true;$('info').textContent='建议横屏游玩 · 已加载的资源会继续保留';
    const queue=pending.slice();
    async function worker(){
      while(queue.length){
        const f=queue.shift();
        f.busy=true;
        for(let i=0;i<3;i++){
          f.attempt++;progress();
          try{await load(f);break}
          catch(err){
            f.error=err.message;f.loaded=0;
            if(i<2)await wait(500*(i+1));
          }
        }
        f.busy=false;progress()
      }
    }
    await Promise.all(Array.from({length:Math.min(3,pending.length)},worker));
    const failed=pending.filter(f=>!images.has(f.path));
    if(failed.length){
      text('stage',failed.length+' 项资源未能载入');
      text('info',failed[0].path+' · '+failed[0].error+'。请检查网络后重试。');
      $('retry').hidden=false;
      $('retry').onclick=()=>batch(failed).catch(fatal);
      if(failed.every(isOptional)){
        $('partial').hidden=false;$('partial').onclick=complete;
      }
      return
    }
    await wait(110);complete()
  }
  function complete(){
    if(urls.has(map))document.documentElement.style.setProperty('--orleans','url("'+urls.get(map)+'")');
    finish()
  }
  function fatal(err){
    console.error(err);
    const sheet=$('sheet');
    sheet.className='';
    sheet.innerHTML='<div class="panel">游戏启动失败，请检查网络后重试。 <button class="gold">重新加载</button></div>';
    sheet.querySelector('button').onclick=()=>location.reload()
  }
  window.asset27=path=>urls.get(path)||path;
  window.OrleansBoot={
    bind(dest,ids,prefix){
      return ready.then(()=>{
        for(const id of ids){
          const key=prefix+id+'.png';
          if(!images.has(key))throw Error('未找到 '+key);
          dest[id]=images.get(key)
        }
      })
    },
    fatal,
    start:()=>batch(entries).catch(fatal)
  };
})();
