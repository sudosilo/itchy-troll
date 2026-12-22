/* BLUE PHONE EDIT: Keyloop voicemail lab. Bends, chops and sings recorded messages. Heavy sums run in a worker so the beat never stumbles. */
(function(){
"use strict";
const KL=window.KL;
KL.VOICES=[["plain","As recorded"],["chip","Chipmunk"],["deep","Deep"],["robot","Robot"],["ghost","Ghost"],["stut","Stutter"]];
function dsp(d,sr,kind,arg){
  function fft(re,im,inv){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
    for(let L=2;L<=n;L<<=1){const a=2*Math.PI/L*(inv?1:-1),h=L>>1;for(let k=0;k<h;k++){const c=Math.cos(a*k),s=Math.sin(a*k);for(let i=k;i<n;i+=L){const q=i+h,x=re[q]*c-im[q]*s,y=re[q]*s+im[q]*c;re[q]=re[i]-x;im[q]=im[i]-y;re[i]+=x;im[i]+=y}}}}
  const n=d.length,out=new Float32Array(n);
  function level(o){let a=0,b=0;for(let i=0;i<n;i++){a=Math.max(a,Math.abs(d[i]));b=Math.max(b,Math.abs(o[i]))}const k=b>0?a/b:1;for(let i=0;i<n;i++)o[i]*=k;return o}
  /* stretch without changing pitch, then resample back to the same length, so the words stay on the beat */
  if(kind==="chip"||kind==="deep"){
    const r=Math.pow(2,arg/12),W=Math.round(sr*.04)&~1,H=W>>1,S=Math.round(sr*.009),len=Math.ceil(n*r)+W*2,o=new Float32Array(len);let prev=-1;
    for(let p=0;p+W<len;p+=H){let at=Math.min(n-W-S-1,Math.max(S,Math.round(p/r)));
      if(prev>=0){let best=-1e9,bk=0;const nat=Math.min(n-W-1,prev+H);for(let k=-S;k<=S;k+=3){let c=0,e=1e-6;for(let i=0;i<H;i+=5){const x=d[at+k+i];c+=x*d[nat+i];e+=x*x}c/=Math.sqrt(e);if(c>best){best=c;bk=k}}at+=bk}
      for(let i=0;i<W;i++)o[p+i]+=d[at+i]*(.5-.5*Math.cos(2*Math.PI*i/W));prev=at}
    for(let i=0;i<n;i++){const x=i*r,j=Math.floor(x),f=x-j;out[i]=(o[j]||0)*(1-f)+(o[j+1]||0)*f}return level(out);
  }
  /* robot: every slice starts in step, so the voice lands on one note. ghost: every slice is scrambled, so only breath is left */
  if(kind==="robot"||kind==="ghost"){
    const N=kind==="robot"?1024:2048,H=kind==="robot"?Math.round(sr/arg):N>>2,w=new Float32Array(N);for(let i=0;i<N;i++)w[i]=.5-.5*Math.cos(2*Math.PI*i/N);
    for(let p=0;p<n;p+=H){const re=new Float32Array(N),im=new Float32Array(N);for(let i=0;i<N;i++)re[i]=(d[p+i]||0)*w[i];fft(re,im);
      if(kind==="robot")for(let i=0;i<N;i++){re[i]=Math.hypot(re[i],im[i]);im[i]=0}
      else for(let i=1;i<N/2;i++){const m=Math.hypot(re[i],im[i]),a=Math.random()*6.2832;re[i]=re[N-i]=m*Math.cos(a);im[i]=m*Math.sin(a);im[N-i]=-im[i]}
      fft(re,im,true);
      if(kind==="robot")for(let i=0;i<N;i++){const s=(i+N/2)%N,q=p+i;if(q<n)out[q]+=re[s]*w[i]}
      else for(let i=0;i<N;i++){const q=p+i;if(q<n)out[q]+=re[i]*w[i]}}
    return level(out);
  }
  /* stutter: chosen beats repeat their own first piece */
  if(kind==="stut"){const B=n/8,F=Math.round(sr*.004);[1,2,1,4,2,1,4,8].forEach((c,b)=>{const L=B/c;for(let k=0;k<c;k++){const s=Math.floor(b*B),o=Math.floor(b*B+k*L),m=Math.floor(L);for(let i=0;i<m&&o+i<n;i++)out[o+i]=(d[s+i]||0)*Math.min(1,i/F,(m-i)/F)}});return out}
  /* nine cuts on the loudest attacks, plus the steadiest note in the message for singing */
  if(kind==="study"){
    const h=Math.round(sr*.005),m=Math.floor(n/h),e=new Float32Array(m);let pk=0;for(let i=0;i<m;i++){let s=0;for(let j=0;j<h;j++){const v=d[i*h+j];s+=v*v}e[i]=Math.sqrt(s/h);pk=Math.max(pk,e[i])}
    const c=[];for(let i=2;i<m;i++){const v=e[i]-Math.min(e[i-1],e[i-2],i>4?e[i-5]:9);if(v>pk*.07)c.push([v,i])}c.sort((a,b)=>b[0]-a[0]);
    let cuts=[];for(const x of c){if(cuts.length>=9)break;if(cuts.every(y=>Math.abs(y-x[1])>18))cuts.push(x[1])}
    cuts.sort((a,b)=>a-b);if(!cuts.length)cuts=[0];
    while(cuts.length<9){let bi=0,bl=0;for(let i=0;i<cuts.length;i++){const l=(i+1<cuts.length?cuts[i+1]:m)-cuts[i];if(l>bl){bl=l;bi=i}}cuts.splice(bi+1,0,cuts[bi]+Math.max(1,bl>>1))}
    const T=cuts.map((x,i)=>{const a=Math.max(0,x*h/sr-.006);let q=i<8?cuts[i+1]:m;while(q>x+6&&e[q-1]<pk*.03)q--;return [a,Math.max(.05,Math.min(.75,q*h/sr-a))]});
    let best=[0,200,0];const W=Math.round(sr*.03);for(let i=0;i<m-14;i+=4){if(e[i]<pk*.3)continue;const o=i*h;let lo=Math.floor(sr/480),hi=Math.floor(sr/75),bc=0,bl=0,cs=[];if(o+W+hi>=n)break;
      for(let l=lo;l<=hi;l++){let s=0,x=1e-9,y=1e-9;for(let j=0;j<W;j+=4){const u=d[o+j],v=d[o+j+l];s+=u*v;x+=u*u;y+=v*v}cs[l]=s/Math.sqrt(x*y);if(cs[l]>bc){bc=cs[l];bl=l}}
      for(let l=lo+1;l<bl;l++)if(cs[l]>bc*.93&&cs[l]>=cs[l-1]&&cs[l]>=(cs[l+1]||0)){bl=l;break}
      const sc=bc*(.6+.4*e[i]/pk);if(sc>best[2])best=[o/sr,sr/bl,sc]}
    return {cuts:T,at:best[0],hz:best[1]};
  }
}
KL.dsp=dsp;
let wk=null,no=0;const wait={};
function ask(d,sr,kind,arg){
  return new Promise(ok=>{
    if(!wk)try{wk=new Worker(URL.createObjectURL(new Blob(["const dsp="+dsp.toString()+";onmessage=e=>{const m=e.data;postMessage({i:m.i,r:dsp(m.d,m.sr,m.k,m.a)})}"],{type:"text/javascript"})));wk.onmessage=e=>{wait[e.data.i](e.data.r);delete wait[e.data.i]}}catch(e){wk=null}
    if(!wk){ok(dsp(d,sr,kind,arg));return}
    wait[++no]=ok;wk.postMessage({i:no,d:d,sr:sr,k:kind,a:arg});
  });
}
/* Makes one bent copy of a message, or studies it. Finished work is remembered on the message. */
KL.bend=function(id,voice,key){
  const m=KL.mail[id];if(!m||voice==="plain")return Promise.resolve();m.bent=m.bent||{};
  if(m.bent[voice]&&m.bent[voice].key===(voice==="robot"?key:0))return Promise.resolve();
  const arg={chip:9,deep:-7,robot:110*Math.pow(2,(key-9)/12)}[voice]||0;
  return ask(m.buf.getChannelData(0),m.buf.sampleRate,voice,arg).then(r=>{const b=KL.audio.ctx.createBuffer(1,r.length,m.buf.sampleRate);b.getChannelData(0).set(r);m.bent[voice]={buf:b,key:voice==="robot"?key:0}});
};
KL.study=function(id){const m=KL.mail[id];if(!m)return Promise.resolve();return m.study||(m.study=ask(m.buf.getChannelData(0),m.buf.sampleRate,"study",0).then(r=>{m.cuts=r.cuts;m.at=r.at;m.hz=r.hz}))};
KL.mailBuf=function(id,voice){const m=KL.mail[id];return m&&((m.bent&&m.bent[voice]&&m.bent[voice].buf)||m.buf)};

/* small enough to send over the band room: 16 kHz, one byte a sample */
KL.packMail=function(raw){
  const r=raw.rate/16000,n=Math.floor(raw.data.length/r),b=new Uint8Array(n);
  for(let i=0;i<n;i++){let s=0,c=0;for(let j=Math.floor(i*r);j<(i+1)*r;j++){s+=raw.data[j]||0;c++}const v=Math.max(-1,Math.min(1,s/c)),q=Math.sign(v)*Math.log(1+255*Math.abs(v))/Math.log(256);b[i]=Math.round((q+1)*127.5)}
  let t="";for(let i=0;i<n;i+=8192)t+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return btoa(t);
};
KL.unpackMail=function(t){const s=atob(t),d=new Float32Array(s.length);for(let i=0;i<d.length;i++){const q=s.charCodeAt(i)/127.5-1;d[i]=Math.sign(q)*(Math.pow(256,Math.abs(q))-1)/255}return d};
})();
