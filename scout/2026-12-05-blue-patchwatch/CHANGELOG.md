Patchwatch changelog

2026-12-20, v2026.12.20. Patchwatch now writes a daily report at 5 PM Pacific saying how many scan runs worked or failed, what the public log and hunt job did, and whether the agent is healthy. Reports are readable at the report page and sent as a phone push.

2026-12-05, v2026.12.05. Created Patchwatch, a public security patch log page that keeps a running record of security updates across the account's software, with details kept general on purpose. A patchwatch agent now keeps the log current and watches the domains of the live apps. A hunt job searches public repositories for fixable security problems and asks before forking anything. The log gained entries for reviewed findings, a revoked key, workflow hardening, headers, Android, libraries, Rust and containers.

2026-12-08, v2026.12.08. The public log now lists only fixes that were pushed and recorded, each confirmed by Aikido closing an issue in the same repo or domain afterward. Issues that closed on their own, such as after an unrelated commit, no longer show up as security updates. The old log was cleared and rebuilt under this rule.
