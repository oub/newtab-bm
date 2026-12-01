<script module>
	import { type Snippet } from 'svelte';
	import { settings } from './settings';

	interface Props {
		label?: string;
		isFolder?: boolean;
		editing?: boolean;
		draggable?: boolean;
		clickable?: boolean;
		children?: Snippet;
	}
</script>

<script lang="ts">
	let {
		label,
		isFolder = false,
		editing = false,
		draggable = false,
		clickable = false,
		children,
	}: Props = $props();

	const labelsSettings = $derived($settings.labels);
</script>

<dl
	class={{
		'no-label': labelsSettings === 'never',
		'label-on-hover': labelsSettings === 'hover',
		editing,
	}}
	title={labelsSettings === 'never' ? label : undefined}
>
	<dt class={['tile']} class:editing class:clickable aria-hidden="true">
		{#if isFolder}
			<div class={['card', 'stack', 'shadow']}></div>
			<div class={['card', 'stack', 'subfolder']}></div>
			<div
				class={['card', 'stack', 'topfolder']}
				{draggable}
				data-drag-handle={draggable ? '' : undefined}
			>
				{@render childrenSnippet()}
			</div>
		{:else}
			<div class={['card']} {draggable} data-drag-handle={draggable ? '' : undefined}>
				{@render childrenSnippet()}
			</div>
		{/if}
	</dt>
	{#snippet childrenSnippet()}
		<div class="icon">{@render children?.()}</div>
	{/snippet}
	{#if labelsSettings !== 'never'}
		<dd>
			<div title={(label?.length ?? 0) > 30 ? label : undefined}>{label}</div>
		</dd>
	{/if}
</dl>

<style>
	dl {
		display: grid;
		grid-template-rows: var(--col-width) auto;
		box-sizing: border-box;
		outline: none;
		width: var(--col-width);
		color: var(--newtab-bm--foreground-color);
		text-decoration: none;

		&.no-label {
			grid-template-rows: var(--col-width);
		}

		&.label-on-hover {
			color: color-mix(in srgb, var(--newtab-bm--foreground-color) 0%, transparent);

			&:hover {
				color: var(--newtab-bm--foreground-color);
			}
		}

		dt {
			display: flex;
			position: relative;
			justify-content: stretch;
			align-items: stretch;
			align-self: end;
			cursor: pointer;
			box-sizing: border-box;
			margin: 0 auto;
			border-radius: var(--border-radius-medium);
			width: var(--top-site-tile-size);
			height: var(--top-site-tile-size);
			color: var(--newtab-bm--foreground-color);

			@media (prefers-reduced-motion: no-preference) {
				transition:
					width 100ms ease-out,
					height 100ms ease-out;
			}

			&.editing {
				cursor: default;
			}

			.card {
				display: flex;
				flex-grow: 1;
				justify-content: center;
				align-items: center;
				box-sizing: border-box;
				box-shadow: var(--card-box-shadow);
				border: var(--card-border);
				border-radius: var(--border-radius-medium);
				background: var(--newtab-background-card);
				color-scheme: var(--editor-color-scheme, light dark);

				&[draggable='true'] {
					cursor: grab;
				}

				&.stack {
					--stack-offset: 10px;
					position: absolute;
					inset: 0 var(--stack-offset) var(--stack-offset) 0;
					border-radius: var(--border-radius-small);
				}

				&.subfolder {
					inset: var(--stack-offset) 0 0 var(--stack-offset);
				}

				/* Both shadows reach the page, but only the front one falls over the middle card. */
				&:is(.shadow, .topfolder) {
					--tile-shadow-strength: 50%;
					box-shadow:
						var(--box-shadow-level-2-geometry-layer-1)
							color-mix(
								in srgb,
								var(--box-shadow-color-lighter-layer-1) var(--tile-shadow-strength),
								transparent
							),
						var(--box-shadow-level-2-geometry-layer-2)
							color-mix(
								in srgb,
								var(--box-shadow-color-lighter-layer-2) var(--tile-shadow-strength),
								transparent
							);
				}
			}

			&.clickable {
				cursor: pointer;
			}
			&.clickable .card:not([draggable='true']) {
				cursor: pointer;
			}

			.icon {
				border-radius: var(--border-radius-small);
				width: var(--top-site-icon-size);
				height: var(--top-site-icon-size);
			}
		}

		dd {
			position: relative;
			padding-block-start: var(--space-small);
			font: caption;
			/* `caption` is 9pt Segoe UI on Windows; other browsers may resolve it differently */
			font-size: 9pt;
			font-family: var(--editor-font);
			text-align: center;

			div {
				display: block;
				-webkit-line-clamp: 2;
				line-clamp: 2;
				box-sizing: border-box;
				padding: 0;
				width: var(--col-width);
				min-height: 2lh;
				max-height: 2lh;
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: wrap;
				word-break: break-word;
			}
		}

		&.editing {
			dd {
				min-height: calc(var(--space-small) + var(--button-size-icon));

				> div {
					min-height: 1lh;
					max-height: 1lh;
					white-space: nowrap;
				}
			}

			&.no-label {
				padding-block-end: calc(var(--space-small) + var(--button-size-icon));
			}
		}
	}

	:global(li:not(.drag-source):is(:hover, :has(:focus-visible))) dl.editing dd > div {
		opacity: 0;
	}

	/* Firefox New Tab (Nova): the hovered or focused shortcut grows to the column width,
	   except in edit mode */
	:global(li:not(.drag-source):is(:hover, :has(:focus-visible))) dt {
		@media (prefers-reduced-motion: no-preference) {
			&:not(.editing) {
				width: var(--col-width);
				height: var(--col-width);
			}
		}

		.card {
			box-shadow: 0 2px 8px 0
				color-mix(
					in srgb,
					var(--newtab-section-card-box-shadow-color) var(--tile-shadow-strength, 100%),
					transparent
				);
		}
	}
</style>
