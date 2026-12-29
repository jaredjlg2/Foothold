# Contributing to Foothold

## Run your own copy

Use Node.js 24 and pnpm 11. Fork the repository on GitHub, then clone your fork. Replace YOUR-USERNAME with your GitHub username.

```sh
git clone https://github.com/YOUR-USERNAME/Foothold.git
cd Foothold
git switch -c my-first-change
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm test
```

Open the generated **Foothold.html** in Chrome or Edge for solo play. Run `pnpm build` again after editing game code, then refresh the page.

For local multiplayer, start a Worker from the project folder.

```sh
pnpm dlx wrangler@4.92.0 dev --local --port 8893
```

Open [the local game](http://127.0.0.1:8893/) in two browser windows. Host a room in one, copy the invite into the other and join under a different callsign. This runs locally without access to the live Cloudflare account.

## Find the right file

| Area | Start here |
| --- | --- |
| Units, balance, AI, economy and victory | `sim.js`, `difficulty.js` |
| First-person combat and squad orders | `combat.js`, `squad.js`, `arms.js` |
| Battlefields and routes | `front.js`, `ridge.js`, `theaters.js`, `six.js`, `navigation.js` |
| Interface and controls | `index.html`, `style.css`, `main.js`, `controls.js` |
| Multiplayer lobby and simulation | `coop.js`, `worker.js`, `teams.js`, `match.js` |
| Network state | `netstate.js`, `stream.js`, `netmotion.js` |

Keep gameplay checks on the server as well as in the interface. Add a test in `test/` for changed behavior. If you create a new test file, include it in the test script in `package.json`. For new assets, record sources and licenses in the asset catalog and credit generator.

## Send a change

1. Run `pnpm build` and `pnpm test`. Try the affected map or mode locally.
2. Review `git status` and stage the files you meant to change. Leave out generated builds, credentials, and screenshots with room links.
3. Commit and push your branch to your fork with `git push -u origin my-first-change`.
4. Open a pull request against [jaredjlg2/Foothold](https://github.com/jaredjlg2/Foothold) on `main`. Explain what changed and how to try it.

Cloudflare deployment is a separate step. This repository has no automatic production deployment.
