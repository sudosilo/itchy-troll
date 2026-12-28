// BLUE PHONE EDIT
// Earth, aurora, magnetosphere, solar wind and sun, all drawn on the graphics chip.
// One unit is one Earth radius. x points to longitude 0, y to the north pole, z to longitude 90 west.
import * as THREE from 'three';

const TEX = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/';
const px1 = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };

// Shared by every Earth shader, so the globe and the ride along view always agree
export const U = {
  tDay: { value: px1(40, 92, 170) }, tNight: { value: px1(6, 8, 18) }, tMix: { value: px1(0, 120, 0) }, tAur: { value: px1(0, 0, 0) },
  sunDir: { value: new THREE.Vector3(1, 0, 0) }, magN: { value: new THREE.Vector3(0, 1, 0) }, time: { value: 0 }, dayOn: { value: 1 },
  aurLive: { value: 0 }, aurEdge: { value: 62 }, aurPow: { value: 0.5 }, aurHot: { value: 0 }, aurOn: { value: 1 }, flare: { value: 0 }, vf: { value: 1 }
};

export function loadEarth(maxSize) {
  const L = new THREE.TextureLoader(); L.setCrossOrigin('anonymous');
  const get = (f, key, srgb) => L.load(TEX + f, t => {
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; U[key].value = t;
  });
  get('earth_day_4096.jpg', 'tDay', true); get('earth_night_4096.jpg', 'tNight', true); get('earth_bump_roughness_clouds_4096.jpg', 'tMix', false);
}

const COMMON = /* glsl */`
uniform sampler2D tDay,tNight,tMix,tAur; uniform vec3 sunDir,magN; uniform float time,dayOn,aurLive,aurEdge,aurPow,aurHot,aurOn,flare;
const float PI=3.14159265;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec2 llu(vec3 p){return vec2(atan(p.z,-p.x)/(2.*PI),asin(clamp(p.y,-1.,1.))/PI+.5);}
// Texture steps without the seam where longitude wraps
void grads(vec3 p,out vec2 uv,out vec2 dx,out vec2 dy){uv=llu(p);vec2 a=vec2(fract(uv.x),uv.y),b=vec2(fract(uv.x+.5)-.5,uv.y);
  vec2 ax=dFdx(a),ay=dFdy(a),bx=dFdx(b),by=dFdy(b);bool k=abs(ax.x)+abs(ay.x)<abs(bx.x)+abs(by.x)+1e-6;dx=k?ax:bx;dy=k?ay:by;}
// One patch of ground, sea, cloud and city light. p is the unit surface point, v points to the eye, foot is the size of one pixel on the ground.
vec3 surf(vec3 p,vec3 v,float foot){
  vec2 uv,dx,dy;grads(p,uv,dx,dy);
  vec3 day=textureGrad(tDay,uv,dx,dy).rgb;vec3 mx=textureGrad(tMix,uv,dx,dy).rgb;
  float land=smoothstep(.35,.75,mx.g),cl=smoothstep(.12,.9,mx.b);
  vec3 E=normalize(vec3(-p.z,0.,p.x)+vec3(1e-6,0.,0.)),N=cross(E,p);if(N.y<0.)N=-N;E=cross(N,p);
  float e=1.5/4096.;
  float bx=textureGrad(tMix,uv+vec2(e,0.),dx,dy).r-textureGrad(tMix,uv-vec2(e,0.),dx,dy).r,by=textureGrad(tMix,uv+vec2(0.,e*2.),dx,dy).r-textureGrad(tMix,uv-vec2(0.,e*2.),dx,dy).r;
  // finer ground and cloud grain than the photograph carries, faded out where a pixel is larger than the grain
  float g=0.,cg=0.;float f=420.;for(int i=0;i<7;i++){float w=1.-smoothstep(.15,.6,foot*f);if(w<=0.)break;float q=vn(p*f)-.5;g+=q*w*.5;cg+=q*w*(i<4?.9:.55);f*=2.9;}
  cl=clamp(cl+cg*smoothstep(.02,.3,mx.b)*(1.-cl*.6),0.,1.);
  day*=1.+g*mix(.25,.75,land);
  vec3 n=normalize(p-(E*bx-N*by*-1.)*1.4*land);
  float nl=dot(p,sunDir),lit=mix(1.,smoothstep(-.1,.22,nl),dayOn),dif=mix(.95,max(dot(n,sunDir),0.)*1.15+.03*lit,dayOn);
  vec2 sh=vec2(dot(sunDir,E),dot(sunDir,N))*.0016;float csh=textureGrad(tMix,uv-sh,dx,dy).b;
  vec3 warm=mix(vec3(1.),vec3(1.25,.78,.5),(1.-smoothstep(.0,.35,nl))*dayOn);
  vec3 col=day*1.25*dif*warm*(1.-.45*smoothstep(.2,.9,csh)*lit);
  vec3 r=reflect(-sunDir,p);float sp=max(dot(r,v),0.);col+=vec3(1.,.93,.8)*warm*(pow(sp,220.)*1.3+pow(sp,28.)*.28)*(1.-land)*(1.-cl)*lit*dayOn;
  vec3 nt=textureGrad(tNight,uv,dx,dy).rgb;float cityl=max(0.,nt.r-nt.b*1.15-.004);
  col+=vec3(1.,.74,.36)*cityl*6.*(1.-lit)*(1.-.75*cl);
  col+=vec3(.02,.045,.1)*(1.-lit);
  col=mix(col,vec3(.96,.98,1.)*(dif*.92+.05*lit)*warm+vec3(.025,.04,.08)*(1.-lit),cl*.93);
  col=mix(col,vec3(1.,.2,.08),flare*.5*smoothstep(.0,.9,nl));
  float nv=max(dot(p,v),0.);col=mix(col,vec3(.36,.64,1.)*(lit*.95+.03),pow(1.-nv,2.6)*.8);
  return col;}
float aurP(vec3 p){float ml=asin(clamp(dot(p,magN),-1.,1.))*180./PI,am=abs(ml);
  float ov=smoothstep(aurEdge-3.,aurEdge+2.,am)*(1.-smoothstep(aurEdge+6.,aurEdge+12.,am))*aurPow;
  float lv=0.;if(aurLive>.5){vec2 u=llu(p);lv=smoothstep(.03,.45,textureLod(tAur,vec2(fract(u.x),u.y),0.).r)*.9;}
  return aurLive>.5?lv:ov;}
// Curtains at one height, k runs from the bottom of the light to the top
vec4 aur(vec3 p,float k){if(aurOn<.5||abs(p.y)<.4)return vec4(0.);float a=aurP(p);if(a<.01)return vec4(0.);
  vec3 q=p*vec3(9.,9.,9.);float w=vn(q+vec3(time*.05,0.,-time*.04))*2.+vn(q*2.3-vec3(0.,0.,time*.08));
  float c=abs(fract(w*1.7)-.5)*2.;c=pow(1.-c,2.2)*1.5+.22;float ray=.6+.8*vn(vec3(p.x*160.,k*1.5+time*.25,p.z*160.));
  vec3 col=mix(vec3(.12,1.,.45),mix(vec3(.55,.25,1.),vec3(1.,.12,.35),aurHot),smoothstep(.25,1.,k));
  float ng=1.-smoothstep(-.12,.2,dot(p,sunDir))*.9*dayOn;return vec4(col,clamp(a*c*ray*(1.-k*.75)*ng,0.,1.));}
`;

export function makeEarth() {
  const g = new THREE.Group();
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 144, 96), new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `precision highp float;varying vec3 P;${COMMON}
      void main(){vec3 p=normalize(P),v=normalize(cameraPosition-P);float foot=length(fwidth(P));gl_FragColor=vec4(surf(p,v,foot),1.);
      #include <colorspace_fragment>
      }`
  }));
  g.add(earth);
  // thin air, seen edge on
  const air = new THREE.Mesh(new THREE.SphereGeometry(1.055, 96, 64), new THREE.ShaderMaterial({
    uniforms: { ...U, drag: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.BackSide,
    vertexShader: `varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `precision highp float;varying vec3 P;uniform vec3 sunDir;uniform float drag,dayOn;
      void main(){vec3 d=normalize(P-cameraPosition);float b=dot(cameraPosition,d);vec3 c=cameraPosition-d*b;float h=length(c)-1.;
      float a=exp(-max(h,0.)/mix(.012,.02,drag))*(1.-smoothstep(.03,.055,h));float l=mix(1.,smoothstep(-.25,.3,dot(normalize(c),sunDir)),dayOn);
      vec3 col=mix(vec3(.25,.56,1.),vec3(1.,.5,.2),drag*.85);gl_FragColor=vec4(col,a*(.25+.7*l));
      #include <colorspace_fragment>
      }`
  }));
  const curtains = new THREE.Group();
  const sg = new THREE.SphereGeometry(1, 128, 72);
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(sg, new THREE.ShaderMaterial({
      uniforms: { ...U, k: { value: i / 6 } }, transparent: true, depthWrite: false,
      vertexShader: `varying vec3 P;uniform float k;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position*(1.014+k*.034),1.);}`,
      fragmentShader: `precision highp float;varying vec3 P;uniform float k;${COMMON}
        void main(){vec4 a=aur(normalize(P),k);if(a.a<.01)discard;gl_FragColor=vec4(a.rgb,a.a*.42);
        #include <colorspace_fragment>
        }`
    }));
    m.renderOrder = 2; curtains.add(m);
  }
  return { group: g, air, curtains };
}

// ---------- Earth worked out for every screen point, for the ride along view ----------
export function makeRayEarth() {
  const uniforms = { ...U, up: { value: new THREE.Vector3(1, 0, 0) }, h: { value: 0.06 }, cr: { value: new THREE.Vector3() }, cu: { value: new THREE.Vector3() }, cf: { value: new THREE.Vector3() }, tn: { value: new THREE.Vector2(1, 1) }, off: { value: 0 }, pix: { value: 0.001 }, hot: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 S;void main(){S=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `precision highp float;varying vec2 S;uniform vec3 up,cr,cu,cf;uniform vec2 tn;uniform float h,off,pix,hot;${COMMON}
      void main(){vec3 d=normalize(cf+cr*S.x*tn.x+cu*(S.y+off)*tn.y);
      float b=(1.+h)*dot(up,d),c=h*(2.+h),D=b*b-c;float air=exp(-h*6371./9.);
      vec3 sky=mix(vec3(.018,.06,.19),vec3(.05,.14,.36),.5+.5*d.y);
      vec3 st=floor(d*170.);float r=h31(st);vec3 sf=fract(d*170.)-.5;sky+=vec3(.8,.9,1.)*step(.9955,r)*(1.-smoothstep(.05,.28,length(sf)))*(1.-air);
      float sl=max(dot(d,sunDir),0.);float el=dot(d,up),sunUp=smoothstep(-.12,.15,dot(up,sunDir));
      sky=mix(sky,mix(vec3(.62,.8,.95),vec3(.14,.36,.74),smoothstep(-.02,.7,el))*(.06+.94*sunUp),air);
      float hs=b<0.?max(0.,-D/(sqrt(max(0.,1.-D))+1.)):h;vec3 tp=normalize(up*(1.+h)-d*b);float tl=mix(1.,smoothstep(-.2,.25,dot(tp,sunDir)),dayOn);
      vec3 rim=mix(vec3(1.,.45,.18),vec3(.3,.62,1.),smoothstep(.0,.35,tl))*(.05+tl);
      vec3 col=sky;
      bool hit=b<0.&&D>0.;
      col+=rim*(exp(-hs*6371./14.)*1.1+exp(-hs*6371./60.)*.22)*(1.-air)*(1.-smoothstep(0.,.45,el));
      col+=vec3(1.,.95,.85)*(smoothstep(.99988,.99996,sl)*6.+pow(sl,900.)*.7+pow(sl,60.)*.1);
      float t=c/(-b+sqrt(max(D,1e-12)));vec3 p=normalize(up*(1.+h)+d*t);
      if(hit){float nv=max(.03,-dot(p,d));vec3 s=surf(p,-d,t*pix/nv);float hz=1.-exp(-t*6371./mix(45.,2600.,smoothstep(0.,.02,h)));
        s=mix(s,vec3(.42,.66,.95)*(.03+.9*smoothstep(-.1,.3,dot(p,sunDir))),hz*.55);col=mix(col,s,clamp(D/max(fwidth(D),1e-9)+.5,0.,1.));}
      if(aurOn>.5){for(int i=0;i<7;i++){float k=float(i)/6.,R=1.+(100.+150.*k)/6371.,Di=b*b-((1.+h)*(1.+h)-R*R);if(Di<=0.)continue;float q=sqrt(Di);
        for(int j=0;j<2;j++){float tt=-b+(j==0?-q:q);if(tt<=0.||(hit&&tt>t))continue;vec3 w=normalize(up*(1.+h)+d*tt);vec4 a=aur(w,k);float gz=clamp(.35/max(.08,abs(dot(w,d))),.3,3.);col+=a.rgb*a.a*.16*gz;}}}
      col+=vec3(1.,.42,.12)*hot*.45*exp(-hs*6371./90.)*(.2+.8*tl)*(1.-smoothstep(0.,.45,el));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      }`
  }));
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

export function setAurora(json) { // NOAA OVATION grid, one degree cells
  const d = new Uint8Array(360 * 181 * 4);
  for (const [lo, la, v] of json.coordinates) { const x = (lo + 180) % 360, y = la + 90, i = (y * 360 + x) * 4; d[i] = Math.min(255, v * 2.55); d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, 360, 181); t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  U.tAur.value = t; U.aurLive.value = 1;
}

// ---------- lines with real width, light runs along them ----------
export class Ribbons {
  constructor(lines, pts, width = 1.7) {
    this.L = lines; this.P = pts; const n = lines * pts * 2, F = k => new Float32Array(n * k);
    this.a = F(3); this.b = F(3); this.c = F(4); const s = F(2), idx = [];
    for (let l = 0; l < lines; l++) for (let i = 0; i < pts; i++) { const o = (l * pts + i) * 2; for (const q of [0, 1]) { s[(o + q) * 2] = q ? 1 : -1; s[(o + q) * 2 + 1] = i / (pts - 1) + l * 0.37; } if (i < pts - 1) idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
    const g = this.g = new THREE.BufferGeometry(); const at = (k, v, z) => { const e = new THREE.BufferAttribute(v, z); e.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, e); };
    at('position', this.a, 3); at('nxt', this.b, 3); at('tint', this.c, 4); at('s', s, 2); g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { res: { value: new THREE.Vector2(400, 800) }, w: { value: width }, time: U.time, speed: { value: 0.12 }, dim: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 nxt;attribute vec4 tint;attribute vec2 s;uniform vec2 res;uniform float w;varying vec4 T;varying vec2 S;
        void main(){vec4 a=projectionMatrix*modelViewMatrix*vec4(position,1.),b=projectionMatrix*modelViewMatrix*vec4(nxt,1.);vec2 d=(b.xy/max(b.w,.01)-a.xy/max(a.w,.01))*res;
        float l=length(d);d=l>1e-4?d/l:vec2(1.,0.);a.xy+=vec2(-d.y,d.x)*s.x*w/res*a.w*(1.+smoothstep(12.,3.,a.w)*.6);gl_Position=a;T=tint;S=s;}`,
      fragmentShader: `precision highp float;varying vec4 T;varying vec2 S;uniform float time,speed,dim;
        void main(){float f=fract(S.y*5.-time*speed*5.);float p=smoothstep(.55,.97,f)*(1.-smoothstep(.97,1.,f));float e=1.-smoothstep(.55,1.,abs(S.x));
        gl_FragColor=vec4(mix(T.rgb,vec3(1.),p*.35),T.a*(.62+.75*p)*e*dim);
        #include <colorspace_fragment>
        }`
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  }
  set(l, xyz, col, op) { // xyz is a flat array of pts*3
    const P = this.P; let o = l * P * 6, t = l * P * 8;
    for (let i = 0; i < P; i++) { const j = i * 3, k = i < P - 1 ? j + 3 : j, m = i < P - 1 ? 0 : 1;
      for (let q = 0; q < 2; q++) { for (let e = 0; e < 3; e++) { this.a[o + e] = xyz[j + e]; this.b[o + e] = m ? 2 * xyz[j + e] - xyz[j - 3 + e] : xyz[k + e]; } o += 3; this.c[t] = col.r; this.c[t + 1] = col.g; this.c[t + 2] = col.b; this.c[t + 3] = op; t += 4; } }
  }
  done() { for (const k of ['position', 'nxt', 'tint']) this.g.attributes[k].needsUpdate = true; }
}

// ---------- magnetopause and bow shock, shaped on the graphics chip from live wind numbers ----------
export function makeShell(color, maxDeg, strength) {
  const g = new THREE.PlaneGeometry(1, 1, 96, 72);
  const uniforms = { r0: { value: 10 }, al: { value: 0.58 }, md: { value: maxDeg * Math.PI / 180 }, col: { value: new THREE.Color(color) }, time: U.time, flow: { value: 0.1 }, str: { value: strength } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform float r0,al,md;varying vec3 N,W;varying vec2 Q;
      vec3 S(float th,float ph){float r=r0*pow(2./(1.+cos(th)),al);return vec3(r*sin(th)*cos(ph),r*cos(th),r*sin(th)*sin(ph));}
      void main(){float th=max(.002,uv.y*md),ph=uv.x*6.2831853;vec3 p=S(th,ph),a=S(th+.01,ph)-p,b=vec3(-sin(ph),0.,cos(ph));N=normalize(mat3(modelMatrix)*cross(a,b));Q=vec2(ph,uv.y);vec4 w=modelMatrix*vec4(p,1.);W=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `precision highp float;varying vec3 N,W;varying vec2 Q;uniform vec3 col;uniform float time,flow,str;
      void main(){vec3 v=normalize(cameraPosition-W);float f=pow(1.-abs(dot(normalize(N),v)),2.2);
      vec2 g=vec2(Q.x*24./6.2831853,Q.y*22.),w=fwidth(g);vec2 l=1.-smoothstep(w*.6,w*1.5,abs(fract(g-.5)-.5));float ln=max(l.x,l.y)*(1.-smoothstep(.2,.6,max(w.x,w.y)));
      float band=smoothstep(.7,1.,fract(Q.y*3.-time*flow+sin(Q.x*3.)*.03));
      float a=(.045+f*.55+ln*.075+band*.1)*str*(1.-smoothstep(.72,1.,Q.y));gl_FragColor=vec4(col,a);
      #include <colorspace_fragment>
      }`
  }));
  m.frustumCulled = false; m.renderOrder = 4; m.u = uniforms; return m;
}

// ---------- live solar wind: specks that slide around the bubble at the measured speed ----------
export function makeWind(n = 1500) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = Math.sqrt(Math.random()) * 26; a[i * 3 + 1] = Math.random() * Math.PI * 2; a[i * 3 + 2] = Math.random(); }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const uniforms = { r0: { value: 10 }, al: { value: 0.58 }, trav: { value: 0 }, dens: { value: 0.5 }, px: { value: 2 }, bz: { value: 0 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `uniform float r0,al,trav,dens,px;varying float A,H;
      void main(){float b=position.x,ph=position.y,q=fract(position.z+trav),x=34.-q*84.;float c=r0*pow(4.,al)*1.12;float push=max(0.,r0*1.32-x);float rr=sqrt(b*b+c*push);
      vec4 w=modelMatrix*vec4(rr*cos(ph),x,rr*sin(ph),1.);gl_Position=projectionMatrix*viewMatrix*w;H=smoothstep(0.,6.,push)*(1.-smoothstep(4.,26.,push))*(1.-smoothstep(4.,16.,b));
      A=smoothstep(0.,.08,q)*(1.-smoothstep(.85,1.,q))*step(fract(position.z*57.3),dens);gl_PointSize=px*(1.9+1.5*H)*clamp(80./gl_Position.w,.8,2.4);}`,
    fragmentShader: `precision highp float;varying float A,H;void main(){float r=length(gl_PointCoord-.5);if(r>.5||A<.01)discard;gl_FragColor=vec4(mix(vec3(.95,.5,.05),vec3(.9,.18,.12),H),A*(.8+.2*H)*(1.-smoothstep(.3,.5,r)));
      #include <colorspace_fragment>
      }`
  }));
  m.frustumCulled = false; m.u = uniforms; return m;
}

// ---------- the sun, wearing the latest GOES picture on the side that faces Earth ----------
export function makeSun(R = 3) {
  const uniforms = { tSun: { value: px1(230, 110, 10) }, ready: { value: 0 }, e: { value: new THREE.Vector3(1, 0, 0) }, rt: { value: new THREE.Vector3(0, 0, 1) }, upv: { value: new THREE.Vector3(0, 1, 0) }, time: U.time, flare: U.flare, R: { value: R } };
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.ShaderMaterial({
    uniforms, vertexShader: `varying vec3 P,W;void main(){P=normalize(position);W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `precision highp float;varying vec3 P,W;uniform sampler2D tSun;uniform vec3 e,rt,upv;uniform float ready,time,flare;
      float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
      float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){vec3 p=normalize(P);float n=vn(p*14.+time*.03)*.5+vn(p*38.-time*.05)*.3+vn(p*90.)*.2;vec3 c=mix(vec3(.72,.1,.0),vec3(1.,.5,.06),n);
      float f=dot(p,e);vec3 s=texture2D(tSun,vec2(.5)+.3105*vec2(dot(p,rt),dot(p,upv))).rgb;c=mix(c,s,ready*smoothstep(.02,.16,f));
      vec3 v=normalize(cameraPosition-W);float mu=max(dot(p,v),0.);c*=.55+.5*pow(mu,.5);c+=vec3(1.,.8,.5)*flare*(.35+1.6*pow(max(dot(p,normalize(e+rt*.35+upv*.2)),0.),26.));gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`
  }));
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(R / 0.3105, R / 0.3105), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 Q;void main(){Q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `precision highp float;varying vec2 Q;uniform sampler2D tSun;uniform float ready,flare;
      void main(){float r=length(Q-.5)/.3105;vec3 s=texture2D(tSun,Q).rgb;float m=max(s.r,max(s.g,s.b))*ready*step(.06,Q.y);float g=exp(-(r-1.)*4.5)*(.55+flare);float a=clamp(max(m*1.5,g),0.,1.)*(1.-smoothstep(1.25,1.6,r));
      vec3 c=mix(vec3(1.,.5,.08),s/max(m,.05),smoothstep(.04,.2,m)*.7);gl_FragColor=vec4(c,a*.9);
      #include <colorspace_fragment>
      }`
  }));
  const g = new THREE.Group(); g.add(halo, ball); g.u = uniforms; g.halo = halo; return g;
}
