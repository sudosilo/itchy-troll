// BLUE PHONE EDIT: node stompbox-lab-v8-follow-test.js path/to/the/station/grids
// drives the timeline with made up time: song, ad break, song again, next song, server slow answer
const F=require('./stompbox-lab-v8-follow.js'),T=F.test,fs=require('fs'),A=require('assert');
const G=process.argv[2]+'/';for(const f of fs.readdirSync(G)){const m=JSON.parse(fs.readFileSync(G+f));A.ok(T.validMap(m),f)}
const map=JSON.parse(fs.readFileSync(G+'QBIwvgSuG1Ln.json')),m2=JSON.parse(fs.readFileSync(G+'WQD78vwamLdW.json'));
const barMs=t=>240000/t,barAt=(s,t)=>{const p=s.pending;if(p){const at=s.epoch+(p.atBar-s.barOffset)*barMs(s.tempo);if(t>=at)return p.atBar+Math.floor((t-at)/barMs(p.tempo))}return s.barOffset+Math.floor((t-s.epoch)/barMs(s.tempo))};
const room={loop:{playing:true,follow:true,tempo:100,epoch:0,barOffset:0,groove:'Pocket',slots:{},pending:null}};
// air: song A from 540 s in, ad at t=60s for 30s, back until 400 s, then song B
const air=t=>t<60e3?['A',540+t/1e3]:t<90e3?null:t<400e3?['A',600+(t-90e3)/1e3]:['B',(t-400e3)/1e3];
let prev=-1,worst=0,jumps=[],free=0,prevSig;
for(let t=0;t<520e3;t+=100){
  if(t%1500===0){const a=air(t),lag=t===30e3?900:Math.random()*60;T.observe(a?{kind:'song',stems:true,track:a[0]==='A'?'QBIwvgSuG1Ln':'WQD78vwamLdW',title:a[0],at:a[1]}:{kind:'promo',title:'ad'},a?(a[0]==='A'?map:m2):null,t+1e6+lag)}
  const now=1e6+t;F.steer(room,now,barAt);const s=room.loop,b=barAt(s,now);
  if(b<prev)jumps.push(['BACK',t,prev,b]);if(b>prev+1)jumps.push([t,prev,b]);prev=Math.max(b,prev);
  const e=F.report(now).now;if(e&&e.track){const M=e.track==='QBIwvgSuG1Ln'?map:m2,ms=now-e.zero;let k=0;while(M.seg[k+1]&&M.seg[k+1][1]<=ms)k++;const g=M.seg[k];const want=g[0]+(ms-g[1])/barMs(g[2]),f=x=>x-Math.floor(x);const got=s.barOffset+(now-s.epoch)/barMs(s.tempo);let d=f(want-got);d=Math.min(d,1-d)*barMs(g[2]);if(ms>0&&s.epoch<=now)worst=Math.max(worst,d)}else free++;
}
console.log('bar jumps',JSON.stringify(jumps),'worst bar error ms',worst.toFixed(3),'free steps',free,'last tempo',room.loop.tempo);A.ok(worst<.01);A.ok(!jumps.some(j=>j[0]==='BACK'));A.equal(jumps.length,3);
