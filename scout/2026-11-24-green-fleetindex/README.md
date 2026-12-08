Fleet Index

Fleet Index is a server for people who run FileCensus on more than one phone.

Each phone pushes its file inventory to the server, and any phone can ask which phone holds a given file. The server keeps a searchable copy in memory and saves the data to a database. It refuses every request until an access key is set.

Latest change. 2026-12-07, v2026.12.07. Added the control loop. Machines register how to reach them, Claude sessions post checkpoints for steps only a person may do and wait on the answer, and a manifest lists every machine with plain instructions for any Claude session.

The full history is in CHANGELOG.md.
