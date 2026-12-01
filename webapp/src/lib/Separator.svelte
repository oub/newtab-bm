<script lang="ts">
	import { settings } from './settings';

	let { editing = false }: { editing?: boolean } = $props();
</script>

{#if editing}
	<div class="editing" class:no-label={$settings.labels === 'never'} aria-label="Separator">
		<div class="icon" draggable={editing} data-drag-handle={editing ? '' : undefined}></div>
		<span aria-hidden="true"></span>
	</div>
{:else}
	<hr />
{/if}

<style>
	/* Same width in both modes, so a group keeps its width when toggling edit mode */
	hr {
		margin: 0;
		border: 0;
		width: var(--spacer-width);
		height: 0;
	}
	.editing {
		display: grid;
		grid-template-rows: var(--col-width) auto;
		grid-template-columns: minmax(0, 1fr);
		justify-items: center;
		box-sizing: border-box;
		width: var(--spacer-width);
		color: var(--newtab-bm--foreground-color);

		&.no-label {
			grid-template-rows: var(--col-width);
		}
		.icon {
			align-self: end;
			justify-self: unsafe center;
			box-sizing: border-box;
			box-shadow: var(--card-box-shadow);
			border: var(--card-border);
			border-radius: var(--border-radius-medium);
			background: var(--newtab-background-card);
			/* Same visual gap on each side as between two resting bookmark tiles */
			width: calc(var(--spacer-width) - 2 * var(--top-site-tile-inset));
			height: var(--top-site-tile-size);
			color: var(--newtab-bm--foreground-color);
			color-scheme: var(--editor-color-scheme, light dark);

			@media (prefers-reduced-motion: no-preference) {
				transition:
					width 100ms ease-out,
					height 100ms ease-out;
			}

			&[draggable='true'] {
				cursor: grab;
			}
		}

		span {
			/* Preserve the label row's height alongside bookmark tiles */
			justify-self: unsafe center;
			box-sizing: content-box;
			padding-block-start: var(--space-small);
			min-height: max(2lh, var(--button-size-icon));
			font: caption;
			font-size: 9pt;
			font-family: var(--editor-font);
			white-space: nowrap;
		}

		&.no-label span {
			height: var(--button-size-icon);
			min-height: 0;
		}
	}

	:global(li:not(.drag-source):is(:hover, :has(:focus-visible))) .editing .icon {
		box-shadow: 0 2px 8px 0 var(--newtab-section-card-box-shadow-color);
	}
</style>
