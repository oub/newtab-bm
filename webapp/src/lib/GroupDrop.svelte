<script lang="ts">
	import { getContext } from 'svelte';
	import { editorContext, type BookmarkEditor } from './editor';
	import {
		groupContentBottom,
		groupContentTop,
		groupTargetGap,
		nextGroup,
		observeGroups,
		pageContentBottom,
		previousGroup,
	} from './group-target';

	const minHeight = 16;

	let {
		label,
		beforeId,
		adjacent = false,
	}: { label: string; beforeId?: string; adjacent?: boolean } = $props();

	const editor = getContext<BookmarkEditor>(editorContext);
	const current = $derived(
		!!editor.dragged && !!editor.target?.bar && editor.target.beforeId === beforeId
	);

	let slot: HTMLDivElement;
	// Bar position relative to the slot while a group is dragged
	let bounds = $state<{ top: number; height: number }>();

	$effect(() => {
		if (!editor.dragged || editor.dragged.type !== 'folder' || adjacent) return;
		const page = slot.closest<HTMLElement>('.bookmarks');
		if (!page) return;
		const disconnect = observeGroups(page, () => {
			const previous = previousGroup(slot);
			const next = nextGroup(slot);
			const slotTop = slot.getBoundingClientRect().top;
			const top = previous ? groupContentBottom(previous) + groupTargetGap : slotTop;
			const bottom = next ? groupContentTop(next) - groupTargetGap : pageContentBottom(page);
			// Too little room: keep a minimal bar centred in the available space
			const barTop = bottom - top >= minHeight ? top : (top + bottom) / 2 - minHeight / 2;
			bounds = { top: barTop - slotTop, height: Math.max(bottom - top, minHeight) };
		});
		return () => {
			disconnect();
			bounds = undefined;
		};
	});
</script>

<div
	bind:this={slot}
	class="group-slot"
	style:--bar-top={bounds ? `${bounds.top}px` : undefined}
	style:--bar-height={bounds ? `${bounds.height}px` : undefined}
	class:measured={!!bounds}
	class:dragging={!!editor.dragged}
	class:adjacent={adjacent && !!editor.dragged}
	role="presentation"
>
	<div
		class="group-drop"
		class:current
		title={label}
		role="presentation"
		ondragenter={(event) => editor.hoverBar(event, beforeId)}
		ondragover={(event) => editor.hoverBar(event, beforeId)}
		ondragleave={(event) => {
			if (editor.target?.bar && editor.target.beforeId === beforeId)
				editor.leaveGroup(event, editor.rootId, true);
		}}
		ondrop={(event) => editor.dropBar(event, beforeId)}
	></div>
</div>

<style>
	.group-slot {
		display: flex;
		position: relative;
		flex: none;
		flex-direction: column;
		align-self: stretch;
		z-index: 1;
		margin-block: -12px;
		height: 24px;
	}
	.group-slot.dragging:not(.adjacent) {
		z-index: 4;
	}

	.group-drop {
		box-sizing: border-box;
		margin-block: 4px;
		border: 1px solid transparent;
		height: 16px;
	}
	/* Spans the free space between the neighbouring groups without changing the layout */
	.group-slot.measured .group-drop {
		position: absolute;
		top: var(--bar-top);
		margin: 0;
		inset-inline: 0;
		height: var(--bar-height);
	}
	.group-slot.dragging:not(.adjacent) .group-drop {
		outline: 2px dashed var(--color-accent-primary);
		outline-offset: -2px;
		border-radius: var(--drop-target-radius);
		background: transparent;
	}
	.group-slot.dragging:not(.adjacent) .group-drop.current {
		background: var(--drop-target-background);
	}
</style>
