# Deep Plugin Manager

Install, enable, disable, update, and uninstall DeepSeek Harness plugins from
GitHub — right from the Settings UI, with no terminal ritual and no parallel
plugin registry: every operation goes through the profile manifest the
Harness itself reads.

## What it does

- **Install** from `owner/repository`, a github.com URL (including
  `/tree/`, `/releases`, `/blob/`, and `/commit/` page URLs), a `github:`
  spec, or a `#tag`/branch pin. The fetched package must declare
  `dsh.bundle.patch` or the install is rolled back.
- **Enable / disable** installed plugins (disabled plugins stay installed);
  changes apply at the next Harness restart.
- **Check for updates** against the latest GitHub release, or the branch head
  when a repository publishes none. **Update** preserves enabled state.
- **Self-update** the manager from its own card.
- **Uninstall** with detach-first cleanup: if package removal fails, the
  bundle entry is restored.

## Safety model

- Management routes require authentication (`auth: 'required'`).
- Server requests go only to GitHub hosts over https, including after
  redirects; a chain that leaves those hosts is refused.
- Every spawned pnpm argument is validated against a safe charset — never a
  shell string.
- `@deepseek-ai/*` core packages and the manager itself are refused
  everywhere except the dedicated self-update route.
- Installs are validated against the Harness plugin contract and rolled
  back when they fail; nothing is left half-installed.

Settings → Plugin Manager is the only surface. Restart the Harness after
install/enable/disable/update changes to load them.
