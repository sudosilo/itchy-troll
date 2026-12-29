/* BLUE PHONE EDIT: Keyloop v2 looks. Twelve phones, each drawn in code, plus the moving screen behind the numbers. */
(function(){
"use strict";
const KL=window.KL,TAU=Math.PI*2;
/* c: page, body, body edge, key, key edge, key ink, accent, second accent, screen, screen ink. r: key roundness. */
KL.SKINS={
  desk:{name:"Desk Blue",c:["#e4eefc","#3f86ff","#174ea8","#ffffff","#a9c4ee","#14213d","#1e6bff","#ffb703","#ffffff","#0b3d91"],r:14,drop:"DROP",line:"clean",say:"Your groove is important to us.",bits:["#1e6bff","#ffb703","#7fb2ff"]},
  banana:{name:"Banana Phone",c:["#fffbe2","#ffd93b","#8a5a12","#fffdf0","#d9a514","#5b3a08","#1e6bff","#5fa82f","#fffef5","#5b3a08"],r:26,drop:"PEEL",line:"clean",say:"This call may be monitored, for ripeness.",bits:["#ffd93b","#8a5a12","#5fa82f"]},
  hotline:{name:"Red Hotline",c:["#fff0ee","#e02a2a","#7d0f12","#fff8f6","#e5a29c","#6d0d10","#1e6bff","#ffc21a","#fffdfc","#8c1216"],r:50,drop:"HOTLINE",line:"landline",say:"This line is always open. Speak only in rhythm.",bits:["#e02a2a","#ffc21a","#1e6bff"]},
  football:{name:"Launch Briefcase",c:["#eceee7","#5d6652","#2e3328","#f3f1e4","#a7a88f","#25291f","#1e6bff","#ffcf1f","#f1f8e9","#2f4a1d"],r:5,drop:"LAUNCH",line:"walkie",say:"Please confirm the code of the day. The code is, a good one.",bits:["#ffcf1f","#2e3328","#1e6bff"]},
  pay:{name:"Payphone",c:["#e7eef4","#aebccb","#4b5c6e","#e9f0f6","#7a8da0","#1b2a3a","#1457d9","#f0f4f8","#f7fbff","#123b86"],r:8,drop:"COIN",line:"landline",say:"Please deposit one groove, for the first three minutes.",bits:["#8fa3b7","#1457d9","#d9b25a"]},
  rotary:{name:"Rotary",c:["#eef4ee","#2f7f86","#134b50","#fbf6e8","#c9b98d","#20393b","#1e6bff","#e0b44c","#fffdf4","#134b50"],r:50,drop:"OPERATOR",line:"landline",say:"One moment please. The operator is dancing.",bits:["#2f7f86","#e0b44c","#1e6bff"],rotary:true},
  brick:{name:"Brick Cell",c:["#f0ede6","#cfc6b2","#6f6752","#f6f2e6","#9c927a","#2b271c","#1e6bff","#39a34a","#dcebc8","#26401a"],r:7,drop:"ANTENNA",line:"badcell",say:"Roaming charges apply. Hold it with both hands.",bits:["#39a34a","#cfc6b2","#1e6bff"]},
  clear:{name:"See Through",c:["#f3fbff","#c5eaff","#3aa0dd","#ffffffcc","#8fd0f2","#0c4a72","#1e6bff","#ff5fa2","#f8fdff","#0c4a72"],r:18,drop:"POP",line:"clean",say:"We have nothing to hide.",bits:["#ff5fa2","#28c2a0","#ffb703","#1e6bff"]},
  crayon:{name:"Crayon",c:["#fffdf6","#8ec5ff","#000000","#ffffff","#000000","#000000","#1e6bff","#ff7a3d","#ffffff","#000000"],r:12,drop:"SCRIBBLE",line:"clean",say:"Please colour inside the lines. Or do not.",bits:["#1e6bff","#ff7a3d","#3bb54a","#ffd93b"],comic:true},
  calc:{name:"Calculator",c:["#eef1f5","#4a5870","#232c3b","#fafbfd","#a3aec0","#1a2230","#1e6bff","#ff9f1a","#d9e7d0","#22331a"],r:6,drop:"SOLVE",line:"clean",say:"All answers are final.",bits:["#ff9f1a","#1e6bff","#4a5870"]},
  moon:{name:"Moon Base",c:["#eff1fa","#d9deed","#7180ab","#ffffff","#aab4d2","#27325a","#1e6bff","#ff8b3d","#f7f9ff","#27325a"],r:22,drop:"LIFTOFF",line:"space",say:"There is a short delay. It is on the beat.",bits:["#7180ab","#ff8b3d","#1e6bff"]},
  cans:{name:"Tin Cans",c:["#f3f5ee","#bfc9cf","#66747d","#fffdf6","#a2adb3","#2c3a42","#1e6bff","#d8483e","#fdfdf8","#2c3a42"],r:50,drop:"YANK",line:"can",say:"Pull the string tight, and speak into the beans.",bits:["#d8483e","#bfc9cf","#1e6bff"]}
};
/* artwork behind the keys. The art stretches with the phone body, so it stays on the edges. */
KL.art=function(id){
  const w=b=>'<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+b+"</svg>";
  const line='vector-effect="non-scaling-stroke" fill="none"';
  return {
    desk:w('<path d="M0 0H100V100H0Z" fill="#3f86ff"/><path d="M0 0H100V7H0Z" fill="#6ba3ff"/><path d="M0 95H100V100H0Z" fill="#2a63c9"/>'),
    banana:w('<path d="M7 2Q50 9 92 0L97 5Q101 50 95 92Q50 104 6 95Q-3 48 7 2Z" fill="#ffd93b" stroke="#8a5a12" stroke-width="3" vector-effect="non-scaling-stroke"/><path d="M93 0L99 0L97 6Z" fill="#6b4a10"/><path d="M4 30Q1 60 8 93M34 7Q29 50 36 98M66 6Q71 50 65 99" stroke="#e0a917" stroke-width="2" '+line+'/><path d="M3 88l5 6M95 38l2 6M3 44l1 7M64 97l6 0" stroke="#8a5a12" stroke-width="4" stroke-linecap="round" '+line+'/>'),
    hotline:w('<path d="M0 0H100V100H0Z" fill="#e02a2a"/><path d="M0 0H100V9H0Z" fill="#ff5a52"/><path d="M0 92H100V100H0Z" fill="#a8181b"/><path d="M4 14Q2 50 4 88" stroke="#ff8d85" stroke-width="4" stroke-linecap="round" '+line+'/>'),
    football:w('<path d="M0 0H100V100H0Z" fill="#5d6652"/><path d="M1.5 2H98.5V98H1.5Z" stroke="#d8d9c6" stroke-width="2" stroke-dasharray="6 5" '+line+'/><path d="M0 0H9V6H0ZM91 0H100V6H91ZM0 94H9V100H0ZM91 94H100V100H91Z" fill="#c9b368"/>'),
    pay:w('<path d="M0 0H100V100H0Z" fill="#aebccb"/><path d="M0 0H100V5H0Z" fill="#dfe8f0"/><path d="M0 0H3V100H0ZM97 0H100V100H97Z" fill="#1457d9"/><path d="M5 20L95 4M5 60L95 44M5 98L95 84" stroke="#c4d0dc" stroke-width="7" '+line+'/>'),
    rotary:w('<path d="M8 0H92Q100 60 100 100H0Q0 60 8 0Z" fill="#2f7f86"/><path d="M0 93H100V100H0Z" fill="#134b50"/><path d="M10 3H90" stroke="#5cb0b6" stroke-width="4" stroke-linecap="round" '+line+'/>'),
    brick:w('<path d="M0 0H100V100H0Z" fill="#cfc6b2"/><path d="M0 0H3V100H0Z" fill="#e6dfcf"/><path d="M97 0H100V100H97Z" fill="#a89e86"/><path d="M35 2.5H65M38 5H62" stroke="#6f6752" stroke-width="2" '+line+'/>'),
    clear:w('<path d="M0 0H100V100H0Z" fill="#e3f6ff"/><path d="M4 8H32V30H20V60H4ZM40 4H60V22H40ZM70 12H96V50H84V34H70ZM10 70H44V96H10ZM58 66H94V92H58Z" fill="#bff0d8" opacity=".9"/><path d="M10 12H26V52M50 10V60H80V80M20 90H60M90 20V60M30 40H70" stroke="#ff5fa2" stroke-width="2.5" '+line+'/><path d="M14 60V80H36M64 30V50H96M44 14V90" stroke="#ffb703" stroke-width="2.5" '+line+'/><path d="M6 6L30 2M80 96L96 80" stroke="#fff" stroke-width="5" '+line+'/>'),
    crayon:w('<path d="M2 3L97 1L99 97L1 99Z" fill="#8ec5ff" stroke="#000" stroke-width="5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path d="M4 20L20 5M4 42L42 5M4 66L66 5M5 90L90 6M20 96L96 22M44 96L96 46M68 96L96 70" stroke="#6bb0f7" stroke-width="4" stroke-linecap="round" '+line+'/>'),
    calc:w('<path d="M0 0H100V100H0Z" fill="#4a5870"/><path d="M0 0H100V3H0Z" fill="#7587a5"/><path d="M0 97H100V100H0Z" fill="#232c3b"/>'),
    moon:w('<path d="M0 0H100V100H0Z" fill="#d9deed"/><ellipse cx="6" cy="22" rx="9" ry="7" fill="#c3cae0"/><ellipse cx="95" cy="60" rx="11" ry="9" fill="#c3cae0"/><ellipse cx="30" cy="97" rx="14" ry="6" fill="#c3cae0"/><ellipse cx="68" cy="2" rx="12" ry="4" fill="#c3cae0"/>'),
    cans:w('<path d="M0 0H100V100H0Z" fill="#bfc9cf"/><path d="M0 0H100V4H0ZM0 96H100V100H0Z" fill="#8b999f"/><path d="M0 14H100M0 34H100M0 54H100M0 74H100" stroke="#d9e1e5" stroke-width="6" '+line+'/><path d="M0 18H100M0 38H100M0 58H100M0 78H100" stroke="#9eabb1" stroke-width="2" '+line+'/>')
  }[id]||"";
};
/* ---------- the little phone that dances inside the ring. Drawn around 0,0 about two units wide ---------- */
const rr=(c,x,y,w,h,r)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
const fs=(c,f,s,w)=>{if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w||.05;c.stroke()}};
const dot=(c,x,y,r,f,s,w)=>{c.beginPath();c.arc(x,y,r,0,TAU);fs(c,f,s,w)};
function handset(c,f,s,lift,wob){c.save();c.translate(0,-.5-lift*.28);c.rotate(wob);c.beginPath();c.moveTo(-.86,.2);c.quadraticCurveTo(-.9,-.22,-.5,-.24);c.lineTo(.5,-.24);c.quadraticCurveTo(.9,-.22,.86,.2);c.lineTo(.46,.2);c.quadraticCurveTo(.46,.02,.36,.02);c.lineTo(-.36,.02);c.quadraticCurveTo(-.46,.02,-.46,.2);c.closePath();fs(c,f,s,.05);c.restore()}
function buttons(c,x,y,g,r,f){for(let i=0;i<9;i++)dot(c,x+(i%3-1)*g,y+(Math.floor(i/3)-1)*g,r,f)}
const face=(c,y,open,ink)=>{dot(c,-.2,y,.06,ink);dot(c,.2,y,.06,ink);c.beginPath();c.ellipse(0,y+.2,.13,.03+open*.12,0,0,TAU);fs(c,ink)};
const base=(f,s,cap)=>(c,a)=>{c.beginPath();c.moveTo(-.55,-.3);c.lineTo(.55,-.3);c.quadraticCurveTo(.68,.2,.88,.72);c.lineTo(-.88,.72);c.quadraticCurveTo(-.68,.2,-.55,-.3);c.closePath();fs(c,f,s,.05);cap(c,a);handset(c,f,s,a.lift,a.wob)};
KL.GLYPH={
  desk:base("#3f86ff","#174ea8",(c)=>buttons(c,0,.24,.24,.085,"#fff")),
  hotline:base("#e02a2a","#7d0f12",(c,a)=>{dot(c,0,.22,.32,"#ffc21a","#7d0f12",.05);c.save();c.translate(0,.22);c.rotate(a.t*2);c.beginPath();c.moveTo(0,0);c.arc(0,0,.3,-.45,.45);c.closePath();fs(c,"#fff3b8");c.restore()}),
  rotary:base("#2f7f86","#134b50",(c,a)=>{dot(c,0,.22,.4,"#fbf6e8","#134b50",.04);c.save();c.translate(0,.22);c.rotate(a.spin);for(let i=0;i<10;i++){const q=i/12*TAU;dot(c,Math.cos(q)*.27,Math.sin(q)*.27,.062,"#134b50")}c.restore();dot(c,0,.22,.12,"#e0b44c")}),
  banana(c,a){c.save();c.rotate(-.5+a.wob);c.beginPath();c.moveTo(-.95,-.3);c.quadraticCurveTo(-.55,.62,.45,.5);c.quadraticCurveTo(.88,.4,.98,-.12);c.lineTo(.84,-.2);c.quadraticCurveTo(.62,.08,.3,.06);c.quadraticCurveTo(-.4,.08,-.76,-.42);c.closePath();fs(c,"#ffd93b","#8a5a12",.05);c.beginPath();c.moveTo(.84,-.2);c.lineTo(.9,-.4);c.lineTo(1.02,-.36);c.lineTo(.98,-.12);c.closePath();fs(c,"#6b4a10");c.translate(.02,.24);for(let i=0;i<6;i++)dot(c,(i%3-1)*.17,(i<3?-.04:.12),.05,"#8a5a12");c.restore();
    for(let i=0;i<3;i++){c.beginPath();c.arc(-.7,-.42,.2+i*.13+a.kick*.1,-2.7,-1.5);c.strokeStyle="#1e6bff";c.lineWidth=.045;c.globalAlpha=.25+a.kick*.7;c.stroke();c.globalAlpha=1}},
  football(c,a){c.save();c.translate(0,-.12);c.save();c.transform(1,0,0,.62+a.lift*.3,0,-.0);rr(c,-.9,-.95,1.8,.95,.08);fs(c,"#5d6652","#2e3328",.05);rr(c,-.74,-.82,1.48,.64,.04);fs(c,"#dff0cf");c.beginPath();for(let i=0;i<=20;i++)c.lineTo(-.7+i*.07,-.5+Math.sin(i*.8+a.t*6)*.16*(.3+a.kick));fs(c,null,"#2f4a1d",.04);c.restore();
    rr(c,-.9,0,1.8,.8,.08);fs(c,"#6d7760","#2e3328",.05);buttons(c,-.5,.4,.17,.06,"#f3f1e4");rr(c,.02,.12,.74,.56,.05);fs(c,"#ffcf1f","#2e3328",.04);c.save();c.clip();c.beginPath();for(let i=-3;i<6;i++){c.moveTo(i*.2,.7);c.lineTo(i*.2+.2,.1)}c.strokeStyle="#2e3328";c.lineWidth=.06;c.stroke();c.restore();dot(c,.39,.4+a.snare*.03,.19-a.snare*.03,"#e23b2e","#7d0f12",.04);c.restore()},
  pay(c,a){rr(c,-.62,-.95,1.24,1.85,.1);fs(c,"#aebccb","#4b5c6e",.05);rr(c,-.62,-.95,1.24,.3,.08);fs(c,"#1457d9");rr(c,-.05,-.52,.54,.22,.03);fs(c,"#f7fbff","#4b5c6e",.03);buttons(c,.22,.05,.17,.06,"#fff");rr(c,.04,.42,.36,.24,.04);fs(c,"#6f8296","#4b5c6e",.03);c.save();c.translate(-.36,.02-a.lift*.16);c.rotate(a.wob);rr(c,-.11,-.55,.22,1.1,.1);fs(c,"#23313f");c.restore();const y=((a.t*.8)%1);dot(c,.4,-.95+y*.34,.07*(1-y*.4),"#d9b25a","#8a6a24",.02)},
  brick(c,a){c.save();c.rotate(.08+a.wob);c.beginPath();c.moveTo(.26,-.7);c.lineTo(.26,-1.15-a.lift*.2);fs(c,null,"#4c4636",.09);rr(c,-.42,-.75,.84,1.68,.1);fs(c,"#cfc6b2","#6f6752",.05);rr(c,-.3,-.5,.6,.24,.03);fs(c,a.kick>.3?"#a7f07c":"#dcebc8","#6f6752",.03);buttons(c,0,.2,.19,.065,"#6f6752");c.restore()},
  clear:base("#d8f2ffcc","#3aa0dd",(c,a)=>{c.beginPath();c.moveTo(-.5,.55);c.lineTo(-.5,.1);c.lineTo(-.1,.1);c.lineTo(-.1,-.15);fs(c,null,"#ff5fa2",.05);c.beginPath();c.moveTo(.55,.55);c.lineTo(.3,.3);c.lineTo(.3,-.1);fs(c,null,"#ffb703",.05);dot(c,.1,.25,.14+a.kick*.06,"#28c2a0");dot(c,-.3,.42,.08+a.snare*.06,"#1e6bff")}),
  crayon:base("#8ec5ff","#000",(c,a)=>face(c,.1,a.kick,"#000")),
  calc(c,a){rr(c,-.62,-.9,1.24,1.8,.12);fs(c,"#4a5870","#232c3b",.05);rr(c,-.46,-.74,.92,.38,.04);fs(c,"#d9e7d0");c.fillStyle="#22331a";c.font="bold .3px monospace";c.textAlign="right";c.textBaseline="middle";c.fillText(a.num,.4,-.54);for(let i=0;i<12;i++)dot(c,-.36+(i%4)*.24,-.12+Math.floor(i/4)*.32,.09,i%4===3?"#ff9f1a":"#fafbfd")},
  moon(c,a){dot(c,0,.15,.72,"#d9deed","#7180ab",.05);dot(c,-.3,0,.14,"#c3cae0");dot(c,.32,.35,.18,"#c3cae0");dot(c,-.12,.52,.1,"#c3cae0");c.save();c.translate(0,.02);c.scale(.82,.82);handset(c,"#ff8b3d","#8a3f10",a.lift+a.kick*.5,a.wob);c.restore();const q=a.t*1.4;dot(c,Math.cos(q)*.95,.1+Math.sin(q)*.3,.07,"#1e6bff")},
  cans(c,a){const can=(x,r)=>{c.save();c.translate(x,.1);c.rotate(r);rr(c,-.3,-.42,.6,.84,.06);fs(c,"#cfd8dd","#66747d",.05);rr(c,-.3,-.2,.6,.4,.01);fs(c,"#d8483e");c.beginPath();c.moveTo(-.3,-.3);c.lineTo(.3,-.3);c.moveTo(-.3,.3);c.lineTo(.3,.3);fs(c,null,"#8b999f",.03);c.restore()};c.beginPath();for(let i=0;i<=24;i++){const x=-.6+i*.05;c.lineTo(x,.1+Math.sin(i/24*Math.PI)*Math.sin(a.t*30)*(.05+a.kick*.3))}fs(c,null,"#2c3a42",.04);can(-.68,-.2-a.kick*.15);can(.68,.2+a.snare*.2)}
};

/* ---------- moving screen ---------- */
const LINE=["#1e6bff","#ff8a00","#16a06a","#c13bd1"];KL.LINECOL=LINE;
KL.makeStage=function(cv,big){
  const c=cv.getContext("2d");let W=0,H=0,D=1,bits=[],rings=[],kick=0,snare=0,shake=0,last=0,spin=0,nums=[],flash=0;
  function size(){const b=cv.getBoundingClientRect();D=Math.min(2,window.devicePixelRatio||1);if(b.width<2)return;W=b.width;H=b.height;cv.width=W*D;cv.height=H*D}
  const spot=()=>big?{x:W/2,y:H*.46,r:Math.min(W*.4,H*.32)}:{x:W-H*.5+4,y:H*.47,r:H*.385};
  const add=(x,y,vx,vy,s,col,sh)=>{if(bits.length<(KL.calm?24:big?220:110))bits.push({x:x,y:y,vx:vx,vy:vy,s:s,c:col,k:sh,l:1,a:Math.random()*6,va:(Math.random()-.5)*9})};
  const api={
    size:size,
    hit(type,line,heat){
      const q=spot(),sk=KL.skin();
      if(type==="k"){kick=1;if(!KL.calm)rings.push({r:q.r*.9,l:1,c:LINE[line]||sk.c[6]})}
      if(type==="s"){snare=1;for(let i=0;i<4+heat*8;i++){const a=Math.random()*TAU,v=60+Math.random()*150;add(q.x+Math.cos(a)*q.r,q.y+Math.sin(a)*q.r,Math.cos(a)*v,Math.sin(a)*v-30,3+Math.random()*4,sk.bits[i%sk.bits.length],i%3)}}
      if(type==="n"){const a=Math.random()*TAU;add(q.x+Math.cos(a)*q.r*1.05,q.y+Math.sin(a)*q.r*1.05,Math.cos(a)*50,Math.sin(a)*50-20,3+Math.random()*3,LINE[line]||sk.c[6],1)}
    },
    burst(n){const q=spot(),sk=KL.skin();shake=1;for(let i=0;i<n;i++){const a=Math.random()*TAU,v=90+Math.random()*320;add(q.x,q.y,Math.cos(a)*v,Math.sin(a)*v-80,4+Math.random()*7,sk.bits[i%sk.bits.length],i%3)}},
    number(s){nums.push({s:s,l:1,x:(big?W*.5:W*.3)+(Math.random()-.5)*W*.3,y:H*.8});if(nums.length>7)nums.shift()},
    shake(){shake=1},spin(v){spin+=v},flash(){flash=1},
    draw(ts,st){
      if(!W)size();if(!W)return;
      const dt=Math.min(.05,(ts-last)/1000||.016);last=ts;const t=ts/1000,sk=KL.skin(),q=spot(),calm=KL.calm;
      kick*=Math.exp(-dt*7);snare*=Math.exp(-dt*9);shake*=Math.exp(-dt*5);flash*=Math.exp(-dt*4);
      c.setTransform(D,0,0,D,0,0);c.globalAlpha=1;c.fillStyle=sk.c[8];c.fillRect(0,0,W,H);
      if(!calm&&shake>.02)c.translate((Math.random()-.5)*shake*12,(Math.random()-.5)*shake*12);
      /* sunburst turns with the loop */
      c.save();c.translate(q.x,q.y);c.rotate(t*.12+(st.pos||0)*TAU/16);c.fillStyle=sk.c[6];c.globalAlpha=.05+st.heat*.07+kick*.05;
      const R=Math.max(W,H)*1.3;for(let i=0;i<14;i++){c.beginPath();c.moveTo(0,0);c.arc(0,0,R,i/14*TAU,(i+.5)/14*TAU);c.closePath();c.fill()}c.restore();
      /* sound wave along the floor */
      if(st.wave){c.beginPath();const n=64;for(let i=0;i<=n;i++){const v=(st.wave[Math.floor(i/n*(st.wave.length-1))]-128)/128;c.lineTo(i/n*W,H*(big?.88:.83)+v*H*.28)}c.strokeStyle=sk.c[6];c.globalAlpha=.4;c.lineWidth=2.5;c.stroke()}
      c.globalAlpha=1;
      rings=rings.filter(r=>{r.l-=dt*1.9;r.r+=dt*(140+q.r);if(r.l<=0)return false;c.globalAlpha=r.l*.5;c.strokeStyle=r.c;c.lineWidth=1+r.l*4;c.beginPath();c.arc(q.x,q.y,r.r,0,TAU);c.stroke();return true});c.globalAlpha=1;
      /* the ring: thirty two steps, one track for each line, the hand shows where the loop is */
      const w=q.r*.085;
      dot(c,q.x,q.y,q.r*1.04,sk.c[8]);
      for(let L=0;L<4;L++){const r=q.r-L*w*1.18,ln=st.lines[L];c.globalAlpha=ln?(ln.hold?.25:1):.14;c.lineWidth=w*.86;
        for(let i=0;i<32;i++){const a0=i/32*TAU-Math.PI/2+.02,a1=a0+TAU/32-.045,on=ln&&ln.steps[i],live=st.pos>=0&&Math.floor(st.pos*32)===i;c.strokeStyle=on?(live?sk.c[7]:LINE[L]):sk.c[4]+"";if(!on)c.globalAlpha=ln?.3:.18;else c.globalAlpha=ln.hold?.25:live?1:.8;c.beginPath();c.arc(q.x,q.y,r+(on&&live?w*.25:0),a0,a1);c.stroke()}}
      c.globalAlpha=1;
      if(st.pos>=0){const a=st.pos*TAU-Math.PI/2;c.strokeStyle=sk.c[9];c.lineWidth=3;c.lineCap="round";c.beginPath();c.moveTo(q.x+Math.cos(a)*q.r*.56,q.y+Math.sin(a)*q.r*.56);c.lineTo(q.x+Math.cos(a)*q.r*1.06,q.y+Math.sin(a)*q.r*1.06);c.stroke();c.lineCap="butt"}
      /* the phone */
      const live=st.on?1:0,z=q.r*.5*(1+kick*(calm?.05:.2)),ring=st.ring?Math.sin(t*46)*.16:0;
      c.save();c.translate(q.x,q.y+(calm?0:Math.sin(t*3)*q.r*.02*live-kick*q.r*.04));c.rotate((calm?0:Math.sin((st.beat||0)*Math.PI)*.1*live)+ring);c.scale(z,z);c.lineJoin="round";
      if(st.caller)KL.drawCaller(c,st.caller,{t:t,kick:kick,talk:st.talk,mood:st.mood});else KL.GLYPH[sk.id](c,{t:t,kick:kick,snare:snare,lift:st.on?.5+kick*.5:0,wob:st.on?Math.sin(t*5)*.06+snare*.12:0,spin:spin+t*.2*live,num:st.num||"0"});c.restore();
      bits=bits.filter(b=>{b.l-=dt*1.1;if(b.l<=0)return false;b.vy+=260*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=b.va*dt;c.save();c.globalAlpha=Math.min(1,b.l*1.6);c.translate(b.x,b.y);c.rotate(b.a);c.fillStyle=b.c;if(b.k===0)c.fillRect(-b.s/2,-b.s/2,b.s,b.s);else if(b.k===1){c.beginPath();c.arc(0,0,b.s/2,0,TAU);c.fill()}else{c.beginPath();c.moveTo(0,-b.s*.7);c.lineTo(b.s*.6,b.s*.5);c.lineTo(-b.s*.6,b.s*.5);c.closePath();c.fill()}c.restore();return true});
      c.textAlign="center";c.textBaseline="middle";nums=nums.filter(n=>{n.l-=dt*.8;if(n.l<=0)return false;c.globalAlpha=n.l*(big?.55:.2);c.fillStyle=sk.c[6];c.font="900 "+Math.round((big?90:52)*(1.5-n.l*.5))+"px system-ui,sans-serif";c.fillText(n.s,n.x,n.y-(1-n.l)*H*.7);return true});
      if(st.finger){c.globalAlpha=.8;c.strokeStyle=sk.c[7];c.lineWidth=3;c.beginPath();c.arc(st.finger.x*W,st.finger.y*H,18+kick*10,0,TAU);c.stroke();c.globalAlpha=.35;c.beginPath();c.moveTo(st.finger.x*W,0);c.lineTo(st.finger.x*W,H);c.moveTo(0,st.finger.y*H);c.lineTo(W,st.finger.y*H);c.lineWidth=1.5;c.stroke()}
      if(flash>.02){c.globalAlpha=flash*(calm?.2:.55);c.fillStyle=sk.c[7];c.fillRect(-20,-20,W+40,H+40)}
      c.globalAlpha=1;
    }
  };
  return api;
};
})();
