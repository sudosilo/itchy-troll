Core Builder

Core Builder is a server for the developer who builds games with a chain of agents. It is not a game itself.

It takes a game idea, starts the game repo, builds the game core to a written spec, and hands it to a Scores Agent and a Design Agent. Each agent has its own loop. A status board shows boot health and job logs, and alerts go to the phone for commands, finished cores, finished lines, and failures.

Latest change. 2026-12-12, v2026.12.12. The Core Builder now creates the game repo itself instead of waiting on the phone. Added a status board that records boot health and job logs. Long replies are continued past the length limit, cut off replies are picked up again, and unfinished jobs resume after a restart. The launcher updates itself from GitHub, and jobs missing only a few checks no longer rewrite the whole game.

See CHANGELOG.md for the full history.
