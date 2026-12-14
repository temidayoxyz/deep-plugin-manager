# Changelog

## 0.2.0 — 2026-12-15

Ecosystem quality overhaul (branch `ecosystem-overhaul`).

### Fixed

- **Authentication:** the `/deep-plugin-manager` management routes are now
  registered with `auth: 'required'`. Previously they omitted the policy
  entirely while exposing install/uninstall/update operations.
- Malformed JSON request bodies now map to `400 bad-request` instead of a
  `500 internal` error.
- GitHub lookups validate the final URL after redirects: same-host redirects
  (renamed repositories) still work, but a chain leaving the GitHub hosts is
  refused before its body is trusted.
- Metadata cache writes are serialized: parallel first-sighting enrichment
  previously raced read-modify-write cycles and lost entries (last writer
  won), causing repeat API fetches on every list.
- `list()` reads the profile patch layer once instead of once per plugin.
- pnpm discovery tolerates an unreadable Programs directory instead of
  failing plugin mount.
- Uninstall success now surfaces a confirmation banner (previously set and
  immediately cleared); the error-detail toggle exposes `aria-expanded`.

### Added

- Repository page URLs users actually paste are accepted:
  `/releases` and `/tags` (default branch), `/blob/<ref>/…` (pins the ref),
  and `/commit/<sha>` (pins the exact commit).
- `engines.dsh` declared; Plugins-page bundle meta and detail document;
  packaging tests pinning manifest/icon/meta wiring.

### Tests

- 83 tests pass (added: malformed-JSON mapping, route-auth pin, URL paste
  forms, redirect-target validation with stubbed fetch, manifest wiring).
  Typecheck and build pass.
