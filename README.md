<h1>NewTab Bookmarks</h1>
<b>BROWSER EXTENSION</b>
<p><i>A newtab page replacement that displays the toolbar bookmarks</i></p>
<p>
  <img alt="Version" src="https://img.shields.io/badge/version-0.0.0.2-blue.svg?cacheSeconds=2592000" />
  <a href="https://github.com/oub/newtab-bm/blob/main/LICENSE" target="_blank">
	<img alt="License: GPL--3.0--only" src="https://img.shields.io/badge/License-GPL--3.0--only-yellow.svg" />
  </a>
</p>

### Install

```
pnpm i
```

### Development preview

Start the standalone app with sample bookmarks and a mocked browser API:

```
pnpm install
pnpm dev:mock
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173) in a browser. Keep the terminal running while using the app; press `Ctrl+C` there to stop the server. Run `pnpm dev:mock` again to restart it.

The development server substitutes the browser extension API with the local mock in `webapp/src/lib/browser-mock.ts`. Mock bookmark changes are stored in that browser's local storage and do not affect real browser bookmarks. Extension builds continue to use the real browser API.

### Prepack

```
pnpm prepack
```

It generates prepacked stuff in `/package/<browser>` directories.

To see it in action in Firefox, go to `about:debugging#/runtime/this-firefox`, click "Load temporary Add-on..." and select `/package/firefox/manifest.json`.

### Package

To package the extension using web-ext, run:

```
pnpm package
```

It generates one file for each targeted browser:

- `/package/newtab_bookmarks-firefox.xpi`
- `/package/newtab_bookmarks-chrome.zip`

## About

**NewTab Bookmarks** is a browser extension that replaces the newtab page.
It displays in the newtab the toolbar bookmarks, using the same look and feel as the top-most sites of the native newtab page of Firefox. Bookmark tiles, and separator tiles in edit mode, follow the Firefox Nova new tab shortcuts: bordered 64px cards with a soft shadow, 40px icons, 75px columns, and a tile that grows to the column width on hover or keyboard focus outside edit mode (unless reduced motion is requested). In edit mode, tiles keep their size and bookmark favicons shrink to 30px; a tile's drag handle and its pencil or trash button fade in only when the tile is hovered or focused. The drag handle is centered vertically inside the tile's left edge (or the center of a spacer).

No search field, no top-most sites, no sponsored links, only bookmarks. ☺️

![NewTab Bookmarks](https://raw.githubusercontent.com/oub/newtab-bm/refs/heads/main/screenshots/screenshot.png)

### Toolbar Bookmarks

The bookmarks displayed in the page come from the toolbar:

![Toolbar bookmarks](https://raw.githubusercontent.com/oub/newtab-bm/refs/heads/main/screenshots/screenshot--bookmarks-toolbar.png)

In **Edit** mode, hover an insertion slot or focus it with the keyboard to reveal its **+** on a tile-height accent fill. Activate it to choose a group, bookmark, or spacer to add at that position. Bookmark links are skipped during keyboard navigation in edit mode; their edit and move controls remain accessible. Bookmark and compact group titles are limited to one line, and the edit pencil replaces the title on hover or keyboard focus; when labels are hidden, the pencil appears below the tile. Group popup headers have no pencil: edit a compact group from its tile. Edit and delete controls use 32px primary buttons. Click a bookmark to edit its title and URL; the dialog's delete button expands on hover or focus. Outside popups, drag a group from anywhere inside its rounded header except the pencil button. The handle appears in violet over the draggable area and in gray over the pencil. The pencil also appears when focused with the keyboard.

The editor uses Firefox Nova–inspired buttons, styled through Firefox's `--button-*` design tokens, and text fields, with keyboard focus indicators and light and dark palettes. The **Edit** button sits at the bottom right of the page as a round icon button that expands to reveal its label on hover or keyboard focus, like Firefox's new tab **Customize** button. The **Headers** and **Labels** settings use segmented controls with a violet pill for the selected option. Editor and folder popups share Firefox Nova design tokens for their border, radius, shadow, and background. They are 695px wide when space allows, with a centered title and a close button, using Firefox's subdialog title bar spacing. Form buttons sit at the bottom right; when editing a bookmark or a group, a trash icon button to the left of Save expands to reveal its Delete label on hover or focus. Only text fields stretch to fill the available space in the form.

Use **Edit** to drag bookmarks, folders, and separators between positions in the existing layout. The item follows the pointer and a preview shows its destination; changes are saved only when it is dropped. All drop targets use Firefox's violet accent for their dashed outlines and a 6px corner radius. Drag handles pick up the same accent on hover. Insertion targets align with the tile cards and do not extend into their labels. The dashed targets at either end of each row extend to the page padding, including the dragged tile's original slot if it is at a row end. In folder popups, they keep the same inset from the popup edges. While a group is dragged, the bars between groups and the group's original slot span the full width inside the page padding and fill the vertical space between the neighbouring groups, keeping the same 6px gap from the labels above and from the next group's header. The bottommost target extends down to the bottom page padding: this is the last group's original slot when it is being dragged, and the bar after it otherwise. The entire hovered target gets a translucent violet fill. The original slot covers the gaps on both sides and is highlighted whenever no other target is hovered, since releasing there leaves the item in place. Only the targets themselves count as hovered: tiles and their labels are not targets. Open a subfolder to edit its contents, or drop an item onto a folder's card to move it inside; that target is outlined at the card's size, without its label. Alternatively, select an item and choose a destination marker.

Outside edit mode, separators are invisible spacers. Two spacers and the gap between them take up the same width as one tile column. In edit mode, separator slots keep that width, so a group's width doesn't change when toggling edit mode. At rest and on hover, the separator card leaves the same gap on each side as between two bookmark tiles. Its delete button appears below the card.

Subfolders are displayed as compact tiles that keep their size and spacing in edit mode. Their stacked cards cast a softer shadow on each other than on the page. Open a tile to see the subfolder in a popup:

![Subfolder](https://raw.githubusercontent.com/oub/newtab-bm/refs/heads/main/screenshots/screenshot--subfolder.png)

### Labels

Labels can be hidden:

![Hidden labels](https://raw.githubusercontent.com/oub/newtab-bm/refs/heads/main/screenshots/screenshot--without-label.png)

Or only visible on hover:

![Label on hover](https://raw.githubusercontent.com/oub/newtab-bm/refs/heads/main/screenshots/screenshot--label-on-hover.png)

### Layouts

Default layout uses tab-like group title.

An alternative layout is available. It uses blocks:

![Blocks layout](https://raw.githubusercontent.com/oub/newtab-bm/refs/heads/main/screenshots/screenshot--blocks-layout.png)

The blocks layout without labels:

![Blocks layout without labels](https://raw.githubusercontent.com/oub/newtab-bm/refs/heads/main/screenshots/screenshot--blocks-layout-without-label.png)

### Themes

The new tab page uses Firefox Nova's canvas background by default. A Firefox theme's new tab colors (or popup colors as a fallback) are applied as-is, including the text on tiles. Firefox only reports the light colors of themes that have a dark variant (such as Alpenglow), so theme colors that contradict the current light or dark scheme are ignored and the default Nova palette is used instead. Tiles use Nova's `--newtab-background-card` token, which takes the theme's `ntp_card_background` when provided and otherwise falls back to Nova's box background, like Firefox's New Tab page. Without theme colors, tiles keep the default Nova palette.

Group header borders mix the text color (40%) with transparent. The divider uses the same color and fades to transparent on both sides.

Dark mode is supported:

![Dark mode](https://raw.githubusercontent.com/oub/newtab-bm/refs/heads/main/screenshots/screenshot--dark-mode.png)

Themes are supported:

![Any theme](https://raw.githubusercontent.com/oub/newtab-bm/refs/heads/main/screenshots/screenshot--theme.png)
![Any theme](https://raw.githubusercontent.com/oub/newtab-bm/refs/heads/main/screenshots/screenshot--theme2.png)
