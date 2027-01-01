// BLUE PHONE EDIT v3. Reads a file on the phone and turns it into chapters, lines and talk breaks. Nothing is uploaded anywhere.
window.tpImport=(function(){
var P='./2027-01-01-blue-teleprompter-v3-';
function u16(b,o){return b[o]|b[o+1]<<8}function u32(b,o){return(b[o]|b[o+1]<<8|b[o+2]<<16|b[o+3]<<24)>>>0}
function decode(b){if(b[0]===255&&b[1]===254)return new TextDecoder('utf-16le').decode(b);if(b[0]===254&&b[1]===255)return new TextDecoder('utf-16be').decode(b);
 try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch(e){return new TextDecoder('windows-1252').decode(b)}}
function unzip(b){var e=b.length-22;while(e>=0&&u32(b,e)!==0x06054b50)e--;if(e<0)throw Error('bad');
 var n=u16(b,e+10),o=u32(b,e+16),m={};for(var i=0;i<n;i++){var nl=u16(b,o+28),name=new TextDecoder().decode(b.subarray(o+46,o+46+nl));m[name]={how:u16(b,o+10),size:u32(b,o+20),at:u32(b,o+42)};o+=46+nl+u16(b,o+30)+u16(b,o+32)}
 return{has:function(k){return k in m},names:Object.keys(m),text:function(k){var f=m[k];if(!f)return Promise.resolve('');var s=f.at+30+u16(b,f.at+26)+u16(b,f.at+28),d=b.subarray(s,s+f.size);
  return f.how===0?Promise.resolve(decode(d)):new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function(a){return decode(new Uint8Array(a))})}}}
function xml(s){return new DOMParser().parseFromString(s,'application/xml')}
function all(n,t){return Array.prototype.slice.call(n.getElementsByTagName(t))}
function clean(s){return s.replace(/[\u00ad\u200b\ufeff]/g,'').replace(/\s+/g,' ').trim()}
function count(s){return s.split(/\s+/).filter(Boolean).length}
function sentences(s){var out=[];
 if(window.Intl&&Intl.Segmenter){for(var x of new Intl.Segmenter('en',{granularity:'sentence'}).segment(s)){var v=x.segment.trim();if(!v)continue;
   if(out.length&&/(^|\s)(Mr|Mrs|Ms|Dr|St|Jr|Sr|vs|etc|No|Inc|Co|[A-Z])\.$/.test(out[out.length-1]))out[out.length-1]+=' '+v;else out.push(v)}}
 else out=(s.match(/[^.!?]+(?:[.!?]+["')\]]*|$)/g)||[s]).map(function(v){return v.trim()}).filter(Boolean);
 return out}
// blocks are {k:'h'|'p'|'t'|'m', s:text}: chapter, paragraph, talk break, long version line
function cue(s){var m=s.match(/^[\[(]([^\])]{2,})[\])]\.?$/)||s.match(/^(?:talk(?: break)?|ad ?lib|riff|improv|cue)\s*[:.]\s*(.+)$/i);return m?m[1]:null}
function build(bl){bl=bl.map(function(b){return{k:b.k,s:clean(b.s)}}).filter(function(b){return b.s});
 var words=bl.reduce(function(a,b){return a+(b.k==='p'?count(b.s):0)},0),heads=bl.filter(function(b){return b.k==='h'}).length,out=[],run=0,open=false;
 var cut=!heads&&words>450;
 bl.forEach(function(b){
  if(b.k==='h'){if(open==='empty'){out[out.length-1]+='. '+b.s}else out.push((out.length?'\n':'')+'# '+b.s);open='empty';return}
  function begin(s){var w=s.split(' ').slice(0,6).join(' ').replace(/[.,;:!?]+$/,'');out.push((out.length?'\n':'')+'# '+(cut?w:'Start'));run=0}
  if(!open)begin(b.s);
  open=true;
  if(b.k==='t'){out.push('> '+b.s);return}if(b.k==='m'){out.push('+ '+b.s);return}
  var c=cue(b.s);if(c){out.push('> '+c);return}
  sentences(b.s).forEach(function(s){if(cut&&run>=250)begin(s);var c=cue(s);if(c)out.push('> '+c);else out.push(s.replace(/^[#>+]+\s*/,''));run+=count(s)})});
 return out.join('\n')}
function looksHead(s){if(cue(s))return false;var w=count(s);return w>0&&w<=10&&s.length<80&&!/[.!?,;:]$/.test(s.replace(/["')]+$/,''))&&/[A-Za-z0-9]/.test(s)}
function plain(t){t=t.replace(/\r\n?/g,'\n');var L=t.split('\n'),bl=[],para=[],code=false;
 var md=L.some(function(l){return/^#{1,6}\s+\S/.test(l)});
 function flush(){if(para.length)bl.push({k:'p',s:para.join(' ')});para=[]}
 if(/^---\s*$/.test(L[0]||'')){var z=L.indexOf('---',1);if(z>0&&z<40)L=L.slice(z+1)}
 L.forEach(function(r,i){var l=r.trim(),prev=i?L[i-1].trim():'',next=(L[i+1]||'').trim(),m;
  if(/^(```|~~~)/.test(l)){flush();code=!code;return}
  if(!l){flush();return}
  if(/^([-*_=~]\s*){3,}$/.test(l)){if(para.length===1&&/^(=+|-+)$/.test(l)){bl.push({k:'h',s:para[0]});para=[]}else flush();return}
  if(md||/^[>+]/.test(l)){if(m=l.match(/^#{1,6}\s+(.*?)\s*#*$/)){flush();bl.push({k:'h',s:ink(m[1])});return}}
  if(m=l.match(/^>\s*(.*)/)){flush();var b=bl[bl.length-1];if(prev[0]==='>'&&b&&b.k==='t'&&!md)bl.push({k:'t',s:ink(m[1])});else bl.push({k:'t',s:ink(m[1])});return}
  if(m=l.match(/^\+\s+(.*)/)){flush();bl.push({k:'m',s:ink(m[1])});return}
  if(m=l.match(/^(?:[-*\u2022\u25cf\u25aa]|\d+[.)])\s+(.*)/)){flush();if(!md&&/^\d/.test(l)&&!prev&&!next&&looksHead(m[1]))bl.push({k:'h',s:m[1]});else para.push(ink(m[1]));return}
  if(!md&&looksHead(l)&&(/^(chapter|part|section|act|scene|segment|intro|outro|conclusion)\b/i.test(l)||(l===l.toUpperCase()&&/[A-Z]{3}/.test(l))||(!prev&&!next&&i<L.length-1))){flush();bl.push({k:'h',s:l,soft:!prev&&!next});return}
  para.push(ink(l));
  // a file already written one sentence per line stays that way
  if(/[.!?]["')]*$/.test(l))flush()});
 flush();var soft=bl.filter(function(b){return b.soft});if(soft.length>bl.length*.45&&bl.length>3)soft.forEach(function(b){b.k='p'});   // a page of short lines is not a page of chapters
 return bl}
function ink(s){return s.replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/(\*\*|__|~~)(.+?)\1/g,'$2').replace(/(^|\W)[*_]([^*_\s][^*_]*)[*_](?=\W|$)/g,'$1$2').replace(/`([^`]+)`/g,'$1')}
function html(s){var d=new DOMParser().parseFromString(s,'text/html'),bl=[],buf='';
 all(d,'*').slice().forEach(function(n){if(/^(script|style|nav|noscript|template|svg|head|button|select|form)$/i.test(n.tagName)&&n.parentNode)n.parentNode.removeChild(n)});
 function flush(k){if(clean(buf))bl.push({k:k||'p',s:buf});buf=''}
 (function walk(n,k){n.childNodes.forEach(function(c){if(c.nodeType===3){buf+=c.nodeValue;return}if(c.nodeType!==1)return;var t=c.tagName.toLowerCase();
  if(/^h[1-6]$/.test(t)){flush(k);buf=c.textContent;flush('h')}else if(t==='br')flush(k);
  else if(/^(p|div|li|ul|ol|section|article|main|tr|table|blockquote|header|footer|pre|dt|dd|figure|figcaption|body|td|th|hr)$/.test(t)){flush(k);var kk=t==='blockquote'?'t':k;walk(c,kk);flush(kk)}
  else walk(c,k)})})(d.body||d.documentElement,'p');flush();return bl}
function docx(z){return Promise.all([z.text('word/document.xml'),z.text('word/styles.xml')]).then(function(r){var st={},bl=[];
 all(xml(r[1]||'<a/>'),'w:style').forEach(function(s){var n=all(s,'w:name')[0];st[s.getAttribute('w:styleId')]=(n?n.getAttribute('w:val'):'').toLowerCase()});
 all(xml(r[0]),'w:p').forEach(function(p){var t='',bold=0,len=0;
  all(p,'w:r').forEach(function(q){if(all(q,'w:delText').length)return;var s='';Array.prototype.forEach.call(q.childNodes,function(c){if(c.nodeName==='w:t')s+=c.textContent;else if(c.nodeName==='w:tab'||c.nodeName==='w:br')s+=' '});
   var b=all(q,'w:b')[0];t+=s;len+=s.length;if(b&&!/^(0|false)$/.test(b.getAttribute('w:val')||''))bold+=s.length});
  var y=all(p,'w:pStyle')[0],id=y?y.getAttribute('w:val'):'',n=(st[id]||id||'').toLowerCase(),s=clean(t);if(!s||/^toc/.test(n))return;
  if(/heading|^title/.test(n)||(len&&bold>=len*.95&&looksHead(s)))bl.push({k:'h',s:s});else if(/quote/.test(n))bl.push({k:'t',s:s});else bl.push({k:'p',s:s})});
 return marks(bl)})}
function marks(bl){if(!bl.some(function(b){return b.k==='h'}))bl.forEach(function(b){if(b.k==='p'&&(/^#\s/.test(b.s)||(looksHead(b.s)&&(/^(chapter|part|section)\b/i.test(b.s)||(b.s===b.s.toUpperCase()&&/[A-Z]{3}/.test(b.s))))))b.k='h',b.s=b.s.replace(/^#+\s*/,'')});
 bl.forEach(function(b){if(b.k==='p'&&/^>\s/.test(b.s)){b.k='t';b.s=b.s.slice(1)}else if(b.k==='p'&&/^\+\s/.test(b.s)){b.k='m';b.s=b.s.slice(1)}});return bl}
function odt(z){return z.text('content.xml').then(function(s){var bl=[];(function w(n){n.childNodes.forEach(function(c){if(c.nodeName==='text:h')bl.push({k:'h',s:c.textContent});else if(c.nodeName==='text:p')bl.push({k:'p',s:c.textContent});else if(c.nodeType===1&&c.nodeName!=='text:tracked-changes')w(c)})})(xml(s));return marks(bl)})}
function rels(s){var m={};all(xml(s||'<a/>'),'Relationship').forEach(function(r){m[r.getAttribute('Id')]={to:r.getAttribute('Target'),type:r.getAttribute('Type')||''}});return m}
function path(base,to){if(to[0]==='/')return to.slice(1);var a=base.split('/');a.pop();to.split('/').forEach(function(x){if(x==='..')a.pop();else if(x!=='.')a.push(x)});return a.join('/')}
function shapes(s){return all(xml(s||'<a/>'),'p:sp').map(function(p){var h=all(p,'p:ph')[0];return{type:h?h.getAttribute('type')||'body':'text',lines:all(p,'a:p').map(function(q){return clean(all(q,'a:t').map(function(t){return t.textContent}).join(''))}).filter(Boolean)}})}
async function pptx(z){var pr=await z.text('ppt/presentation.xml'),pm=rels(await z.text('ppt/_rels/presentation.xml.rels')),bl=[],i=0;
 for(var id of all(xml(pr),'p:sldId')){i++;var f=path('ppt/presentation.xml',pm[id.getAttribute('r:id')].to),sh=shapes(await z.text(f)),r=rels(await z.text(f.replace(/([^/]+)$/,'_rels/$1.rels'))),notes=[];
  for(var k in r)if(/notesSlide$/.test(r[k].type))shapes(await z.text(path(f,r[k].to))).forEach(function(s){if(s.type==='body')notes=notes.concat(s.lines)});
  var t=sh.find(function(s){return/title/i.test(s.type)&&s.lines.length});bl.push({k:'h',s:t?t.lines.join(' '):'Slide '+i});
  (notes.length?notes:sh.filter(function(s){return s!==t&&!/^(sldNum|ftr|dt)$/.test(s.type)}).reduce(function(a,s){return a.concat(s.lines)},[])).forEach(function(l){bl.push({k:'p',s:l})})}
 return bl}
async function epub(z){var c=xml(await z.text('META-INF/container.xml')),f=all(c,'rootfile')[0].getAttribute('full-path'),o=xml(await z.text(f)),m={},bl=[];
 all(o,'*').forEach(function(n){if(n.localName==='item')m[n.getAttribute('id')]=n.getAttribute('href')});
 for(var n of all(o,'*').filter(function(n){return n.localName==='itemref'}))if(m[n.getAttribute('idref')])bl=bl.concat(html(await z.text(path(f,decodeURIComponent(m[n.getAttribute('idref')])))));return bl}
function rtf(s){var out='',st=[],skip=false,uc=1,eat=0,re=/\\([a-z]+)(-?\d+)? ?|\\'([0-9a-f]{2})|\\([^a-z])|([{}])|[\r\n]+|([^\\{}\r\n]+)/gi,m,cp=new TextDecoder('windows-1252');
 while(m=re.exec(s)){if(m[5]==='{'){st.push([skip,uc])}else if(m[5]==='}'){var q=st.pop()||[false,1];skip=q[0];uc=q[1]}
  else if(m[4]){if(m[4]==='*')skip=true;else if(!skip)out+=m[4]==='~'?' ':/[\\{}]/.test(m[4])?m[4]:''}
  else if(m[1]){var w=m[1];if(/^(fonttbl|colortbl|stylesheet|info|pict|header|footer|headerl|headerr|footerl|footerr|object|listtable|listoverridetable|generator|themedata|datastore)$/.test(w))skip=true;
   else if(skip);else if(w==='par'||w==='sect'||w==='page')out+='\n\n';else if(w==='line')out+='\n';else if(w==='tab'||w==='cell')out+=' ';else if(w==='uc')uc=+m[2];else if(w==='u'){out+=String.fromCharCode((+m[2]+65536)%65536);eat=uc}
   else if(w==='emdash')out+=', ';else if(w==='endash')out+=' to ';else if(w==='rquote'||w==='lquote')out+="'";else if(w==='ldblquote'||w==='rdblquote')out+='"'}
  else if(m[3]){if(eat)eat--;else if(!skip)out+=cp.decode(new Uint8Array([parseInt(m[3],16)]))}
  else if(m[6]&&!skip){out+=m[6].slice(eat);eat=0}}
 return out}
function subs(t){var bl=[],last='',s=[];t.replace(/\r\n?/g,'\n').split(/\n\s*\n/).forEach(function(b){if(!/-->/.test(b))return;var l=clean(b.slice(b.indexOf('-->')).split('\n').slice(1).join(' ').replace(/<[^>]+>/g,''));if(l&&l!==last)s.push(l);last=l});
 return[{k:'p',s:s.join(' ')}]}
async function pdf(b){var L=await import(P+'pdf.mjs');L.GlobalWorkerOptions.workerSrc=new URL(P+'pdfworker.mjs',location.href).href;
 var d;try{d=await L.getDocument({data:b,isEvalSupported:false}).promise}catch(e){throw Error(e&&e.name==='PasswordException'?'That PDF has a password on it.':'That PDF would not open.')}
 var rows=[],pages=d.numPages;
 for(var n=1;n<=pages;n++){var c=await(await d.getPage(n)).getTextContent(),row=null;
  c.items.forEach(function(i){if(!i.str)return;var y=i.transform[5],x=i.transform[4],h=Math.hypot(i.transform[2],i.transform[3])||i.height;
   if(row&&Math.abs(row.y-y)<h*.5){if(i.str.trim()&&x-row.end>h*.18&&!/\s$/.test(row.s))row.s+=' ';row.s+=i.str;if(i.str.trim())row.h=Math.max(row.h,h);row.end=x+i.width}
   else if(i.str.trim()){row={s:i.str,y:y,x:x,h:h,end:x+i.width,p:n};rows.push(row)}})}
 d.destroy();var w={},seen={};rows.forEach(function(r){r.s=clean(r.s);var k=Math.round(r.h*2)/2;w[k]=(w[k]||0)+r.s.length;var q=r.s.replace(/\d+/g,'#');(seen[q]=seen[q]||{})[r.p]=1});
 var body=+Object.keys(w).sort(function(a,b){return w[b]-w[a]})[0];
 rows=rows.filter(function(r){return r.s&&!/^(page\s*)?\d+(\s*(of|\/)\s*\d+)?$/i.test(r.s)&&!(pages>2&&Object.keys(seen[r.s.replace(/\d+/g,'#')]).length>pages*.6)});
 if(!rows.length)throw Error('That PDF is only pictures of pages, so there are no words in it to read.');
 var bl=[],cur=null,last=null;rows.forEach(function(r){var head=r.h>body*1.14&&count(r.s)<=14,gap=last&&r.p===last.p?last.y-r.y:0;
  if(head){if(cur&&cur.k==='h'&&gap<r.h*2)cur.s+=' '+r.s;else bl.push(cur={k:'h',s:r.s})}
  else if(!/^[\u2022\u25cf\u25aa\uf0b7]/.test(r.s)&&cur&&cur.k==='p'&&(r.p!==last.p?!/[.!?:]["')]*$/.test(cur.s):gap>0&&gap<body*1.75))cur.s=/[a-z]-$/.test(cur.s)&&/^[a-z]/.test(r.s)?cur.s.slice(0,-1)+r.s:cur.s+' '+r.s;
  else bl.push(cur={k:'p',s:r.s});last=r});
 bl.forEach(function(b){b.s=b.s.replace(/^[\u2022\u25cf\u25aa\uf0b7]\s*/,'')});return marks(bl)}
function read(file){return file.arrayBuffer().then(async function(a){var b=new Uint8Array(a),n=file.name.toLowerCase(),bl,head=decode(b.subarray(0,600));
 if(!b.length)throw Error('That file is empty.');
 if(head.indexOf('%PDF-')>=0)bl=await pdf(b);
 else if(b[0]===80&&b[1]===75){var z;try{z=unzip(b)}catch(e){throw Error('That file is damaged and would not open.')}
  if(z.has('word/document.xml'))bl=await docx(z);else if(z.has('ppt/presentation.xml'))bl=await pptx(z);else if(z.has('META-INF/container.xml')&&/epub/.test(await z.text('mimetype')))bl=await epub(z);else if(z.has('content.xml'))bl=await odt(z);else throw Error('I cannot read words out of that kind of file.')}
 else if(b[0]===0xd0&&b[1]===0xcf)throw Error('That is the old Word format. Save it as docx or PDF and it will load.');
 else if(/^\s*\{\\rtf/.test(head))bl=plain(rtf(new TextDecoder('windows-1252').decode(b)));
 else{if(b.subarray(0,4000).filter(function(x){return x===0}).length>0&&!(b[0]>=254&&b[1]>=254))throw Error('I cannot read words out of that kind of file.');
  var t=decode(b).replace(/^\ufeff/,'');
  if(/-->/.test(t)&&/\d\d:\d\d[:.,]\d/.test(t))bl=subs(t);else if(/\.(x?html?)$/.test(n)||/^\s*<(!doctype html|html|\?xml)/i.test(t))bl=html(t);else bl=plain(t)}
 var s=build(bl);if(!s)throw Error('There are no words in that file.');return s})}
return{read:read,text:function(t){return build(plain(t))}}
})();
