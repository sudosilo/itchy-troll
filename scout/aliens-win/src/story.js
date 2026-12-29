// PURPLE EDIT: all the words, venues, crew and shop data for Aliens Win.
export const TOWN = 'Dry Socket';
export const PAPER = 'The Dry Socket Bugle';

export const CREW = [
  { id:'glorb', name:'Glorb', color:0x35c46a, dark:0x1d7a42, eyes:1, mass:6, steer:1.1, speed:1, unlock:0,
    power:'Second Wind', blurb:'Captain. Got the job because he was holding the clipboard.', does:'Sudden burst of speed.' },
  { id:'mass', name:'Big Mass', color:0x5b6cf0, dark:0x2f3aa8, eyes:2, mass:9, steer:.75, speed:.93, unlock:0,
    power:'Lunch', blurb:'Weighs the same as his opinions.', does:'Swells to double size mid lane.' },
  { id:'tripps', name:'The Tripps', color:0xff8a2b, dark:0xb34e08, eyes:3, mass:4.6, steer:1.1, speed:1.04, unlock:1,
    power:'Split Up', blurb:'Three siblings, one bus pass.', does:'Breaks into three bowlers.' },
  { id:'skip', name:'Skip', color:0xffd23a, dark:0xb08400, eyes:2, mass:5.2, steer:1.2, speed:1.05, unlock:2,
    power:'Hop', blurb:'Has never once used a door.', does:'Jumps. Tap again in the air to slam.' },
  { id:'volta', name:'Volta', color:0xff4f8b, dark:0xa81a4f, eyes:5, mass:5.6, steer:1, speed:1, unlock:4,
    power:'Outburst', blurb:'Banned from three elevators.', does:'Shockwave flattens everything close.' },
  { id:'void', name:'Uncle Void', color:0x8a4be0, dark:0x4b1f8f, eyes:1, mass:6.4, steer:.95, speed:.97, unlock:6,
    power:'Family Gathering', blurb:'Everybody ends up near him eventually.', does:'Drags every pin toward him.' },
];

export const HATS = [
  { id:'none', name:'No hat', cost:0 },
  { id:'cone', name:'Traffic cone', cost:300 },
  { id:'cowboy', name:'Ten gallon hat', cost:700 },
  { id:'propeller', name:'Propeller cap', cost:1200 },
  { id:'crown', name:'Crown, dented', cost:2500 },
];

export const UPGRADES = [
  { id:'arm', name:'Throwing arm', desc:'More top speed.', base:250 },
  { id:'lean', name:'Lean', desc:'Steer harder after the throw.', base:250 },
  { id:'bribe', name:'Bribe the pin guy', desc:'Pins fall over easier. Nobody asks.', base:400 },
];

// sky: top, horizon, ground, sun
export const VENUES = [
  { id:'lot', name:'The Parking Lot', rival:'The Gutter Committee', frames:3, sky:[0x4fb6e8,0xffe3c2,0xe9b37c,0xfff1d6],
    hint:'Pull back anywhere, aim, let go. Then drag sideways to steer.',
    win:['A crew of round visitors beat the Gutter Committee on Monday, then asked where the snacks were kept.','The Committee has requested a recount of the pins. There are ten. There were always ten.'],
    lose:['The visitors were defeated by a committee, which is how most things are defeated here.'],
    fee:'The impound lot has added a fee for storing the first fee.' },
  { id:'drive', name:'The Drive Through', rival:'The Combo Meals', frames:3, sky:[0x58c4d8,0xffd9b8,0xe6a873,0xfff0cf],
    hint:'Traffic crosses the lane. It does not care about you.',
    win:['League play continued through live traffic, as the town has refused to close the window at lunch.','Three cars were honked at. One bowler received a medium drink and has kept it.'],
    lose:['The visitors were rear ended, emotionally and also by a hatchback.'],
    fee:'The lot now charges by the shadow. A moon has a large one.' },
  { id:'cactus', name:'Cactus Bend', rival:'The Prickly Heats', frames:3, sky:[0x6ccbe0,0xffcfb0,0xdf9a68,0xffe9c4],
    hint:'Slide the start spot, then curve around the cactus.',
    win:['The Prickly Heats blamed the cactus. The cactus declined to comment and remains the better bowler.','Volunteers spent the evening with tweezers.'],
    lose:['The visitors found the cactus. Then they found it again.'],
    fee:'A convenience fee was added. Nobody at the lot could name the convenience.' },
  { id:'trailer', name:'Trailer Court', rival:'The Homeowners Association', frames:4, sky:[0x8fd0ea,0xffc9c0,0xe3a57f,0xffe6d0],
    hint:'Hit the ramp hard or come up short.',
    win:['The Association lost by a wide margin and has fined the margin.','Letters have gone out about the visitors, whose color is not on the approved list.'],
    lose:['The visitors landed in a carport and were cited for it.'],
    fee:'The Association has sent the moon a notice about its height.' },
  { id:'wash', name:'The Car Wash', rival:'The Hot Waxers', frames:4, sky:[0x4fc3d9,0xd9f3ea,0xd9ad86,0xffffff],
    hint:'Wet lane. Everything slides, including your plans.',
    win:['The visitors left with a trophy and an undercarriage rinse.','The Hot Waxers were undone by their own brushes, a sentence this paper has waited years to print.'],
    lose:['The visitors came out spotless and beaten.'],
    fee:'The lot washed the moon without asking, then billed for the craters individually.' },
  { id:'spill', name:'The Spillway', rival:'The Dam Employees', frames:4, sky:[0x63b7ee,0xffe0bd,0xd79b70,0xfff0d0],
    hint:'All downhill. Pick a side of the posts.',
    win:['The Dam Employees took the loss hard and the stairs slowly.','Asked for a quote, their captain gave one, and we cannot print it, though it was mostly the name of the team.'],
    lose:['The visitors went downhill, then their score did.'],
    fee:'The lot has discovered compound interest and will not shut up about it.' },
  { id:'storage', name:'Storage Row', rival:'Unit Nine', frames:4, sky:[0x7cc7e8,0xffd4a8,0xdca06c,0xffedc8],
    hint:'Doors slide. Wait for the gap to line up.',
    win:['Nobody knows what is in Unit Nine. After Thursday, we know it is not a good bowling team.','A smell was reported. It has its own lease.'],
    lose:['A door closed on the visitors. No window opened. There are no windows.'],
    fee:'The first month was free. The moon has been there a week, which is billed as the second month.' },
  { id:'round', name:'The Roundabout', rival:'The Yield Signs', frames:4, sky:[0x5fc0e0,0xffcbb4,0xe0a274,0xffeacb],
    hint:'The pins are going in circles. So is the city council.',
    win:['The Yield Signs yielded.','One resident has been inside the roundabout since spring and says the finish was thrilling each time he passed it.'],
    lose:['The visitors took the wrong exit.'],
    fee:'The lot says the paperwork is going around. We asked where. They said around.' },
  { id:'over', name:'The Overpass', rival:'Lane Closed Ahead', frames:4, sky:[0x78bdf0,0xffd8c8,0xd8a07a,0xfff0dc],
    hint:'Two bridges, five pins on each. Splitting up helps.',
    win:['Lane Closed Ahead brought eleven people. One bowled. Ten watched him with their hands on their hips.','The bridge will be finished in spring of a year they would not specify.'],
    lose:['The visitors fell through the part that is not built yet, which is most of it.'],
    fee:'One more win and the prize covers the bill. The lot has noticed, and is thinking up a new word for bill.' },
  { id:'impound', name:'The Impound Lot', rival:'The Tow Crew', frames:5, sky:[0x5ec8e6,0xffbfa6,0xdd976b,0xffe2bd],
    hint:'Tow trucks. A wrecking ball. Your moon. Bowl.',
    win:['The Tow Crew handed over the key to the moon at sundown, and then a receipt, and then a survey about the receipt.','The moon rose at once and was ticketed on the way up for speeding in a school zone.'],
    lose:['So close that the visitors could see their moon. The lot charged them for looking.'],
    fee:'Paid in full.' },
];

export const FEES = [4812, 5530, 6275, 7104, 8260, 9415, 11002, 12640, 14999, 15000, 0];

export const ADS = [
  ['For sale','Bowling shoes, size eleven, one owner, one foot.'],
  ['Lost','Dog. Answers to nothing. Never has. Just want him to know.'],
  ['Notice','The town meeting about shorter meetings enters its third day.'],
  ['Wanted','Somebody to hold a ladder. Previous man left. So did the ladder.'],
  ['Free','Couch. You will see it. Everyone has seen it.'],
  ['Correction','Last week we called the mayor a crook. He is a treasurer.'],
  ['Services','I will stand in your line for you. Currently in line. Call later.'],
  ['For rent','Room with view of a wall with view of a lake.'],
  ['Apology','To whoever I waved back at.'],
  ['Class','Learn to say no. Attendance is mandatory.'],
];

export const CALLS = {
  strike:['Strike! Those pins had families.','Strike! Somebody call the pin guy.','Strike! That is all of them. That is every pin.','Strike! Rude, but legal.'],
  spare:['Spare. Second try still counts, ask my ex.','Spare. Tidy.','Spare. Cleaned up like a rental deposit.'],
  gutter:['Nothing. A bold nothing.','Zero pins. The pins send thanks.','Gutter. There is not even a gutter here.'],
  good:['Solid hit.','That will leave a mark on the pins and the record.','Most of them. Most is a lot.'],
  meh:['A few fell. A few fell on purpose.','Some pins. We will call it some.','That counts, technically.'],
};
