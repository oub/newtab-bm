<script lang="ts">
	import { getContext, onMount } from 'svelte';
	import { cubicOut } from 'svelte/easing';
	import { editorContext, type BookmarkEditor } from './editor';
	import ContentWidthIcon from './icons/ContentWidthIcon.svelte';
	import FolderIcon from './icons/FolderIcon.svelte';
	import StarIcon from './icons/StarIcon.svelte';

	let firstButton: HTMLButtonElement | undefined = $state();
	const editor = getContext<BookmarkEditor>(editorContext);
	const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

	onMount(() => firstButton?.focus());

	function measurePanel(node: HTMLElement) {
		const style = getComputedStyle(node);
		const width = node.getBoundingClientRect().width;
		const margin = parseFloat(style.marginInlineStart);
		// While folding, this slot's own "+" is hidden: measure a visible one
		const plus = document.querySelector(
			'.drop-slot:not(:has(> .add-choice-panel)) > .drop.add:not(:disabled)'
		);
		let fillWidth = 0;
		let fillMargin = margin;
		if (plus) {
			const inset = parseFloat(getComputedStyle(plus, '::after').insetInlineStart);
			fillWidth = plus.getBoundingClientRect().width - 2 * inset;
			fillMargin = -inset;
		}
		return { width, margin, fillWidth, fillMargin };
	}

	/* Unfold from the hovered "+" fill. */
	function unfold(node: HTMLElement) {
		const { width, margin, fillWidth, fillMargin } = measurePanel(node);
		return {
			duration: reducedMotion ? 0 : 200,
			easing: cubicOut,
			css: (t: number) => `
				overflow: hidden;
				pointer-events: none;
				width: ${fillWidth + (width - fillWidth) * t}px;
				margin-inline: ${fillMargin + (margin - fillMargin) * t}px;
				border-color: color-mix(in srgb, var(--segmented-control-border-color) ${t * 100}%, transparent);
				background-color: color-mix(in srgb, var(--newtab-background-card) ${t * 100}%, var(--button-background-color-primary));
				--add-choice-progress: ${t};`,
		};
	}

	/* Hide the border and choices at once, then shrink to the "+" fill. */
	function fold(node: HTMLElement) {
		const { width, margin, fillWidth, fillMargin } = measurePanel(node);
		return {
			duration: reducedMotion ? 0 : 200,
			easing: cubicOut,
			css: (t: number) => `
				overflow: hidden;
				pointer-events: none;
				width: ${fillWidth + (width - fillWidth) * t}px;
				margin-inline: ${fillMargin + (margin - fillMargin) * t}px;
				border-color: transparent;
				background-color: var(--newtab-background-card);
				--add-choice-progress: 0;`,
		};
	}
</script>

<div
	class="add-choice-panel"
	role="group"
	aria-label="Add bookmark, group, or separator"
	in:unfold
	out:fold
>
	<div class="choices">
		<button
			bind:this={firstButton}
			type="button"
			class="button-background"
			aria-label="Add group"
			disabled={editor.busy}
			onclick={() => editor.chooseAdd('group')}
		>
			<FolderIcon />
			<span>Group</span>
		</button>
		<button
			type="button"
			class="button-background"
			aria-label="Add bookmark"
			disabled={editor.busy}
			onclick={() => editor.chooseAdd('bookmark')}
		>
			<StarIcon />
			<span>Bookmark</span>
		</button>
		<button
			type="button"
			class="button-background"
			aria-label="Add spacer"
			disabled={editor.busy}
			onclick={editor.addSeparator}
		>
			<ContentWidthIcon />
			<span>Spacer</span>
		</button>
	</div>
	{#if editor.addChoiceError}
		<p class="panel-error" role="alert">{editor.addChoiceError}</p>
	{/if}
</div>

<style>
	/* A tile-shaped card holding segmented-control-like choices */
	.add-choice-panel {
		--add-choice-padding: var(--space-xsmall);
		position: relative;
		align-self: start;
		z-index: 4;
		box-sizing: border-box;
		margin-inline: calc(
			var(--space-medium) + var(--top-site-tile-inset) + var(--drop-slot-overhang)
		);
		/* Line up with the tile cards and keep the usual tile-to-tile spacing to the neighbours */
		margin-block-start: calc(var(--col-width) - var(--top-site-tile-size));
		box-shadow: var(--card-box-shadow);
		border: var(--border-width) solid var(--segmented-control-border-color);
		border-radius: var(--border-radius-medium);
		background: var(--newtab-background-card);
		padding: var(--add-choice-padding);
		height: var(--top-site-tile-size);
		color-scheme: var(--editor-color-scheme, light dark);
	}

	.choices {
		display: flex;
		gap: var(--space-xsmall);
		height: 100%;

		button {
			--icon-size: var(--icon-size-medium);
			/* Same states as the selected toggle option: opaque accent fill with primary text */
			--button-background-color-hover: var(--button-background-color-primary);
			--button-background-color-active: var(--button-background-color-primary-active);
			--button-text-color-hover: var(--button-text-color-primary-hover);
			--button-text-color-active: var(--button-text-color-primary-active);
			flex-direction: column;
			justify-content: center;
			gap: 2px;
			border: 0;
			/* Concentric with the card's corners */
			border-radius: calc(
				var(--border-radius-medium) - var(--add-choice-padding) - var(--border-width)
			);
			padding: 0 var(--space-small);
			min-width: 0;
			height: 100%;
			min-height: 0;
			font-size: 12px;
			line-height: 1.2;
			white-space: nowrap;
		}
	}

	/* The choices fade in as the card unfolds */
	.choices {
		opacity: var(--add-choice-progress, 1);
	}

	.panel-error {
		position: absolute;
		inset-inline: 0;
		top: calc(100% + 4px);
		margin: 0;
		color: #b42318;
		font: 11px/1.2 var(--editor-font);
		text-align: center;
		overflow-wrap: anywhere;
	}
</style>
