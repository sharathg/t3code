# Customizations in this fork

This fork keeps a small set of frontend-only customizations on top of upstream T3 Code
(`pingdotgg/t3code`). Everything here lives in the web app, shared theme package, and
contracts; no server APIs are added and no local machine settings are included.

## 1. T3 theme bundled and set as default

- `packages/shared/src/themePalettes.ts` - adds the built-in `t3-clawd` theme (label **T3**)
  with its dark palette, light variant, and custom CSS. Its id is reserved like the other
  built-in themes.
- `apps/web/index.html` - adds the matching boot-time palette/reserved id so the theme paints
  before React mounts.
- `apps/web/src/themePalette.ts` - re-exports the theme for tests and clients.
- `apps/mobile/generated-uniwind-*` - regenerated mobile theme outputs for the new built-in.
- `packages/contracts/src/settings.ts` - defaults `defaultTheme` to `"t3-clawd"` for fresh
  environments, so clients adopt the T3 theme as their default.

## 2. Provider subscription usage limits (`SidebarUsageLimits`)

- `apps/web/src/components/sidebar/SidebarUsageLimits.tsx` - compact per-provider quota widget
  in the sidebar footer (5H / Weekly / Monthly as reported by providers).
- Mounted in `SidebarChrome.tsx` (`SidebarChromeFooter`).

## 3. Token speed in the thread header (`ExtensionStatusIndicator`)

- `apps/web/src/components/chat/ExtensionStatusIndicator.tsx` - moves provider extension footer
  status (e.g. `215 tok/s decode`) from the composer banner to the thread top bar: compact
  `215 tok/s` with the full text in the tooltip.
- `ChatView.tsx` passes `deriveProviderExtensionStatuses(...)` to `ChatHeader.tsx`; the old
  composer banner helper was removed from `ThreadActivityBanners.tsx`.

## Updating from upstream

```powershell
git fetch upstream main
git switch main
git merge upstream/main
vp i
vp run i18n:generate
vp run check
vp run i18n:check
cd apps/web; vp build
```

Machine-local helper/widget customizations are intentionally not part of this repository.
