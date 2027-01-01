/* ORANGE PHONE EDIT  Aero Twin printed press, pull apart view linked to the parts list */
(function(){
'use strict';
var box=document.getElementById('atstage'),cap=document.getElementById('atcap'),sl=document.getElementById('atx');
if(!box) return;
function fail(t){cap.textContent=t;}
if(!window.THREE){fail('This view needs WebGL. The parts list below is complete on its own.');return;}
var T=THREE,scene=new T.Scene(),root=new T.Group(),parts=[],sel=null,rend;
try{rend=new T.WebGLRenderer({antialias:true,alpha:true});}catch(e){fail('This view needs WebGL. The parts list below is complete on its own.');return;}
rend.outputEncoding=T.sRGBEncoding;rend.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
box.appendChild(rend.domElement);
var cam=new T.PerspectiveCamera(24,1,10,8000),yaw=-.5,pitch=.28,zoom=1,x=0;
scene.add(new T.HemisphereLight(0xffffff,0xd9d2c2,.75));
var k=new T.DirectionalLight(0xffffff,.75);k.position.set(-400,-900,900);scene.add(k);
var f=new T.DirectionalLight(0xffffff,.3);f.position.set(700,-200,200);scene.add(f);
scene.add(root);
function bytes(s){var b=atob(s),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer;}
function lerp(a,b,t){return a+(b-a)*t;}
function draw(){
  var w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;
  rend.setSize(w,h,false);rend.domElement.style.width=w+'px';rend.domElement.style.height=h+'px';
  cam.aspect=w/h;
  parts.forEach(function(p){p.m.position.set(p.ex[0]*x,p.ex[1]*x,p.ex[2]*x);});
  var cz=lerp(141,228,x),cx=lerp(0,15,x),H=lerp(460,820,x),W=lerp(230,520,x);
  var half=Math.max(H/2,W/2/cam.aspect),d=half/Math.tan(12*Math.PI/180)*1.06/zoom;
  cam.up.set(0,0,1);
  cam.position.set(cx+d*Math.sin(yaw)*Math.cos(pitch),-d*Math.cos(yaw)*Math.cos(pitch),cz+d*Math.sin(pitch));
  cam.lookAt(cx,0,cz);cam.updateProjectionMatrix();rend.render(scene,cam);
}
function pick(row){
  sel=row;var n=0,txt='';
  parts.forEach(function(p){var on=!row||p.row===row;if(row&&on)n++;
    p.m.material.transparent=!on||p.glass;p.m.material.opacity=on?(p.glass?.4:1):.13;p.m.material.depthWrite=on&&!p.glass;
    p.m.material.emissive.setHex(row&&on?0x1a1408:0);});
  document.querySelectorAll('#atlist tr[data-p]').forEach(function(r){var on=r.getAttribute('data-p')===row;r.classList.toggle('pick',on);
    if(on)txt=r.cells[0].textContent+', '+r.cells[1].textContent+' needed';});
  cap.textContent=row?txt:'Tap a part, or tap a row in the list';draw();
}
fetch('aero-twin-v6-model.json').then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){
  d.forEach(function(b){
    var g=new T.BufferGeometry(),q=new Int16Array(bytes(b.p)),v=new Float32Array(q.length);
    for(var i=0;i<q.length;i++)v[i]=q[i]/50;
    g.setAttribute('position',new T.BufferAttribute(v,3));
    g.setAttribute('normal',new T.BufferAttribute(new Int8Array(bytes(b.q)),3,true));
    g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(b.i)),1));
    var glass=b.n==='cup',metal=/stainless/.test(b.mat);
    var m=new T.Mesh(g,new T.MeshStandardMaterial({color:new T.Color(b.color).convertSRGBToLinear(),roughness:metal?.4:.55,metalness:metal?.25:0,
      side:T.DoubleSide,transparent:glass,opacity:glass?.4:1,depthWrite:!glass}));
    var p={m:m,ex:b.ex,row:b.row,glass:glass};m.userData=p;parts.push(p);root.add(m);
  });
  x=sl.value/1000;pick(null);window.atReady=true;
}).catch(function(){fail('The model did not load. The parts list below is complete on its own.');});
sl.addEventListener('input',function(){x=sl.value/1000;draw();});
document.getElementById('atreset').addEventListener('click',function(){yaw=-.5;pitch=.28;zoom=1;pick(null);});
var ray=new T.Raycaster(),down=null,pts={},pinch=0;
box.addEventListener('pointerdown',function(e){pts[e.pointerId]=[e.clientX,e.clientY];down={x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,moved:false};
  try{box.setPointerCapture(e.pointerId);}catch(_){ }});
box.addEventListener('pointermove',function(e){if(!pts[e.pointerId])return;pts[e.pointerId]=[e.clientX,e.clientY];
  var ids=Object.keys(pts);
  if(ids.length===2){var a=pts[ids[0]],b=pts[ids[1]],l=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom=Math.min(5,Math.max(.7,zoom*l/pinch));pinch=l;if(down)down.moved=true;draw();return;}
  if(!down)return;yaw-=(e.clientX-down.px)*.009;if(e.pointerType==='mouse')pitch=Math.min(1.3,Math.max(-1.1,pitch+(e.clientY-down.py)*.007));
  down.px=e.clientX;down.py=e.clientY;if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>7)down.moved=true;draw();});
function up(e){delete pts[e.pointerId];pinch=0;
  if(e.type==='pointerup'&&down&&!down.moved){var r=box.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
    var h=ray.intersectObjects(root.children)[0],row=h?h.object.userData.row:null;pick(row===sel?null:row);}
  down=null;}
box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
document.querySelectorAll('#atlist tr[data-p]').forEach(function(r){r.addEventListener('click',function(){var p=r.getAttribute('data-p');pick(p===sel?null:p);
  if(sel&&x<.5){x=1;sl.value=1000;}draw();box.scrollIntoView({block:'center',behavior:'smooth'});});});
window.addEventListener('resize',draw);
})();
