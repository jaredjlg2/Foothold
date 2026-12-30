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

## Playtest with Jason

Use [the playtest game](https://foothold-jason-test.jaredjlg2.workers.dev/) for both players. It has its own lobby and rooms. Everyone should refresh after a new build. A deployment can interrupt games on that site.

1. Push the change to [Jason's fork](https://github.com/jasonjbg22/Foothold). Open a pull request to this repository's `main`. A draft is fine for testing.
2. After Game checks passes on Jason's pull request, Foothold releases selects that revision for the test site. The test URL is shared, so only one version is active at a time. Verify the [published test commit](https://foothold-jason-test.jaredjlg2.workers.dev/revision.json) before playing.
3. To preview Jason's fork **main** without a pull request, Jared or Jason can open [Foothold releases](https://github.com/jaredjlg2/Foothold/actions/workflows/release.yml), choose **Run workflow**, and leave the branch on **main**. Manual runs can only publish to the test site.
4. Once you like the result and Game checks passes, Jason or Jared can open and merge game-only pull requests from Jason's fork directly. No separate Jared approval is needed by the release workflow for that path. Wait until live matches are finished before merging. Other contributors and build/deployment or dependency changes still need Jared's review of the latest revision.
5. After the eligible merge passes Game checks on `main`, Foothold releases verifies the release is authorized again and publishes to [the live game](https://foothold-val-de-saire.jaredjlg2.workers.dev/). A direct push to the original repository's main branch by Jared or Jason also qualifies after successful Game checks, if GitHub branch protection permits the push. Check [Actions](https://github.com/jaredjlg2/Foothold/actions) for the result.

The parent repository controls the build and deployment settings. The test packager takes top-level game JavaScript, HTML, CSS, and game assets from the fork. Changes to dependencies, the build script, GitHub workflows or Worker configuration need Jared's review in the parent repository. Jason can add test file paths to the existing package test command without separate review. The GitHub environment named `cloudflare` needs a `CLOUDFLARE_ACCOUNT_ID` variable and a `CLOUDFLARE_API_TOKEN` environment secret. Never put a deployment token into the fork or a pull request.

## Work directly in the original repository

Jason has write access to [the original repository](https://github.com/jaredjlg2/Foothold) and can clone it directly rather than maintaining a fork. He can push a branch and merge a game-only pull request into main, or push directly to main when GitHub branch protection permits. After GitHub Game checks succeeds on the exact current main commit, the release workflow deploys to the live Cloudflare Worker using repository-managed credentials. The Cloudflare dashboard and API token are not needed for ordinary game releases. Never share the token or put credentials in the repo.

## Automatic releases from Jason

Push ready gameplay changes to [Jason's main branch](https://github.com/jasonjbg22/Foothold/tree/main). Keep experiments on other branches. A successful release can interrupt live matches.

[Sync Jason main](https://github.com/jaredjlg2/Foothold/actions/workflows/sync.yml) checks for changes every five minutes, subject to GitHub runner delays. It combines the current branches, runs Game checks without write access, opens and merges a pull request for that tested revision, and runs Game checks on main again. [Foothold releases](https://github.com/jaredjlg2/Foothold/actions/workflows/release.yml) then publishes to the [live game](https://foothold-val-de-saire.jaredjlg2.workers.dev/). Compare its [release ID](https://foothold-val-de-saire.jaredjlg2.workers.dev/revision.json) with the merge commit in the original repository.

If tests fail, push a correction. Resolve conflicts by merging the original main into the fork. Use a separate reviewed pull request for workflows, dependencies, build settings, other protected files, or changes to 100 or more files. The automation never approves a review. If a GitHub schedule is delayed or disabled by inactivity, run or re-enable **Sync Jason main** in Actions. Leave the verification option off. Running **Foothold releases** manually still only updates the test site.

### Confirm a synced release

Open **Actions → Foothold releases → Verify merged sync and publish**. A published game shows the merge commit in the run summary. Documentation-only updates leave the live version unchanged. If GitHub also shows a duplicate pull request check waiting for approval, use the linked Game checks job on the exact revision to see its result.
