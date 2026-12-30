## Automatic releases from Jason

Push ready gameplay changes to [Jason's main branch](https://github.com/jasonjbg22/Foothold/tree/main). Keep experiments on other branches. A successful release can interrupt live matches.

[Sync Jason main](https://github.com/jaredjlg2/Foothold/actions/workflows/sync.yml) checks for changes every five minutes, subject to GitHub runner delays. It combines the current branches, runs Game checks without write access, opens and merges a pull request for that tested revision, and runs Game checks on main again. [Foothold releases](https://github.com/jaredjlg2/Foothold/actions/workflows/release.yml) then publishes to the [live game](https://foothold-val-de-saire.jaredjlg2.workers.dev/). Compare its [release ID](https://foothold-val-de-saire.jaredjlg2.workers.dev/revision.json) with the merge commit in the original repository.

If tests fail, push a correction. Resolve conflicts by merging the original main into the fork. Use a separate reviewed pull request for workflows, dependencies, build settings, other protected files, or changes to 100 or more files. The automation never approves a review. If a GitHub schedule is delayed or disabled by inactivity, run or re-enable **Sync Jason main** in Actions. Leave the verification option off. Running **Foothold releases** manually still only updates the test site.
