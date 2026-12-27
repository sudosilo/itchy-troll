import { useEffect, useRef, useState } from "react";
function Screensaver({ onDismiss }) {
  const canvasRef = useRef(null);
  const stateRef  = useRef({});
  const moveRef = useRef({});
  useEffect(()=>{ const k=()=>onDismiss(); window.addEventListener("keydown",k); return ()=>window.removeEventListener("keydown",k); },[]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx    = canvas.getContext("2d");
    const s      = stateRef.current;
    let W, H, t = 0, animId;
    s.mode = "plasma";

    // ── helpers ──
    function hsl2rgb(h, sat, l) {
      h /= 360; const a = sat * Math.min(l, 1 - l);
      const f = n => { const k = (n + h * 12) % 12; return l - a * Math.max(-1, Math.min(k-3, 9-k, 1)); };
      return [Math.round(f(0)*255), Math.round(f(8)*255), Math.round(f(4)*255)];
    }

    // ── resize ──
    function resize() {
      W = canvas.width  = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
      s.plasma_buf = document.createElement("canvas");
      s.plasma_buf.width  = Math.floor(W/3);
      s.plasma_buf.height = Math.floor(H/3);
      s.plasma_ctx = s.plasma_buf.getContext("2d");
      if (s.mode === "pipes")  initPipes();
      if (s.mode === "matrix") initMatrix();
    }

    // ── plasma ──
    function drawPlasma() {
      const pb = s.plasma_buf, pc = s.plasma_ctx;
      const pw = pb.width, ph = pb.height;
      const img = pc.createImageData(pw, ph);
      const d = img.data, spd = t * 0.012;
      for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
        const v = Math.sin(x*0.08+spd) + Math.sin(y*0.06+spd*0.7)
                + Math.sin((x+y)*0.05+spd*1.3)
                + Math.sin(Math.sqrt((x-pw/2)**2+(y-ph/2)**2)*0.1-spd*0.9);
        const n = (v+4)/8;
        const hue = (n*360 + t*0.5) % 360;
        const [r,g,b] = hsl2rgb(hue, 0.85, 0.5);
        const i = (y*pw+x)*4;
        d[i]=r; d[i+1]=g; d[i+2]=b; d[i+3]=255;
      }
      pc.putImageData(img, 0, 0);
      ctx.save(); ctx.imageSmoothingEnabled=true; ctx.imageSmoothingQuality="high";
      ctx.drawImage(pb, 0, 0, W, H); ctx.restore();
    }

    // ── lines ──
    function initLines() {
      s.lines = Array.from({length:12},(_,i)=>({
        x1:Math.random()*W, y1:Math.random()*H, x2:Math.random()*W, y2:Math.random()*H,
        vx1:(Math.random()-.5)*3, vy1:(Math.random()-.5)*3,
        vx2:(Math.random()-.5)*3, vy2:(Math.random()-.5)*3,
        hue:i*30, trail:[]
      }));
    }
    function drawLines() {
      ctx.fillStyle="rgba(0,0,0,0.08)"; ctx.fillRect(0,0,W,H);
      (s.lines||[]).forEach(l=>{
        l.x1+=l.vx1; l.y1+=l.vy1; l.x2+=l.vx2; l.y2+=l.vy2;
        if(l.x1<0||l.x1>W) l.vx1*=-1; if(l.y1<0||l.y1>H) l.vy1*=-1;
        if(l.x2<0||l.x2>W) l.vx2*=-1; if(l.y2<0||l.y2>H) l.vy2*=-1;
        l.hue=(l.hue+0.4)%360;
        l.trail.push({x1:l.x1,y1:l.y1,x2:l.x2,y2:l.y2});
        if(l.trail.length>20) l.trail.shift();
        l.trail.forEach((pt,i)=>{
          const alpha=(i/l.trail.length)*0.6;
          ctx.strokeStyle=`hsla(${l.hue},90%,60%,${alpha})`;
          ctx.lineWidth=1+(i/l.trail.length)*1.5;
          ctx.beginPath(); ctx.moveTo(pt.x1,pt.y1); ctx.lineTo(pt.x2,pt.y2); ctx.stroke();
        });
      });
    }

    // ── stars ──
    function initStars() {
      s.stars = Array.from({length:300},()=>({x:Math.random()*W,y:Math.random()*H,z:Math.random()*1000,pz:0}));
      s.shootingStars=[];
    }
    function drawStars() {
      ctx.fillStyle="rgba(0,0,0,0.2)"; ctx.fillRect(0,0,W,H);
      const cx=W/2,cy=H/2;
      (s.stars||[]).forEach(st=>{
        st.pz=st.z; st.z-=4;
        if(st.z<=0){st.x=Math.random()*W;st.y=Math.random()*H;st.z=1000;st.pz=1000;}
        const sx=(st.x-cx)/st.z*300+cx, sy=(st.y-cy)/st.z*300+cy;
        const px=(st.x-cx)/st.pz*300+cx, py=(st.y-cy)/st.pz*300+cy;
        const size=Math.max(0.1,(1-st.z/1000)*3), bright=1-st.z/1000;
        ctx.strokeStyle=`rgba(255,255,255,${bright*0.8})`; ctx.lineWidth=size;
        ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(sx,sy); ctx.stroke();
      });
      if(Math.random()<0.015){
        const side=Math.random()<0.5;
        (s.shootingStars=s.shootingStars||[]).push({x:side?-10:W+10,y:Math.random()*H*0.6,vx:side?14:-14,vy:4+Math.random()*4,life:1,hue:Math.random()*60+160});
      }
      (s.shootingStars||[]).forEach((ss,i)=>{
        ss.x+=ss.vx; ss.y+=ss.vy; ss.life-=0.018;
        const grd=ctx.createLinearGradient(ss.x-ss.vx*6,ss.y-ss.vy*6,ss.x,ss.y);
        grd.addColorStop(0,"rgba(255,255,255,0)"); grd.addColorStop(1,`hsla(${ss.hue},80%,80%,${ss.life})`);
        ctx.strokeStyle=grd; ctx.lineWidth=2;
        ctx.beginPath(); ctx.moveTo(ss.x-ss.vx*6,ss.y-ss.vy*6); ctx.lineTo(ss.x,ss.y); ctx.stroke();
        if(ss.life<=0||ss.x<-50||ss.x>W+50) s.shootingStars.splice(i,1);
      });
    }

    // ── pipes ──
    const CELL=28;
    function initPipes() {
      s.pipes=[]; s.pipeGrid={};
      ctx.fillStyle="#000"; ctx.fillRect(0,0,W,H);
      for(let i=0;i<6;i++) addPipe();
    }
    function addPipe() {
      const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
      const dir=dirs[Math.floor(Math.random()*4)];
      s.pipes.push({x:Math.floor(Math.random()*(Math.floor(W/CELL)))*CELL+CELL/2,y:Math.floor(Math.random()*(Math.floor(H/CELL)))*CELL+CELL/2,dx:dir[0],dy:dir[1],hue:Math.random()*360,life:200+Math.random()*400,px:0,py:0,first:true});
    }
    function drawPipes() {
      (s.pipes||[]).forEach((p,i)=>{
        if(p.first){p.px=p.x;p.py=p.y;p.first=false;}
        ctx.strokeStyle=`hsl(${p.hue},70%,55%)`; ctx.lineWidth=7; ctx.lineCap="round";
        ctx.beginPath(); ctx.moveTo(p.px,p.py);
        p.x+=p.dx*CELL; p.y+=p.dy*CELL;
        ctx.lineTo(p.x,p.y); ctx.stroke();
        ctx.fillStyle=`hsl(${p.hue},80%,75%)`; ctx.beginPath(); ctx.arc(p.x,p.y,5.5,0,Math.PI*2); ctx.fill();
        p.px=p.x; p.py=p.y; p.life--;
        if(Math.random()<0.25){const dirs=[[1,0],[-1,0],[0,1],[0,-1]].filter(d=>!(d[0]==-p.dx&&d[1]==-p.dy));const nd=dirs[Math.floor(Math.random()*dirs.length)];p.dx=nd[0];p.dy=nd[1];}
        if(p.x<0)p.x=Math.floor(W/CELL)*CELL; if(p.x>W)p.x=0;
        if(p.y<0)p.y=Math.floor(H/CELL)*CELL; if(p.y>H)p.y=0;
        if(p.life<=0){s.pipes.splice(i,1);if(Math.random()<0.3){ctx.fillStyle="rgba(0,0,0,0.5)";ctx.fillRect(0,0,W,H);s.pipeGrid={};}addPipe();}
      });
    }

    // ── matrix ──
    function initMatrix() {
      ctx.fillStyle="#000"; ctx.fillRect(0,0,W,H);
      const fs=16, numCols=Math.ceil(W/fs);
      s.matrixCols=Array.from({length:numCols},()=>({y:Math.random()*H,speed:1+Math.random()*2.5}));
      s.matrixChars="ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789ABCDEF";
    }
    function drawMatrix() {
      const fs=16;
      ctx.fillStyle="rgba(0,0,0,0.045)"; ctx.fillRect(0,0,W,H);
      (s.matrixCols||[]).forEach((col,i)=>{
        const ch=s.matrixChars[Math.floor(Math.random()*s.matrixChars.length)];
        const x=i*fs;
        ctx.fillStyle="#fff"; ctx.font=`bold ${fs}px 'Courier New',monospace`; ctx.fillText(ch,x,col.y);
        ctx.fillStyle="rgba(0,220,80,0.85)"; ctx.font=`${fs}px 'Courier New',monospace`;
        if(col.y>fs) ctx.fillText(s.matrixChars[Math.floor(Math.random()*s.matrixChars.length)],x,col.y-fs);
        col.y+=col.speed*fs*0.5;
        if(col.y>H+fs) col.y=-fs*Math.random()*20;
      });
    }

    // ── blob ──
    function initBlob() {
      s.blob={x:W/2,y:H/2,vx:(Math.random()-.5)*3,vy:(Math.random()-.5)*3,baseR:Math.min(W,H)*0.18,hue:Math.random()*360,hueSpeed:0.4,noiseOffsets:Array.from({length:8},()=>Math.random()*100),noiseSpeeds:Array.from({length:8},()=>(Math.random()-.5)*0.012+0.008),trail:[]};
      ctx.fillStyle="#000"; ctx.fillRect(0,0,W,H);
    }
    function drawBlob() {
      ctx.fillStyle="rgba(0,0,0,0.18)"; ctx.fillRect(0,0,W,H);
      const b=s.blob; b.x+=b.vx; b.y+=b.vy;
      const pad=b.baseR*1.4;
      if(b.x<pad||b.x>W-pad){b.vx*=-1;b.x=Math.max(pad,Math.min(W-pad,b.x));}
      if(b.y<pad||b.y>H-pad){b.vy*=-1;b.y=Math.max(pad,Math.min(H-pad,b.y));}
      b.hue=(b.hue+b.hueSpeed)%360;
      b.noiseOffsets=b.noiseOffsets.map((o,i)=>o+b.noiseSpeeds[i]);
      b.trail.push({x:b.x,y:b.y}); if(b.trail.length>28) b.trail.shift();
      b.trail.forEach((pt,i)=>{
        const a=(i/b.trail.length)*0.18, r=b.baseR*0.55*(i/b.trail.length);
        ctx.beginPath(); ctx.arc(pt.x,pt.y,r,0,Math.PI*2);
        ctx.fillStyle=`hsla(${(b.hue+i*2)%360},85%,55%,${a})`; ctx.fill();
      });
      const pts=180; ctx.beginPath();
      for(let i=0;i<=pts;i++){
        const angle=(i/pts)*Math.PI*2; let r=b.baseR;
        b.noiseOffsets.forEach((off,k)=>{ r+=Math.sin(angle*(k+2)+off)*b.baseR*0.12; });
        const px=b.x+Math.cos(angle)*r, py=b.y+Math.sin(angle)*r;
        i===0?ctx.moveTo(px,py):ctx.lineTo(px,py);
      }
      ctx.closePath();
      const grad=ctx.createRadialGradient(b.x-b.baseR*0.3,b.y-b.baseR*0.3,b.baseR*0.05,b.x,b.y,b.baseR*1.3);
      grad.addColorStop(0,`hsla(${(b.hue+60)%360},90%,80%,0.95)`);
      grad.addColorStop(0.4,`hsla(${b.hue},85%,55%,0.9)`);
      grad.addColorStop(1,`hsla(${(b.hue+180)%360},80%,30%,0.6)`);
      ctx.fillStyle=grad; ctx.fill();
    }

    // ── dvd ──
    function initDVD() {
      const size=Math.min(W,H)*0.22;
      s.dvd={x:W*0.3,y:H*0.3,w:size*2.2,h:size,vx:2.8,vy:2.1,hue:Math.random()*360,cornerFlash:0,trail:[]};
      ctx.fillStyle="#000"; ctx.fillRect(0,0,W,H);
    }
    function drawDVDLogo(x,y,w,h,hue,alpha){
      ctx.save(); ctx.globalAlpha=alpha; ctx.translate(x,y);
      const rx=w/2,ry=h/2;
      ctx.beginPath(); ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);
      const grad=ctx.createRadialGradient(-rx*0.2,-ry*0.25,1,0,0,rx);
      grad.addColorStop(0,`hsl(${(hue+50)%360},90%,80%)`);
      grad.addColorStop(0.5,`hsl(${hue},85%,55%)`);
      grad.addColorStop(1,`hsl(${(hue+200)%360},75%,30%)`);
      ctx.fillStyle=grad; ctx.fill();
      ctx.beginPath(); ctx.ellipse(-rx*0.15,-ry*0.28,rx*0.5,ry*0.28,-0.3,0,Math.PI*2);
      ctx.fillStyle="rgba(255,255,255,0.22)"; ctx.fill();
      ctx.fillStyle="rgba(0,0,0,0.75)"; ctx.font=`bold ${h*0.32}px 'Courier New',monospace`;
      ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText("DVD",0,h*0.04);
      ctx.restore();
    }
    function drawDVD(){
      ctx.fillStyle="rgba(0,0,0,0.35)"; ctx.fillRect(0,0,W,H);
      const d=s.dvd; d.x+=d.vx; d.y+=d.vy;
      const hw=d.w/2,hh=d.h/2;
      if(d.x-hw<=0||d.x+hw>=W){d.vx*=-1;d.x=d.x-hw<=0?hw:W-hw;d.hue=(d.hue+47)%360;}
      if(d.y-hh<=0||d.y+hh>=H){d.vy*=-1;d.y=d.y-hh<=0?hh:H-hh;d.hue=(d.hue+47)%360;}
      d.trail.push({x:d.x,y:d.y,hue:d.hue}); if(d.trail.length>10) d.trail.shift();
      d.trail.forEach((pt,i)=>drawDVDLogo(pt.x,pt.y,d.w,d.h,pt.hue,(i/d.trail.length)*0.12));
      drawDVDLogo(d.x,d.y,d.w,d.h,d.hue,1);
    }

    // ── setMode ──
    s.setMode = (m) => {
      s.mode=m;
      ctx.clearRect(0,0,W,H);
      if(m==="pipes")  initPipes();
      if(m==="matrix") initMatrix();
      if(m==="stars")  initStars();
      if(m==="blob")   initBlob();
      if(m==="dvd")    initDVD();
      if(m==="lines")  initLines();
    };

    // ── clock ──
    function updateClock() {
      const n=new Date();
      let h=n.getHours(); const ampm=h>=12?"PM":"AM"; h=h%12||12;
      const pad=x=>String(x).padStart(2,"0");
      const clockEl=document.getElementById("ss-clock");
      const dateEl=document.getElementById("ss-date");
      if(clockEl) clockEl.textContent=`${pad(h)}:${pad(n.getMinutes())}:${pad(n.getSeconds())} ${ampm}`;
      const days=["SUN","MON","TUE","WED","THU","FRI","SAT"];
      const months=["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
      if(dateEl) dateEl.textContent=`${days[n.getDay()]}  ${months[n.getMonth()]} ${pad(n.getDate())}  ${n.getFullYear()}`;
    }
    const clockId = setInterval(updateClock, 500);
    updateClock();

    // ── main loop ──
    function loop() {
      t++;
      switch(s.mode) {
        case "plasma": drawPlasma(); break;
        case "lines":  drawLines();  break;
        case "stars":  drawStars();  break;
        case "pipes":  drawPipes();  break;
        case "matrix": drawMatrix(); break;
        case "blob":   drawBlob();   break;
        case "dvd":    drawDVD();    break;
      }
      animId = requestAnimationFrame(loop);
    }

    resize();
    initLines(); initStars(); initBlob(); initDVD();
    loop();

    const onResize = () => resize();
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(animId);
      clearInterval(clockId);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const modes = ["plasma","lines","stars","pipes","matrix","blob","dvd"];
  const [activeMode, setActiveModeState] = useState("plasma");
  const switchMode = (m) => { stateRef.current.setMode && stateRef.current.setMode(m); setActiveModeState(m); };

  const ssStyles = `
    .ss-wrap { position:fixed; inset:0; z-index:99000; background:#000; cursor:none; }
    .ss-wrap canvas { position:absolute; inset:0; width:100%; height:100%; }
    .ss-ui { position:fixed; bottom:0; left:0; right:0; display:flex; justify-content:space-between; align-items:flex-end; padding:20px 30px; z-index:99001; pointer-events:none; }
    #ss-clock { font-family:'Courier New',monospace; font-size:clamp(2rem,6vw,5rem); font-weight:900; color:transparent; -webkit-text-stroke:1px rgba(255,255,255,0.15); letter-spacing:0.08em; line-height:1; }
    #ss-date { font-family:'Courier New',monospace; font-size:clamp(0.55rem,1.2vw,0.85rem); color:rgba(255,255,255,0.12); letter-spacing:0.3em; text-transform:uppercase; margin-bottom:6px; }
    .ss-mode-btns { display:flex; gap:10px; pointer-events:all; flex-wrap:wrap; justify-content:flex-end; }
    .ss-mode-btn { font-family:'Courier New',monospace; font-size:0.65rem; letter-spacing:0.15em; color:rgba(255,255,255,0.25); border:1px solid rgba(255,255,255,0.1); background:rgba(0,0,0,0.4); padding:6px 12px; cursor:pointer; transition:all 0.3s; text-transform:uppercase; }
    .ss-mode-btn:hover { color:rgba(255,255,255,0.7); border-color:rgba(255,255,255,0.4); }
    .ss-mode-btn.active { color:rgba(255,255,255,0.9); border-color:rgba(255,255,255,0.6); background:rgba(255,255,255,0.05); }
    .ss-overlay-text { position:fixed; top:50%; left:50%; transform:translate(-50%,-50%); font-family:'Courier New',monospace; font-size:clamp(3rem,12vw,10rem); font-weight:900; color:transparent; -webkit-text-stroke:1px rgba(255,255,255,0.04); letter-spacing:0.2em; text-align:center; pointer-events:none; z-index:99001; white-space:nowrap; }
  `;

  return (
    <div className="ss-wrap" onMouseMove={e=>{ const m=moveRef.current; if(!m.x){m.x=e.clientX;m.y=e.clientY;return;} if(Math.abs(e.clientX-m.x)+Math.abs(e.clientY-m.y)>40) onDismiss(); }} onPointerDown={onDismiss} onKeyDown={onDismiss} tabIndex={0}>
      <style>{ssStyles}</style>
      <canvas ref={canvasRef} style={{ position:"absolute", inset:0, width:"100%", height:"100%" }} />
      <div className="ss-overlay-text">SCREENSAVER</div>
      <div className="ss-ui">
        <div>
          <div id="ss-date" />
          <div id="ss-clock">00:00:00</div>
        </div>
        <div className="ss-mode-btns" onPointerDown={e=>e.stopPropagation()} onMouseMove={e=>e.stopPropagation()}>
          {modes.map(m => (
            <button key={m} className={`ss-mode-btn ${activeMode===m?"active":""}`}
              onClick={e => { e.stopPropagation(); switchMode(m); }}>
              {m.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
export default Screensaver;
