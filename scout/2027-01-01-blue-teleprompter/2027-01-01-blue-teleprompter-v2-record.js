// BLUE PHONE EDIT v2. Front camera recording. Video goes to phone storage piece by piece, so a crash keeps what was filmed.
(function(){
var $=function(i){return document.getElementById(i)},btn=$('rec'),cam=$('cam'),list=$('takes'),note=$('note');
var BASE='2027-01-01-blue-teleprompter-v2-take-',dbp=null,rec=null,stream=null,take=null,seq=0,began=0,writes=Promise.resolve(),busy=false,tick=0,failed=false;
window.tpRecording=false;
function db(){return dbp||(dbp=new Promise(function(ok,no){var r=indexedDB.open('blue-teleprompter-takes',1);
 r.onupgradeneeded=function(){r.result.createObjectStore('takes',{keyPath:'id'});r.result.createObjectStore('bits',{keyPath:['id','n']})};
 r.onsuccess=function(){ok(r.result)};r.onerror=function(){no(r.error)}}))}
function tx(store,mode,fn){return db().then(function(d){return new Promise(function(ok,no){var t=d.transaction(store,mode),q=fn(t.objectStore(store));t.oncomplete=function(){ok(q&&q.result)};t.onerror=t.onabort=function(){no(t.error)}})})}
function bits(id){return IDBKeyRange.bound([id,0],[id,Infinity])}
function hms(s){s=Math.floor(s);var h=Math.floor(s/3600),m=Math.floor(s/60)%60,x=s%60;return(h?h+':'+(m<10?'0':''):'')+m+':'+(x<10?'0':'')+x}
function say(t){note.textContent=t;note.hidden=!t;clearTimeout(say.t);if(t)say.t=setTimeout(function(){note.hidden=true},7000)}
function face(){btn.setAttribute('aria-pressed',window.tpRecording);btn.innerHTML=window.tpRecording?'END<small>'+hms((Date.now()-began)/1000)+'</small>':busy?'<small>wait</small>':'REC'}
function pick(){var l=['video/webm;codecs=vp8,opus','video/webm','video/mp4'];return l.find(function(m){return MediaRecorder.isTypeSupported(m)})||''}
function off(){if(stream)stream.getTracks().forEach(function(t){t.onended=null;t.stop()});stream=null;cam.srcObject=null;cam.hidden=true}
function begin(){
 if(!navigator.mediaDevices||!window.MediaRecorder){say('This browser cannot record.');return}
 busy=true;failed=false;face();
 navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}},audio:true}).then(function(s){
  stream=s;cam.srcObject=s;cam.hidden=false;cam.play().catch(function(){});
  var type=pick(),o={videoBitsPerSecond:3000000,audioBitsPerSecond:128000};if(type)o.mimeType=type;
  rec=new MediaRecorder(s,o);seq=0;
  var d=new Date(),z=function(n){return(n<10?'0':'')+n};
  take={id:Date.now(),name:BASE+d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate())+'-'+z(d.getHours())+z(d.getMinutes())+z(d.getSeconds()),type:type||'video/webm',secs:0,size:0};
  return tx('takes','readwrite',function(t){return t.put(take)})}).then(function(){
  var mine=take;
  rec.ondataavailable=function(e){if(!e.data||!e.data.size)return;var n=seq++,secs=(Date.now()-began)/1000;
   writes=writes.then(function(){return tx('bits','readwrite',function(t){return t.put({id:mine.id,n:n,b:e.data})})}).then(function(){mine.size+=e.data.size;mine.secs=secs;return tx('takes','readwrite',function(t){return t.put(mine)})})
   .catch(function(){if(!failed){failed=true;say('Phone storage is full. Recording stopped. Everything before this is saved.');end()}})};
  rec.onstop=function(){off();window.tpRecording=false;clearInterval(tick);rec=null;
   writes.then(function(){busy=false;face();show();if(!failed)say('Saved in the menu under Recordings.');window.dispatchEvent(new Event('tp-rec'))})};
  rec.onerror=end;stream.getTracks().forEach(function(t){t.onended=end});
  rec.start(2000);began=Date.now();window.tpRecording=true;busy=false;tick=setInterval(face,500);face();window.dispatchEvent(new Event('tp-rec'));
 }).catch(function(e){off();if(take&&!window.tpRecording)tx('takes','readwrite',function(t){return t.delete(take.id)}).catch(function(){});rec=null;busy=false;face();
  say(e&&e.name==='NotAllowedError'?'The browser blocked the camera or the microphone.':e&&e.name==='NotReadableError'?'Another app is using the camera.':'The camera would not start.')})}
function end(){if(rec&&rec.state!=='inactive'){busy=true;rec.stop()}}
btn.onclick=function(){if(busy)return;window.tpRecording?end():begin()};
function show(){return tx('takes','readonly',function(t){return t.getAll()}).then(function(all){list.textContent='';
 all=all.filter(function(t){return t.size&&!(window.tpRecording&&take&&t.id===take.id)}).reverse();
 if(!all.length){var p=document.createElement('p');p.textContent='Nothing recorded yet. Tap REC to start.';list.appendChild(p)}
 all.forEach(function(t){var d=document.createElement('div'),p=document.createElement('p'),s=document.createElement('button'),x=document.createElement('button');d.className='take';
  p.textContent=new Date(t.id).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+', '+hms(t.secs)+' long, '+Math.max(1,Math.round(t.size/1e6))+' MB';
  s.textContent='Save video';x.textContent='Delete';
  s.onclick=function(){tx('bits','readonly',function(b){return b.getAll(bits(t.id))}).then(function(r){var a=document.createElement('a'),mp4=/mp4/.test(t.type),u=URL.createObjectURL(new Blob(r.map(function(z){return z.b}),{type:t.type.split(';')[0]}));
   a.href=u;a.download=t.name+(mp4?'.mp4':'.webm');document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},600000)}).catch(function(){say('That video would not open.')})};
  var armed=0;x.onclick=function(){if(Date.now()-armed<4000){tx('bits','readwrite',function(b){return b.delete(bits(t.id))}).then(function(){return tx('takes','readwrite',function(b){return b.delete(t.id)})}).then(show)}else{armed=Date.now();x.textContent='Tap again';setTimeout(function(){x.textContent='Delete'},4000)}};
  d.appendChild(p);d.appendChild(s);d.appendChild(x);list.appendChild(d)})}).catch(function(){})}
document.addEventListener('visibilitychange',function(){if(document.hidden)end()}); // the phone cuts the camera when the page is hidden
window.addEventListener('beforeunload',function(e){if(window.tpRecording)e.preventDefault()});
face();show();
})();
