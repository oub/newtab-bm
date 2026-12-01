<script module lang="ts">
	import { getContext, onDestroy } from 'svelte';
	import Browser from 'webextension-polyfill';
	import { loadToolbarBookmarks, type FaviconedBookmark } from './bookmarks';
	import { editorContext, type BookmarkEditor } from './editor';
	import Group from './Group.svelte';
	import GroupDrop from './GroupDrop.svelte';

	function countNbOfBookmarks(bookmarks: FaviconedBookmark[]) {
		let count = 0;
		for (const bookmark of bookmarks) {
			if (bookmark.type === 'folder' && bookmark.children) {
				count += countNbOfBookmarks(bookmark.children);
			} else if (bookmark.type === 'bookmark') {
				count++;
			}
		}
		return count;
	}

	interface Props {}
</script>

<script lang="ts">
	let {}: Props = $props();
	const editor = getContext<BookmarkEditor>(editorContext);

	let bookmarks: FaviconedBookmark[] = $state([]);

	const topBookmarks = $derived(
		bookmarks.filter((item) => item.type === 'bookmark' || item.type === 'separator')
	);
	const groups = $derived(
		bookmarks.filter(
			(item) => item.type === 'folder' && (editor.editing || (item.children?.length ?? 0) > 0)
		)
	);

	const load = async () => {
		bookmarks = await loadToolbarBookmarks();
		const bookmarksCount = countNbOfBookmarks(bookmarks);
		console.info(
			`[NewTab Bookmarks extension] ${bookmarksCount} bookmark${bookmarksCount > 1 ? 's' : ''} loaded from the Bookmarks toolbar`
		);
	};

	load().catch((error) => console.error('Unable to load bookmarks:', error));

	Browser.bookmarks.onChanged.addListener(load);
	Browser.bookmarks.onCreated.addListener(load);
	Browser.bookmarks.onRemoved.addListener(load);
	Browser.bookmarks.onMoved.addListener(load);
	onDestroy(() => {
		Browser.bookmarks.onChanged.removeListener(load);
		Browser.bookmarks.onCreated.removeListener(load);
		Browser.bookmarks.onRemoved.removeListener(load);
		Browser.bookmarks.onMoved.removeListener(load);
	});
</script>

<div class={['bookmarks']}>
	{#if (topBookmarks.length > 0 || editor.editing) && editor.rootId}
		<Group bookmarks={topBookmarks} parentId={editor.rootId} />
	{/if}
	{#each groups as group, index (group.id)}
		{#if editor.editing}
			<GroupDrop
				label={`Move group before ${group.title}`}
				beforeId={group.id}
				adjacent={!!editor.dragged &&
					(editor.dragged.type !== 'folder' ||
						editor.dragged.id === group.id ||
						editor.dragged.id === groups[index - 1]?.id)}
			/>
		{/if}
		<Group
			bookmarks={group.children}
			title={group.title}
			parentId={group.id}
			{group}
			last={index === groups.length - 1}
		/>
	{/each}
	{#if editor.editing && groups.length > 0}
		<GroupDrop
			label="Move group to end"
			adjacent={!!editor.dragged &&
				(editor.dragged.type !== 'folder' || editor.dragged.id === groups.at(-1)?.id)}
		/>
	{/if}
</div>

<style>
	.bookmarks {
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		gap: 0;
		background-color: var(--newtab-bm--background-color);
		padding: 1rem;
		min-height: 100vh;
		color: var(--newtab-bm--foreground-color);
	}
</style>
