<script lang="ts">
	import { type FaviconedBookmark } from './bookmarks';
	import Favicon from './Favicon.svelte';
	import Item from './Item.svelte';
	import Separator from './Separator.svelte';

	let { bookmark, resting = false }: { bookmark: FaviconedBookmark; resting?: boolean } =
		$props();
</script>

<div class={['preview', { resting }]} aria-hidden="true">
	{#if bookmark.type === 'separator'}
		<Separator editing />
	{:else if bookmark.type === 'folder'}
		<Item label={bookmark.title} isFolder>
			<div class={resting ? 'badge' : 'count'}>
				{bookmark.children?.filter((item) => item.type !== 'separator').length}
			</div>
		</Item>
	{:else}
		<Item label={bookmark.title}>
			<Favicon {bookmark} />
		</Item>
	{/if}
</div>

<style>
	.preview {
		opacity: 0.65;
		outline: 2px dashed dodgerblue;
		outline-offset: -2px;
		border-radius: 20px;
		pointer-events: none;

		&.resting {
			opacity: 1;
			outline: none;
		}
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
		color: var(--card-text-color);
		font-weight: 400;
		font-size: 24px;
		line-height: 0;
	}
	.count {
		display: flex;
		justify-content: center;
		align-items: center;
		height: 100%;
		font-size: 24px;
	}
</style>
