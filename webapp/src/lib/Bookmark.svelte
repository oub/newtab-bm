<script module>
	import { getContext } from 'svelte';
	import { type FaviconedBookmark } from './bookmarks';
	import { editorContext, type BookmarkEditor } from './editor';
	import EditButton from './EditButton.svelte';
	import Favicon from './Favicon.svelte';
	import Hoverable from './Hoverable.svelte';
	import Item from './Item.svelte';

	interface Props {
		bookmark: FaviconedBookmark & {
			type: 'bookmark';
		};
		parentId: string;
	}
</script>

<script lang="ts">
	let { bookmark, parentId }: Props = $props();
	const editor = getContext<BookmarkEditor>(editorContext);
</script>

<Hoverable {bookmark} {parentId}>
	<a
		href={bookmark.url}
		class:editing={editor.editing}
		draggable={false}
		tabindex={editor.editing ? -1 : undefined}
		onclick={(event) => {
			if (editor.editing) event.preventDefault();
		}}
	>
		<Item label={bookmark.title} draggable={editor.editing}>
			<span class="favicon"><Favicon {bookmark} /></span>
		</Item>
	</a>
	{#if editor.editing}
		<EditButton
			label={`Edit ${bookmark.title || 'untitled'}`}
			onedit={() => editor.editBookmark(bookmark)}
		/>
	{/if}
</Hoverable>

<style>
	.favicon {
		display: contents;
	}
	a.editing {
		cursor: default;
	}
	a.editing :global(dt .icon) {
		width: calc(var(--top-site-icon-size) - 10px);
		height: calc(var(--top-site-icon-size) - 10px);
	}
	a.editing :global(dd) {
		min-height: calc(var(--space-small) + var(--button-size-icon));
	}
	a.editing :global(dd > div) {
		min-height: 1lh;
		max-height: 1lh;
		white-space: nowrap;
	}
	a.editing :global(dl.no-label) {
		padding-block-end: calc(var(--space-small) + var(--button-size-icon));
	}

	:global(li:not(.drag-source):is(:hover, :has(:focus-visible))) a.editing :global(dd > div) {
		opacity: 0;
	}
	a {
		&:focus {
			:global(.tile) {
				outline: solid 2px dodgerblue;
			}
		}
	}
</style>
