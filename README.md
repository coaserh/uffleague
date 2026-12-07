# United Flag Football — Restoration

This is a restored public frontend using the original league source and recovered public historical data. The source is https://github.com/uffleague/uffleague. The original data files are independently preserved in recovery/original/. No former administrator service is used.

## Status
- Original public interfaces, all-time data, historical awards and legacy system retained.
- Season VIII live database, real-time transactions, account data, suspensions, live avatars and admin writes are not connected. Empty values are not official clearances or proof of no activity.
- No account login or rewards/prediction backend enabled. Local bracket predictions and Build a Team remain where supported by original source.
- No fabricated game results, new winners, or historical resets. schedule-draft.json is an unapproved draft, not the live schedule.

## Publish
GitHub repository Settings > Pages > Deploy from a branch > main > / (root) > Save. The intended URL is https://coaserh.github.io/uffleague/ after GitHub publishes it.

## Development
Serve the repository via a static HTTP server (e.g. python -m http.server 8000), open index.html and use hash routes. Review all-time QB, WR, DB, awards, legacy, teams and mobile layout before announcing the site.

## Live integrations
Use a new authorized backend and server-side secrets. Never place bot tokens, Bloxlink keys, webhook secrets or admin passwords in a public repository. The Discord importer needs appropriate server/channel permissions and stable message/game IDs. Verify original database export before merging new events. Do not enable account or admin writes until staff authentication and authorization are tested.
