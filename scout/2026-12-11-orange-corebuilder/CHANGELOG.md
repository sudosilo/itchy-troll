Core Builder changelog

2026-12-28, v2026.12.28. Added a Stop feature. Every push now waits for your approval, and there are Stop and Stop everything controls. Jobs nobody answers stop after 24 hours. Fixed the order of the pause check at startup.

2026-12-12, v2026.12.12. The Core Builder now creates the game repo itself instead of waiting on the phone. Added a status board that records boot health and job logs. Long replies are continued past the length limit, cut off replies are picked up again, and unfinished jobs resume after a restart. The launcher updates itself from GitHub, and jobs missing only a few checks no longer rewrite the whole game.

2026-12-11, v2026.12.11. Created Core Builder, the first agent in a three agent game assembly line. It takes a game idea, starts a repo, builds the game core to a written spec, and writes a handoff for the next agent. The line then gained a Scores Agent and a Design Agent, each with its own loop, and phone alerts for repo commands, finished cores, finished lines, and failures.
