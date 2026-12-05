@AGENTS.md

## UI/UX defaults

Applies to every component and style change. Tokens live in `src/styles/folio/*.css`; if a value is missing, add a token there first.

- Follow the local design system in `docs/design/` when present. Use the homepage’s Atmosphere controls to verify scenery states. Preserve immediate access to content and reduced-motion alternatives.
- **`tabular-nums` for data.** Dates, years, metrics, counts, stats and anything that can change use `font-variant-numeric: tabular-nums` (or `font-feature-settings: var(--numeric-features)`).
- **Tactile `:active` feedback.** Every interactive element (button, link-as-button, pill, card link, toggle) scales on `:active` to `var(--press-scale)` (`var(--press-scale-card)` for large cards) with `var(--dur-instant)` and `var(--ease-out)`. It is disabled under reduced motion via the tokens.
- **Motion.** UI feedback stays under 300ms (`--dur-instant`, `--dur-fast`, `--dur-base`). Use `--ease-out` for entrances and hovers, `--ease-in-out` for on-screen movement, never `ease-in`. Animate only `transform` and `opacity`; never `transition: all`. Shared JavaScript motion constants live in `src/components/site/motion-tokens.ts`.
- **Contrast.** Text is at least 4.5:1 on whatever it sits on (including `--surface-2`) in both themes. Check any new colour pair before using it.
- **Hover only on hover devices.** Gate hover effects with `@media (hover: hover) and (pointer: fine)`.
- **Targets and focus.** Touch targets are at least `var(--hit-min)`. Keep the global `:focus-visible` ring; never remove an outline without a replacement.
- **Spacing and type.** Use `--space-*` and the `--text-*` scale. No raw hex, px or ms values in components.
