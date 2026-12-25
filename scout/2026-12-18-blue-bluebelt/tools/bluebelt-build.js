const fs=require('fs'),S=__dirname+'/../src/';const {L,W}=require('./bluebelt-build-levels.js');const par=JSON.parse(fs.readFileSync(__dirname+'/bluebelt-par.json'));
L.forEach(l=>{l.par=par[l.name];if(!l.par)throw l.name;if(!l.signs.length)delete l.signs});
const gold=L.reduce((a,l)=>a+l.map.join('').split('G').length-1,0);
const levels='/* BLUE PHONE EDIT: every level, checked by a solver that plays the real rules. */\nconst WORLDS='+JSON.stringify(W)+',GOLD='+gold+',LEVELS=[\n'+L.map(l=>'{name:'+JSON.stringify(l.name)+',world:'+l.world+',par:'+l.par+(l.signs?',signs:'+JSON.stringify(l.signs):'')+(l.chase?',chase:'+JSON.stringify(l.chase):'')+',map:[\n'+l.map.map(r=>JSON.stringify(r)).join(',\n')+']}').join(',\n')+'\n];\n';
fs.writeFileSync(S+'bluebelt-levels.js',levels);
const R=f=>fs.readFileSync(S+f,'utf8');const code=t=>[R('bluebelt-engine.js').replace(/if\(typeof module[^\n]*\n/,''),levels,R('bluebelt-career.js').replace(/if\(typeof module[^\n]*\n/,''),R('bluebelt-audio.js'),R('bluebelt-game.js').replace('/*@@TEST@@*/',t?'window.BB={get g(){return g},start,scene,logo,words,get sv(){return sv},set mode(m){mode=m;tick=0},step,render,load,goTitle,emit,ninja,cx,resize,get cam(){return[camX,camY,T]},pad,full(){VH=H},shoeArt,backdrop,itemArt,tell,rackOpen,shove,useIt,won,addBelts,full2(){return[tools,over()]}};if(location.hash==="#still")return;':'')].join('\n');
const page=t=>R('bluebelt-shell.html').replace('//@@CODE@@',()=>code(t));
fs.writeFileSync(__dirname+'/../bluebelt-v1.html',page(false));fs.writeFileSync('/tmp/bbtest.html',page(true));console.log('gold',gold,'bytes',page(false).length);

/* BLUE PHONE EDIT: the CrazyGames build. Same game, with their save, mute, gameplay and ad calls plugged in through BBHost. */
const host=`
(async()=>{const mem={};let sdk=null,live=false;
const H=window.BBHost={muted:false,device:'',onMute:null,adsLive:()=>live,
store:{getItem(k){try{if(sdk)return sdk.data.getItem(k)}catch(e){}try{return localStorage.getItem(k)}catch(e){return mem[k]||null}},
setItem(k,v){mem[k]=v;try{if(sdk){sdk.data.setItem(k,v);return}}catch(e){}try{localStorage.setItem(k,v)}catch(e){}}},
play(on){try{if(sdk)on?sdk.game.gameplayStart():sdk.game.gameplayStop()}catch(e){}},
happy(){try{if(sdk)sdk.game.happytime()}catch(e){}},
ad(kind,started,done){let over=false,run=false;const end=ok=>{if(over)return;over=true;done(ok)};if(!sdk){end(false);return}
setTimeout(()=>{if(!run)end(false)},9000);
try{sdk.ad.requestAd(kind,{adStarted(){run=true;live=true;started()},adFinished(){end(true)},adError(){end(false)}})}catch(e){end(false)}}};
let framed=true;try{framed=window.top!==window}catch(e){}
const S=window.CrazyGames&&window.CrazyGames.SDK;
if(S&&(framed||/crazygames|localhost|127\\.0\\.0\\.1/.test(location.hostname)||/useLocalSdk/.test(location.search))){try{await S.init();if(S.environment!=='disabled')sdk=S}catch(e){}}
if(sdk){try{H.muted=!!sdk.game.settings.muteAudio;sdk.game.addSettingsChangeListener(s=>{H.muted=!!s.muteAudio;if(H.onMute)H.onMute(H.muted)})}catch(e){}
try{H.device=(sdk.user.systemInfo.device||{}).type||''}catch(e){}}
document.getElementById('load').remove();bootBlueBelt();try{if(sdk)sdk.game.loadingStop()}catch(e){}})();`.replace(/\\\\/g,'\\');
const cg=t=>R('bluebelt-shell.html').replace(/ or Escape opens/,' opens').replace('</head>',()=>'<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n</head>')
.replace('<canvas id="game"',()=>'<div id="load" style="position:fixed;inset:0;z-index:99;background:#e6effb;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:22px;color:#1b5fbf">Tying his belt</div>\n<canvas id="game"')
.replace('//@@CODE@@',()=>'function bootBlueBelt(){\n'+code(t)+'\n}\n'+host);
fs.writeFileSync(__dirname+'/../bluebelt-crazygames-v1.html',cg(false));fs.writeFileSync('/tmp/bbcg.html',cg(true));
