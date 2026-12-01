# Changelog

## Unreleased

### Added

- Added an edit mode for creating, editing, deleting, and rearranging bookmarks, groups, and spacers directly on the new tab page. Move items by dragging or by selecting an item and choosing a destination.
- Added `pnpm dev:mock` to preview the extension in a regular browser without touching real bookmarks.

### Changed

- Restyled tiles, group headers, popups, buttons, and text fields to match Firefox Nova, with keyboard focus indicators, light and dark palettes, and support for Firefox theme colors.
- Moved the compact group edit pencil from the popup header to beneath its tile, aligned with the bookmark pencil. Expanded groups still have their edit button in the page header.
- Updated the insertion menu so its choices and border become invisible immediately on close, while the panel shrinks over 200 ms without a bounce.
- Refined drag-and-drop targets to match the tiles and extend to the page or popup inset at row ends. The drag preview stays above open popups.
