<script module>
	import { getContext, type Snippet } from 'svelte';
	import { type FaviconedBookmark } from './bookmarks';
	import DeleteButton from './DeleteButton.svelte';
	import { editorContext, type BookmarkEditor } from './editor';
	import { settings } from './settings';

	interface Props {
		children: Snippet;
		bookmark: FaviconedBookmark;
		parentId: string;
	}
</script>

<script lang="ts">
	let { children, bookmark, parentId }: Props = $props();

	const editor = getContext<BookmarkEditor>(editorContext);
	const noLabel = $derived($settings.labels === 'never');
	const showCardDelete = $derived(editor.editing && bookmark.type === 'separator');
	const dragSource = $derived(editor.dragged?.id === bookmark.id);
	// Without any hovered target, releasing leaves the item where it was
	const dragSourceCurrent = $derived(
		dragSource &&
			(!editor.target ||
				(editor.target.parentId === parentId &&
					editor.target.beforeId === bookmark.id &&
					!editor.target.onFolder &&
					!editor.target.bar))
	);
	let dragInitiatedFromHandle = false;

	function pointerDown(event: PointerEvent) {
		const item = event.currentTarget as HTMLElement;
		const target = event.target;
		const handle = target instanceof Element ? target.closest('[data-drag-handle]') : null;
		dragInitiatedFromHandle = !!handle && item.contains(handle);
	}

	function startDrag(event: DragEvent) {
		if (!editor.editing || !dragInitiatedFromHandle) {
			event.preventDefault();
			return;
		}
		dragInitiatedFromHandle = false;
		editor.startDrag(event, bookmark);
	}

	function startHandleDrag(event: DragEvent) {
		event.stopPropagation();
		if (!editor.editing) {
			event.preventDefault();
			return;
		}
		editor.startDrag(event, bookmark);
	}

	// Only the drag source's own slot is a target; other tiles and labels are not
	function dragOver(event: DragEvent) {
		if (editor.editing && dragSource) editor.hover(event, parentId, bookmark.id);
	}

	function dragLeave(event: DragEvent) {
		if (!dragSource) return;
		if (
			event.relatedTarget instanceof Node &&
			(event.currentTarget as HTMLElement).contains(event.relatedTarget)
		)
			return;
		editor.leaveTarget(parentId, bookmark.id);
	}
</script>

<li
	class={{
		'no-label': noLabel,
		editing: editor.editing,
		separator: bookmark.type === 'separator',
		selected: !dragSource && editor.selectedId === bookmark.id,
		'drag-source': dragSource,
		'drag-source-current': dragSourceCurrent,
	}}
	draggable={false}
	onpointerdown={pointerDown}
	ondragstart={startDrag}
	ondragenter={dragOver}
	ondragover={dragOver}
	ondragleave={dragLeave}
	ondrop={(event) => {
		if (editor.editing && dragSource) editor.drop(event, parentId, bookmark.id);
	}}
	ondragend={editor.endDrag}
>
	{#if editor.editing}
		<button
			type="button"
			class="select"
			class:folder={bookmark.type === 'folder'}
			class:hidden={!!editor.dragged}
			draggable={editor.editing}
			data-drag-handle={editor.editing ? '' : undefined}
			aria-label={`Select ${bookmark.title || (bookmark.type === 'separator' ? 'separator' : 'untitled')} to move`}
			aria-pressed={editor.selectedId === bookmark.id}
			onclick={() => editor.select(bookmark.id)}
			ondragstart={startHandleDrag}
		></button>
	{/if}
	{@render children()}
	{#if showCardDelete}
		<DeleteButton {bookmark} />
	{/if}
</li>

<style>
	li {
		--label-text-color: var(--newtab-bm--foreground-color);
		display: inline-block;
		position: relative;
		border-radius: var(--border-radius-large);

		&.editing {
			cursor: default;
		}
		&.selected:not(.separator) {
			outline: 2px solid dodgerblue;
		}
		&.separator.selected :global(.editing .icon),
		&.separator:has(> .select:focus-visible) :global(.editing .icon) {
			outline: 2px solid dodgerblue;
		}
		&.drag-source {
			pointer-events: none;

			&::before {
				position: absolute;
				z-index: 2;
				inset-block-start: calc(var(--col-width) - var(--top-site-tile-size));
				/* Drop buttons reach 2px into the neighbouring tiles (4px slot overhang minus 2px margin) */
				--drag-source-gap: calc(var(--space-medium) + 2px);
				inset-inline: calc(-1 * var(--drag-source-edge-start, var(--drag-source-gap)))
					calc(-1 * var(--drag-source-edge-end, var(--drag-source-gap)));
				outline: 2px dashed var(--color-accent-primary);
				outline-offset: -2px;
				border-radius: var(--drop-target-radius);
				height: var(--top-site-tile-size);
				pointer-events: auto;
				content: '';
			}

			&.drag-source-current::before {
				background-color: var(--drop-target-background);
			}
		}
		.select {
			--dot: color-mix(in srgb, var(--newtab-bm--foreground-color) 35%, transparent);
			position: absolute;
			top: calc(var(--col-width) - var(--top-site-tile-size) / 2 - 10px);
			left: calc(var(--top-site-tile-inset) + 2px);
			opacity: 0;
			z-index: 2;
			transition: opacity 100ms ease-out;
			cursor: grab;
			box-sizing: content-box;
			background: radial-gradient(circle, var(--dot) 1px, transparent 1.5px) 0 0 / 4px 4px;
			background-origin: content-box;
			background-clip: content-box;
			padding: 4px 3px;
			width: 8px;
			height: 12px;

			@media (prefers-reduced-motion: no-preference) {
				transition:
					opacity 100ms ease-out,
					top 100ms ease-out,
					left 100ms ease-out;
			}

			&:hover,
			&[aria-pressed='true'] {
				--dot: var(--color-accent-primary);
			}
			&:focus-visible {
				outline: 2px solid dodgerblue;
				border-radius: 2px;
			}
			&.hidden {
				visibility: hidden;
			}
			/* Centered vertically on the front card of the folder stack */
			&.folder {
				top: calc(var(--col-width) - var(--top-site-tile-size) / 2 - 15px);
			}
		}

		&.separator .select {
			left: calc(50% - 7px);

			&:focus-visible {
				outline: none;
			}
		}

		.select[aria-pressed='true'] {
			opacity: 1;
		}

		&:has(:global(.tile:hover)) .select,
		&:has(:global(.icon:hover)) .select {
			--dot: var(--color-accent-primary);
		}
	}
	:global(li:not(.drag-source):is(:hover, :has(:focus-visible))) .select {
		opacity: 1;
	}
	:global(li.drag-source > *) {
		visibility: hidden;
	}
</style>
