Fleet Index changelog

2026-12-07, v2026.12.07. Added the control loop. Machines register how to reach them, Claude sessions post checkpoints for steps only a person may do and wait on the answer, and a manifest lists every machine with plain instructions for any Claude session.

2026-11-26, v2026.11.26. Added duplicate finding across phones to the server.

2026-11-24, v2026.11.24. Created the fleet index server for FileCensus. Phones push their file inventories to it, and any phone can ask which phone holds a given file. It keeps a searchable copy in memory and saves the data to a database. It refuses every request until an access key is set.
