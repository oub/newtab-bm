<script module>
	import { getContext } from 'svelte';
	import { type FaviconedBookmark } from './bookmarks';
	import Dialog from './Dialog.svelte';
	import EditButton from './EditButton.svelte';
	import { editorContext, type BookmarkEditor } from './editor';
	import Group from './Group.svelte';
	import Hoverable from './Hoverable.svelte';
	import Item from './Item.svelte';
	import { settings } from './settings';

	interface Props {
		bookmark: FaviconedBookmark & {
			type: 'folder';
		};
		parentId: string;
	}
</script>

<script lang="ts">
	let { bookmark, parentId }: Props = $props();

	let dialog: Dialog | null = $state(null);
	const editor = getContext<BookmarkEditor>(editorContext);

	// While an item is dragged over the folder, the count shows it as already dropped in
	const dropTarget = $derived(
		!!editor.dragged &&
			editor.dragged.id !== bookmark.id &&
			!editor.isAdjacentTarget(bookmark.id)
	);
	const targeted = $derived(
		!!editor.dragged && !!editor.target?.onFolder && editor.target.parentId === bookmark.id
	);
	const dropping = $derived(
		targeted &&
			editor.dragged?.type !== 'separator' &&
			!bookmark.children?.some((item) => item.id === editor.dragged?.id)
	);
	const count = $derived(
		(bookmark.children?.filter((item) => item.type !== 'separator').length ?? 0) +
			(dropping ? 1 : 0)
	);

	// Strict hover: only the folder card is a target, not its label
	function hoverFolder(event: DragEvent) {
		if (!editor.editing) return;
		if (event.target instanceof Element && event.target.closest('.tile'))
			editor.hover(event, bookmark.id, undefined, true);
	}
</script>

<Hoverable {bookmark} {parentId}>
	<button
		class="dialog-opener"
		class:editing={editor.editing}
		class:compact-group={$settings.headers === 'never'}
		class:drop-target={dropTarget}
		class:targeted
		ondragenter={hoverFolder}
		ondragover={hoverFolder}
		ondrop={(event) => {
			if (editor.editing && editor.target?.onFolder && editor.target.parentId === bookmark.id)
				editor.drop(event, bookmark.id);
		}}
		onclick={(event) => dialog?.open(event)}
	>
		<Item
			label={bookmark.title}
			isFolder
			draggable={editor.editing}
			clickable={$settings.headers === 'never'}
		>
			<div class="badge">
				<span>{count}</span>
			</div>
		</Item>
	</button>
	{#if editor.editing}
		<EditButton
			label={`Edit ${bookmark.title || 'group'}`}
			onedit={() => editor.editBookmark(bookmark)}
		/>
	{/if}
</Hoverable>

<Dialog bind:this={dialog}>
	<Group
		bookmarks={bookmark.children!}
		title={bookmark.title}
		parentId={bookmark.id}
		group={bookmark}
	/>
</Dialog>

<style>
	button.dialog-opener {
		position: relative;
		cursor: default;

		&:focus {
			:global(.card.topfolder) {
				outline: solid 2px dodgerblue;
			}
			:global(.card.subfolder) {
				outline: solid 2px color-mix(in srgb, dodgerblue 50%, transparent);
			}
		}
	}
	button.dialog-opener.compact-group {
		cursor: pointer;
	}
	/* Leave room under the card for the edit button, which replaces the label on hover */
	button.dialog-opener.editing :global(dd) {
		min-height: calc(var(--space-small) + var(--button-size-icon));
	}
	button.dialog-opener.editing :global(dd > div) {
		min-height: 1lh;
		max-height: 1lh;
		white-space: nowrap;
	}
	button.dialog-opener.editing :global(dl.no-label) {
		padding-block-end: calc(var(--space-small) + var(--button-size-icon));
	}
	:global(li:not(.drag-source):is(:hover, :has(:focus-visible)))
		button.dialog-opener.editing
		:global(dd > div) {
		opacity: 0;
	}
	/* Like the insertion targets, the folder target is the size of a tile card */
	button.dialog-opener:is(.drop-target, .targeted) :global(dt.tile)::after {
		position: absolute;
		z-index: 2;
		inset: 0;
		outline: 2px dashed var(--color-accent-primary);
		outline-offset: -2px;
		border-radius: var(--drop-target-radius);
		pointer-events: none;
		content: '';
	}
	button.dialog-opener.targeted :global(dt.tile)::after {
		background-color: var(--drop-target-background);
	}
	.badge {
		display: flex;
		position: absolute;
		top: 0;
		right: 0;
		bottom: 0;
		left: 0;
		justify-content: center;
		align-items: center;
		z-index: 1;
		outline: none;
		border: none;
		color: var(--card-text-color);
		font-weight: 400;
		font-size: 24px;
		line-height: 0;
	}
</style>
