/* BLUE PHONE EDIT: Keyloop callers. Shapes and leftover numbers ring in and ask for beats that should not exist. */
(function(){
"use strict";
const KL=window.KL,R=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),pick=a=>a[R(0,a.length-1)];
const gcd=(a,b)=>b?gcd(b,a%b):a,digs=n=>String(n).split("").reduce((a,b)=>a+ +b,0);
/* sides: how many corners the caller has, nought is round. pitch and rate shape the voice. */
KL.CALLERS=[
  {name:"Mrs. Rhombus",sides:4,col:"#ff7a3d",pitch:1.35,rate:.95,hi:"Yes, hello dear, can you provide me",ok:"Oh, that is exactly the wrong shape. Perfect.",no:"I will take my corners elsewhere."},
  {name:"The Remainder",sides:3,col:"#7a5cff",pitch:.55,rate:.8,hi:"I am what was left over. Can you provide me",ok:"For once, I came out even.",no:"Left over again."},
  {name:"Carl, a Circle",sides:0,col:"#1e6bff",pitch:.95,rate:1.1,hi:"Hey, it's Carl, I'll get right to the point, I don't have one. Can you provide me",ok:"I could go round to that all day. I will.",no:"Fine. I'll come back around."},
  {name:"Professor Tangent",sides:5,col:"#16a06a",pitch:.8,rate:1.2,hi:"Yes, this reminds me of a goat I knew. Anyway, can you provide me",ok:"Marvellous. The goat would have wept.",no:"Where was I? Goodbye."},
  {name:"Minus Steve",sides:4,col:"#51617b",pitch:.4,rate:.85,hi:"There is one less Steve here. Can you provide me",ok:"I have never been less unhappy.",no:"You have subtracted from my day."},
  {name:"Auntie Epsilon",sides:6,col:"#ff5fa2",pitch:1.7,rate:1,hi:"I'm very small, so listen close. Can you provide me",ok:"That was enormous. To me, everything is.",no:"I shall approach somebody else."},
  {name:"Captain Cosine",sides:0,col:"#c98a00",pitch:.65,rate:.95,hi:"Ahoy, I am up, I am down, I am up. Can you provide me",ok:"Steady as she waves!",no:"I'm going down again. Goodbye."},
  {name:"Doctor Null",sides:7,col:"#2f7f86",pitch:.5,rate:.75,hi:"Nobody is calling. Can you provide me",ok:"I heard nothing. It was beautiful.",no:"As expected. Nothing."},
  {name:"Kid Decimal",sides:5,col:"#e03a3a",pitch:1.9,rate:1.25,hi:"My mom said I'm only part of a number. Can you provide me",ok:"Whoa! Do it a billion more times!",no:"Aww. That's pointless."},
  {name:"The Asymptote",sides:3,col:"#0b7bb5",pitch:1.1,rate:.7,hi:"I am almost there. Always almost. Can you provide me",ok:"So close. That is the closest anybody ever got.",no:"I never quite reached you."}
];
const STUFF=["a groove shaped like","a beat made entirely of","a rhythm the exact size of","a loop that tastes like","a drum that remembers","the shadow of","a teaspoon of","a sound that weighs as much as","the inside of","a song knitted out of"];

/* each part: t what they say, h the clue in plain words, ok the check. ls holds the lines you can hear right now */
const any=(s,f)=>s.ls.some(f),pairs=(s,f)=>s.ls.some((a,i)=>s.ls.some((b,j)=>i!==j&&f(a,b)));
const NUMS=[
  ()=>({t:"a square that forgot its other three sides",h:"Dial a square number, a number times itself.",ok:s=>any(s,l=>KL.isSq(l.n))}),
  ()=>({t:"a crowd that refuses to be split into fair teams",h:"Dial a prime number.",ok:s=>any(s,l=>KL.isPrime(l.n))}),
  ()=>{const k=R(3,9);return {t:"the thing that turns into "+k*k+" when it meets itself in a hallway",h:"What times itself makes "+k*k+"? Dial that.",ok:s=>any(s,l=>l.n===k)}},
  ()=>({t:"a triangle with four equal sides",h:"One number is both a triangle and a square. It lives between 30 and 40.",ok:s=>any(s,l=>l.n===36||l.n===1)}),
  ()=>({t:"a pile of oranges that is also a number",h:"Triangle numbers. 3, 6, 10, 15, and up.",ok:s=>any(s,l=>KL.isSq(8*l.n+1))}),
  ()=>({t:"two strangers who share nothing but one",h:"Two lines whose numbers have no common factor.",two:1,ok:s=>pairs(s,(a,b)=>a.n>1&&b.n>1&&gcd(a.n,b.n)===1)}),
  ()=>{const k=R(24,120);return {t:"voices that add up to "+k+" when nobody is counting",h:"Make all the playing lines add up to "+k+".",two:1,ok:s=>s.ls.length>1&&s.ls.reduce((a,l)=>a+l.n,0)===k}},
  ()=>({t:"a staircase where every step is half of the last one",h:"Three lines, each half of the one before. Like 40, 20, 10.",two:1,ok:s=>s.ls.some(a=>s.ls.some(b=>b.n*2===a.n&&s.ls.some(c=>c.n*2===b.n)))}),
  ()=>({t:"two numbers so close they can hear each other chew",h:"Two lines with numbers right next to each other.",two:1,ok:s=>pairs(s,(a,b)=>a.n-b.n===1)}),
  ()=>({t:"a mirror looking into a mirror",h:"A number that reads the same both ways, like 44.",ok:s=>any(s,l=>l.n%11===0)}),
  ()=>{const a=R(3,9),b=a*R(2,8)+R(1,a-1);return {t:"the crumbs left over when "+a+" crows share "+b+" biscuits fairly",h:b+" divided by "+a+". Dial what is left over.",ok:s=>any(s,l=>l.n===b%a)}},
  ()=>{const k=R(4,14);return {t:"a number whose digits argue all night and settle on "+k,h:"Two digits that add up to "+k+".",ok:s=>any(s,l=>digs(l.n)===k)}},
  ()=>{const k=R(3,30);return {t:"something "+k+" less than nothing",h:"Make an equation that lands on minus "+k+".",ok:s=>any(s,l=>l.rev&&l.n===k)}},
  ()=>({t:"a hundred and something, wearing platform shoes",h:"Make an equation with an answer past 99.",ok:s=>any(s,l=>l.shift>0)}),
  ()=>{const k=R(6,13);return {t:"anything the number "+k+" can swallow without chewing",h:"Any number in the "+k+" times table.",ok:s=>any(s,l=>l.n%k===0)}},
  ()=>({t:"a number that is precisely the sum of everything that can break it",h:"The first perfect number is 6. The next is 28.",ok:s=>any(s,l=>l.n===6||l.n===28)}),
  ()=>{const f=[1,2,3,5,8,13,21,34,55,89],i=R(1,7);return {t:"the next litter, after "+f[i]+" rabbits and then "+f[i+1]+" rabbits",h:"Add the two litters together.",ok:s=>any(s,l=>l.n===f[i+2])}},
  ()=>({t:"the number one, doubled until it got tired",h:"2, 4, 8, 16, 32 or 64.",ok:s=>any(s,l=>[2,4,8,16,32,64].includes(l.n))})
];
const ped=(k,name,t)=>()=>({t:t,h:"Turn on the "+name+" pedal.",key:"p"+k,ok:s=>s.fx[k]});
const MODS=[
  ped("wah","WAH","with its mouth opening and closing"),ped("dist","FUZZ","wrapped in burning wool"),ped("chorus","CHORUS","standing next to its own ghost"),
  ped("trem","TREM","shivering, but not from cold"),ped("delay","ECHO","repeated by a very polite canyon"),ped("reverb","ROOM","inside a cathedral the size of a shoe"),
  ()=>({t:"walking home backwards",h:"Turn a line backwards. Press star, two, two.",key:"rev",ok:s=>any(s,l=>l.rev)}),
  ()=>({t:"aging at half the normal rate",h:"Hold a line button and pick half speed.",key:"spd",ok:s=>any(s,l=>l.speed===.5)}),
  ()=>({t:"late for a train that already left",h:"Double the speed. Press star, six, six.",key:"spd",ok:s=>any(s,l=>l.speed===2)}),
  ()=>({t:"sung by its own grandchildren",h:"Hold a line button and go an octave up.",key:"oct",ok:s=>any(s,l=>l.oct>0)}),
  ()=>({t:"heard through the floor of the ocean",h:"Hold a line button and go an octave down.",key:"oct",ok:s=>any(s,l=>l.oct<0)}),
  ()=>({t:"completely alone in the universe",h:"Only one line playing. Put the rest on hold.",key:"cnt",one:1,ok:s=>s.ls.length===1}),
  ()=>({t:"standing in all four corners of a circle",h:"Fill all four lines.",key:"cnt",four:1,ok:s=>s.ls.length===4}),
  ()=>({t:"made entirely of telephone",h:"Dial something from the Switchboard book.",key:"bk",ok:s=>any(s,l=>l.bank===3)}),
  ()=>({t:"spat out by a human face",h:"Dial something from the Loud mouth book.",key:"bk",ok:s=>any(s,l=>l.bank===2)}),
  ()=>({t:"that then explodes, politely",h:"Press the big middle button.",key:"drop",ok:s=>s.dropped})
];
/* level nought is one strange number and one strange condition, and it grows from there */
KL.request=function(level){
  const a=pick(NUMS)(),parts=[a],keys=new Set();if(/less than nothing/.test(a.t))keys.add("rev");
  let want=level<4?1:level<20?2:3;while(want){const m=pick(MODS)();if(keys.has(m.key)||(m.one&&a.two))continue;keys.add(m.key);parts.push(m);want--}
  const t=parts.map(p=>p.t),text=pick(STUFF)+" "+t[0]+", "+t.slice(1).join(", ");
  return {parts:parts,text:text};
};
KL.requestParts={NUMS:NUMS,MODS:MODS};

/* a shape with a face, drawn where the phone usually dances */
KL.drawCaller=function(c,q,a){
  const n=q.sides,r=.92;c.save();c.rotate(Math.sin(a.t*2.2)*.09);c.beginPath();
  if(!n)c.arc(0,0,r*(.95+a.talk*.04),0,Math.PI*2);else for(let i=0;i<n;i++){const g=i/n*Math.PI*2-Math.PI/2+(n===4?Math.PI/4*0:0),w=1+Math.sin(a.t*5+i*2)*.03+a.kick*.08;c.lineTo(Math.cos(g)*r*w,Math.sin(g)*r*w+(n===3?.18:0))}
  c.closePath();c.fillStyle=q.col;c.fill();c.strokeStyle="#14213d";c.lineWidth=.07;c.stroke();
  const y=n===3?.12:-.12,bl=(a.t%3.1)<.12?.02:.13;
  [-.25,.25].forEach(x=>{c.beginPath();c.ellipse(x,y,.14,bl,0,0,Math.PI*2);c.fillStyle="#fff";c.fill();c.lineWidth=.035;c.stroke();if(bl>.1){c.beginPath();c.arc(x+Math.sin(a.t)*.04,y+.02,.06,0,Math.PI*2);c.fillStyle="#14213d";c.fill()}});
  const open=a.talk*(.05+.13*Math.abs(Math.sin(a.t*13)+.4*Math.sin(a.t*21)));
  if(a.mood>0||open<.02){c.beginPath();c.moveTo(-.2,y+.34-(a.mood<0?-.06:0));c.quadraticCurveTo(0,y+.34+(a.mood<0?-.12:.16),.2,y+.34-(a.mood<0?-.06:0));c.lineWidth=.06;c.stroke()}
  else{c.beginPath();c.ellipse(0,y+.38,.17,Math.max(.03,open),0,0,Math.PI*2);c.fillStyle="#14213d";c.fill()}
  c.restore();
};
})();
