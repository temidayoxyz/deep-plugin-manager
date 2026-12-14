<div align="center">

# Deep Plugin Manager

**Install, enable, disable, update, and uninstall DeepSeek Harness plugins from GitHub — right from the Settings UI.**

A standalone [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) plugin that turns GitHub-hosted plugins into a managed lifecycle instead of a manual `pnpm` ritual.

[![License: MIT](https://img.shields.io/badge/license-MIT-3b5bdb.svg)](LICENSE)
[![Platform: DeepSeek Harness](https://img.shields.io/badge/platform-DeepSeek%20Harness-10141f.svg)](https://github.com/deepseek-ai/deepseek-harness)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-4d68e8.svg)](#contributing)

![Deep Plugin Manager in the Harness settings](art/plugin-manager.png)

</div>

## Why it exists

The Harness's plugin system is built on npm semantics: plugins are packages in a profile directory, enabled through the profile manifest. That is a great foundation — and it means managing plugins by hand means running pnpm commands and editing JSON. Deep Plugin Manager puts a clean, native face on those mechanics: paste `owner/repository`, click Install, toggle, update, remove. No terminal required, and **no parallel plugin system** — every operation goes through the exact state the Harness itself reads.

## Features

- **Install** from `owner/repository`, a github.com URL, or a `#tag`/branch pin
- **Enable / disable** installed plugins (disabled plugins stay installed)
- **Update** from the plugin's GitHub releases, preserving enabled state
- **Check for updates** against the repository's latest published release, or its branch head when it publishes none
- **Self-update** the manager from its own page, without retyping a link
- **Uninstall** with safe cleanup
- **Validated installs** — the fetched package must satisfy the Harness plugin contract (`dsh.bundle.patch`), or the install is rolled back
- **Clean failures** — pnpm output is captured and surfaced in the UI; nothing is left half-installed
- Works entirely over the **profile's own state** — no separate registry to fall out of sync

## The plugin format

Deep Plugin Manager manages plugins the way the Harness defines them: an npm package whose `package.json` declares

```json
{
  "name": "dsh-my-plugin",
  "dsh": {
    "bundle": { "patch": "./cordis.patch.yml" }
  }
}
```

That one declaration is the whole contract. A plugin repository needs no special layout beyond it — see [`deep-contrast`](https://github.com/temidayoxyz/deep-contrast) or [`deep-design`](https://github.com/temidayoxyz/deep-design) for complete examples.

## Install

In the Harness web UI, open **Plugins → Add plugin** and install this
repository (or a local clone of it), then start (or restart) the web UI and
open **Settings → Plugin Manager**.

> pnpm ≥ 10 may block the package's build script on first install. If that
> happens, add the key pnpm prints under `allowBuilds` in the profile's
> `pnpm-workspace.yaml`, then install again — the manager surfaces the pnpm
> output in the error detail when this occurs.

## Managing plugins

| Operation | How |
| --- | --- |
| Install | Paste `owner/repository` (or a GitHub URL) into the install box, click **Install** |
| Enable / disable | Click the status pill on a plugin row; the change applies at the next Harness restart |
| Check for updates | Click **Check for updates** on a row - the manager asks GitHub for the latest release |
| Update | Click **Update**; updates pin to the latest published release and preserve enabled state |
| Uninstall | Click **Uninstall**, then confirm |
| Update the manager | Use the card at the top of the page - see [Updating the manager itself](#updating-the-manager-itself) |

### Updating the manager itself

The card at the top of the page checks and updates the manager through the spec
the profile already records for it, so the repository link never has to be typed
again. **Check for updates** asks GitHub about that repository and reports
whether anything newer is installed; **Update** appears only once a check has
actually found something, and disappears again once the update lands.

Repositories that publish releases are compared against the latest tag. Ones
that publish none are compared against their branch head instead, so a plain
push to the default branch is reported as an available update. The comparison
uses the commit pnpm recorded in `pnpm-lock.yaml`, so it reflects what is
actually installed rather than what was installed last.

The manager cannot disable or uninstall itself - the code serving the page is
the code being updated. Two installations also refuse self-update and say so on
the card: a local `link:` checkout (there is no repository to fetch from) and a
`cordis.patch.yml`-mounted install (the running code comes from a source tree,
so a package update would not take effect).

As with every other change here, the new code loads at the next Harness start.

### After updating the manager: restart once

The host half of this plugin is loaded into memory when the Harness starts, so
a self-update replaces the files on disk without changing the running process.
The browser half is served fresh from disk, so the page may load the new
interface while the process behind it still answers with the old routes. That
combination reports:

> The Harness is running an older version of the Plugin Manager than this page.
> Restart the Harness to load the current one.

That message means a restart, not a bug. Restarting once after the first
self-update resolves it; after that, the page and the process are in step.

Accepted repository references:

```
temidayoxyz/deep-contrast
temidayoxyz/deep-contrast#v1.2.0
github:temidayoxyz/deep-contrast
https://github.com/temidayoxyz/deep-contrast
https://github.com/temidayoxyz/deep-contrast/tree/v1.2.0
https://github.com/temidayoxyz/deep-contrast/releases
https://github.com/temidayoxyz/deep-contrast/blob/main/package.json
https://github.com/temidayoxyz/deep-contrast/commit/0123456789abcdef0123456789abcdef01234567
```

Page URLs map to references as you'd expect: `/releases` installs the
default branch, `/blob/<ref>/…` pins that ref, and `/commit/<sha>` pins the
exact commit.

Unpinned installs track the repository's default branch; `#tag` installs pin to that tag. Public repositories need no authentication — if `GITHUB_TOKEN` is present in the environment, the manager uses it for release checks and higher rate limits.

### pnpm selection

Every operation runs pnpm in the profile directory. pnpm links a profile's packages from a store directory named for its own major version (`store/v10`, `store/v11`) and refuses a tree linked from another, so the pnpm that runs here has to be the one that installed the profile.

By default the manager uses the pnpm the Harness itself bundles, which is by construction that one. Override it only when a deployment installs with a different pnpm:

```yaml
- name: dsh-deep-plugin-manager
  config:
    pnpmCommand: /path/to/pnpm
```

`DSH_PNPM_EXECUTABLE` does the same thing through the environment, which is useful for a quick check without editing the profile. If the two disagree, pnpm fails with `ERR_PNPM_UNEXPECTED_STORE`; the manager recognises that specific failure and reports the mismatch as a configuration problem instead of passing pnpm's store-path text through as though it were a dependency error.

## Safety model

- **No partial installs.** pnpm is transactional for `add`; if validation fails after a fetch (not a Harness plugin, reserved name), the package is removed and the manifest restored before the error surfaces.
- **No destroyed state.** Uninstall detaches the bundle entry first; if package removal fails, the entry is restored. Update failures leave the previous installation untouched.
- **No core access.** `@deepseek-ai/*` packages and the manager itself are refused everywhere. The one deliberate exception is the self-update path, which exists as its own route and can only ever target the manager.
- **No shell injection.** Every spawned argument is validated against a safe charset; repository references that contain anything unusual are rejected at parse time.
- **No surprise network.** Server requests go only to `api.github.com`, `github.com`, and `codeload.github.com` over https — including after redirects: a lookup whose redirect chain leaves those hosts is refused before its body is trusted.
- **Authenticated routes.** The management API under `/deep-plugin-manager` is registered with `auth: 'required'`, the same gate as the rest of the UI; these routes install and remove code and are never reachable anonymously.
- **Atomic manifest writes.** The profile manifest is written temp-file-then-rename.

## How it works

```
Settings UI (browser half)
  └─ same-origin fetch ──► /deep-plugin-manager/* routes (Host half)
                             ├─ profile.ts     the Harness profile manifest = the state
                             ├─ lifecycle.ts   install / enable / disable / update / uninstall
                             ├─ github.ts      reference parsing, host allowlist, releases
                             └─ runner.ts      validated pnpm spawns in the profile directory
```

The manager runs `pnpm` inside the profile directory — the same mechanics as the `dsh plugin` CLI — and reads/writes the profile manifest the same way the Harness desktop app does. Enable/disable is membership in `dsh.profile.bundles`; installed state is the `dependencies` map. Because those files are the Harness's source of truth, anything the manager does is visible to (and reversible by) the CLI.

One behavior to know: **enable, disable, and install take effect when the Harness restarts** — the running UI keeps its loaded plugins until then. The page says so at the top.

## Development

```sh
pnpm install      # dev dependencies: tsdown, typescript, react types, node types
pnpm build        # build lib/ (host entry + browser client bundle)
pnpm typecheck    # tsc --noEmit
pnpm test         # node:test suites over a fake pnpm (no network needed)
```

The lifecycle engine takes its pnpm runner and GitHub lookup as injected dependencies, so `tests/lifecycle.spec.ts` exercises the full state machine — install, rollback, duplicates, enable/disable, uninstall failure recovery, update flows — against temp directories without touching the network.

To try changes against a running Harness:

```sh
pnpm build
pnpm dsh web --patch D:/path/to/deep-plugin-manager/cordis.patch.yml --no-open
```

## Contributing

Issues and pull requests are welcome. Good first contributions: batch update checks, an update-available indicator on boot, and a deeper `pnpm-lock.yaml` parse (shared and workspace-package resolution, which the current reader deliberately ignores).

## License

[MIT](LICENSE)
