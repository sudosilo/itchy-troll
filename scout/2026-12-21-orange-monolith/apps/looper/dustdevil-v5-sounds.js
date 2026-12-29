/* dustdevil-v5-sounds.js
   BLUE PHONE: the whole sound bank. Every sound is worked out in code, there are no sound files.
   The first bank is the original Looper bank, untouched. The second bank is new in v4.
   root is the MIDI note a sound is tuned to, so Notes mode can play it in key. */
const SOUNDS = [
  // ---- DRUMS ----
  {
    id: 'kick1', name: 'KICK', cat: 'drums',
    render(ctx) {
      const n = ctx.sampleRate * 0.45, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=Math.sin(2*Math.PI*(180*Math.exp(-t*28))*t)*Math.exp(-t*14)*0.95;}
      return b;
    }
  },
  {
    id: 'kick2', name: 'SUB KICK', cat: 'drums',
    render(ctx) {
      const n = ctx.sampleRate * 0.6, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=Math.sin(2*Math.PI*(60*Math.exp(-t*12))*t)*Math.exp(-t*7)*0.98;}
      return b;
    }
  },
  {
    id: 'kick3', name: 'PUNCHY', cat: 'drums',
    render(ctx) {
      const n = ctx.sampleRate * 0.3, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;const click=(Math.random()*2-1)*Math.exp(-t*200);const body=Math.sin(2*Math.PI*(150*Math.exp(-t*40))*t)*Math.exp(-t*20);d[i]=(click*0.3+body*0.9);}
      return b;
    }
  },
  {
    id: 'snare1', name: 'SNARE', cat: 'drums',
    render(ctx) {
      const n = ctx.sampleRate * 0.3, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=(Math.sin(2*Math.PI*220*t)*Math.exp(-t*30)*0.4+(Math.random()*2-1)*Math.exp(-t*18)*0.7)*0.85;}
      return b;
    }
  },
  {
    id: 'snare2', name: 'RIM', cat: 'drums',
    render(ctx) {
      const n = ctx.sampleRate * 0.08, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=(Math.sin(2*Math.PI*1200*t)+Math.sin(2*Math.PI*1800*t))*0.5*Math.exp(-t*80);}
      return b;
    }
  },
  {
    id: 'snare3', name: 'BRUSH', cat: 'drums',
    render(ctx) {
      const n = ctx.sampleRate * 0.25, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=(Math.random()*2-1)*Math.exp(-t*22)*0.5+Math.sin(2*Math.PI*180*t)*Math.exp(-t*35)*0.2;}
      return b;
    }
  },
  {
    id: 'hhc', name: 'HI-HAT', cat: 'drums',
    render(ctx) {
      const n = ctx.sampleRate * 0.1, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=(Math.random()*2-1)*Math.exp(-t*60)*0.7;}
      return b;
    }
  },
  {
    id: 'hho', name: 'OPEN HH', cat: 'drums',
    render(ctx) {
      const n = ctx.sampleRate * 0.55, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=(Math.random()*2-1)*Math.exp(-t*7)*0.6;}
      return b;
    }
  },
  {
    id: 'ride', name: 'RIDE', cat: 'drums',
    render(ctx) {
      const n = ctx.sampleRate * 1.0, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;const ring=Math.sin(2*Math.PI*740*t)*0.3+Math.sin(2*Math.PI*1480*t)*0.15;const noise=(Math.random()*2-1)*0.1;d[i]=(ring+noise)*Math.exp(-t*4)*0.7;}
      return b;
    }
  },
  {
    id: 'crash', name: 'CRASH', cat: 'drums',
    render(ctx) {
      const n = ctx.sampleRate * 1.5, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=(Math.random()*2-1)*Math.exp(-t*3.5)*0.75;}
      return b;
    }
  },
  {
    id: 'tom1', name: 'HI TOM', cat: 'drums',
    render(ctx) {
      const n = ctx.sampleRate * 0.35, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=Math.sin(2*Math.PI*(300*Math.exp(-t*18))*t)*Math.exp(-t*10)*0.8;}
      return b;
    }
  },
  {
    id: 'tom2', name: 'LO TOM', cat: 'drums',
    render(ctx) {
      const n = ctx.sampleRate * 0.5, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=Math.sin(2*Math.PI*(140*Math.exp(-t*12))*t)*Math.exp(-t*7)*0.85;}
      return b;
    }
  },

  // ---- PERC ----
  {
    id: 'clap', name: 'CLAP', cat: 'perc',
    render(ctx) {
      const n = ctx.sampleRate * 0.18, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;const b1=(Math.random()*2-1)*Math.exp(-t*120)*(t<0.005?1:0);const b2=(Math.random()*2-1)*Math.exp(-(t-0.012)*60)*(t>0.008?1:0);d[i]=(b1+b2)*0.8;}
      return b;
    }
  },
  {
    id: 'clave', name: 'CLAVE', cat: 'perc',
    render(ctx) {
      const n = ctx.sampleRate * 0.06, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=(Math.sin(2*Math.PI*2500*t)+Math.sin(2*Math.PI*3300*t))*0.5*Math.exp(-t*120)*0.8;}
      return b;
    }
  },
  {
    id: 'cowbell', name: 'COWBELL', cat: 'perc',
    render(ctx) {
      const n = ctx.sampleRate * 0.7, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=(Math.sin(2*Math.PI*562*t)+Math.sin(2*Math.PI*845*t))*0.5*Math.exp(-t*6)*0.7;}
      return b;
    }
  },
  {
    id: 'shaker', name: 'SHAKER', cat: 'perc',
    render(ctx) {
      const n = ctx.sampleRate * 0.15, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;const env=Math.sin(Math.PI*t/0.15);d[i]=(Math.random()*2-1)*env*0.45;}
      return b;
    }
  },
  {
    id: 'tamb', name: 'TAMBR', cat: 'perc',
    render(ctx) {
      const n = ctx.sampleRate * 0.2, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;const jingle=Math.sin(2*Math.PI*3200*t)*Math.exp(-t*35)*0.5;const noise=(Math.random()*2-1)*Math.exp(-t*20)*0.4;d[i]=jingle+noise;}
      return b;
    }
  },
  {
    id: 'congas', name: 'CONGA', cat: 'perc',
    render(ctx) {
      const n = ctx.sampleRate * 0.3, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=Math.sin(2*Math.PI*(400*Math.exp(-t*15))*t)*Math.exp(-t*12)*0.8;}
      return b;
    }
  },

  // ---- BASS ----
  {
    id: 'bass1', name: 'BASS', cat: 'bass',
    render(ctx) {
      const n = ctx.sampleRate * 0.6, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=Math.sin(2*Math.PI*(80+40*Math.exp(-t*10))*t)*Math.exp(-t*5)*0.9;}
      return b;
    }
  },
  {
    id: 'bass2', name: 'SUB', cat: 'bass',
    render(ctx) {
      const n = ctx.sampleRate * 0.9, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=Math.sin(2*Math.PI*55*t)*Math.exp(-t*3)*0.95;}
      return b;
    }
  },
  {
    id: 'bass3', name: 'PLUCK', cat: 'bass',
    render(ctx) {
      const n = ctx.sampleRate * 0.5, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;const saw=((110*t)%1)*2-1;d[i]=saw*Math.exp(-t*8)*0.7;}
      return b;
    }
  },
  {
    id: 'bass4', name: 'FRETLESS', cat: 'bass',
    render(ctx) {
      const n = ctx.sampleRate * 0.8, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;const f=98*(1+0.005*Math.sin(2*Math.PI*5*t));d[i]=Math.sin(2*Math.PI*f*t)*Math.exp(-t*4)*0.8;}
      return b;
    }
  },
  {
    id: 'bass5', name: '808', cat: 'bass',
    render(ctx) {
      const n = ctx.sampleRate * 1.2, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;const f=50+200*Math.exp(-t*30);d[i]=Math.sin(2*Math.PI*f*t)*Math.exp(-t*2)*0.95;}
      return b;
    }
  },

  // ---- SYNTH ----
  {
    id: 'lead1', name: 'LEAD', cat: 'synth',
    render(ctx) {
      const n = ctx.sampleRate * 0.5, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;const saw=((440*t)%1)*2-1;d[i]=saw*Math.exp(-t*4)*0.5;}
      return b;
    }
  },
  {
    id: 'lead2', name: 'SQUARE', cat: 'synth',
    render(ctx) {
      const n = ctx.sampleRate * 0.5, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=(Math.sin(2*Math.PI*440*t)>0?1:-1)*Math.exp(-t*4)*0.45;}
      return b;
    }
  },
  {
    id: 'lead3', name: 'SINE', cat: 'synth',
    render(ctx) {
      const n = ctx.sampleRate * 0.6, b = ctx.createBuffer(1,n,ctx.sampleRate), d = b.getChannelData(0);
      for (let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=Math.sin(2*Math.PI*440*t)*Math.exp(-t*3)*0.7;}
      return b;
    }
  },
  {
    id: 'chord1', name: 'CHORD', cat: 'synth',
    render(ctx) {
      const n=ctx.sampleRate*0.9,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      const fr=[261.6,329.6,392.0];
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;let s=0;for(const f of fr)s+=Math.sin(2*Math.PI*f*t);d[i]=(s/fr.length)*Math.exp(-t*3.5)*0.7;}
      return b;
    }
  },
  {
    id: 'chord2', name: 'MIN CHORD', cat: 'synth',
    render(ctx) {
      const n=ctx.sampleRate*0.9,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      const fr=[261.6,311.1,392.0];
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;let s=0;for(const f of fr)s+=Math.sin(2*Math.PI*f*t);d[i]=(s/fr.length)*Math.exp(-t*3.5)*0.7;}
      return b;
    }
  },
  {
    id: 'arp1', name: 'ARP UP', cat: 'synth',
    render(ctx) {
      const sr=ctx.sampleRate,n=sr*0.6,b=ctx.createBuffer(1,n,sr),d=b.getChannelData(0);
      const notes=[261.6,329.6,392.0,523.2];
      for(let i=0;i<n;i++){const t=i/sr;const ni=Math.min(Math.floor(t/0.15),notes.length-1);const f=notes[ni];d[i]=Math.sin(2*Math.PI*f*t)*Math.exp(-(t%0.15)*20)*0.6;}
      return b;
    }
  },
  {
    id: 'arp2', name: 'ARP DN', cat: 'synth',
    render(ctx) {
      const sr=ctx.sampleRate,n=sr*0.6,b=ctx.createBuffer(1,n,sr),d=b.getChannelData(0);
      const notes=[523.2,392.0,329.6,261.6];
      for(let i=0;i<n;i++){const t=i/sr;const ni=Math.min(Math.floor(t/0.15),notes.length-1);const f=notes[ni];d[i]=Math.sin(2*Math.PI*f*t)*Math.exp(-(t%0.15)*20)*0.6;}
      return b;
    }
  },
  {
    id: 'pad1', name: 'PAD', cat: 'synth',
    render(ctx) {
      const n=ctx.sampleRate*1.5,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      const fr=[220,277.2,329.6];
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;let s=0;for(const f of fr)s+=Math.sin(2*Math.PI*f*t+Math.sin(2*Math.PI*0.5*t)*0.2);const env=Math.min(t*2,1)*Math.exp(-t*1.2);d[i]=(s/fr.length)*env*0.5;}
      return b;
    }
  },
  {
    id: 'stab', name: 'STAB', cat: 'synth',
    render(ctx) {
      const n=ctx.sampleRate*0.2,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      const fr=[261.6,392.0,523.2];
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;let s=0;for(const f of fr)s+=((f*t)%1)*2-1;d[i]=(s/fr.length)*Math.exp(-t*25)*0.6;}
      return b;
    }
  },

  // ---- KEYS ----
  {
    id: 'piano', name: 'PIANO', cat: 'keys',
    render(ctx) {
      const n=ctx.sampleRate*1.2,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      const f=261.6;
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;const h=Math.sin(2*Math.PI*f*t)+Math.sin(2*Math.PI*f*2*t)*0.4+Math.sin(2*Math.PI*f*3*t)*0.2+Math.sin(2*Math.PI*f*4*t)*0.1;d[i]=(h/1.7)*Math.exp(-t*3)*0.7;}
      return b;
    }
  },
  {
    id: 'epiano', name: 'E-PIANO', cat: 'keys',
    render(ctx) {
      const n=ctx.sampleRate*1.0,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      const f=329.6;
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;const mod=Math.sin(2*Math.PI*f*4*t)*0.8;const car=Math.sin(2*Math.PI*f*t+mod);d[i]=car*Math.exp(-t*2.5)*0.65;}
      return b;
    }
  },
  {
    id: 'organ', name: 'ORGAN', cat: 'keys',
    render(ctx) {
      const n=ctx.sampleRate*1.0,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      const f=261.6;
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;const s=Math.sin(2*Math.PI*f*t)+Math.sin(2*Math.PI*f*2*t)*0.9+Math.sin(2*Math.PI*f*3*t)*0.6+Math.sin(2*Math.PI*f*4*t)*0.4;const env=Math.min(t*20,1)*(1-Math.max(0,(t-0.9)*10));d[i]=(s/2.9)*env*0.55;}
      return b;
    }
  },
  {
    id: 'marimba', name: 'MARIMBA', cat: 'keys',
    render(ctx) {
      const n=ctx.sampleRate*0.8,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      const f=523.2;
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=(Math.sin(2*Math.PI*f*t)+Math.sin(2*Math.PI*f*4*t)*0.15)*Math.exp(-t*5)*0.7;}
      return b;
    }
  },
  {
    id: 'vibe', name: 'VIBES', cat: 'keys',
    render(ctx) {
      const n=ctx.sampleRate*1.5,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      const f=440;
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;const vib=Math.sin(2*Math.PI*5*t)*0.01;d[i]=Math.sin(2*Math.PI*(f+vib)*t)*Math.exp(-t*2)*0.65;}
      return b;
    }
  },
  {
    id: 'bells', name: 'BELLS', cat: 'keys',
    render(ctx) {
      const n=ctx.sampleRate*2.0,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      const partials=[[1,1],[2.756,0.6],[5.404,0.25],[8.933,0.12]];
      const f=440;
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;let s=0;for(const[r,a]of partials)s+=Math.sin(2*Math.PI*f*r*t)*a*Math.exp(-t*r*1.5);d[i]=s*0.4;}
      return b;
    }
  },

  // ---- FX ----
  {
    id: 'riser', name: 'RISER', cat: 'fx',
    render(ctx) {
      const n=ctx.sampleRate*1.5,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++){const t=i/n;const f=100+3000*t;d[i]=Math.sin(2*Math.PI*f*(i/ctx.sampleRate))*(t*0.7);}
      return b;
    }
  },
  {
    id: 'drop', name: 'DROP', cat: 'fx',
    render(ctx) {
      const n=ctx.sampleRate*1.0,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++){const t=i/n;const f=2000-1900*t;d[i]=Math.sin(2*Math.PI*f*(i/ctx.sampleRate))*Math.exp(-t*2)*0.7;}
      return b;
    }
  },
  {
    id: 'zap', name: 'ZAP', cat: 'fx',
    render(ctx) {
      const n=ctx.sampleRate*0.2,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++){const t=i/n;const f=4000-3500*t;d[i]=Math.sin(2*Math.PI*f*(i/ctx.sampleRate))*Math.exp(-t*15)*0.8;}
      return b;
    }
  },
  {
    id: 'laser', name: 'LASER', cat: 'fx',
    render(ctx) {
      const n=ctx.sampleRate*0.35,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++){const t=i/n;const f=3000-2500*(t*t);const sq=Math.sin(2*Math.PI*f*(i/ctx.sampleRate))>0?1:-1;d[i]=sq*Math.exp(-t*5)*0.7;}
      return b;
    }
  },
  {
    id: 'rewind', name: 'REWIND', cat: 'fx',
    render(ctx) {
      const n=ctx.sampleRate*0.8,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++){const t=i/n;const f=800+1200*(1-t);d[i]=(Math.random()*2-1)*0.3+Math.sin(2*Math.PI*f*(i/ctx.sampleRate))*0.4*t;}
      return b;
    }
  },
  {
    id: 'cymrev', name: 'REV CYM', cat: 'fx',
    render(ctx) {
      const n=ctx.sampleRate*1.2,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++){const t=i/n;d[i]=(Math.random()*2-1)*Math.exp(-(1-t)*6)*0.65;}
      return b;
    }
  },
  {
    id: 'glitch', name: 'GLITCH', cat: 'fx',
    render(ctx) {
      const n=ctx.sampleRate*0.3,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;const gate=Math.floor(t*40)%3!==0?1:0;d[i]=(Math.random()*2-1)*gate*0.7;}
      return b;
    }
  },
  {
    id: 'whoosh', name: 'WHOOSH', cat: 'fx',
    render(ctx) {
      const n=ctx.sampleRate*0.7,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++){const t=i/n;const env=Math.sin(Math.PI*t);d[i]=(Math.random()*2-1)*env*0.6;}
      return b;
    }
  },

  // ---- FOLEY ----
  {
    id: 'click', name: 'CLICK', cat: 'foley',
    render(ctx) {
      const n=ctx.sampleRate*0.02,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=(Math.random()*2-1)*Math.exp(-t*800)*0.9;}
      return b;
    }
  },
  {
    id: 'snap', name: 'SNAP', cat: 'foley',
    render(ctx) {
      const n=ctx.sampleRate*0.05,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=(Math.random()*2-1)*Math.exp(-t*150)*0.85;}
      return b;
    }
  },
  {
    id: 'thud', name: 'THUD', cat: 'foley',
    render(ctx) {
      const n=ctx.sampleRate*0.25,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;d[i]=(Math.sin(2*Math.PI*60*t)+(Math.random()*2-1)*0.3)*Math.exp(-t*18)*0.9;}
      return b;
    }
  },
  {
    id: 'stomp', name: 'STOMP', cat: 'foley',
    render(ctx) {
      const n=ctx.sampleRate*0.3,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;const low=Math.sin(2*Math.PI*80*t)*Math.exp(-t*20);const slap=(Math.random()*2-1)*Math.exp(-t*80)*0.5;d[i]=(low+slap)*0.85;}
      return b;
    }
  },
  {
    id: 'glass', name: 'GLASS', cat: 'foley',
    render(ctx) {
      const n=ctx.sampleRate*1.8,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      const fr=[523.2,783.99,1046.5];
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;let s=0;for(const f of fr)s+=Math.sin(2*Math.PI*f*t);d[i]=(s/fr.length)*Math.exp(-t*1.2)*0.5;}
      return b;
    }
  },

  // ---- VOX ----
  {
    id: 'vox1', name: 'SHOUT', cat: 'vox',
    render(ctx) {
      const n=ctx.sampleRate*0.25,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;const f=300+50*Math.sin(2*Math.PI*8*t);const vow=Math.sin(2*Math.PI*f*t)+Math.sin(2*Math.PI*f*2*t)*0.5+Math.sin(2*Math.PI*900*t)*0.3;d[i]=(vow/1.8)*Math.exp(-t*10)*0.6;}
      return b;
    }
  },
  {
    id: 'vox2', name: 'HEY', cat: 'vox',
    render(ctx) {
      const n=ctx.sampleRate*0.35,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;const f=220+20*Math.sin(2*Math.PI*6*t);const vow=Math.sin(2*Math.PI*f*t)*0.8+Math.sin(2*Math.PI*800*t)*0.2;const env=Math.min(t*30,1)*Math.exp(-t*5);d[i]=vow*env*0.55;}
      return b;
    }
  },
  {
    id: 'vox3', name: 'BREATH', cat: 'vox',
    render(ctx) {
      const n=ctx.sampleRate*0.5,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++){const t=i/n;const env=Math.sin(Math.PI*t);d[i]=(Math.random()*2-1)*env*0.3;}
      return b;
    }
  },
  {
    id: 'vox4', name: 'GRUNT', cat: 'vox',
    render(ctx) {
      const n=ctx.sampleRate*0.2,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++){const t=i/ctx.sampleRate;const f=120+30*Math.sin(2*Math.PI*10*t);const noise=(Math.random()*2-1)*0.4;const tone=Math.sin(2*Math.PI*f*t)*0.6;d[i]=(tone+noise)*Math.exp(-t*12)*0.7;}
      return b;
    }
  },
];

/* BLUE PHONE: v4 sounds */
(function(){
"use strict";
const TAU=Math.PI*2, nz=()=>Math.random()*2-1;
/* make(sampleRate) returns a function of time in seconds that gives one sample. The result is levelled to peak. */
function add(id,name,cat,sec,peak,root,make){
  SOUNDS.push({id:id,name:name,cat:cat,root:root,render:function(ctx){
    const sr=ctx.sampleRate,n=Math.floor(sr*sec),b=ctx.createBuffer(1,n,sr),d=b.getChannelData(0),f=make(sr);
    let top=0;
    for(let i=0;i<n;i++){d[i]=f(i/sr);const a=Math.abs(d[i]);if(a>top)top=a}
    const g=top?peak/top:0,fade=Math.floor(sr*0.01);
    for(let i=0;i<n;i++)d[i]*=g*(i>n-fade?(n-i)/fade:1);
    return b;
  }});
}
/* A resonant band of sound, used for vowels, wind and filters. */
function band(sr,freq,q){
  let y1=0,y2=0;
  return function(x,f){
    const w=TAU*(f||freq)/sr,r=Math.exp(-w/(2*q)),y=(1-r)*x+2*r*Math.cos(w)*y1-r*r*y2;
    y2=y1;y1=y;return y;
  };
}
/* A plucked string: a burst of noise going round a short delay and losing its top end on each trip. */
function string(sr,freq,soft,hold){
  const n=Math.round(sr/freq),line=new Float32Array(n);let last=0,i=0;
  for(let k=0;k<n;k++){last+=(nz()-last)*soft;line[k]=last}
  return function(){
    const j=(i+1)%n,out=line[i];
    line[i]=(line[i]*0.5+line[j]*0.5)*hold;i=j;return out;
  };
}
function vowel(id,name,f1,f2,f3,attack){
  add(id,name,"vox",0.9,0.7,57,function(sr){
    const a=band(sr,f1,9),b=band(sr,f2,12),c=band(sr,f3,12);let ph=0;
    return function(t){
      const f=220*(1+0.012*Math.sin(TAU*5.2*t)*Math.min(1,t*4));ph=(ph+f/sr)%1;
      const x=(ph*2-1)+nz()*0.05;
      return (a(x)+b(x)*0.6+c(x)*0.25)*Math.min(1,t/attack)*Math.exp(-t*2.4);
    };
  });
}
add("triangle","TRIANGLE","perc",1.4,0.45,null,()=>t=>(Math.sin(TAU*3951*t)+Math.sin(TAU*6271*t)*0.6+Math.sin(TAU*8870*t)*0.3)*Math.exp(-t*4));
add("block","WOOD","perc",0.12,0.8,null,()=>t=>(Math.sin(TAU*880*t)+Math.sin(TAU*1310*t)*0.5+nz()*0.2*Math.exp(-t*400))*Math.exp(-t*60));
add("upright","UPRIGHT","bass",1.1,0.9,33,sr=>{const s=string(sr,55,0.18,0.996);return t=>s()*Math.exp(-t*1.6)+Math.sin(TAU*110*t)*0.12*Math.exp(-t*4)});
add("reese","REESE","bass",0.8,0.8,33,sr=>{let lp=0;return t=>{const x=((55*t)%1)+((55.6*t)%1)+((54.5*t)%1)-1.5;lp+=(x-lp)*0.09;return lp*Math.min(1,t*80)*Math.exp(-t*1.5)}});
add("acid","ACID","bass",0.4,0.75,45,sr=>{const f=band(sr,400,7);return t=>f(((110*t)%1)*2-1,220+2400*Math.exp(-t*14))*Math.exp(-t*5)});
add("kalimba","KALIMBA","keys",1.0,0.75,69,()=>t=>Math.sin(TAU*440*t)*Math.exp(-t*4.5)+Math.sin(TAU*2376*t)*0.25*Math.exp(-t*28)+nz()*0.15*Math.exp(-t*300));
add("harpsi","HARPSI","keys",1.0,0.65,60,sr=>{const s=string(sr,261.6,0.9,0.997);return t=>s()*Math.exp(-t*2)});
add("dust","DUST","fx",1.6,0.6,null,sr=>{const f=band(sr,500,5);return t=>f(nz(),350+900*Math.pow(Math.sin(Math.PI*t/1.6),2))*Math.sin(Math.PI*t/1.6)});
add("vinyl","VINYL","fx",1.2,0.5,null,()=>{let pop=0;return t=>{if(Math.random()<0.0006)pop=nz();pop*=0.93;return pop+nz()*0.03}});
add("knock","KNOCK","foley",0.35,0.85,null,()=>t=>{const k=u=>u<0?0:(Math.sin(TAU*190*u)+Math.sin(TAU*410*u)*0.5+nz()*0.3*Math.exp(-u*200))*Math.exp(-u*45);return k(t)+k(t-0.14)*0.8});
add("drip","DRIP","foley",0.18,0.7,null,()=>{let ph=0,last=0;return t=>{ph+=TAU*(520+7000*t)*(t-last);last=t;return Math.sin(ph)*Math.exp(-t*26)*Math.min(1,t*400)}});
add("rattler","RATTLER","foley",0.9,0.5,null,sr=>{const f=band(sr,5200,2);return t=>f(nz())*Math.pow(Math.abs(Math.sin(TAU*13*t)),3)*Math.sin(Math.PI*t/0.9)});
vowel("voxah","AH",800,1150,2900,0.03);
vowel("voxoo","OOH",325,700,2500,0.09);
vowel("voxee","EE",300,2300,3000,0.03);
vowel("voxdoo","DOO",420,900,2500,0.006);

/* What the original sounds are tuned to. Sounds that are not listed have no clear pitch. */
const ROOTS={bass1:40,bass2:33,bass3:45,bass4:43,bass5:31,lead1:69,lead2:69,lead3:69,chord1:60,chord2:60,arp1:60,arp2:60,pad1:57,stab:60,
  piano:60,epiano:64,organ:60,marimba:72,vibe:69,bells:69,glass:72};
SOUNDS.forEach(s=>{if(s.root==null&&ROOTS[s.id])s.root=ROOTS[s.id]});
})();
