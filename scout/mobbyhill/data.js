'use strict';
// MobbyHill data module. Vehicles, modes, landscapes, parts, perks, weather and icons.

// three rigs. T half track, A half wheelbase, wr wheel radius, cgh center of gravity height. eye and sw place the driver seat camera and steering wheel.
// cutY and cutZ hide the low and rear lines from the driver seat. hitch is how far back the trailer ball sits
// body color for each rig. the SUV is purple
const VEHS={
  sxs:{n:'Mob in a side by side',s:'Side by side',T:.72,A:1.12,wr:.38,cgh:.64,power:1.15,vmax:27,eye:[-.33,1.4,-.42],sw:[-.33,1.06,-.02],col:[-.33,.86,.3],cutY:.76,cutZ:-.05,hitch:1.8,
    note:'Light, low and quick. Hard to roll, but short tires and little clearance.'},
  jeep:{n:'Mob in a Jeep',s:'Jeep',T:.78,A:1.2,wr:.42,cgh:.78,power:1,vmax:24,eye:[-.4,1.62,-.28],sw:[-.4,1.2,.05],col:[-.4,.98,.34],cutY:.97,cutZ:.1,hitch:2.15,
    note:'The all rounder. Short wheelbase, tight turns, good clearance.'},
  suv:{n:'Mob in an SUV',s:'SUV',T:.78,A:1.33,wr:.41,cgh:.86,power:1.05,vmax:25,eye:[-.4,1.66,-.32],sw:[-.4,1.25,.06],col:[-.4,1.02,.38],cutY:1.02,cutZ:.02,hitch:2.4,color:'#7a3e9d',
    note:'A boxy 90s family SUV. Roomy and steady, softer on the rocks. Its nickname is the eggplant.'},
  pickup:{n:'Mob in a pickup',s:'Pickup',T:.82,A:1.62,wr:.45,cgh:.92,power:1.12,vmax:26,eye:[-.4,1.78,-.18],sw:[-.4,1.42,.22],col:[-.4,1.2,.5],cutY:1.12,cutZ:-.3,hitch:2.95,
    note:'Long and strong. Hard to flip end over end, wide turns, tips on side slopes.'}};
// the Jeep is free. the other rigs unlock with tokens from the weekly wallet
const VEHPRICE={sxs:1500,suv:1500,pickup:2500};
// game modes. each has its own leaderboard on the score hub, its own best run and its own ghost
const MODES={
  trail:{n:'Mob the trail',slug:'mobbyhill',fuel:false,climb:false,note:'Reach the red flags. More flags wins, then less time.'},
  fuel:{n:'Mob the trail + fuel',slug:'mobbyhill-fuel',fuel:true,climb:false,note:'Reach the red flags on one tank. Each flag refills it. Run dry and the run is over.'},
  climb:{n:'Mob the hill',slug:'mobbyhill-climb',fuel:false,climb:true,note:'One long hill that keeps getting steeper. The highest point you reach is your score.'},
  rescue:{n:'Search and rescue',slug:'mobbyhill-rescue',fuel:false,climb:false,rescue:true,note:'Lead your team of three and tow the rescue trailer. Find the six stranded hikers by their smoke, load up to three at a time, and bring them back to base.'},
  rescuefuel:{n:'Search and rescue + fuel',slug:'mobbyhill-rescuefuel',fuel:true,climb:false,rescue:true,note:'The rescue on one tank. Base refills it each time you drop hikers off.'},
  recovery:{n:'Off road recovery',slug:'mobbyhill-recovery',fuel:false,climb:false,recovery:true,note:'Yank stuck wrecks with the rope, winch flipped ones upright, haul burned ones on the flatbed. Tow all five to the yard.'},
  recoveryfuel:{n:'Off road recovery + fuel',slug:'mobbyhill-recoveryfuel',fuel:true,climb:false,recovery:true,note:'The recovery jobs on one tank. The yard refills it each time you drop a wreck.'},
  climbfuel:{n:'Mob the hill + fuel',slug:'mobbyhill-climbfuel',fuel:true,climb:true,note:'The long hill on one tank. Flags refill it. Climb as high as the fuel lets you.'}};
// four landscapes. each one shapes the ground, the ground cover, the scenery and the colors
const LANDS={
  mountain:{n:'Mob the mountain',s:'Mountain',note:'Rocky peaks, ponds and mud, and snow on the high ground.',grid:'58,68,80',sky:['#dde6eb','#f2efe6','#ece7da'],ra:130,rb:60,rq:0},
  forest:{n:'Mob the forest',s:'Forest',note:'Tight trees, fallen logs, deep mud and creek crossings.',grid:'46,84,56',sky:['#dce8de','#eef2e6','#e5ebdb'],ra:55,rb:25,rq:0},
  canyon:{n:'Mob the canyon',s:'Canyon',note:'Grippy slickrock ledges, sand washes and big boulders.',grid:'156,74,42',sky:['#f1e2d0','#f7eee2','#f0e2d0'],ra:70,rb:20,rq:45},
  dunes:{n:'Mob the dunes',s:'Dunes',note:'Soft sand everywhere, sharp crests and big jumps.',grid:'166,120,56',sky:['#f2e8d2','#f8f2e4','#f2e6cc'],ra:40,rb:15,rq:0}};
const PARTS=[
  {k:'tires',name:'Tires',best:'Forest and Dunes',note:'Mud tires grip in mud and water. Paddle tires float over soft sand.',opts:[{n:'All terrain',c:0},{n:'Mud',c:400},{n:'Paddle',c:450}]},
  {k:'lift',name:'Lift kit',best:'Canyon',note:'Taller climbs bigger rocks but tips sooner',opts:[{n:'Stock',c:0},{n:'2 inch',c:300},{n:'4 inch',c:800}]},
  {k:'lockers',name:'Locking diffs',best:'Canyon',note:'All four wheels pull together. More drive grip on ledges and steep climbs.',opts:[{n:'Open',c:0},{n:'Locked',c:500}]},
  {k:'sliders',name:'Rock sliders',best:'Canyon',note:'Steel rails under the doors. Slide over rocks 15 cm taller and take less damage from ledges.',opts:[{n:'None',c:0},{n:'Sliders',c:350}]},
  {k:'guard',name:'Brush guard',best:'Forest',note:'Pushes through saplings and lets you bounce off bigger trees at higher speed.',opts:[{n:'None',c:0},{n:'Guard',c:300}]},
  {k:'snorkel',name:'Air intake',best:'Forest and Mountain',note:'A snorkel lets you cross deep water',opts:[{n:'Stock',c:0},{n:'Snorkel',c:300}]},
  {k:'chains',name:'Tire chains',best:'Mountain',note:'Bite into snow on the high ground',opts:[{n:'None',c:0},{n:'Chains',c:250}]},
  {k:'shocks',name:'Long travel shocks',best:'Dunes',note:'Softer landings off dune crests. Survive harder drops and take half the landing damage.',opts:[{n:'Stock',c:0},{n:'Long travel',c:550}]},
  {k:'rope',name:'Kinetic rope',best:'Off road recovery',note:'A heavier yank rope. Hit stuck wrecks harder before it snaps.',opts:[{n:'Stock',c:0},{n:'Heavy',c:300}]},
  {k:'winch',name:'Winch',best:'Off road recovery',note:'A faster winch rights flipped wrecks and loads the flatbed in almost half the time.',opts:[{n:'Stock',c:0},{n:'Fast',c:350}]},
  {k:'engine',name:'Engine',best:'Every landscape',note:'More power for steep climbs and soft ground',opts:[{n:'Stock',c:0},{n:'Big V8',c:600}]},
  {k:'tank',name:'Fuel tank',best:'Fuel challenge',note:'A long range tank goes half again as far on one fill',opts:[{n:'Stock',c:0},{n:'Long range',c:350}]}];
const PERKS=[
  {k:'fuelcan',n:'Fuel can',d:'Half a tank, used from the Can button in Fuel challenge'},
  {k:'repair',n:'Repair kit',d:'Fixes half of the damage right away'},
  {k:'turbo',n:'Turbo',d:'20% more power for your next run'},
  {k:'sticky',n:'Sticky tires',d:'15% more grip for your next run'}];
// weather. the menu picks one or rolls a random one that suits the landscape at the start of each run
const WXS={clear:{n:'Clear',note:''},rain:{n:'Rain',note:'Rain. Dirt and slickrock are slick and the creeks are up.',sky:['#c6ced5','#dde1e2','#d6dad7']},
  fog:{n:'Fog',note:'Fog. You can only see about 60 m. Follow the smoke and beacons.',sky:['#e4e7e7','#eceeed','#e7e9e8']},
  dust:{n:'Dust storm',note:'Dust storm. Gusts push the rig sideways and the view is short.',sky:['#e6d2ab','#eddcbd','#e6d3ae']},
  snow:{n:'Snow',note:'Snow. Bare dirt is snow covered. Tire chains help.',sky:['#d6dee5','#ecf0f3','#e4e9ed']}};
const WXFIT={mountain:['clear','rain','fog','snow'],forest:['clear','rain','fog','snow'],canyon:['clear','rain','dust'],dunes:['clear','dust']};
const ICONS={"fuelcan": "<path d=\"M9 6h11l4 4v17H9z\"/><path d=\"M13 6V3h5v3\"/><path d=\"M12 12l9 10M21 12l-9 10\"/>", "repair": "<path d=\"M20 4a6 6 0 0 0-6 8L4 22l4 4 10-10a6 6 0 0 0 8-6l-4 4-4-4z\"/>", "turbo": "<circle cx=\"16\" cy=\"16\" r=\"11\"/><path d=\"M16 16m0-6a6 6 0 1 1-6 6a3 3 0 0 1 6 0\"/><path d=\"M27 16h3\"/>", "sticky": "<circle cx=\"14\" cy=\"16\" r=\"10\"/><circle cx=\"14\" cy=\"16\" r=\"4\"/><path d=\"M26 6c2 3 2 5 0 6c-2-1-2-3 0-6zM27 18c1.5 2 1.5 4 0 4.5c-1.5-.5-1.5-2.5 0-4.5z\"/>", "tires": "<circle cx=\"16\" cy=\"16\" r=\"12\"/><circle cx=\"16\" cy=\"16\" r=\"5\"/><path d=\"M28.0 16.0L24.5 16.0\"/><path d=\"M24.5 24.5L22.0 22.0\"/><path d=\"M16.0 28.0L16.0 24.5\"/><path d=\"M7.5 24.5L10.0 22.0\"/><path d=\"M4.0 16.0L7.5 16.0\"/><path d=\"M7.5 7.5L10.0 10.0\"/><path d=\"M16.0 4.0L16.0 7.5\"/><path d=\"M24.5 7.5L22.0 10.0\"/>", "lift": "<path d=\"M4 20h24v-5H9l-5 5z\"/><circle cx=\"10\" cy=\"25\" r=\"3\"/><circle cx=\"22\" cy=\"25\" r=\"3\"/><path d=\"M16 11V3M12.5 6.5 16 3l3.5 3.5\"/>", "lockers": "<circle cx=\"16\" cy=\"16\" r=\"5\"/><path d=\"M23.0 16.0L28.0 16.0\"/><path d=\"M21.0 20.9L24.5 24.5\"/><path d=\"M16.0 23.0L16.0 28.0\"/><path d=\"M11.1 21.0L7.5 24.5\"/><path d=\"M9.0 16.0L4.0 16.0\"/><path d=\"M11.0 11.1L7.5 7.5\"/><path d=\"M16.0 9.0L16.0 4.0\"/><path d=\"M20.9 11.0L24.5 7.5\"/><circle cx=\"16\" cy=\"16\" r=\"9\"/>", "sliders": "<path d=\"M4 14h24v-6H8z\"/><path d=\"M3 20h26M5 20v-4M27 20v-4M16 20v-4\"/><circle cx=\"9\" cy=\"26\" r=\"2.5\"/><circle cx=\"23\" cy=\"26\" r=\"2.5\"/>", "guard": "<path d=\"M6 8h20v16H6z\"/><path d=\"M11 8v16M16 8v16M21 8v16M6 14h20\"/><path d=\"M4 26h24\"/>", "snorkel": "<path d=\"M10 28V10a5 5 0 0 1 5-5h9v6\"/><path d=\"M6 28h8\"/><path d=\"M20 11h8\"/>", "chains": "<rect x=\"3\" y=\"11\" width=\"10\" height=\"6\" rx=\"3\"/><rect x=\"11\" y=\"13\" width=\"10\" height=\"6\" rx=\"3\" transform=\"rotate(0)\"/><rect x=\"19\" y=\"11\" width=\"10\" height=\"6\" rx=\"3\"/>", "shocks": "<path d=\"M16 2v5M16 25v5\"/><path d=\"M10 7h12M10 25h12\"/><path d=\"M11 9l10 3-10 3 10 3-10 3 10 3\"/>", "engine": "<path d=\"M5 12h4V9h10v3h3l3-3h3v15h-3l-3-3h-3v4H9v-4H5z\"/><path d=\"M12 9V5h4\"/>", "tank": "<path d=\"M9 6h14l3 4v18H6V10z\"/><path d=\"M14 6V3h4v3\"/><path d=\"M10 16h12M10 21h12\"/>", "rope": "<path d=\"M16 5a11 11 0 1 0 11 11\"/><path d=\"M16 10a6 6 0 1 0 6 6\"/><path d=\"M27 16l3 3M27 16l-3 3\"/>", "winch": "<rect x=\"6\" y=\"10\" width=\"14\" height=\"12\" rx=\"2\"/><path d=\"M9 10v12M13 10v12M17 10v12\"/><path d=\"M20 16h9M29 16v6\"/><path d=\"M27 22a2 2 0 1 0 4 0\"/>"};
