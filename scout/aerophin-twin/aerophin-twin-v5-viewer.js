/* BLUE PHONE EDIT  revision C viewer, shared by the page and by the captured films */
(function(){
'use strict';
var T=window.THREE;
var C={ss:[0xcfd4d8,.34,.55],pol:[0xe6e9ec,.18,.6],al:[0xb9c0c2,.55,.25],lock:[0x5f9a6e,.45,.3],mesh:[0xa9b0b6,.5,.5],
  ru:[0x33312e,.85,0],dark:[0x6d6a64,.5,.3],blue:[0x2f7fc4,.35,.25],spring:[0xc4573f,.4,.35],coffee:[0x4a2a18,.5,0]};
function mat(k){
  if(k==='glass') return new T.MeshStandardMaterial({color:new T.Color(0x9cc3d6).convertSRGBToLinear(),roughness:.08,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false});
  var c=C[k]; return new T.MeshStandardMaterial({color:new T.Color(c[0]).convertSRGBToLinear(),roughness:c[1],metalness:c[2],side:T.DoubleSide});
}
function dec(b,A){var s=atob(b),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new A(u.buffer);}
function geo(m){var g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(dec(m.p,Float32Array),3));
  g.setIndex(new T.BufferAttribute(dec(m.i,Uint32Array),1));g.computeVertexNormals();return g;}
function coil(D,w,turns,h){
  var p=[],n=Math.round(turns*28),i,a;for(i=0;i<=n;i++){a=i/n*turns*2*Math.PI;p.push(new T.Vector3(D/2*Math.cos(a),D/2*Math.sin(a),w/2+(h-w)*i/n));}
  return new T.TubeGeometry(new T.CatmullRomCurve3(p),n,w/2,8,false);
}
function ease(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);}
function seg(t,a,b){return ease((t-a)/(b-a));}
/* every film is a function of time, so the slider, the live view and the capture agree */
var FILMS={
 stroke:{kind:'brew',len:14,cut:true,at:function(t){
   var tw=30*(1-seg(t,2,3))+30*seg(t,11,12), s=34*Math.max(0,Math.min(1,(t-3)/3))-34.3*seg(t,8,10.6)+(t<2?-.3:-.3*(1-seg(t,2,2.4)));
   if(t>=2.4&&t<3) s=0;
   var cap=t<2?'Latched. Hex corners sit on the collar, one hundred newtons held.':t<3?'Turn the knob thirty degrees. Corners line up with the bore.':
     t<6?'The spring drives the piston thirty four millimeters.':t<8?'Bottom of stroke. Eleven millimeters clear of the coffee bed.':
     t<10.8?'Pull the knob straight up to cock the spring.':t<12?'Turn thirty degrees. The corners land on their seats.':'Latched again.';
   return {s:s,tw:tw,lr:0,up:0,fill:Math.max(0,Math.min(1,(t-3)/3)),cap:cap,cam:[0,0]};}},
 lid:{kind:'brew',len:9,cut:false,at:function(t){
   var lr=60*seg(t,1.5,3.5),up=95*seg(t,4,6.5);
   return {s:34,tw:0,lr:lr,up:up,fill:1,cam:[-.5,.32],
     cap:t<1.5?'Knob down. The hex is engaged, so the knob now turns the lid.':t<3.8?'Turn sixty degrees. The lugs clear the lock ring.':'Lid, spring and piston lift out together.'};}},
 cartridge:{kind:'cart',len:10,cut:true,at:function(t){
   var c=10.16*(seg(t,2,5)-seg(t,7,9)),f=3+2*c/10.16;
   return {c:c,cam:[0,.12],cap:(c<.05?'At rest. Spring preloaded to three pounds.':c>10.1?'Rated yield. Five pounds at four tenths of an inch.':'The rod keeps moving and the spring gives.'),f:f};}}
};
window.AT4={FILMS:FILMS,make:function(host,data,opt){
  opt=opt||{};
  var r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:!!opt.film});
  r.setPixelRatio(opt.film?1:Math.min(window.devicePixelRatio||1,2));r.outputEncoding=T.sRGBEncoding;
  host.appendChild(r.domElement);
  var sc=new T.Scene();sc.add(new T.HemisphereLight(0xffffff,0xcfc8ba,.72));
  [[.75,[120,-260,220]],[.3,[-260,-120,60]],[.25,[60,260,160]]].forEach(function(q){var d=new T.DirectionalLight(0xffffff,q[0]);d.position.set(q[1][0],q[1][1],q[1][2]);sc.add(d);});
  var cam=new T.PerspectiveCamera(24,1,1,5000);cam.up.set(0,0,1);
  var G={},spr={},coffee;
  ['brew','cart'].forEach(function(k){
    var g=new T.Group();sc.add(g);G[k]={g:g,m:{}};
    Object.keys(data[k]).forEach(function(n){
      var e=data[k][n],m=mat(e.c),h=new T.Group(),f=new T.Mesh(geo(e.full),m),c=e.cut?new T.Mesh(geo(e.cut),m):null;
      h.add(f);if(c)h.add(c);h.userData={f:f,c:c};g.add(h);G[k].m[n]=h;});
    spr[k]=new T.Mesh(new T.BufferGeometry(),mat('spring'));g.add(spr[k]);
  });
  coffee=new T.Mesh(new T.CylinderGeometry(1,1,1,48),mat('coffee'));coffee.rotation.x=Math.PI/2;G.brew.g.add(coffee);
  var bed=new T.Mesh(new T.CylinderGeometry(29.9,29.9,14,48),mat('coffee'));bed.rotation.x=Math.PI/2;bed.position.z=8.72;G.brew.g.add(bed);
  var yaw=0,cur={film:'stroke',t:0};
  function draw(){
    var F=FILMS[cur.film],st=F.at(cur.t),k=F.kind,D=Math.PI/180;
    G.brew.g.visible=k==='brew';G.cart.g.visible=k==='cart';
    var set=G[k].m;
    Object.keys(set).forEach(function(n){var h=set[n],id=n.slice(0,2);
      var cut=F.cut&&h.userData.c;h.userData.f.visible=!cut;if(h.userData.c)h.userData.c.visible=!!cut;
      h.position.z=0;h.rotation.z=0;
      if(k==='brew'){
        if(id==='17'||id==='18'||id==='20'){h.rotation.z=st.lr*D;h.position.z=st.up;}
        if(id==='08'||id==='09'||id==='11'||id==='21'){h.rotation.z=st.lr*D;h.position.z=st.up-st.s;}
        if(id==='10'||id==='12'||id==='13'){h.rotation.z=(st.lr+st.tw)*D;h.position.z=st.up-st.s;}
      }else if(id==='27'||id==='28'||id==='ba'||id==='29')h.position.z=st.c;
    });
    var m=spr[k];m.geometry.dispose();
    if(k==='brew'){m.geometry=coil(52,3,5,20.5+st.s);m.position.z=74.5-st.s+st.up;
      var hh=Math.max(.5,34*st.fill),rr=24.1;coffee.scale.set(rr,hh,rr);coffee.position.z=-58.9+hh/2;coffee.visible=st.fill>0;bed.visible=true;
    }else{m.geometry=coil(26.37,1.575,5.3,27.94-st.c);m.position.z=10.67+st.c;}
    var w=host.clientWidth,h=host.clientHeight;if(!w||!h)return st;
    var q=r.getSize(new T.Vector2());if(q.x!==w||q.y!==h)r.setSize(w,h);
    var cz=k==='brew'?(cur.film==='lid'?76:47):22,H=k==='brew'?(cur.film==='lid'?345:265):112,Wd=k==='brew'?140:98;
    cam.aspect=w/h;var tn=Math.tan(12*D),dist=Math.max(H/2/tn,Wd/2/tn/cam.aspect)*1.06;
    var a=st.cam[0]+yaw,b=st.cam[1]+(cur.film==='stroke'?.1:0);
    cam.position.set(Math.sin(a)*Math.cos(b)*dist,-Math.cos(a)*Math.cos(b)*dist,cz+Math.sin(b)*dist);cam.lookAt(0,0,cz);
    cam.updateProjectionMatrix();r.render(sc,cam);return st;
  }
  if(!opt.film){var down=false,x=0;host.addEventListener('pointerdown',function(e){down=true;x=e.clientX;});
    window.addEventListener('pointermove',function(e){if(down){yaw=Math.max(-1.1,Math.min(1.1,yaw-(e.clientX-x)*.008));x=e.clientX;draw();}});
    ['pointerup','pointercancel'].forEach(function(n){window.addEventListener(n,function(){down=false;});});}
  return {set:function(f,t){if(f!==cur.film)yaw=0;cur.film=f;cur.t=t;return draw();},draw:draw};
}};
})();
