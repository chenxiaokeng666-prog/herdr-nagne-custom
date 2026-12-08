# Contributing

Thanks for helping. This kit is a set of [herdr](https://herdr.dev) mods, a layout, worker templates and a few small scripts. Most changes are a few lines of JavaScript or bash, and you can try them on your own herdr in a minute.

Small, focused pull requests are easiest to review: one fix or one feature each. If you plan something bigger, open an issue first so we can agree on the shape.

## Run it from a checkout

You need herdr (herdr-app and `hc` on your PATH) and Node.js 18+.

```bash
git clone https://github.com/ggleebwg-stack/herdr-nagne-custom
cd herdr-nagne-custom
node bin/install.js --dry-run   # what it would change
node bin/install.js             # install this checkout; replaced files go to ~/.herdr-config-backup/<time>/
```

Switch herdr to the `supervisor` layout with `Ctrl+Shift+L` (`Cmd+Shift+L` on macOS).

herdr reloads a mod when its `main.js` changes, so the quickest loop is to edit the installed copy in `~/.config/herdr-app/mods/<name>/`, watch it update, then copy your change back with `scripts/export.sh` and check `git diff`. `export.sh` writes the projects root back as `~/Projects`, so your own folders stay out of the repo.

## Check your change

| What you changed | Run |
|---|---|
| any mod | `herdr-app check ~/.config/herdr-app/mods/<name>` (prints what is wrong, or nothing) |
| the kit against your herdr version | `node scripts/compat-check.js` |
| `nagne-agent-hook` | `node scripts/test-agent-hook.js` (needs a running herdr-core; it writes only under a made-up terminal and removes it) |
| `herdr-link` | `node scripts/test-link.js` (needs Tailscale running and ports 47710/47711 free) |
| `bin/install.js` | `node bin/install.js --dry-run` on a clean setup and on an installed one |

Say in the pull request which of these you ran and on which OS. The kit is used daily on Windows; macOS paths are written but less tested, so a test on macOS or Linux is especially welcome.

## Add a mod

1. Make a folder under `mods/<name>/` with `mod.json` and `main.js`. Look at a small one first, such as `mods/projects/`. Write `mod.json` before `main.js` when you try it by hand, or herdr docks a copy of the mod into the layout you are looking at.
2. Add the name to `MODS` in `scripts/paths.sh` so `export.sh` copies it. The installer and `compat-check.js` pick up every folder under `mods/` on their own.
3. If it belongs in the `supervisor` layout, add its block to `layouts/supervisor.json`.
4. Add a line to the file tree and the mod table in `MAP.md` and `MAP.ko.md`, and a short section to `README.md` and `README.ko.md`.
5. Run `herdr-app check` on it and `node scripts/compat-check.js`.

The mod API is herdr's: `gpui-kit.d.ts` and `herdr.d.ts`, which herdr writes into each mod folder (they are not committed). herdr-app's `defaults/AGENTS.md` is the guide.

## Style

- Plain words in the UI and the docs: say what a person sees and does.
- Keep secrets, account names and your own paths out of the repo. Usage and login data stay on the machine.
- A mod that copies from herdr's shipped mods keeps herdr's Apache-2.0 notice; a mod that copies from elsewhere keeps that project's license file in its folder (see `mods/agent-folders/`).
- Commit messages: one line saying what changes for the person using the kit.

## Where things go upstream

If the cleanest fix belongs in herdr itself (a missing mod API, a herdr bug), open it at [herdr-app](https://github.com/herdrdev/herdr-app/issues) or [herdr-core](https://github.com/herdrdev/herdr-core/issues) and link it from the issue here. Keep the workaround in the kit until herdr ships the fix.

By contributing you agree that your contribution is licensed under the [Apache License 2.0](LICENSE).
