// PURPLE EDIT: parts, starting bench and songs live here now
import * as T from 'three';
export const RISE=.62; // gap between piston tip and the thing it hits
/* ---------- what each part is ---------- */
const board=(label,w,d,h,color,spec,face)=>({label,w,d,h,color,spec,face,board:1});
export const TYPES={
 phone:{label:'Phone',w:2.9,d:2.2,h:5.6,spec:'The remote. It joins the ESP over Wi-Fi, so it takes no cable. Tap the Phone view to work it.'},
 psu:board('12V power supply',3.4,2.2,1,'#8d93a1','Feeds the solenoids. 12 volts, 5 amps.',['12V SUPPLY','5 amps']),
 buck:board('5V step down board',2.1,1.6,.4,'#3569b8','Turns 12 volts into 5 volts for the ESPs and floppy drives.',['5V STEP DOWN','12V in, 5V out']),
 esp:board('ESP32-C6 with screen',1.7,2.5,.35,'#2f3d57','The brain. 3.3 volt signals, Wi-Fi, 1.47 inch screen.',['ESP32-C6','3.3V signals']),
 can:board('CAN bus controller',1.8,1.5,.35,'#1f7f83','Keeps two ESPs on the same beat over two wires, CAN high and CAN low. Needs 120 ohms at each end.',['CAN BUS','high and low']),
 mos:board('4 channel MOSFET board',2.7,2.1,.4,'#23804f','Switches the solenoids. Signal in 3 to 20 volts, output 3.7 to 27 volts, up to 10 amps a channel on the listing.',['MOSFET x4','3-20V signal in','3.7-27V out']),
 shift:board('Level shifter',1.9,1.4,.3,'#a33b52','Lifts the ESP signal from 3.3 volts to the 5 volts a floppy drive expects.',['LEVEL SHIFT','3.3V to 5V']),
 serial:board('Serial adapter',1.9,1.4,.35,'#5a4aa8','Lets the ESP send plain text commands to a printer with a serial port.',['SERIAL','ESP to printer']),
 driver:board('Stepper driver',1.9,1.5,.35,'#7a4b1d','Turns step signals from the ESP into power for a stepper motor.',['STEP DRIVER','ESP to stepper']),
 floppy:{label:'Floppy drive',w:2.9,d:3.2,h:.8,spec:'One stepper motor, one note at a time. Runs on 5 volts.'},
 printer:{label:'Receipt printer',w:3,d:3.2,h:2,spec:'Feeds, prints and cuts. Uses its own power brick.'},
 stepper:{label:'Stepper motor',w:1.7,d:1.9,h:1.7,spec:'Sings notes by stepping fast, cleaner than a floppy drive. Needs a stepper driver.'},
 piezo:{label:'Piezo speaker',w:1.3,d:1.3,h:.55,spec:'Beeps notes straight from an ESP pin. Small, loud and proud of it.'},
 motor:{label:'Flapper motor, no encoder',w:2.1,d:2,h:2.3,spec:'A plain DC motor swinging flappers into a slab. With no encoder it never knows where it is, so each thump lands a hair early or late. Park a can, panel or bar beside it to change the thud.'},
 gearmotor:{label:'Flapper motor with encoder',w:2.1,d:2,h:2.3,spec:'The same flapper wheel with an encoder counting turns, so every thump lands on the beat. This is your house kick.'},
 pump:{label:'Water pump',w:2.2,d:2,h:1.7,spec:'Hums and gurgles while it runs. Keep the water away from the boards.'},
 rack:{label:'Rack and pinion',w:4,d:1.5,h:1.3,spec:'A gear runs a toothed bar sideways. Zips, then clunks at the end.'},
 fan:{label:'Cooling fan',w:1.9,d:1.1,h:2,spec:'Spins up into a whoosh. Good for filling space.'},
 relay:{label:'Relay',w:1.6,d:1.3,h:.9,spec:'Clicks on, clacks off. The hi hat of the electrical closet.'},
 hdd:{label:'Hard drive',w:2,d:2.7,h:.6,spec:'An old open drive. The arm ticks, or chatters when it seeks.'},
 shaker:{label:'Vibration motor on a tin',w:1.6,d:1.6,h:.9,spec:'A phone buzzer taped to a mint tin. Brrrr.'},
 piston:{label:'Piston solenoid',w:1.2,d:1.2,h:1.75,spec:'A locker lock solenoid in a crushed can. The piston is the hammer and gravity brings it home. About 12 volts and 2 amps a hit, which is a guess until you measure one.'},
 bar:{label:'Xylophone bar',w:1.1,d:3,h:.22,hit:1,word:p=>p.note,spec:'Rings its note when a piston taps it.'},
 bell:{label:'Bell',w:1.3,d:1.3,h:1.15,hit:1,word:()=>'bell',spec:'Bright and loud.'},
 cancan:{label:'Coffee can',w:1.4,d:1.4,h:1.5,hit:1,word:()=>'can',snd:'can',spec:'Tinny and short.'},
 block:{label:'Wood block',w:1.5,d:1,h:.6,hit:1,word:()=>'block',spec:'A dry knock.'},
 pipe:{label:'Pipe',w:.5,d:3.6,h:.5,hit:1,word:()=>'pipe',spec:'Rings for a long time.'},
 lid:{label:'Pot lid',w:2,d:2,h:.5,hit:1,word:()=>'lid',spec:'A cymbal that used to be soup.'},
 bottle:{label:'Glass bottle',w:.9,d:.9,h:2,hit:1,word:()=>'bottle',spec:'A clean glassy tink.'},
 panel:{label:'Dead kiosk panel',w:2.6,d:2,h:.14,hit:1,word:()=>'panel',spec:'The kick drum it was always meant to be.'}};
export const CAB={power:['#c22b2b','red is power and ground'],signal:['#2f62d0','blue is signal'],can:['#1c9a72','green is CAN bus'],coil:['#d9771e','orange feeds a coil or motor']};
export function extras(){
 const P=[],a=(type,n,x,z,o)=>P.push({id:type+n,type,x,z,y:0,ry:0,tip:0,...o});
 a('esp',3,11,-9.3);a('can',3,14.6,-9.3);a('mos',3,11,-5.9);a('mos',4,14.6,-5.9);a('driver',1,11,-3);a('relay',1,14.6,-3);
 a('stepper',1,11,.2);a('hdd',1,14.6,.2);a('gearmotor',1,10.6,4);a('motor',1,14.6,4);a('pump',1,11,7.4);a('fan',1,14.6,7.4);
 a('rack',1,11.6,10.4);a('shaker',1,15,10.4);a('piezo',1,10.8,13);a('piezo',2,13,13);a('lid',1,5.8,11.2);a('bottle',1,7.8,11.2);a('phone',1,-11.6,4);
 const C=[['psu1','mos3'],['psu1','mos4'],['psu1','driver1'],['buck1','esp3'],['buck1','relay1'],['buck1','rack1'],['can2','can3'],['can3','esp3'],['esp3','mos3'],['esp3','mos4'],['esp3','driver1'],['esp3','relay1'],['esp3','rack1'],['esp3','piezo1'],['esp3','piezo2'],['driver1','stepper1'],['mos3','gearmotor1'],['mos3','motor1'],['mos3','pump1'],['mos3','fan1'],['mos4','hdd1'],['mos4','shaker1']];
 return {parts:P,cables:C};
}
export function starter(){
 const P=[],a=(type,n,x,z,o)=>P.push({id:type+n,type,x,z,y:0,ry:0,tip:0,...o});
 a('psu',1,-5.6,-9.3);a('buck',1,-1.9,-9.4);a('serial',1,2,-9.5);a('shift',1,5.6,-9.5);
 a('esp',1,-6.2,-6);a('can',1,-2.4,-6);a('can',2,1.7,-6);a('esp',2,5.6,-6);
 a('mos',1,-5.4,-2.9);a('mos',2,-1.8,-2.9);a('printer',1,2.2,-2.6);a('printer',2,5.8,-2.6);
 [-5.7,-1.9,1.9,5.7].forEach((x,i)=>a('floppy',i+1,x,1.6));
 const over=[['bar',1,'C5'],['bar',2,'D5'],['bar',3,'E5'],['bar',4,'G5'],['bar',5,'A5'],['cancan',1],['block',1],['bell',1]];
 over.forEach((o,i)=>{const x=-6.4+i*1.72+(i>4?.5:0);a('piston',i+1,x,6.6,{y:1.1});a(o[0],o[1],x,6.6,{on:'piston'+(i+1),...(o[2]?{note:o[2]}:{})});});
 a('bar',6,-6.4,11.2,{note:'F5'});a('bar',7,-4.9,11.2,{note:'B5'});a('bar',8,-3.4,11.2,{note:'C6'});a('pipe',1,-1.2,11.2);a('panel',1,2.6,11.2);
 // PURPLE EDIT: the second band
 extras().parts.forEach(p=>P.push(p));
 const C=[],c=(x,y)=>C.push([x,y]);
 c('psu1','buck1');c('psu1','mos1');c('psu1','mos2');c('buck1','esp1');c('buck1','esp2');c('buck1','shift1');
 c('esp1','can1');c('can1','can2');c('can2','esp2');c('esp1','mos1');c('esp1','mos2');c('esp2','shift1');c('esp2','serial1');c('serial1','printer1');c('serial1','printer2');
 for(let i=1;i<9;i++)c(i<5?'mos1':'mos2','piston'+i);for(let i=1;i<5;i++){c('shift1','floppy'+i);c('buck1','floppy'+i);}
 extras().cables.forEach(x=>C.push(x));
 return {parts:P,cables:C};
}
export const SONGS={
 lunch:{name:'Lunch Break',code:`tempo 116
riff bass = A2 . A2 . A2 . E2 . / F2 . F2 . F2 . C2 . / C2 . C2 . C2 . G2 . / G2 . G2 . G2 . D2 .

section verse 4
piston6 hits can on 1 and 3
printer1 cuts on 2 and 4
piston7 hits block on 1.5 2.5 3.5 and 4.5
floppy1 plays bass
xylo plays A5 . E5 G5 . A5 . . / A5 . G5 E5 . D5 . . / C5 . E5 G5 . E5 . . / D5 . E5 D5 . . C5 D5

section chorus 4
piston6 hits can on 1 2.5 and 3
printer1 cuts on 2 and 4
printer2 feeds on 4.5
piston8 hits bell on 4
floppy1 plays bass
floppy2 plays C4 - - . / A3 - - . / E4 - - . / D4 - - .
floppy3 plays E4 - - . / F3 - - . / G3 - - . / B3 - - .
xylo plays A5 E5 G5 A5 [A5 G5] E5 D5 C5 | every 4 reverse

song verse chorus
`},
 house:{name:'House Call',code:`tempo 124
riff bass = A2 . . A2 . . A2 . / A2 . . A2 . . C3 . / F2 . . F2 . . F2 . / G2 . . G2 . G2 . B2
riff hook = . A5 . C6 . A5 . G5 / . A5 . C6 . E6 . D6 / . A5 . C6 . A5 . F5 / . G5 . B5 . D6 . B5

section warmup 4
gearmotor1 thumps every 1
relay1 clicks on 1.5 2.5 3.5 and 4.5
fan1 runs on 1 for 4 in bar 1 3
stepper1 plays bass
rack1 slides on 4 in bar 4

section drop 8
gearmotor1 thumps every 1
relay1 clicks on 1.5 2.5 3.5 and 4.5
hdd1 clicks every 0.5 | shift 0.25 | soft
printer1 cuts on 2 and 4
stepper1 plays bass
piezo1 plays hook
piston6 hits can on 1.75 and 4.25
xylo plays . . . . A5 . . . / . . . . . . E5 G5
pump1 runs on 3 for 2 in bar 4 8

section breakdown 4
stepper1 plays bass
floppies plays A3+C4+E4 - - . / A3+C4+E4 - - . / F3+A3+C4 - - . / G3+B3+D4 - - .
shaker1 runs on 4 for 1
piston8 hits bell on 1
gearmotor1 thumps on 1 2 3 3.5 4 4.25 4.5 and 4.75 in bar 4

song warmup drop breakdown drop
`},
 night:{name:'Night Shift',code:`tempo 76

section empty 4
floppies plays A2+E3 - - - / F2+C3 - - - / C3+G3 - - - / G2+D3 - - -
hdd1 clicks on 1 2.75 and 4
pump1 runs on 3 for 1.5
piezo1 plays . . E5 - . . . . / . . C5 - D5 - . . / . . G5 - E5 - . . / . . . . D5 - B4 - | soft

section awake 4
floppies plays A2+E3 - - - / F2+C3 - - - / C3+G3 - - - / G2+D3 - - -
motor1 thumps on 1 and 3.5
printer1 cuts on 3
relay1 clicks every 0.5 | soft
xylo plays A5 . E5 . C5 . E5 . / A5 . C5 . D5 . . . / G5 . E5 . C5 . D5 . / D5 . . . G5 . . .
stepper1 plays . . . E4 - - D4 C4 / . . . C4 - - A3 . / . . . G4 - - E4 . / D4 - - - B3 - - . | soft
hdd1 seeks on 4 in bar 2 4
piston8 hits bell on 1 in bar 1

song empty awake x2 empty
`},
 // PURPLE EDIT: three more songs
 jam:{name:'Paper Jam',code:`tempo 152
riff walk = A2 . E3 . A2 . E3 . / F2 . C3 . F2 . C3 . / G2 . D3 . G2 . D3 . / E2 . B2 . E2 . G#2 .
riff skank = . A3+C4+E4 . A3+C4+E4 . A3+C4+E4 . A3+C4+E4 / . F3+A3+C4 . F3+A3+C4 . F3+A3+C4 . F3+A3+C4 / . G3+B3+D4 . G3+B3+D4 . G3+B3+D4 . G3+B3+D4 / . G#3+B3+E4 . G#3+B3+E4 . G#3+B3+E4 . G#3+B3+E4

section warmup 4
printer1 feeds on 1 2 3 and 4 for 0.4
printer2 feeds on 1.5 2.5 3.5 and 4.5 for 0.4
stepper1 plays walk
gearmotor1 thumps on 1 and 3
printer1 plays . . . . cut cut [cut cut] cut | every 4 loud

section jam 8
gearmotor1 thumps on 1 and 3
printer1 cuts on 2 and 4
relay1 clicks every 0.5 | soft
stepper1 plays walk
floppies plays skank
xylo plays A5 A5 E5 A5 . G5 E5 . / A5 . C5 . A5 G5 . . / G5 G5 D5 G5 . A5 G5 . / E5 . E5 . E5 D5 C5 D5

section stuck 2
printer1 plays cut . cut . cut cut cut cut / [cut cut cut cut] [cut cut cut cut] . .
hdd1 seeks on 1 for 4
shaker1 runs on 1 for 2 in bar 2
piston8 hits bell on 4 in bar 2

song warmup jam stuck jam
`},
 dial:{name:'Dial Tone',code:`tempo 132
riff arp = A4 C5 E5 A5 G5 E5 C5 E5 / F4 A4 C5 F5 E5 C5 A4 C5 / C5 E5 G5 C6 B5 G5 E5 G5 / G4 B4 D5 G5 F5 D5 B4 D5
riff bass = A2 . A2 A2 . A2 . E2 / F2 . F2 F2 . F2 . C2 / C3 . C3 C3 . C3 . G2 / G2 . G2 G2 . G2 . B2

section dialing 4
piezo1 plays arp
relay1 clicks on 1 1.5 2 and 3
hdd1 clicks on 4 and 4.5
gearmotor1 thumps on 3 3.5 4 and 4.5 in bar 4

section ringing 8
gearmotor1 thumps every 1
printer1 cuts on 2 and 4
relay1 clicks on 1.5 2.5 3.5 and 4.5
piezo1 plays arp
piezo2 plays arp | up 12 | shift 0.25 | soft
stepper1 plays bass
xylo plays E5 - . . A5 . G5 . / A5 . . . C5 . . . / G5 . . . E5 . G5 . / D5 . . . . . D5 E5
piston8 hits bell on 4 in bar 2 6

section hold 4
floppies plays A3+C4+E4 - - . / F3+A3+C4 - - . / C4+E4+G4 - - . / G3+B3+D4 - - .
piezo2 plays E6 - . D6 C6 - . . / C6 - . A5 . . . . / G6 - . E6 D6 - C6 . / D6 - - - B5 - . . | soft
fan1 runs on 1 for 4 in bar 1 3
relay1 clicks on 1 and 3 | soft

song dialing ringing hold ringing
`},
 swamp:{name:'Swamp Cooler',code:`tempo 88
riff bass = D2 . . D2 . . F2 G2 / D2 . . D2 . A2 C3 . / G2 . . G2 . . A2 A#2 / A2 . . A2 . G2 E2 .

section drip 4
fan1 runs on 1 for 4
pump1 runs on 1 for 1.5
relay1 clicks on 2.75 and 4.25 | soft
floppy1 plays bass
piston7 hits block on 3 in bar 2 4

section funk 8
motor1 thumps on 1 2.75 and 3.5
printer1 cuts on 2 and 4
hdd1 clicks every 0.5 | soft
floppy1 plays bass
floppy2 plays F3 - . . F3 . . . / F3 - . . . F3 . . / F3 - . . F3 . . . / G3 - . . . G3 . .
floppy3 plays C4 - . . C4 . . . / C4 - . . . C4 . . / B3 - . . B3 . . . / C4 - . . . C4 . .
xylo plays . D5 . . G5 . A5 . / . . C5 D5 . . . . / . G5 . A5 . G5 . D5 / E5 . . C5 . . A5 .
pump1 runs on 3 for 1.5 in bar 2 6
rack1 slides on 4 in bar 4 8

section shade 4
floppy1 plays bass
stepper1 plays D4 - - F4 - - A4 - / C5 - - A4 - - . . / B4 - - G4 - - D4 - / E4 - - - . . C4 . | soft
piston6 hits can on 2 and 4
pump1 runs on 1 for 1

song drip funk shade funk
`}
};
const mat=(c,o)=>new T.MeshStandardMaterial({color:c,roughness:.6,...o}),steel=mat('#c9ced8',{metalness:.55,roughness:.32}),dark=mat('#33313d'),gold=mat('#d9a637',{metalness:.5,roughness:.35});
const ghost=new T.MeshBasicMaterial();ghost.visible=false;
function face(lines,bg,w,h,fg){const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.fillStyle=fg||'#fff';g.textAlign='center';g.textBaseline='middle';
 const step=c.height/(lines.length+.5);lines.forEach((l,i)=>{let z=Math.min(step*.86,i?66:104);g.font=(i?'':'bold ')+z+'px "Trebuchet MS","DejaVu Sans",sans-serif';const k=g.measureText(l).width;if(k>470){z*=470/k;g.font=(i?'':'bold ')+z+'px "Trebuchet MS","DejaVu Sans",sans-serif';}g.fillText(l,256,step*(i+.75));});
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
const plate=(lines,bg,w,h,fg)=>new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:face(lines,bg,w,h,fg),roughness:.7}));
const box=(w,h,d,m,x,y,z)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x||0,y||0,z||0);return b;};
const cyl=(a,b,h,m,x,y,z,s)=>{const c=new T.Mesh(new T.CylinderGeometry(a,b,h,s||24),m);c.position.set(x||0,y||0,z||0);return c;};
const NOTECOL=['#d1495b','#c9622f','#d98e2b','#c5a52b','#6f9f3c','#3f9a63','#2f9a95','#3683b8','#4a62c4','#6d4cc0','#9345b5','#bb4390'];
export function body(p,many){ // y=0 is the underside
 const t=TYPES[p.type],b=new T.Group(),u={};
 if(t.board){const n=p.id.replace(/\D/g,'');b.add(box(t.w,t.h,t.d,mat(t.color),0,t.h/2,0));
  if(p.type==='esp'){const s=plate([p.id.toUpperCase(),...t.face],'#e9e2ff',t.w*.86,t.d*.72,'#4f2489');s.rotation.x=-Math.PI/2;s.position.set(0,t.h+.012,-.12);b.add(s);b.add(box(.6,.2,.3,steel,0,t.h/2,t.d/2));}
  else{const s=plate([t.face[0]+(many?' '+n:''),...t.face.slice(1)],t.color,t.w*.9,t.d*.6);s.rotation.x=-Math.PI/2;s.position.set(0,t.h+.012,0);b.add(s);
   if(p.type!=='psu')[-1,1].forEach(q=>{for(let i=0;i<5;i++)b.add(box(t.w*.13,.2,t.d*.1,mat('#3aa37a'),(i-2)*t.w*.17,t.h+.1,q*t.d*.4));});
   else{const m=dark;for(let i=0;i<6;i++)b.add(box(.12,.5,.04,m,(i-2.5)*.35,.5,t.d/2+.02));}}}
 else if(p.type==='floppy'){b.add(box(2.9,.8,3,mat('#b9bbc6',{metalness:.3}),0,.4,-.1));b.add(box(2.9,.8,.2,mat('#ddd7c8'),0,.4,1.5));b.add(box(2.1,.09,.06,dark,0,.52,1.6));b.add(box(.36,.14,.1,mat('#8b8778'),.95,.26,1.62));u.led=box(.16,.09,.06,mat('#3d5a3d',{emissive:'#2bff55',emissiveIntensity:0}),-1.05,.26,1.61);b.add(u.led);
  b.add(box(2.1,.03,1.9,dark,0,.8,-.3));[-.5,.5].forEach(x=>b.add(box(.06,.06,1.8,steel,x,.86,-.3)));u.head=box(1.25,.16,.36,gold,0,.93,-.9);b.add(u.head);const s=plate(['FLOPPY '+p.id.slice(6)],'#ddd7c8',1.3,.24,'#271f38');s.position.set(-.1,.26,1.605);s.scale.setScalar(.8);b.add(s);}
 else if(p.type==='printer'){b.add(box(3,1.5,3.2,mat('#e4e0ea'),0,.75,0));b.add(box(3,.5,1.9,mat('#6d6880'),0,1.75,-.65));b.add(box(2.4,.08,.14,dark,0,1.53,.62));u.led=box(.18,.1,.05,mat('#3d5a3d',{emissive:'#7d4dff',emissiveIntensity:0}),1.15,1.2,1.62);b.add(u.led);const s=plate(['PRINTER '+p.id.slice(7)],'#e4e0ea',1.7,.42,'#4f2489');s.position.set(-.35,.8,1.605);b.add(s);
  const rec=plate(['SOLENOID','SYMMETRY','1 snare  0.25','2 clacks 0.10','1 bell   1.00','TAX      yes','THANK YOU'],'#ffffff',2,2.4,'#271f38');rec.material.side=T.DoubleSide;rec.geometry.translate(0,1.2,0);rec.position.set(0,1.55,.66);rec.rotation.x=-.32;u.paper=rec;u.len=.25;rec.scale.y=.25;b.add(rec);const f=rec.clone();f.visible=false;u.scrap=f;b.add(f);}
 else if(p.type==='piston'){const G=new T.CylinderGeometry(.56,.52,1.5,18,9,true),a=G.attributes.position;for(let i=0;i<a.count;i++){const y=a.getY(i),an=Math.round(Math.atan2(a.getZ(i),a.getX(i))*18/6.2832),k=1+.09*Math.sin(an*2.3+y*7)+.06*Math.sin(an*5+y*13);if(Math.abs(y)<.74){a.setX(i,a.getX(i)*k*.95);a.setZ(i,a.getZ(i)*k*.95);}}G.computeVertexNormals();
  const can=new T.Mesh(G,mat('#d3d6df',{metalness:.6,roughness:.38,side:T.DoubleSide,flatShading:true}));can.position.y=.75;b.add(can);b.add(cyl(.52,.52,.05,steel,0,.03,0));b.add(cyl(.4,.4,.9,mat('#b4561c'),0,.8,0));b.add(cyl(.5,.5,.06,steel,0,1.45,0));
  u.rod=cyl(.15,.15,1.3,steel,0,1.1,0);u.rod.add(cyl(.2,.2,.1,dark,0,.62,0));b.add(u.rod);const s=plate([p.id.slice(6)],'#6a35b0',.46,.46);s.position.set(0,.72,.6);b.add(s);}
 else if(p.type==='bar'){const m=window.Lang.midi(p.note),len=Math.max(1.7,3.4-(m-72)*.075),col=NOTECOL[m%12];b.add(box(1.1,.22,len,mat(col,{roughness:.4}),0,.11,0));[-1,1].forEach(q=>b.add(cyl(.09,.09,.05,steel,0,.24,q*len*.36)));const s=plate([p.note],col,.9,.6);s.rotation.x=-Math.PI/2;s.position.set(0,.232,len*.12);b.add(s);u.len=len;}
 else if(p.type==='bell'){const pts=[[.62,0],[.6,.08],[.46,.24],[.39,.55],[.33,.78],[.16,.9],[0,.93]].map(q=>new T.Vector2(...q));const m=new T.Mesh(new T.LatheGeometry(pts,30),mat('#d9a637',{metalness:.5,roughness:.3,side:T.DoubleSide}));b.add(m);b.add(new T.Mesh(new T.TorusGeometry(.13,.045,8,18),gold));b.children[1].position.y=1.03;}
 else if(p.type==='cancan'){b.add(cyl(.68,.68,1.4,mat('#b03a34'),0,.72,0));[.05,1.42].forEach(y=>b.add(cyl(.71,.71,.08,steel,0,y,0)));const s=plate(['COFFEE'],'#f3e7cf',1,.5,'#7a2a22');s.position.set(0,.75,.69);b.add(s);}
 else if(p.type==='block'){b.add(box(1.5,.6,1,mat('#c08a4e'),0,.3,0));b.add(box(1.2,.09,.06,dark,0,.36,.49));}
 else if(p.type==='pipe'){const m=cyl(.25,.25,3.6,steel,0,.25,0);m.rotation.x=Math.PI/2;b.add(m);[-1,1].forEach(q=>{const r=cyl(.17,.17,.02,dark,0,.25,q*1.801);r.rotation.x=Math.PI/2;b.add(r);});}
 else if(p.type==='panel'){b.add(box(2.6,.14,2,mat('#4b475c'),0,.07,0));const s=plate(['OUT OF ORDER'],'#26334d',2.2,1.5,'#9fd0ff');s.rotation.x=-Math.PI/2;s.position.y=.147;b.add(s);}
 else if(p.type==='phone'){const f=new T.Group();f.position.set(0,.25,.5);f.rotation.x=-.3;b.add(f);f.add(box(2.9,5.6,.24,mat('#2b2438',{roughness:.4}),0,2.8,0));u.screen=new T.Mesh(new T.PlaneGeometry(2.66,5.32),new T.MeshBasicMaterial({color:'#fff',toneMapped:false}));u.screen.position.set(0,2.8,.125);f.add(u.screen);u.tilt=f;b.add(box(2.2,.25,2.2,mat('#6a35b0'),0,.125,-.1));b.add(box(.3,3,.2,mat('#6a35b0'),0,1.5,-.85));}
 else if(p.type==='stepper'){b.add(box(1.6,1.6,1.2,mat('#3a3844'),0,.8,-.2));b.add(box(1.7,1.7,.14,steel,0,.85,.45));b.add(box(1.7,1.7,.14,steel,0,.85,-.8));u.spin=new T.Group();u.spin.position.set(0,.85,.75);const s=cyl(.12,.12,.6,steel,0,0,0);s.rotation.x=Math.PI/2;u.spin.add(s);u.spin.add(box(.95,.16,.1,mat('#d9771e'),0,0,.2));b.add(u.spin);}
 else if(p.type==='piezo'){b.add(cyl(.62,.62,.4,dark,0,.2,0,28));u.disc=cyl(.5,.5,.06,gold,0,.43,0,28);b.add(u.disc);b.add(cyl(.12,.12,.08,dark,0,.45,0));}
 else if(p.type==='motor'||p.type==='gearmotor'){const e=p.type==='gearmotor',c=cyl(.55,.55,1.1,steel,-.1,1.15,-.45);c.rotation.x=Math.PI/2;b.add(c);if(e){const q=cyl(.42,.42,.2,mat('#23804f'),-.1,1.15,-1.05);q.rotation.x=Math.PI/2;b.add(q);}b.add(box(1.3,.6,1.1,mat(e?'#6a35b0':'#8d93a1'),-.1,.3,-.45));u.spin=new T.Group();u.spin.position.set(-.1,1.15,.35);const w=cyl(.45,.45,.14,mat('#e8e2d0'),0,0,0);w.rotation.x=Math.PI/2;u.spin.add(w);for(let i=0;i<4;i++){const h=new T.Group();h.rotation.z=i*Math.PI/2;h.add(box(.62,.1,.34,mat('#b4561c'),.7,0,0));u.spin.add(h);}b.add(u.spin);u.slab=box(.16,1.1,.9,mat('#7a5230'),.98,.55,.35);b.add(u.slab);const s=plate([e?'ENCODER':'NO ENCODER'],e?'#6a35b0':'#8d93a1',1.2,.34);s.position.set(-.1,.28,.106);b.add(s);}
 else if(p.type==='pump'){b.add(box(2.1,.16,1.6,mat('#4b6f95'),0,.08,0));const c=cyl(.5,.5,1.1,mat('#2f62d0'),-.4,.72,0);c.rotation.z=Math.PI/2;b.add(c);b.add(cyl(.62,.62,.4,mat('#dfe6f2'),.45,.72,0));b.children[2].rotation.z=Math.PI/2;b.add(cyl(.14,.14,.9,mat('#9cc4e8',{transparent:true,opacity:.75}),.45,1.5,0));u.drops=[0,1,2].map(i=>{const d=new T.Mesh(new T.SphereGeometry(.11,10,8),mat('#3f9be0'));d.position.set(.45,1.9,0);d.visible=false;b.add(d);return d;});}
 else if(p.type==='rack'){b.add(box(4,.2,1.4,mat('#8d93a1'),0,.1,0));u.bar=new T.Group();u.bar.add(box(3,.24,.3,steel,0,.36,.1));for(let i=0;i<15;i++)u.bar.add(box(.1,.14,.3,steel,-1.4+i*.2,.54,.1));u.bar.position.x=-.45;b.add(u.bar);u.spin=new T.Group();u.spin.position.set(0,.98,.1);const w=cyl(.34,.34,.26,mat('#d9a637'),0,0,0);w.rotation.x=Math.PI/2;u.spin.add(w);for(let i=0;i<8;i++){const h=new T.Group();h.rotation.z=i*Math.PI/4;h.add(box(.12,.1,.26,mat('#d9a637'),.38,0,0));u.spin.add(h);}b.add(u.spin);b.add(box(.7,.8,.5,mat('#2f62d0'),0,.95,-.4));[-1,1].forEach(q=>b.add(box(.12,.6,.8,dark,q*1.94,.5,.1)));}
 else if(p.type==='fan'){[-1,1].forEach(q=>{b.add(box(1.9,.18,.5,dark,0,1+q*.86,0));b.add(box(.18,1.9,.5,dark,q*.86,1,0));});u.spin=new T.Group();u.spin.position.set(0,1,.05);const w=cyl(.26,.26,.3,mat('#6a35b0'),0,0,0);w.rotation.x=Math.PI/2;u.spin.add(w);for(let i=0;i<7;i++){const h=new T.Group();h.rotation.z=i*Math.PI*2/7;const k=box(.5,.34,.05,mat('#a98bd6'),.5,0,0);k.rotation.x=.5;h.add(k);u.spin.add(h);}b.add(u.spin);b.add(box(1.4,.1,1,dark,0,.05,0));}
 else if(p.type==='relay'){b.add(box(1.6,.14,1.3,mat('#23804f'),0,.07,0));b.add(box(.9,.7,.7,mat('#2f62d0'),-.1,.48,0));u.arm=box(.5,.06,.4,gold,.55,.5,0);b.add(u.arm);u.led=box(.12,.1,.12,mat('#5a2d2d',{emissive:'#ff3b2b',emissiveIntensity:0}),.6,.2,.45);b.add(u.led);}
 else if(p.type==='hdd'){b.add(box(2,.42,2.7,mat('#a9acb8',{metalness:.3}),0,.21,0));u.spin=cyl(.82,.82,.06,mat('#eef0f6',{metalness:.7,roughness:.12}),0,.47,-.4,36);b.add(u.spin);b.add(cyl(.2,.2,.1,dark,0,.5,-.4));u.arm=new T.Group();u.arm.position.set(.6,.56,.85);u.arm.add(box(.14,.06,1.3,gold,0,0,-.6));u.arm.rotation.y=.25;b.add(u.arm);b.add(cyl(.2,.2,.22,steel,.6,.5,.85));}
 else if(p.type==='shaker'){b.add(box(1.5,.5,1.1,mat('#b9d3c4',{metalness:.4}),0,.25,0));b.add(box(1.54,.12,1.14,mat('#8fb5a1',{metalness:.4}),0,.5,0));const c=cyl(.18,.18,.6,steel,0,.72,0);c.rotation.z=Math.PI/2;b.add(c);u.spin=box(.12,.3,.16,gold,.4,.78,0);b.add(u.spin);}
 else if(p.type==='lid'){const pts=[[1,0],[1,.05],[.85,.16],[.4,.27],[0,.3]].map(q=>new T.Vector2(...q));b.add(new T.Mesh(new T.LatheGeometry(pts,32),mat('#cfd4de',{metalness:.6,roughness:.25,side:T.DoubleSide})));b.add(cyl(.16,.12,.2,dark,0,.4,0));}
 else if(p.type==='bottle'){b.add(cyl(.42,.42,1.2,mat('#3f9a63',{transparent:true,opacity:.75,roughness:.15}),0,.6,0));b.add(cyl(.15,.42,.4,mat('#3f9a63',{transparent:true,opacity:.75}),0,1.4,0));b.add(cyl(.15,.15,.4,mat('#3f9a63',{transparent:true,opacity:.75}),0,1.8,0));}
 b.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});return {b,u};
}
export {mat};
