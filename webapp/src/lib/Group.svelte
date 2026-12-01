<script module>
	import { getContext } from 'svelte';
	import AddChoicePanel from './AddChoicePanel.svelte';
	import Bookmark from './Bookmark.svelte';
	import { isBookmark, isFolder, type FaviconedBookmark } from './bookmarks';
	import { editorContext, type BookmarkEditor, type DropEdgePosition } from './editor';
	import Folder from './Folder.svelte';
	import GroupHeader from './GroupHeader.svelte';
	import {
		groupContentBottom,
		groupContentTop,
		groupTargetGap,
		nextGroup,
		observeGroups,
		pageContentBottom,
		previousGroup,
	} from './group-target';
	import Hoverable from './Hoverable.svelte';
	import AddIcon from './icons/AddIcon.svelte';
	import Separator from './Separator.svelte';
	import { settings, type HeaderSettings } from './settings';

	interface Props {
		bookmarks?: FaviconedBookmark[];
		title?: string;
		parentId: string;
		/** Folder of a top-level group, used to drag the group */
		group?: FaviconedBookmark;
		last?: boolean;
	}

	interface DropEdge {
		beforeId?: string;
		position: DropEdgePosition;
		coversSlot: boolean;
		left: number;
		top: number;
		width: number;
	}
</script>

<script lang="ts">
	let { bookmarks = [], title, parentId, group, last = false }: Props = $props();

	const inDialog = getContext<boolean>('inDialog') ?? false;
	const editor = getContext<BookmarkEditor>(editorContext);

	const headers: HeaderSettings = $derived($settings.headers);
	const draggedIndex = $derived(
		bookmarks.findIndex((bookmark) => bookmark.id === editor.dragged?.id)
	);
	const groupInRoot = $derived(editor.dragged?.type === 'folder' && parentId === editor.rootId);

	function adjacent(index: number, beforeId?: string) {
		if (groupInRoot) return true;
		if (draggedIndex >= 0 && (index === draggedIndex || index === draggedIndex + 1))
			return true;
		return editor.isAdjacentTarget(parentId, beforeId);
	}

	function isTarget(beforeId?: string, edge?: DropEdgePosition) {
		const target = editor.target;
		return (
			!!editor.dragged &&
			target?.parentId === parentId &&
			target.beforeId === beforeId &&
			!target.onFolder &&
			!target.bar &&
			target.edge === edge
		);
	}

	function isAdding(beforeId?: string) {
		const target = editor.addChoiceTarget;
		return target?.parentId === parentId && target.beforeId === beforeId;
	}

	let list: HTMLOListElement;
	let dropEdges = $state<DropEdge[]>([]);
	let sourceEdgeGaps = $state<{ start?: number; end?: number }>({});
	const extendedSlots = $derived(
		new Set(dropEdges.filter((edge) => edge.coversSlot).map((edge) => edge.beforeId))
	);

	function measureDropEdges(list: HTMLOListElement, bounds: HTMLElement, page: HTMLElement) {
		const origin = list.getBoundingClientRect();
		// Keep the same inset from the popup's scrollable area as from the page edges.
		const boundsRect = bounds.getBoundingClientRect();
		const pageStyle = getComputedStyle(page);
		const clientLeft = boundsRect.left + bounds.clientLeft;
		const pageLeft = clientLeft + parseFloat(pageStyle.paddingLeft);
		const pageRight = clientLeft + bounds.clientWidth - parseFloat(pageStyle.paddingRight);
		const items = [...list.children]
			.filter((item) => item.tagName === 'LI' && !item.classList.contains('drop-edge'))
			.map((item) => ({
				rect: item.getBoundingClientRect(),
				drop: item.querySelector<HTMLButtonElement>(':scope > .drop'),
				isSlot: item.classList.contains('drop-slot'),
				isSource: item.classList.contains('drag-source'),
			}));
		const edges: DropEdge[] = [];
		const sourceGaps: typeof sourceEdgeGaps = {};
		for (let start = 0; start < items.length; ) {
			const first = items[start];
			let end = start;
			let top = first.rect.top;
			let bottom = first.rect.bottom;
			while (items[end + 1] && items[end + 1].rect.top < bottom) {
				const { rect } = items[++end];
				top = Math.min(top, rect.top);
				bottom = Math.max(bottom, rect.bottom);
			}
			const last = items[end];
			const firstTile = first.isSlot && start < end ? items[start + 1] : first;
			const lastTile = last.isSlot && start < end ? items[end - 1] : last;
			if (firstTile.isSource) sourceGaps.start = firstTile.rect.left - pageLeft;
			if (lastTile.isSource) sourceGaps.end = pageRight - lastTile.rect.right;

			// A slot at a wrap belongs to both sides of the break, even if it is only drawn on one row.
			const before = first.drop ?? items[start - 1]?.drop;
			const after = last.drop ?? items[end + 1]?.drop;
			const onlySlot = first === last && !!first.drop;
			const leftEnd = onlySlot
				? pageRight
				: (first.drop?.getBoundingClientRect().right ?? first.rect.left);
			const rightStart = last.drop?.getBoundingClientRect().left ?? last.rect.right;
			if (!firstTile.isSource && before && leftEnd > pageLeft) {
				edges.push({
					beforeId: before.dataset.beforeId,
					position: onlySlot ? 'full' : 'left',
					coversSlot: !!first.drop,
					left: pageLeft - origin.left,
					top: top - origin.top,
					width: leftEnd - pageLeft,
				});
			}
			if (!lastTile.isSource && !onlySlot && after && rightStart < pageRight) {
				edges.push({
					beforeId: after.dataset.beforeId,
					position: 'right',
					coversSlot: !!last.drop,
					left: rightStart - origin.left,
					top: top - origin.top,
					width: pageRight - rightStart,
				});
			}
			start = end + 1;
		}
		dropEdges = edges;
		sourceEdgeGaps = sourceGaps;
	}

	let section: HTMLElement;
	let sourceGroupGaps = $state<{ start: number; end: number; top: number; bottom: number }>();

	$effect(() => {
		if (inDialog || !group || editor.dragged?.id !== group.id) return;
		const page = section.closest<HTMLElement>('.bookmarks');
		if (!page) return;
		const disconnect = observeGroups(page, () => {
			const rect = section.getBoundingClientRect();
			const pageRect = page.getBoundingClientRect();
			const style = getComputedStyle(page);
			const previous = previousGroup(section);
			const next = nextGroup(section);
			// Reach the neighbouring groups, keeping the same gap as the bars between groups
			sourceGroupGaps = {
				start: rect.left - pageRect.left - parseFloat(style.paddingLeft),
				end: pageRect.right - parseFloat(style.paddingRight) - rect.right,
				top: previous ? rect.top - groupContentBottom(previous) - groupTargetGap : 0,
				bottom:
					(next ? groupContentTop(next) - groupTargetGap : pageContentBottom(page)) -
					rect.bottom,
			};
		});
		return () => {
			disconnect();
			sourceGroupGaps = undefined;
		};
	});

	$effect(() => {
		if (!editor.editing || !editor.dragged || groupInRoot || group?.id === editor.dragged.id)
			return;
		const page = inDialog
			? document.querySelector<HTMLElement>('.bookmarks')
			: list.closest<HTMLElement>('.bookmarks');
		const bounds = inDialog ? list.closest<HTMLElement>('.dialog-content') : page;
		if (!page || !bounds) return;
		const observer = new ResizeObserver(() => measureDropEdges(list, bounds, page));
		observer.observe(list);
		if (bounds !== page) observer.observe(bounds);
		observer.observe(page);
		return () => {
			observer.disconnect();
			dropEdges = [];
			sourceEdgeGaps = {};
		};
	});
</script>

<section
	bind:this={section}
	style:--source-gap-start={sourceGroupGaps ? `${sourceGroupGaps.start}px` : undefined}
	style:--source-gap-end={sourceGroupGaps ? `${sourceGroupGaps.end}px` : undefined}
	style:--source-gap-top={sourceGroupGaps ? `${sourceGroupGaps.top}px` : undefined}
	style:--source-gap-bottom={sourceGroupGaps ? `${sourceGroupGaps.bottom}px` : undefined}
	class={{ editing: editor.editing, inDialog }}
	class:drag-source={!!group && editor.dragged?.id === group.id}
	class:drag-source-current={!!group &&
		editor.dragged?.id === group.id &&
		(!editor.target || (!!editor.target.bar && editor.target.beforeId === group.id))}
	class:dragging={!!editor.dragged}
	class:has-title={title !== undefined}
	class:labels-never={$settings.labels === 'never'}
>
	{#if title !== undefined}
		<GroupHeader {title} {group} />
	{/if}

	<ol
		bind:this={list}
		style:--drag-source-edge-start={sourceEdgeGaps.start === undefined
			? undefined
			: `${sourceEdgeGaps.start}px`}
		style:--drag-source-edge-end={sourceEdgeGaps.end === undefined
			? undefined
			: `${sourceEdgeGaps.end}px`}
		ondragleave={(event) => editor.leaveGroup(event, parentId)}
	>
		{#each bookmarks as bookmark, index (bookmark.id)}
			{#if editor.editing}
				<li
					class="drop-slot"
					class:adding={isAdding(bookmark.id)}
					class:adjacent={adjacent(index, bookmark.id)}
				>
					{#if isAdding(bookmark.id)}
						<AddChoicePanel />
					{:else}
						<button
							type="button"
							class="drop"
							data-before-id={bookmark.id}
							class:extended={extendedSlots.has(bookmark.id)}
							class:adjacent={adjacent(index, bookmark.id)}
							class:current={!adjacent(index, bookmark.id) && isTarget(bookmark.id)}
							class:dragging={!!editor.dragged}
							aria-label={`${editor.selectedId ? 'Move' : 'Add bookmark'} before ${bookmark.title || 'separator'}`}
							class:add={!editor.selectedId && !editor.dragged}
							disabled={editor.busy}
							ondragenter={(event) => editor.hover(event, parentId, bookmark.id)}
							ondragover={(event) => editor.hover(event, parentId, bookmark.id)}
							ondragleave={() => editor.leaveTarget(parentId, bookmark.id)}
							ondrop={(event) => editor.drop(event, parentId, bookmark.id)}
							onclick={() =>
								editor.selectedId
									? editor.move(parentId, bookmark.id)
									: editor.add(parentId, bookmark.id)}
						>
							{#if !editor.selectedId && !editor.dragged}
								<div class="add-icon">
									<AddIcon />
								</div>
							{/if}
						</button>
					{/if}
				</li>
			{/if}
			{#if isFolder(bookmark)}
				<Folder {bookmark} {parentId} />
			{:else if isBookmark(bookmark)}
				<Bookmark {bookmark} {parentId} />
			{:else if editor.editing}
				<Hoverable {bookmark} {parentId}>
					<Separator editing />
				</Hoverable>
			{:else}
				<Separator />
			{/if}
		{/each}
		{#if editor.editing}
			<li
				class="drop-slot"
				class:adding={isAdding()}
				class:adjacent={adjacent(bookmarks.length)}
			>
				{#if isAdding()}
					<AddChoicePanel />
				{:else}
					<button
						type="button"
						class="drop"
						class:extended={extendedSlots.has(undefined)}
						class:adjacent={adjacent(bookmarks.length)}
						class:current={!adjacent(bookmarks.length) && isTarget()}
						class:dragging={!!editor.dragged}
						aria-label={`${editor.selectedId ? 'Move' : 'Add bookmark'} to end of ${title || 'bookmarks toolbar'}`}
						class:add={!editor.selectedId && !editor.dragged}
						disabled={editor.busy}
						ondragenter={(event) => editor.hover(event, parentId)}
						ondragover={(event) => editor.hover(event, parentId)}
						ondragleave={() => editor.leaveTarget(parentId)}
						ondrop={(event) => editor.drop(event, parentId)}
						onclick={() =>
							editor.selectedId ? editor.move(parentId) : editor.add(parentId)}
					>
						{#if !editor.selectedId && !editor.dragged}
							<div class="add-icon">
								<AddIcon />
							</div>
						{/if}
					</button>
				{/if}
			</li>
		{/if}
		{#each dropEdges as { beforeId, position, left, top, width } (`${position}:${beforeId ?? ''}`)}
			{@const index =
				beforeId === undefined
					? bookmarks.length
					: bookmarks.findIndex((bookmark) => bookmark.id === beforeId)}
			{@const isAdjacent = adjacent(index, beforeId)}
			<li
				class="drop-edge"
				class:adjacent={isAdjacent}
				class:current={!isAdjacent && isTarget(beforeId, position)}
				role="presentation"
				aria-hidden="true"
				style:left="{left}px"
				style:--row-top="{top}px"
				style:width="{width}px"
				ondragenter={(event) => editor.hoverEdge(event, parentId, beforeId, position)}
				ondragover={(event) => editor.hoverEdge(event, parentId, beforeId, position)}
				ondragleave={() => editor.leaveTarget(parentId, beforeId, position)}
				ondrop={(event) => editor.drop(event, parentId, beforeId)}
			></li>
		{/each}
	</ol>
</section>

<style>
	section {
		display: flex;
		flex-direction: column;
		justify-content: center;
		transition:
			outline-color 0.1s ease-in-out,
			background-color 0.1s ease-in-out;
		margin-block: 0 9px;
		margin-top: 1px;
		outline: 2px dashed transparent;
		outline-offset: -2px;
		border: solid 0 transparent;
		border-radius: 20px;
		padding: 0;

		&.inDialog {
			/* background-color: color-mix(
				in srgb,
				var(--newtab-bm--foreground-color) 2%,
				transparent
			); */
			/* border: solid 1px
				color-mix(in srgb, var(--newtab-bm--foreground-color) 6%, transparent); */
			margin-top: 0;
			border-radius: calc(var(--dialog-border-radius) - var(--border-width));
			padding: 0;

			ol {
				padding: 15px;
			}

			&.editing ol {
				padding-inline: 0;
			}
		}

		&.drag-source {
			position: relative;
			outline-color: transparent;

			/* Extend the original slot without changing the group's layout. */
			&::before {
				position: absolute;
				inset-block: calc(-1 * var(--source-gap-top, 0px))
					calc(-1 * var(--source-gap-bottom, 0px));
				inset-inline: calc(-1 * var(--source-gap-start, 0px))
					calc(-1 * var(--source-gap-end, 0px));
				outline: 2px dashed var(--color-accent-primary);
				outline-offset: -2px;
				border-radius: var(--drop-target-radius);
				content: '';
			}

			/* Like a dragged tile: only the outline and highlight stay visible */
			& > :global(*) {
				visibility: hidden;
			}
		}
		&.drag-source-current::before {
			background-color: var(--drop-target-background);
		}

		ol {
			/* 16px button plus 2px margins on both sides */
			--drop-slot-width: 20px;
			--drop-slot-overhang: calc((var(--drop-slot-width) - var(--space-medium)) / 2);
			display: flex;
			position: relative;
			flex-direction: row;
			flex-wrap: wrap;
			justify-content: center;
			align-items: center;
			gap: var(--space-large) var(--space-medium);
		}

		/* The drop slots provide the column gap between the tiles */
		&.editing ol {
			column-gap: 0;
		}
		&.editing.labels-never ol {
			align-items: flex-start;
		}
	}
	.drop-slot {
		display: flex;
		position: relative;
		align-self: stretch;
		z-index: 1;
		margin-inline: calc(-1 * var(--drop-slot-overhang));
	}
	.drop-slot.adding {
		flex: 0 0 auto;
	}
	/* The choice panel folds back into the slot before its "+" reappears */
	.drop-slot:has(> :global(.add-choice-panel)) > .drop {
		display: none;
	}
	.drop {
		cursor: pointer;
		margin: calc(var(--col-width) - var(--top-site-tile-size)) 2px 0;
		border: 1px solid transparent;
		border-radius: var(--drop-target-radius);
		background: transparent;
		min-width: 16px;
		height: var(--top-site-tile-size);
	}
	.drop.dragging:not(.adjacent),
	.drop-edge:not(.adjacent) {
		opacity: 1;
		outline: 2px dashed var(--color-accent-primary);
		outline-offset: -2px;
		border-color: transparent;
		background: transparent;
	}
	.drop.extended {
		visibility: hidden;
	}
	.drop-edge {
		position: absolute;
		top: calc(var(--row-top) + var(--col-width) - var(--top-site-tile-size));
		z-index: 1;
		border-radius: var(--drop-target-radius);
		height: var(--top-site-tile-size);
	}
	.drop:disabled {
		opacity: 0.35;
	}
	.drop {
		display: flex;
		justify-content: center;
		align-items: center;
		padding: 0;
		color: color-mix(in srgb, var(--newtab-bm--foreground-color) 30%, transparent);
		font:
			bold 16px system-ui,
			sans-serif;
	}
	.drop {
		position: relative;
	}
	/* Fills the tile height and the gap between the neighbouring cards, minus 2px on each side
	   (the button sits 2px inside the neighbouring tile boxes). */
	.drop.add {
		border: 0;
	}
	.drop.add:not(:disabled)::after {
		position: absolute;
		inset-block: 1px;
		inset-inline: calc(var(--drop-slot-overhang) - var(--top-site-tile-inset));
		border-radius: var(--border-radius-medium);
		background: transparent;
		content: '';
	}
	.drop.add .add-icon {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		opacity: 0;
		z-index: 1;
		width: 16px;
		height: 16px;
		pointer-events: none;
		color: currentColor;
	}
	.drop.add:is(:enabled:hover, :focus-visible) .add-icon {
		opacity: 1;
	}
	.drop.add:not(:disabled):hover::after,
	.drop.add:focus-visible::after {
		background: var(--button-background-color-primary);
	}
	.drop.add:not(:disabled):active::after {
		background: var(--button-background-color-primary-active);
	}
	.drop.add:not(:disabled):hover,
	.drop.add:focus-visible {
		color: var(--button-text-color-primary);
	}
	.drop.dragging.current,
	.drop-edge.current {
		background: var(--drop-target-background);
	}
	section.drag-source .drop.dragging,
	section.drag-source .drop.dragging.current {
		outline: none;
		border-color: transparent;
		background: transparent;
	}
	section.drag-source :global(button.dialog-opener dt.tile)::after {
		display: none;
	}
</style>
