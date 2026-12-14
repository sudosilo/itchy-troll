Packbot Depot notes

Repo sudosilo/2026-12-12-orange-roboshipper, live on GitHub Pages. The game is one index.html with the CORE section markers from handoff/core-spec.md.

2026-12-14 pass. New industrial title screen with a silent demo shift running behind it and a top five board. Racking for the six zones is drawn as steel uprights with beams painted in each zone color, cartons and totes on pallets, a dark header sign and a painted floor zone, so the zone colors stay the same and only the look changed. Robots are drawn as jointed industrial units with a visor scanner, chest ID stripe, number plate and a four cell battery gauge. Docks, the outbound roller conveyor, order tickets and the info strip were redone to match. Light theme only, no camera moves.

Scores. The CORE:SCORES section wires the shared score hub through sdk.js from 2026-10-30-orange-scores.vercel.app. Classic Shift posts to board roboshipper-classic. A run posts once per new posted best under a saved three letter crew tag, using play time without pauses as the duration. Title and game over screens show the top five.

Open item. The board roboshipper-classic is not in the score hub registry yet, because this session could not push to sudosilo/2026-10-30-orange-scores. Until it is added, posts come back unknown_game and the game says the board is not open yet. Add this line inside module.exports in api/_games.js of that repo and push:

  'roboshipper-classic': { name: 'Packbot Depot Classic', max: 5000000, perSecond: 600 },

A bot playing perfectly for fifteen minutes reached about 120 points per second, so 600 per second leaves room for a strong human run while still rejecting forged posts.
