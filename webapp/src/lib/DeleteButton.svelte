<script lang="ts">
	import { getContext } from 'svelte';
	import type { FaviconedBookmark } from './bookmarks';
	import { editorContext, type BookmarkEditor } from './editor';
	import DeleteIcon from './icons/DeleteIcon.svelte';

	let {
		bookmark,
		placement = 'card',
	}: {
		bookmark: FaviconedBookmark;
		placement?: 'card' | 'title';
	} = $props();

	const editor = getContext<BookmarkEditor>(editorContext);

	function deleteBookmark(event: MouseEvent) {
		event.preventDefault();
		event.stopPropagation();
		editor.deleteBookmark(bookmark);
	}
</script>

<button
	type="button"
	class={['delete-action', placement]}
	aria-label={`Delete ${bookmark.title || (bookmark.type === 'separator' ? 'separator' : 'untitled')}`}
	title="Delete"
	disabled={editor.busy}
	onclick={deleteBookmark}
>
	<DeleteIcon />
</button>

<style>
	.delete-action {
		all: unset;
		display: flex;
		position: relative;
		justify-content: center;
		align-items: center;
		z-index: 3;
		cursor: pointer;
		box-sizing: border-box;
		border: 0;
		border-radius: 50%;
		background: var(--button-background-color-primary);
		padding: 3px;
		width: var(--button-size-icon);
		height: var(--button-size-icon);
		pointer-events: auto;
		color: var(--button-text-color-primary);
		color-scheme: var(--editor-color-scheme, light dark);

		&:disabled {
			opacity: 0.5;
			cursor: default;
		}
		&:focus-visible {
			outline: 2px solid dodgerblue;
			outline-offset: 2px;
		}

		&.card {
			position: absolute;
			top: calc(var(--col-width) - var(--button-size-icon) - var(--border-width));
			right: calc(var(--top-site-tile-inset) + var(--border-width));
			opacity: 0;

			transition:
				opacity 100ms ease-out,
				background-color 100ms ease-out;

			@media (prefers-reduced-motion: no-preference) {
				transition:
					opacity 100ms ease-out,
					background-color 100ms ease-out,
					right 100ms ease-out;
			}
		}

		&.title {
			flex: none;
			opacity: 0;
			transition: opacity 0.1s ease-in-out;
			margin: 0 0 2px 6px;
			padding: 2px;
		}
	}
	.delete-action:is(.card, .title):enabled:hover {
		background: var(--button-background-color-primary-hover);
		color: var(--button-text-color-primary-hover);
	}
	.delete-action:is(.card, .title):enabled:active {
		background: var(--button-background-color-primary-active);
		color: var(--button-text-color-primary-active);
	}

	:global(li:hover) .delete-action.card,
	:global(li:focus-within) .delete-action.card {
		opacity: 1;
	}

	/* Centered below the spacer card */
	:global(li.separator) .delete-action.card {
		top: calc(var(--col-width) + var(--space-small));
		right: calc(50% - var(--button-size-icon) / 2);
	}

	:global(li.drag-source) .delete-action.card {
		display: none;
	}

	:global(section.drag-source) .delete-action.title {
		visibility: hidden;
	}

	:global(section:hover) .delete-action.title,
	:global(section:focus-within) .delete-action.title {
		opacity: 1;
	}
</style>
