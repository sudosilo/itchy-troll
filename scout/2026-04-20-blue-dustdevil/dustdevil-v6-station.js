/* dustdevil-v6-station.js
   BLUE PHONE EDIT: copied from stompbox-lab-v8-station.js. Plays Pajamastan Radio inside the app, locked to the bars of the room.

   The song comes from its layers, cut into six second pieces. Every piece is placed on the server clock, the same clock
   the loop counts its bars on, so the station and the drums stay together on this phone and on every other phone.

   o.ctx()     the AudioContext, or nothing before the first tap
   o.clock     the server clock
   o.late()    seconds this phone shifts its sound, the same shift the loop uses
   o.onChange  called when the words from text() may have changed
   set(info)   info is the station part of the loop message, or null while the room does not follow */
(function(){
"use strict";
const CROSS=.006;

window.createStation=function(o){
  let info=null,on=false,vol=1,timer=null,gaps=[],gap=0,out=null,playing=null,metas=new Map(),said="";

  function change(){const t=text();if(t!==said){said=t;if(o.onChange)o.onChange(t)}}
  /* The gap between the server clock and the audio clock, the middle of the last readings, so one jumpy reading moves nothing. */
  function readGap(ctx){
    const g=o.clock.now()-ctx.currentTime*1000;
    if(gaps.length&&Math.abs(g-gap)>60)gaps=[];
    gaps.push(g);if(gaps.length>25)gaps.shift();
    gap=gaps.slice().sort((a,b)=>a-b)[gaps.length>>1];
  }
  const when=ms=>(ms-gap)/1000+o.late();

  function meta(track){
    if(!metas.has(track)){
      if(metas.size>4)metas.delete(metas.keys().next().value);
      const p=fetch(info.home+"api/layers?track="+encodeURIComponent(track)).then(r=>{if(!r.ok)throw new Error("layers "+r.status);return r.json()});
      p.catch(()=>setTimeout(()=>metas.delete(track),2000));
      metas.set(track,p);
    }
    return metas.get(track);
  }
  async function sound(ctx,url){
    for(let k=0;;k++){
      try{const r=await fetch(url);if(!r.ok)throw new Error("piece "+r.status);return await ctx.decodeAudioData(await r.arrayBuffer())}
      catch(e){if(k>=2)throw e;await new Promise(f=>setTimeout(f,400*Math.pow(2,k)))}
    }
  }

  /* One song on the air. It loads pieces a few seconds ahead and puts each one on the clock when it arrives. */
  function open(ctx,e){
    const song={key:e.track+"@"+e.zero,e:e,gain:ctx.createGain(),src:new Set(),next:null,dead:false,info:null,stopAt:null,sounding:false};
    song.gain.gain.value=1;song.gain.connect(out);
    meta(e.track).then(m=>{if(!song.dead){song.info=m;song.gain.gain.value=m.gain||1}}).catch(()=>{if(!song.dead){close(song,0);if(playing===song)playing=null}});
    return song;
  }
  function close(song,sec){
    if(song.dead)return;
    song.dead=true;
    const g=song.gain.gain,t=o.ctx().currentTime;
    g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+sec+.02);
    setTimeout(()=>{song.src.forEach(s=>{try{s.stop()}catch(e){}});song.gain.disconnect()},sec*1000+200);
  }
  function pump(ctx,song){
    const L=song.info;if(!L)return;
    const now=o.clock.now(),len=L.len*1000,at=Math.max(now-song.e.zero,song.e.at-song.e.zero,0);
    if(song.next===null||song.next*len<at-len)song.next=Math.floor(at/len);
    while(song.next*len<at+13000&&song.next*L.len<L.seconds){
      const n=song.next++;
      Promise.all(L.stems.map(s=>s.has[n]?sound(ctx,info?info.home+"api/layer?track="+encodeURIComponent(song.e.track)+"&k="+s.k+"&n="+n:"").catch(()=>null):null))
        .then(bufs=>{if(!song.dead&&on)put(ctx,song,n,bufs)});
    }
  }
  function put(ctx,song,n,bufs){
    const L=song.info,from=song.e.zero+n*L.len*1000,first=when(Math.max(from,song.e.at))-CROSS,start=when(from)-CROSS,end=start+L.len+2*CROSS;
    const t=Math.max(first,ctx.currentTime+.03);
    if(t>end-.05)return;
    bufs.forEach(b=>{
      if(!b)return;
      /* Some browsers leave the silence that an mp3 encoder adds in front. The piece is then longer than it should be. */
      const extra=b.duration>L.len+2*L.pad+.012?1105/44100:0;
      const s=ctx.createBufferSource(),g=ctx.createGain();
      s.buffer=b;s.connect(g);g.connect(song.gain);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+2*CROSS);
      g.gain.setValueAtTime(1,end-2*CROSS);g.gain.linearRampToValueAtTime(0,end);
      s.start(t,L.pad+extra-CROSS+(t-start));s.stop(end+.01);
      song.src.add(s);s.onended=()=>{song.src.delete(s);g.disconnect()};
    });
    if(bufs.some(Boolean))song.sounding=true;
    change();
  }

  function tick(){
    const ctx=o.ctx();
    if(!on||!info||!ctx||ctx.state!=="running"||!o.clock.synced){if(playing){close(playing,.1);playing=null}gaps=[];change();return}
    readGap(ctx);
    if(gaps.length<4)return;
    if(!out){
      const cap=ctx.createDynamicsCompressor();
      cap.threshold.value=-3;cap.knee.value=2;cap.ratio.value=20;cap.attack.value=.003;cap.release.value=.15;
      out=ctx.createGain();out.gain.value=vol;out.connect(cap);cap.connect(ctx.destination);
    }
    const now=o.clock.now(),e=info.next&&info.next.at<=now+50?info.next:info.now;
    const key=e&&e.track?e.track+"@"+e.zero:"";
    if(playing&&playing.key!==key){close(playing,.4);playing=null}
    if(!playing&&key)playing=open(ctx,e);
    if(playing&&!playing.dead)pump(ctx,playing);
    /* The next song is asked for early, so it is ready when it begins. */
    if(info.next&&info.next.track)meta(info.next.track).catch(()=>{});
    change();
  }

  function text(){
    if(!info)return "";
    const n=info.now;
    if(!n)return "finding the station";
    if(!n.track)return n.why==="break"?"station break, keep playing":(n.title?n.title+", ":"")+"no tempo map, free running";
    if(on&&!(playing&&playing.sounding))return "loading "+n.title;
    return n.title;
  }
  return {
    set:function(i){info=i&&typeof i.home==="string"&&/^https?:\/\//.test(i.home)?i:null;change()},
    listen:function(v){on=!!v;if(on&&!timer)timer=setInterval(tick,40);if(!on){tick();clearInterval(timer);timer=null}change()},
    volume:function(v){vol=v;if(out)out.gain.value=v},
    get on(){return on},
    text:text
  };
};
})();
