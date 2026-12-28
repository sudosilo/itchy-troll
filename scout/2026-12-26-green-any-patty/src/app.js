/* GREEN PHONE EDIT: app shell, tickets, pitch maker, sharing */
const $=(s,r=document)=>r.querySelector(s),app=$('#app');
const h=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const store={get(k,d){try{return JSON.parse(localStorage.getItem('gkl.'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('gkl.'+k,JSON.stringify(v))}catch(e){}}};
let mine=store.get('mine',[]),rail=store.get('rail',[]);
if(!Array.isArray(mine))mine=[];if(!Array.isArray(rail))rail=[];
const hash=s=>{let n=2166136261;for(const c of s){n^=c.codePointAt(0);n=Math.imul(n,16777619)}return n>>>0};
const rng=n=>()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const any=(a,r=Math.random)=>a[Math.floor(r()*a.length)];
const some=(a,n,r)=>{a=[...a];const o=[];while(n--&&a.length)o.push(a.splice(Math.floor(r()*a.length),1)[0]);return o};

/* ---------- drawings ---------- */
const S='stroke="#1B2A22" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const ART={
burger:`<path d="M20 42C20 20 38 10 60 10s40 10 40 32z" fill="#E9A23B" ${S}/><path d="M42 24l5 2M60 19l5 1M77 27l5-1M55 32l5 1" ${S} fill="none"/><path d="M15 45q8 9 15 1 8 9 15 1 8 9 15 1 8 9 15 1 8 9 15 1 8 7 15-2z" fill="#5DAA4B" ${S}/><path d="M19 56h82l-15 0-9 12-10-12z" fill="#FFCB3D" ${S}/><rect x="16" y="56" width="88" height="14" rx="7" fill="#7A4326" ${S}/><path d="M66 57h25l-12 14z" fill="#FFCB3D" ${S}/><path d="M20 74h80v6q0 11-12 11H32q-12 0-12-11z" fill="#E9A23B" ${S}/>`,
plate:`<ellipse cx="60" cy="74" rx="52" ry="14" fill="#fff" ${S}/><ellipse cx="60" cy="71" rx="34" ry="7" fill="#EDEBE3" ${S}/><path d="M34 70q0-20 22-18 24-10 30 18z" fill="#CDBE9C" ${S}/><path d="M50 60l4 3M66 57l4 3" ${S}/><path d="M92 14v26" stroke-width="9" ${S}/><path d="M92 14v26" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="92" cy="45" r="8" fill="#C9B98F" ${S}/><path d="M92 28v14" stroke="#C9B98F" stroke-width="4"/>`,
bowl:`<path d="M12 50h96q-4 30-28 38H40Q16 80 12 50z" fill="#C4211C" ${S}/><ellipse cx="60" cy="50" rx="48" ry="11" fill="#F0C06A" ${S}/><path d="M30 50q8-6 15 0t15 0 15 0" fill="none" ${S}/><ellipse cx="82" cy="48" rx="11" ry="6" fill="#fff" ${S}/><circle cx="82" cy="48" r="3.5" fill="#FF9F1C"/><path d="M20 6l28 38M30 3l24 40" ${S}/><path d="M66 6h42v22H84l-9 9v-9h-9z" fill="#fff" ${S}/><path d="M75 17h.1M87 17h.1M99 17h.1" stroke-width="5" ${S}/>`,
sandwich:`<path d="M12 40L60 12l48 28v10H12z" fill="#E9A23B" ${S}/><path d="M12 50q8 9 16 1 8 9 16 1 8 9 16 1 8 9 16 1 8 9 16 1 8 7 16-3z" fill="#5DAA4B" ${S}/><path d="M14 60h92v7H14z" fill="#F49A9A" ${S}/><path d="M12 68h96v14H12z" fill="#E9A23B" ${S}/><path d="M52 62v-8q0-9 9-9t9 9v8" fill="none" ${S}/><rect x="46" y="61" width="30" height="24" rx="3" fill="#FFCB3D" ${S}/><path d="M61 71v5" stroke-width="5" ${S}/>`,
taco:`<path d="M14 62q-2-18 12-20 2-16 18-14 8-14 22-6 16-6 20 9 16 0 18 14 8 6 4 17z" fill="#5DAA4B" ${S}/><circle cx="40" cy="38" r="8" fill="#C4211C" ${S}/><circle cx="68" cy="30" r="8" fill="#C4211C" ${S}/><circle cx="92" cy="44" r="7" fill="#C4211C" ${S}/><path d="M10 88Q12 42 60 42t50 46z" fill="#FFCB3D" ${S}/><path d="M36 68l4 3M58 58l4 3M80 70l4-3M58 77l4 2" ${S}/>`,
pizza:`<path d="M14 26Q60 2 106 26L62 94z" fill="#FFCB3D" ${S}/><path d="M14 26Q60 2 106 26l-5 9Q60 14 19 35z" fill="#E9A23B" ${S}/><circle cx="48" cy="42" r="7" fill="#C4211C" ${S}/><circle cx="74" cy="44" r="7" fill="#C4211C" ${S}/><circle cx="61" cy="65" r="6" fill="#C4211C" ${S}/>`,
cup:`<path d="M30 30h54l-6 60H36z" fill="#fff" ${S}/><path d="M32 48h50l-2 22H34z" fill="#A86A3D" ${S}/><path d="M25 20h64v11H25z" fill="#7A4326" ${S}/><path d="M33 12h48v8H33z" fill="#7A4326" ${S}/>`,
hotdog:`<rect x="10" y="40" width="100" height="36" rx="18" fill="#E9A23B" ${S}/><rect x="4" y="36" width="112" height="22" rx="11" fill="#B5452C" ${S}/><path d="M18 48q7-9 14 0t14 0 14 0 14 0 14 0 14 0" fill="none" stroke="#FFCB3D" stroke-width="5" stroke-linecap="round"/>`};
const art=k=>`<svg class="art" viewBox="0 0 120 100" aria-hidden="true">${ART[k]||ART.burger}</svg>`;
const GHOST=`<svg viewBox="0 0 34 40" aria-hidden="true"><path d="M5 37V19a12 12 0 0124 0v18l-4-4-4 4-4-4-4 4-4-4z" fill="#fff" ${S}/><path d="M13 21h.1M21 21h.1" stroke-width="4" ${S}/><path d="M9 11Q3 8 7 4q4-3 6 0 4-5 8 0 3-3 6 0 4 4-2 7z" fill="#fff" ${S}/></svg>`;

/* ---------- pitches people write ---------- */
function build(d){ // d: {n,s,c,t,p,f,u,x}
 const p=Math.max(1,Math.min(999,Math.round(+d.p)||12)),r=rng(hash(d.n+d.c)),s=d.s||'food',low=s.charAt(0).toLowerCase()+s.slice(1);
 const extra=(d.x||[]).slice(0,5);
 const notes=[...extra,'House rule applied','No, that is how it comes','Chef insists','Somebody read this out loud in the kitchen','Substitution denied','Made exactly as threatened'];
 return {id:d.id,custom:d,name:d.n,food:ART[d.f]?d.f:'burger',hue:HUES[d.u]?d.u:'red',tag:d.t||'Now accepting regret.',line:d.c,hint:s,asks:[s,'The usual','Whatever is quickest'],
  price:[Math.max(1,Math.round(p*.8)),Math.round(p*1.7)],waits:['Longer than you hoped','Until the rule is satisfied','They will shout a name close to yours'],stamps:['Rules are rules','No refunds','You were warned'],notes,
  slides:[{k:'cover'},
  {k:'points',h:any(['Eating out has gotten too easy.','Restaurants keep giving people what they want.','The food industry is missing something.'],r),items:[['Other places have no rule','You order, it comes, you eat. Nobody grows.'],['Customers feel comfortable','That is wasted potential.'],['It is all the same '+low,'Except ours, for one reason.']],quote:'The rule: '+d.c},
  {k:'points',h:'Introducing '+d.n+'.',lead:'We serve '+low+'. There is one catch, and the catch is the whole business.',items:[['What you get',s],['What you also get',d.c],['What it is called when you complain','Atmosphere'],['Who it is for','People who have already sat down.']]},
  {k:'menu',h:'The menu.',rows:[[ 'The '+d.n,'$'+p,s+'.',extra[0]||'Rule included'],['The Double','$'+Math.round(p*1.7),'The same thing again. The rule applies twice.',extra[1]||'Bring a friend'],['The Exception','$'+p*4,'The same thing without the rule.','Nobody has been approved'],['Side of nothing','$3','For the table.',extra[2]||'Shareable']]},
  {k:'steps',h:'How a visit goes.',steps:[['You walk in','Hopeful. We love that.'],['We explain the rule',d.c],['You laugh','You think it is a joke.'],['Your '+low+' arrives','It was not a joke.']]},
  {k:'versus',h:'Against every other place.',rows:[['The food',cap(low),cap(low)+', with consequences'],['The rule','None',d.c],['Reviews','Four stars','Mostly questions'],['Coming back','If it was good','To see if we changed it']]},
  {k:'costs',h:'What it takes to open.',rows:[['A kitchen',20,45],['Enforcing the rule',30,95],['Signs explaining the rule',2,6],['A quiet room for staff',4,9]],fine:'Made up numbers for a made up restaurant.'},
  {k:'phases',h:'The launch.',cols:[['Before','Quietly',['Tell nobody about the rule']],['Opening week','Loudly',['Everybody finds out about the rule']],['Growth','Somehow',['A second location, with a second rule']]]},
  {k:'close',h:d.t||'Now accepting regret.',lead:'Bring money. Bring patience. Ask for '+d.n+'.'}]};
}
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const all=()=>[...KITCHENS,...mine.map(build)];
const enc=d=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([d.n,d.s,d.c,d.t,d.p,d.f,d.u,d.x||[]])))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function dec(s){try{const a=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
 if(!Array.isArray(a)||!a[0]||!a[2])return null;const z=(v,n)=>String(v??'').slice(0,n);
 return{id:'s/'+s,n:z(a[0],50),s:z(a[1],80),c:z(a[2],140),t:z(a[3],80),p:+a[4]||12,f:z(a[5],12),u:z(a[6],12),x:Array.isArray(a[7])?a[7].slice(0,5).map(v=>z(v,60)):[]}}catch(e){return null}}

/* ---------- guest checks ---------- */
const UP=[[/cheese|cheddar|jack|swiss|gruy/i,'cheese cut to order'],[/bacon/i,'bacon, cooked down to jam on request'],[/onion/i,'onions, done the way you said'],[/pickle/i,'house pickles, brined here'],[/sauce|spread|dressing/i,'sauce matched from scratch'],[/egg/i,'one egg, runny'],[/jalap|chile|chili|spicy|hot/i,'green chile, rehydrated in house'],[/mushroom/i,'mushrooms, seared hard'],[/tomato/i,'heirloom tomato'],[/lettuce/i,'cold crisp lettuce'],[/bbq|barbe/i,'house smoked barbecue sauce'],[/avocado|guac/i,'avocado, sliced last second'],[/veg|plant|impossible|beyond/i,'plant based patty'],[/chicken/i,'smashed chicken thigh'],[/triple/i,'three patties, two hands'],[/double/i,'double patty'],[/toast/i,'Texas toast, buttered']];
function tierOf(t){
 if(/grandm|grandp|\bdad|\bmom\b|\bmy (uncle|aunt|mother|father|family)|remember|childhood|used to|closed|discontinu|years? ago|home ?town|\b(19|20)\d\d\b|when i was/i.test(t))return['Memory burger',2499,4999,'48 hours, plus some questions',['We will call about the details','$10 down, comes off the total'],'We will find it'];
 if(/wagyu|truffle|birria|kimchi|korean|lamb|brisket|foie|kofta|gochu/i.test(t))return['Custom advance',1899,3499,'24 hours, we have to go shopping',['Special ingredient ordered in'],'Going shopping'];
 if(/diner|local|regional|butter|green chil|steakburger|county|texas|mexico|wisconsin|montreal|promo/i.test(t))return['Regional legend',1399,1899,'20 minutes',['Built the way they do it there'],'Local hero'];
 return['Icon burger',1299,1799,'15 minutes',[],'Better than theirs']}
function take(k,text){
 text=text.trim().slice(0,120);const n=(store.get('n',0)|0)+1;store.set('n',n);
 const r=rng(hash(k.id+text.toLowerCase()));let t;
 if(k.id==='any-patty'){const[q,lo,hi,w,nn,st]=tierOf(text);const ups=UP.filter(u=>u[0].test(text)).map(u=>u[1]).slice(0,4);
  t={q,notes:[...(ups.length?ups:['fresh ground chuck and brisket','toasted brioche','house spread on the side']),...nn],price:lo+Math.floor(r()*((hi-lo)/100+1))*100,wait:w,stamp:st}}
 else t={q:k.tag,notes:[...(k.custom?some(k.notes.slice(0,(k.custom.x||[]).length),2,r):[]),...some(k.custom?k.notes.slice((k.custom.x||[]).length):k.notes,k.custom?2:3,r)],price:Math.round((k.price[0]+r()*(k.price[1]-k.price[0]))*4)*25,wait:any(k.waits,r),stamp:any(k.stamps,r)};
 return{...t,k:k.name,item:text,no:n,per:k.per||''}}
const usd=c=>'$'+(c/100).toFixed(2);
const check=(t,isNew)=>`<article class="check${isNew?' new':''}"><div class="hd"><b>${h(t.k)}</b><span class="no">No. ${String(t.no).padStart(4,'0')}</span></div><ul><li><span>1 ${h(t.item)}</span><span>${usd(t.price)}</span></li>${t.notes.map(n=>`<li class="note"><span>${h(n)}</span></li>`).join('')}<li><span>Wait: ${h(t.wait)}</span></li></ul><div class="tot"><i>Total</i><span>${usd(t.price)}${h(t.per)}</span></div><span class="stamp">${h(t.stamp)}</span></article>`;
const checkText=t=>`${t.k}, check No. ${t.no}\n1 ${t.item}\n${t.notes.map(n=>'   '+n).join('\n')}\nWait: ${t.wait}\nTotal: ${usd(t.price)}${t.per}\n${t.stamp}`;

/* ---------- small helpers ---------- */
let tt;function toast(m){$('.toast')?.remove();const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=m;document.body.append(d);clearTimeout(tt);tt=setTimeout(()=>d.remove(),2600)}
async function copy(txt,msg){try{await navigator.clipboard.writeText(txt);toast(msg);return}catch(e){}
 const a=document.createElement('textarea');a.value=txt;a.style.cssText='position:fixed;top:0;left:0;opacity:0;height:10px';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}a.remove();
 if(ok)return toast(msg);const x=$('#copybox')||app.appendChild(Object.assign(document.createElement('div'),{id:'copybox',className:'wrap'}));x.innerHTML='<p>Copying was blocked. Select this text instead.</p><textarea readonly></textarea>';x.lastChild.value=txt;x.scrollIntoView()}
async function share(url,title){if(navigator.share){try{await navigator.share({title,url});return}catch(e){if(e.name==='AbortError')return}}copy(url,'Link copied')}
const linkFor=k=>location.href.split('#')[0]+'#/'+(k.custom?'s/'+enc(k.custom):k.id);
const paint=k=>{const[c,t]=HUES[k.hue];return`--c:${c};--t:${t}`};
const lost=()=>{app.innerHTML=`<main class="wrap sect"><h1>That kitchen is not on the menu.</h1><p>The link may be cut short, or the pitch was deleted.</p><p class="after"><a class="btn go" href="#/">See the menu</a></p><div class="room"></div></main>`};

/* ---------- home ---------- */
let picked='any-patty';
function home(){
 document.title='Ghost Kitchen Lab';const ks=all();if(!ks.some(k=>k.id===picked))picked=ks[0].id;
 app.innerHTML=`<header class="hero"><div class="wrap"><div class="brand">${GHOST}<span>Ghost Kitchen Lab</span></div><div class="herogrid"><div>
 <h1>These restaurants do not exist. Order anyway.</h1><p class="lead">Pick a kitchen, ask for anything, and get your check.</p>
 <div class="pick" role="group" aria-label="Pick a kitchen">${ks.map(k=>`<button data-k="${h(k.id)}">${art(k.food)}${h(k.name)}</button>`).join('')}</div>
 <form class="order"><label for="want">What do you want?</label><input id="want" maxlength="120" autocomplete="off" enterkeyhint="go"><p class="err" hidden></p><div class="row"><button class="btn go">Order</button><button type="button" class="btn" id="dunno">Order for me</button></div></form>
 </div><div id="out" aria-live="polite"></div></div></div></header>
 <main class="wrap"><section class="sect"><h2>The menu of places</h2><p>Each one has a full pitch, from the big idea to the opening costs.</p>${ks.map(k=>`<article class="kitchen" style="${paint(k)}"><div class="pic">${art(k.food)}</div><div><h3>${h(k.name)}</h3><p>${h(k.line)}</p><div class="row"><a class="btn" href="#/${h(k.id)}">Read the pitch</a>${k.custom?`<a class="btn" href="#/edit/${h(k.id)}">Edit</a>`:''}</div></div></article>`).join('')}</section>
 <section class="sect"><h2>Open your own</h2><p>Name it, say what it serves, and give it one terrible rule. The pitch writes itself.</p><div class="row after"><a class="btn go" href="#/new">Invent a restaurant</a><button class="btn" id="lucky">Surprise me</button></div></section>
 <section class="sect" id="rail"></section><div class="room"></div></main>`;
 const want=$('#want'),out=$('#out'),err=$('.err');
 const sel=()=>{app.querySelectorAll('.pick button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===picked));want.placeholder=ks.find(k=>k.id===picked).hint};
 sel();
 $('.pick').onclick=e=>{const b=e.target.closest('button');if(b){picked=b.dataset.k;sel()}};
 const go=()=>{const k=ks.find(k=>k.id===picked);if(!want.value.trim()){err.textContent='Type something to order, or tap Order for me.';err.hidden=false;want.focus();return}
  err.hidden=true;want.blur();const t=take(k,want.value);rail.unshift(t);rail=rail.slice(0,12);store.set('rail',rail);
  out.innerHTML=check(t,1)+`<div class="row after"><button class="btn" id="cpt">Copy check</button><a class="btn" href="#/${h(k.id)}">Read the pitch</a></div>`;$('#cpt').onclick=()=>copy(checkText(t),'Check copied');hang();
  const b=out.getBoundingClientRect();if(b.top>innerHeight*.45)scrollBy({top:b.top-innerHeight*.2,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
 $('.order').onsubmit=e=>{e.preventDefault();go()};
 $('#dunno').onclick=()=>{const k=ks.find(k=>k.id===picked);let v;do v=any(k.asks);while(v===want.value&&k.asks.length>1);want.value=v;go()};
 $('#lucky').onclick=()=>{const d=lucky();mine.unshift(d);store.set('mine',mine);location.hash='#/'+d.id};
 const hang=()=>{$('#rail').innerHTML=rail.length?`<h2>Your checks</h2><p>The last ${rail.length===1?'one':rail.length}, kept on this phone.</p><div class="rail">${rail.map(t=>check(t)).join('')}</div><div class="after"><button class="btn" id="clr">Throw them away</button></div>`:'';if(rail.length)$('#clr').onclick=()=>{rail=[];store.set('rail',rail);hang()}};hang();
}
const newId=()=>'my-'+Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36);
function lucky(){const[n,f]=any(FOODS);let w,name,i=0;do{w=any(TWISTS);name=w[0](n)}while(mine.some(m=>m.n===name)&&++i<40);
 return{id:newId(),n:name,s:n==='Dinner'?'A plate of dinner':n==='Noodle'?'A bowl of noodles':n==='Coffee'?'Coffee':'A '+n.toLowerCase(),c:w[1],t:w[2],p:6+Math.floor(Math.random()*16),f,u:any(Object.keys(HUES)),x:w[3]}}

/* ---------- pitch ---------- */
const li=a=>`<li><div><b>${h(a[0])}</b>${h(a[1])}</div></li>`;
const kd=n=>'$'+Math.round(n*1000).toLocaleString('en-US');
const R={
 cover:(s,k)=>`<div class="pic">${art(k.food)}</div><div><h2 style="--w:${Math.max(5,...k.name.split(/[ -]/).map(w=>w.length))}">${h(k.name)}</h2><p class="lead">${h(k.tag)}</p><p class="lead">${h(k.line)}</p></div>`,
 points:s=>`<ul class="items ${s.items.length===3?'three':'many'}">${s.items.map(li).join('')}</ul>${s.quote?`<p class="quote">${h(s.quote)}</p>`:''}`,
 steps:s=>`<ol class="steps">${s.steps.map(li).join('')}</ol>`,
 menu:s=>`<div class="board">${s.rows.map(r=>`<div><b>${h(r[0])}</b><span class="pr">${h(r[1])}</span><p>${h(r[2])}</p><small>${h(r[3])}</small></div>`).join('')}</div>`,
 versus:(s,k)=>`<p class="lead">Crossed out is everybody else. Under it is ${h(k.name)}.</p><div class="vs">${s.rows.map(r=>`<div>${h(r[0])}<s class="old">${h(r[1])}</s><b>${h(r[2])}</b></div>`).join('')}</div>`,
 facts:s=>`<div class="facts">${s.facts.map(f=>`<div><b>${h(f[0])}</b>${h(f[1])}</div>`).join('')}</div><div class="band">${s.band.map((b,i)=>`<div class="${i===1?'hot':''}"><span>${h(b[0])}</span><span>${h(b[1])}</span></div>`).join('')}</div>`,
 costs:s=>{const m=Math.max(...s.rows.map(r=>r[2])),lo=s.rows.reduce((a,r)=>a+r[1],0),hi=s.rows.reduce((a,r)=>a+r[2],0);return`<p class="lead">Each bar runs from the low guess to the high one.</p><div class="costs">${s.rows.map(r=>`<div><div class="lab"><span>${h(r[0])}</span><b>${kd(r[1])} to ${kd(r[2])}</b></div><div class="track"><i style="left:${r[1]/m*100}%;width:${(r[2]-r[1])/m*100}%"></i></div></div>`).join('')}</div><div class="sum"><span>Total</span><span>${kd(lo)} to ${kd(hi)}</span></div>`},
 phases:s=>`<div class="phases">${s.cols.map(c=>`<div><h3>${h(c[0])}</h3>${h(c[1])}<ul>${c[2].map(x=>`<li>${h(x)}</li>`).join('')}</ul></div>`).join('')}</div>`,
 brand:s=>`<div class="sw" aria-hidden="true">${s.sw.map(c=>`<i style="background:${c}"></i>`).join('')}</div><div class="cols">${s.cols.map(c=>`<div><h3>${h(c[0])}</h3><ul>${c[1].map(x=>`<li>${h(x)}</li>`).join('')}</ul></div>`).join('')}</div>`,
 close:()=>`<div class="row"><button class="btn go" data-do="order">Order something</button><button class="btn" data-do="share">Share this pitch</button></div>`};
const titleOf=(s,k)=>s.k==='cover'?k.name:s.h;
function asText(k){const o=[k.name.toUpperCase(),k.tag,k.line,''];for(const s of k.slides){if(s.k==='cover')continue;o.push(s.h.toUpperCase());if(s.lead)o.push(s.lead);
 (s.items||s.steps||[]).forEach((a,i)=>o.push((s.steps?i+1+'. ':'')+a[0].replace(/[.]$/,'')+': '+a[1]));
 if(s.k==='menu')s.rows.forEach(r=>o.push(r[0]+(r[1]?', '+r[1]:'')+': '+r[2]+' '+r[3]+'.'));
 if(s.k==='versus')s.rows.forEach(r=>o.push(r[0]+': '+r[2]+' (everybody else: '+r[1]+')'));
 if(s.k==='facts'){s.facts.forEach(r=>o.push(r.join(' ')));s.band.forEach(r=>o.push(r.join(': ')))}
 if(s.k==='costs'){s.rows.forEach(r=>o.push(r[0]+': '+kd(r[1])+' to '+kd(r[2])));o.push('Total: '+kd(s.rows.reduce((a,r)=>a+r[1],0))+' to '+kd(s.rows.reduce((a,r)=>a+r[2],0)))}
 if(s.k==='phases')s.cols.forEach(c=>o.push(c[0]+' ('+c[1]+'): '+c[2].join('; ')));
 if(s.k==='brand'){s.cols.forEach(c=>o.push(c[0]+': '+c[1].join('; ')));o.push('Colors: '+s.sw.join(', '))}
 if(s.quote)o.push(s.quote);if(s.fine)o.push(s.fine);o.push('')}return o.join('\n').trim()}
let move=()=>{};
function pitch(k,i){
 document.title=k.name+' | Ghost Kitchen Lab';const N=k.slides.length,shared=k.custom&&!mine.some(m=>m.id===k.id);i=Math.max(0,Math.min(N-1,i|0));
 app.innerHTML=`<div style="${paint(k)}"><nav class="bar" aria-label="Pitch"><div class="wrap"><a class="btn" href="#/">Menu</a><label class="sr" for="jump">Jump to a slide</label><select id="jump">${k.slides.map((s,n)=>`<option value="${n}">${n+1}/${N} ${h(titleOf(s,k))}</option>`).join('')}</select><button class="btn" id="bk">Back</button><button class="btn go" id="nx">Next</button></div></nav><main id="stage"></main>
 <div class="wrap end"><div class="row">${shared?'<button class="btn go" data-do="save">Save to my menu</button>':''}<button class="btn" data-do="text">Copy pitch as text</button><button class="btn" data-do="share">Share link</button>${document.fullscreenEnabled?'<button class="btn" data-do="full">Full screen</button>':''}${k.custom&&!shared?`<a class="btn" href="#/edit/${h(k.id)}">Edit</a><button class="btn" data-do="del">Delete</button>`:''}</div></div><div class="room"></div></div>`;
 const show=()=>{const s=k.slides[i];$('#stage').innerHTML=`<section class="slide${s.k==='cover'?' cover':''}"><div class="wrap">${s.k==='cover'?'':`<h2>${h(s.h)}</h2>`}${s.k!=='cover'&&s.lead?`<p class="lead">${h(s.lead)}</p>`:''}${R[s.k](s,k)}${s.fine?`<p class="fine">${h(s.fine)}</p>`:''}</div></section>`;
  $('#jump').value=i;$('#bk').disabled=!i;$('#nx').disabled=i===N-1;history.replaceState(null,'','#/'+k.id+(i?'/'+(i+1):''));scrollTo(0,0)};
 move=d=>{const n=Math.max(0,Math.min(N-1,i+d));if(n!==i){i=n;show()}};
 $('#bk').onclick=()=>move(-1);$('#nx').onclick=()=>move(1);$('#jump').onchange=e=>{i=+e.target.value;show()};
 let x0=null,y0;const st=$('#stage');st.addEventListener('touchstart',e=>{x0=e.touches.length===1?e.touches[0].clientX:null;y0=e.touches[0].clientY},{passive:true});
 st.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>55&&Math.abs(dx)>2*Math.abs(dy))move(dx<0?1:-1)},{passive:true});
 let sure=0;
 app.firstElementChild.onclick=e=>{const b=e.target.closest('[data-do]');if(!b)return;({
  order(){if(shared){keep()}picked=k.custom&&shared?mine[0].id:k.id;location.hash='#/'},
  share(){share(linkFor(k),k.name)},text(){copy(asText(k),'Pitch copied')},
  save(){keep();toast('Saved to your menu');location.hash='#/'+mine[0].id},
  full(){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>toast('Full screen is blocked here'))},
  del(){if(!sure){sure=1;b.textContent='Tap again to delete';return}mine=mine.filter(m=>m.id!==k.id);store.set('mine',mine);location.hash='#/'}})[b.dataset.do]()};
 const keep=()=>{mine.unshift({...k.custom,id:newId()});store.set('mine',mine)};
 show()}
document.addEventListener('fullscreenchange',()=>{const b=$('[data-do=full]');if(b)b.textContent=document.fullscreenElement?'Exit full screen':'Full screen'});
document.addEventListener('keydown',e=>{if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)||!$('#stage'))return;if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)});

/* ---------- maker ---------- */
function maker(id){
 const old=mine.find(m=>m.id===id);if(id&&!old)return lost();
 let d=old?{...old}:{n:'',s:'',c:'',t:'',p:12,f:'taco',u:'orange',x:[]};document.title='Invent a restaurant';
 const f=(k,l,ph,m,mode='')=>`<div><label for="f${k}">${l}</label><input type="text" id="f${k}" maxlength="${m}" placeholder="${h(ph)}" value="${h(d[k])}" ${mode} autocomplete="off"></div>`;
 app.innerHTML=`<main class="wrap"><section class="sect"><a class="btn" href="#/">Menu</a><h1 class="after" style="font-size:clamp(32px,9vw,52px)">${old?'Change the restaurant':'Invent a restaurant'}</h1><form class="form" novalidate>
 <div><button type="button" class="btn" id="roll">Fill it in for me</button></div>
 ${f('n','What is it called?','Haunted Taco',50)}${f('s','What does it serve?','A taco',80)}${f('c','What is the one terrible rule?','Somebody already took one bite.',140)}${f('t','Slogan, if you have one','It was here before you.',80)}${f('p','Price of a normal meal, in dollars','12',3,'inputmode="numeric"')}
 <fieldset><legend>Picture</legend><div class="arts">${Object.keys(ART).map(a=>`<button type="button" data-f="${a}" aria-label="${a}">${art(a)}</button>`).join('')}</div></fieldset>
 <fieldset><legend>Color</legend><div class="row hues">${Object.keys(HUES).map(u=>`<button type="button" data-u="${u}" aria-label="${u}" style="background:${HUES[u][0]}"></button>`).join('')}</div></fieldset>
 <p class="err" role="alert" hidden></p><div><button class="btn go">${old?'Save the pitch':'Write the pitch'}</button></div></form></section><div class="room"></div></main>`;
 const mark=()=>app.querySelectorAll('[data-f],[data-u]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f?b.dataset.f===d.f:b.dataset.u===d.u));mark();
 const form=$('.form');form.addEventListener('click',e=>{const b=e.target.closest('[data-f],[data-u]');if(!b)return;if(b.dataset.f)d.f=b.dataset.f;else d.u=b.dataset.u;mark()});
 $('#roll').onclick=()=>{const l=lucky();d={...l,id:d.id};for(const k of'nsctp')$('#f'+k).value=d[k];mark()};
 $('#fc').addEventListener('input',()=>d.x=[]);
 form.onsubmit=e=>{e.preventDefault();for(const k of'nsctp')d[k]=$('#f'+k).value.trim();const er=$('.err'),miss=!d.n?['n','Give it a name.']:!d.s?['s','Say what it serves.']:!d.c?['c','It needs a rule. The rule is the business.']:!(+d.p>0)?['p','Put the price in as a number.']:null;
  if(miss){er.textContent=miss[1];er.hidden=false;$('#f'+miss[0]).focus();return}
  d.s=d.s.replace(/[.]+$/,'');d.p=Math.round(+d.p)||1;if(old)mine=mine.map(m=>m.id===id?d:m);else{d.id=newId();mine.unshift(d)}store.set('mine',mine);location.replace('#/'+d.id)}}

/* ---------- routes ---------- */
function route(){move=()=>{};$('#copybox')?.remove();const p=decodeURIComponent(location.hash.replace(/^#\/?/,'')).split('/');
 if(!p[0])home();else if(p[0]==='new')maker();else if(p[0]==='edit')maker(p[1]);
 else if(p[0]==='s'){const d=dec(p[1]||'');d?pitch(build(d),(p[2]|0)-1):lost()}
 else{const k=all().find(k=>k.id===p[0]);k?pitch(k,(p[1]|0)-1):lost()}
 scrollTo(0,0)}
addEventListener('hashchange',route);route();
