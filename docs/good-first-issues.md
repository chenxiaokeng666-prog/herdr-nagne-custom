# Good first issues

Small, real gaps in the kit, each checked against the code on 2026-12-09. Each one is open as an issue with the `good first issue` label; comment there before you start so two people don't take the same one.

## 1. The Projects list's hidden-folder button is only in Korean ([#3](https://github.com/ggleebwg-stack/herdr-nagne-custom/issues/3))

**Context.** `mods/projects/main.js` line 96 shows `숨김 3` / `숨김 닫기` for the button that shows hidden folders. Everything else in the kit is in English, and `status-plus` already picks English or Korean from the computer's display language (`lang()` near line 128 of `mods/status-plus/main.js`, shared as `status-plus.lang`).

**Done when.** The button reads `Hidden 3` / `Close hidden` on an English system and keeps the Korean text on a Korean one, using the same language choice as `status-plus`. `herdr-app check` passes on the mod.

## 2. The installer says `unknown option --help` ([#4](https://github.com/ggleebwg-stack/herdr-nagne-custom/issues/4))

**Context.** `node bin/install.js --help` (and `npx github:ggleebwg-stack/herdr-nagne-custom --help`) prints `unknown option --help` and exits with 2, so the first thing a new user tries looks like an error.

**Done when.** `--help` and `-h` print the usage line and a one-line description of each option, then exit 0. Unknown options still exit 2.

## 3. `hw` breaks a template command that has a quoted argument ([#5](https://github.com/ggleebwg-stack/herdr-nagne-custom/issues/5))

**Context.** `hw` splits a template's `command:` on spaces (`read -r -a argv <<<"$cmd"`, near the end of `hw`). A command such as `claude --append-system-prompt "Be brief"` becomes the words `"Be` and `brief"`, quotes included. None of the shipped templates has a quoted argument yet, so it hasn't bitten, but anyone writing their own will hit it.

**Done when.** A template with a double-quoted argument starts the program with that argument as one word, without quotes. The shipped templates still work. Don't run the command through `eval` or `sh -c` (Windows has no `sh` for `hc`, which is why `hw` exists).

## 4. `test-agent-hook.js` runs against your real herdr-core ([#6](https://github.com/ggleebwg-stack/herdr-nagne-custom/issues/6))

**Context.** `scripts/test-agent-hook.js` asks the running herdr-core for its id and writes under `~/.config/herdr-nagne/agents/<that core>/`. It cleans up, but a test shouldn't need, or touch, the core your agents run on. herdr-core supports isolated cores: `HC_SESSION=<short name>` with scratch `XDG_*` folders (keep the path short: macOS allows about 100 bytes for the socket path).

**Done when.** The test starts its own core with `HC_SESSION`, runs against it, stops it and removes its scratch folders, and passes on a machine where no herdr is running.

## 5. Run the checks that need no herdr in CI ([#7](https://github.com/ggleebwg-stack/herdr-nagne-custom/issues/7))

**Context.** The only workflow today is the HOL plugin scanner. Nothing checks that the JavaScript parses or that the installer still runs.

**Done when.** A workflow on Ubuntu, macOS and Windows runs `node --check` on every `.js` file and on `nagne-agent-hook` and `herdr-link`, `bash -n` on `hw` and `nagne-session-hook`, and `node bin/install.js --dry-run` with `HOME` (and `USERPROFILE`, `APPDATA` on Windows) pointing at an empty temp folder. Actions are pinned to commit SHAs like the existing workflow.

## 6. Catch MAP.md going out of date ([#8](https://github.com/ggleebwg-stack/herdr-nagne-custom/issues/8))

**Context.** `MAP.md` and `MAP.ko.md` list every file and where it installs. Nothing notices when a new file isn't in them.

**Done when.** A small script (for example `scripts/map-check.js`) fails if a file under `mods/`, `templates/`, `scripts/`, `bin/` or a top-level script isn't named in both maps, and the CI workflow from #7 runs it.

## 7. Try the kit on Linux ([#9](https://github.com/ggleebwg-stack/herdr-nagne-custom/issues/9))

**Context.** The kit is used daily on Windows and the macOS paths are written but less tested. Nobody has run it on Linux yet, though herdr runs there and the installer's non-Windows paths should mostly fit.

**Done when.** Someone runs the installer, `node scripts/compat-check.js` and a worker (`hw explore ...`) on a Linux desktop, fixes what breaks in small PRs, and adds a line to the README saying which distro and herdr version it was tried on.
