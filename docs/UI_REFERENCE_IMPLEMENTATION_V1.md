# Unknown Yield — executable industrial-panel reference

> **Current implementation:** [PR #355](https://github.com/MohamedXIV/unknown-yield/pull/355). This document supersedes the loose interpretation of the older v0.7 skin, but does not itself declare final pixel-perfect aesthetic acceptance.

## The user-provided source is canonical for panel construction

On 2026-11-05 the user provided the runnable HTML/CSS/JS/React panel reference, preserved **verbatim** here:

[industrial-panel-frame-source.html](visual-references/industrial-panel-frame-source.html)

Original uploaded name: `unknown_yield_ui_panel_frame_language_html_css_js_react_reference(1).html`. Original bytes SHA-256: `240a938500609e942e38c36995c0057a16751057829bffb2bb9dd023fe9a567d`.

This is materially stronger than previous AI-generated image mockups: it defines explicit style tokens, CSS rules, layer structure, typography and an illustrative React component. **Treat its actual four-layer DOM and material treatment as the accepted technical target** for the real game's menus and panels. The sample's interactive JS changes pretend factory machine counts, export numbers and milestone flags; those are **demo behavior, NOT game logic**. Never copy them.

### The four layers (actual nested DOM, not CSS-only borders)

1. `uy-outer-shell`: heavy chamfered, worn gunmetal board with six slotted bolts and optional top clamp, independent shadow.
2. `uy-inset-rim` / `uy-inset-rim-inner`: recessed brass edge plus inner black mounting tray.
3. `uy-contained-surface`: a dark blueprint/grid instrument for the Inspector and operational dialogs, or **paper with distinct archival print** for Terminal and Notebook.
4. `uy-layer-4-content`: scrollable real React content, paper ruled edge, buttons/tabs, true inventory, discoveries and company dispatches.

Keep physical surfaces independent, with the paper fully surrounded by rim on every edge and real controls **not clipped** by fake chamfers. Ref demo has `clip-path` on the outer containing element; production uses pointer-inert clipped pseudo-plates to avoid cutting actual scrollbars and focus rings.

## Implementation map

- `apps/web/components/IndustrialPanelFrame.tsx`: shared real four-layer DOM, header plates, dynamic engraved top clamp labels (`uy-clamp-engraved`), bolts, paper/instrument variants, and meaningful (+/−/Home) **reading-only** controls laid out in column 2 of a CSS Grid (`uy-has-reading-tools`) so controls sit cleanly inside `uy-contained-surface` without overlapping content cards.
- `apps/web/components/ExpandedSheets.tsx`: expandable engineering sheet modals (`FactoryWorkOrderModal`, `ExpandedTerminalModal`, `NotebookBinderModal`) backed exclusively by `PlayerSnapshot`, `GameCommand`, and discovered empirical evidence without leaking hidden recipes.
- Consolidated 3-stylesheet architecture imported in `apps/web/app/layout.tsx`:
  1. `apps/web/app/ui-tokens-and-frame.css`: typography, palette tokens, four-layer panel construction, engraved top clamp, and modal frames.
  2. `apps/web/app/ui-hud-and-chrome.css`: 2-layer forged steel/brass top HUD housings, field brief, zoom controls, and 10-cartridge build command bank.
  3. `apps/web/app/ui-panels-and-menu.css`: Main Menu plaque views, Layer 4 dark/paper components, and 12-column expanded engineering sheets.
- `apps/web/components/GameClient.tsx`: live selection Inspector, Terminal, Notebook, Expedition, Configuration panel, confirmation dialogs, and triggers into `ExpandedSheets`.
- `apps/web/components/MainMenu.tsx`: Begin/Continue/Archives/Content Packs/Settings/Credits inside the same manufactured shell with crimson banner header and hazard rule.
- `apps/web/test/phase10-browser-acceptance.test.ts`: verifies nested physical layers, right-edge orientation on desktop without zoom/toolbar overlap, paper texture tiling, visible/functional reading controls, real browser navigation, and hidden-knowledge isolation.

### Companion compact instruments — PR #356 & Consolidated Chrome

The permanent HUD, Build Palette, contextual build forms, world zoom rail and field brief are **smaller physical siblings**, not large paper clipboards. Their engineering appearance comes from `apps/web/app/ui-hud-and-chrome.css`. Three top HUD modules have mounted, pointer-inert rivets and two distinguishable manufactured layers; real UI commands and read-only stock labels sit in the recessed face. The command rail retains ten real direct nav children (eight groups, Inspect and Dismantle), long-press interactions and existing keyboard/touch hit targets. Aesthetic refinements preserve this count and never hijack Phaser's world input. Chrome browser acceptance checks the structural hardware, command count, live stock, inset geometry and real first-site screenshots. Using `aria-pressed` on game controls reflects real panel/pause state; it does **not** create new progress or authorizations.

## Gameplay truth and design constraints

Never port static demo mock counters (`machines++`, `exported++`, auto-certified milestones or simulated hidden findings) into game state. Existing real simulator commands, factual DOM data, company markets, save slots/content-pack validation and touch/pointer controls remain authoritative.

Typography follows the supplied family (Oswald / Barlow Condensed / IBM Plex Mono / Lora / Inter) with offline system fallbacks. Production does NOT add a Tailwind CDN, separate React app, or dashboard shell.

## Art acceptance

Passing tests proves an operational interface, not exact visual parity. Compare full-size actual desktop and mobile browser evidence against the complete UI HTML reference render, inspecting real position, four-layer depth, occupied viewport, header, text, paper texture and visible control rail.

Existing [v0.7 integration checkpoint](UI_INDUSTRIAL_V07_INTEGRATION.md) explains earlier history; this architecture and the unified HTML UI reference remain authoritative for runtime chrome and panel construction.
