// PURPLE EDIT: the pedal knobs and the pretend phone that shows them. Draws an app on a canvas and takes taps in its own coordinates.
export const KNOBS=[
 {k:'speed',n:'Speed',min:50,max:150,step:5,d:100,f:v=>v+'%',say:'slows the whole band down or speeds it up'},
 {k:'swing',n:'Swing',min:0,max:100,step:5,d:0,f:v=>v+'%',say:'makes every other hit land late, so it bounces'},
 {k:'key',n:'Key',min:-12,max:12,step:1,d:0,f:v=>v>0?'+'+v:''+v,say:'moves the floppies, steppers and piezos up or down'},
 {k:'hard',n:'Hit strength',min:20,max:100,step:5,d:80,f:v=>v+'%',say:'sets how hard everything strikes'},
 {k:'crunch',n:'Crunch',min:0,max:100,step:5,d:0,f:v=>v+'%',say:'dirties up the sound'},
 {k:'tone',n:'Tone',min:0,max:100,step:5,d:100,f:v=>v+'%',say:'turned down, it sounds like the band is next door'},
 {k:'echo',n:'Echo',min:0,max:100,step:5,d:0,f:v=>v+'%',say:'repeats each hit in time with the song'},
 {k:'room',n:'Room',min:0,max:100,step:5,d:0,f:v=>v+'%',say:'puts the band in a big empty building'}];
export const CLEAN=()=>Object.fromEntries(KNOBS.map(q=>[q.k,q.d]));
export const PRESETS=[['Clean',{}],['House party',{hard:100,echo:20,room:20}],['Broken radio',{crunch:75,tone:40}],['Haunted mail room',{speed:70,key:-5,tone:65,echo:40,room:85}],['Robot lounge',{speed:85,swing:70,hard:60,room:30}],['Too much coffee',{speed:135,hard:100,crunch:25}]].map(([n,v])=>[n,{...CLEAN(),...v}]);
const W=540,H=1080,FONT='"Trebuchet MS","DejaVu Sans",sans-serif';
export class Phone{
 constructor(host){this.h=host;this.c=document.createElement('canvas');this.c.width=W;this.c.height=H;this.g=this.c.getContext('2d');this.page='song';this.finger=null;this.hot=null;this.flash={};}
 rects(){const R=[];['song','pedal','pads'].forEach((p,i)=>R.push({id:'tab:'+p,x:i*180,y:960,w:180,h:120}));const vol={k:'vol',n:'Volume',min:0,max:100,step:5,f:v=>v+'%'};
  if(this.page==='song'){R.push({id:'prev',x:20,y:120,w:100,h:150},{id:'next',x:420,y:120,w:100,h:150},{id:'play',x:150,y:330,w:240,h:240});[KNOBS[0],vol].forEach((q,i)=>R.push({id:q.k,q,x:30,y:640+i*150,w:480,h:130}));}
  if(this.page==='pedal'){R.push({id:'pprev',x:20,y:84,w:84,h:92},{id:'pnext',x:436,y:84,w:84,h:92});KNOBS.slice(1).forEach((q,i)=>R.push({id:q.k,q,x:30,y:186+i*108,w:480,h:100}));}
  if(this.page==='pads')this.h.pads().slice(0,18).forEach((p,i)=>R.push({id:'pad:'+p.id,p,x:14+(i%3)*173,y:88+Math.floor(i/3)*144,w:166,h:136}));
  return R;}
 val(k){return k==='vol'?this.h.vol():this.h.pedal[k];}
 draw(){const g=this.g,h=this.h,round=(x,y,w,q,r,f)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+q,r);g.arcTo(x+w,y+q,x,y+q,r);g.arcTo(x,y+q,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.fillStyle=f;g.fill();},
  txt=(s,x,y,z,f,al,b)=>{g.font=(b?'bold ':'')+z+'px '+FONT;g.fillStyle=f;g.textAlign=al||'left';g.textBaseline='middle';g.fillText(s,x,y);},fit=(s,x,y,z,f,w,b)=>{g.font=(b?'bold ':'')+z+'px '+FONT;const m=g.measureText(s).width;txt(s,x,y,m>w?z*w/m:z,f,'center',b);};
  g.fillStyle='#f6f3fb';g.fillRect(0,0,W,H);g.fillStyle='#6a35b0';g.fillRect(0,0,W,72);txt('Band remote',24,38,32,'#fff','left',1);txt('ESP1 Wi-Fi',516,38,25,'#e3d6f6','right');
  for(const r of this.rects()){const on=this.hot===r.id||this.flash[r.id]>performance.now();
   if(r.id.startsWith('tab:')){const me=r.id==='tab:'+this.page;g.fillStyle=me?'#6a35b0':'#e3dcf0';g.fillRect(r.x,r.y,r.w-2,r.h);txt({song:'Song',pedal:'Pedal',pads:'Pads'}[r.id.slice(4)],r.x+r.w/2,r.y+58,36,me?'#fff':'#4f2489','center',1);}
   else if(r.q){const v=this.val(r.id),f=(v-r.q.min)/(r.q.max-r.q.min),y=r.y+r.h*.7;txt(r.q.n,r.x,r.y+r.h*.25,32,'#271f38','left',1);txt(r.q.f(v),r.x+r.w,r.y+r.h*.25,32,'#6a35b0','right',1);round(r.x,y-8,r.w,16,8,'#d5cbe6');round(r.x,y-8,Math.max(16,r.w*f),16,8,'#6a35b0');g.beginPath();g.arc(r.x+r.w*f,y,on?27:23,0,7);g.fillStyle=on?'#b4561c':'#6a35b0';g.fill();g.lineWidth=5;g.strokeStyle='#fff';g.stroke();}
   else if(r.id==='play'){g.beginPath();g.arc(270,450,on?112:118,0,7);g.fillStyle=h.playing()?'#b4561c':'#6a35b0';g.fill();g.fillStyle='#fff';if(h.playing())g.fillRect(228,408,84,84);else{g.beginPath();g.moveTo(236,392);g.lineTo(236,508);g.lineTo(332,450);g.fill();}}
   else if(r.p){round(r.x,r.y,r.w,r.h,16,on?'#b4561c':r.p.dead?'#ddd8e6':'#fff');g.lineWidth=3;g.strokeStyle='#cfc8dd';g.stroke();fit(r.p.big,r.x+r.w/2,r.y+r.h*.42,34,on?'#fff':r.p.dead?'#8a8298':'#4f2489',r.w-18,1);fit(r.p.small,r.x+r.w/2,r.y+r.h*.74,23,on?'#fff':'#665c7a',r.w-18);}
   else{round(r.x,r.y,r.w,r.h,16,on?'#b4561c':'#e3d6f6');txt(/prev/.test(r.id)?'\u2039':'\u203a',r.x+r.w/2,r.y+r.h/2-4,78,on?'#fff':'#4f2489','center',1);}}
  if(this.page==='song'){fit(h.songName(),270,170,42,'#271f38',280,1);const b=h.beat();for(let i=0;i<4;i++){g.beginPath();g.arc(198+i*48,238,13,0,7);g.fillStyle=h.playing()&&Math.floor(b%4)===i?'#b4561c':'#d5cbe6';g.fill();}}
  if(this.page==='pedal'){fit(h.presetName(),270,130,36,'#271f38',310,1);}
  const f=this.finger;if(f){g.beginPath();g.arc(f.x,f.y,f.down?46:58,0,7);g.fillStyle=f.down?'rgba(180,86,28,.45)':'rgba(180,86,28,.2)';g.fill();g.lineWidth=7;g.strokeStyle='#b4561c';g.stroke();}
 }
 at(x,y){return this.rects().find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);}
 press(x,y){const r=this.at(x,y);if(!r)return;this.hot=r.id;this.use(r,x);}
 use(r,x){const h=this.h,id=r.id;if(id.startsWith('tab:')){this.page=id.slice(4);return;}if(r.q){this.slide(r,x);return;}if(r.p){h.pad(r.p.id);return;}if(id==='play')h.toggle();else if(id==='prev'||id==='next')h.step(id==='next'?1:-1);else h.preset(id==='pnext'?1:-1);}
 slide(r,x){const q=r.q,v=q.min+Math.max(0,Math.min(1,(x-r.x)/r.w))*(q.max-q.min);this.h.set(r.id,Math.round(v/q.step)*q.step,'phone');}
 move(x){const r=this.rects().find(r=>r.id===this.hot);if(r&&r.q)this.slide(r,x);}
 release(){this.hot=null;}
 // where a control sits, so the finger can go there
 spot(id){const home=/^(prev|next|play|speed|vol)$/.test(id)?'song':/^pad:/.test(id)?'pads':/^tab:/.test(id)?this.page:'pedal';this.page=home;const r=this.rects().find(r=>r.id===id);if(!r)return null;if(r.q){const v=this.val(id);return{x:r.x+r.w*(v-r.q.min)/(r.q.max-r.q.min),y:r.y+r.h*.7};}return{x:r.x+r.w/2,y:r.y+r.h/2};}
 point(id,down,ms){const s=this.spot(id);if(!s)return;this.finger={...s,down,until:performance.now()+(ms||1100)};}
}
