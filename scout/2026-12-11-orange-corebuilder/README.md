Core Builder

Core Builder is a server for the developer who builds games with a chain of agents. It is not a game itself.

It takes a game idea, starts the game repo, builds the game core to a written spec, and hands it to a Scores Agent and a Design Agent. Each agent has its own loop. A status board shows boot health and job logs, and alerts go to the phone for commands, finished cores, finished lines, and failures.

Latest change. 2026-12-28, v2026.12.28. Added a Stop feature. Every push now waits for your approval, and there are Stop and Stop everything controls. Jobs nobody answers stop after 24 hours. Fixed the order of the pause check at startup.

See CHANGELOG.md for the full history.
