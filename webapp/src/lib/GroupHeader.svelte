<script module>
	import { getContext } from 'svelte';
	import { type FaviconedBookmark } from './bookmarks';
	import { editorContext, type BookmarkEditor } from './editor';
	import EditIcon from './icons/EditIcon.svelte';
	import CloseIcon from './icons/CloseIcon.svelte';
	import { settings, type HeaderSettings } from './settings';

	interface Props {
		title: string;
		group?: FaviconedBookmark;
	}
</script>

<script lang="ts">
	let { title: titleProp, group }: Props = $props();

	const inDialog = getContext<boolean>('inDialog') ?? false;
	const closeDialog = getContext<(() => void) | undefined>('closeDialog');
	const headers: HeaderSettings = $derived($settings.headers);
	const editor = getContext<BookmarkEditor>(editorContext);

	// We force the title to be non-empty when in a dialog, so that the header is always shown
	const title = $derived(titleProp.trim() === '' && inDialog ? '&nbsp;' : titleProp.trim());

	// Without bookmark label displayed, we use a slightly smaller font size
	const smaller = $derived(headers === 'always' && $settings.labels !== 'always');
</script>

{#if inDialog}
	<header class="popup-header" class:move-popup={editor?.editing}>
		<h1 class="popup-title">
			<span>{@html title}</span>
		</h1>
		{#if closeDialog}
			<button
				type="button"
				class="popup-close"
				aria-label="Close"
				title="Close"
				onclick={closeDialog}
			>
				<CloseIcon />
			</button>
		{/if}
	</header>
{:else if title !== '' || headers === 'always'}
	<hgroup class={{ 'show-header': headers === 'always' }}>
		<h1 class={{ empty: title === '' && !group }}>
			{#if title !== ''}
				{#if editor?.editing}
					<span
						class={{ smaller, handle: true }}
						role="presentation"
						draggable={!!group}
						ondragstart={(event) => {
							if (group) editor.startDrag(event, group);
						}}
						ondragend={editor.endDrag}><span class="grabber"></span>{@html title}</span
					>
				{:else if headers === 'always'}
					<span class={{ smaller }}>{@html title}</span>
				{/if}
			{/if}
			{#if editor?.editing && group}
				<button
					type="button"
					class="edit-group"
					aria-label={`Edit ${group.title || 'group'}`}
					title="Edit group"
					onclick={(event) => {
						event.preventDefault();
						event.stopPropagation();
						editor.editBookmark(group);
					}}
				>
					<EditIcon />
				</button>
			{/if}
		</h1>
	</hgroup>
{/if}

<style>
	hgroup {
		display: flex;
		justify-content: center;
		align-items: center;
		transition: margin 0.1s ease-in-out;

		&:hover .edit-group {
			opacity: 1;
		}

		h1 {
			--grabber-width: 8px;
			--grabber-gap: 6px;
			display: flex;
			position: relative;
			justify-content: center;
			align-items: center;
			gap: 4px;
			z-index: 1;
			transition: all 0.1s ease-in-out;
			cursor: default;
			margin: 0 0 4px;
			color: var(--newtab-bm--foreground-color);
			font: caption;
			font-weight: 500;
			line-height: 1;
			white-space: nowrap;

			&,
			& * {
				pointer-events: none;
				user-select: none;
			}

			.edit-group {
				display: flex;
				justify-content: center;
				align-items: center;
				opacity: 0;
				z-index: 3;
				transition: opacity 0.1s ease-in-out;
				cursor: pointer;
				box-sizing: border-box;
				margin: 0 0 2px 6px;
				border: 0;
				border-radius: 50%;
				background: var(--button-background-color-primary);
				padding: 3px;
				width: var(--button-size-icon);
				height: var(--button-size-icon);
				pointer-events: auto;
				color: var(--button-text-color-primary);
				color-scheme: var(--editor-color-scheme, light dark);

				&:hover {
					background: var(--button-background-color-primary-hover);
					color: var(--button-text-color-primary-hover);
				}
				&:active {
					background: var(--button-background-color-primary-active);
					color: var(--button-text-color-primary-active);
				}
				&:focus-visible {
					opacity: 1;
					outline: 2px solid dodgerblue;
					outline-offset: 2px;
				}
			}

			.handle {
				cursor: grab;
				pointer-events: auto;
			}

			.grabber {
				--dot: var(--color-accent-primary);
				display: inline-block;
				vertical-align: -1px;
				opacity: 0;
				cursor: grab;
				margin-right: var(--grabber-gap);
				background: radial-gradient(circle, var(--dot) 1px, transparent 1.5px) 0 0 / 4px 4px;
				width: var(--grabber-width);
				height: 12px;
			}

			&:has(> .handle:hover, > .edit-group:hover) .grabber {
				opacity: 1;
			}

			&:has(> .edit-group:hover) .grabber {
				--dot: color-mix(in srgb, var(--newtab-bm--foreground-color) 35%, transparent);
			}
		}

		&:not(.inDialog) {
			&.show-header {
				--group-header-border-color: color-mix(
					in srgb,
					var(--newtab-bm--foreground-color) 20%,
					transparent
				);
				margin: 8px 0 4px;
				color: var(--newtab-bm--foreground-color);

				h1 .edit-group {
					position: absolute;
					top: calc(50% + 2px);
					left: calc(100% - 18px);
					transform: translateY(-50%);
					margin: 0;
					padding: 2px;
				}

				&::before,
				&::after {
					display: block;
					margin-top: -1px;
					width: 100%;
					min-width: 96px;
					height: 1px;
					content: '';
				}

				&::before {
					border-radius: 50% 0 1px 50%;
					background: linear-gradient(
						to right,
						transparent,
						var(--group-header-border-color) 100%
					);
				}

				&::after {
					border-radius: 0 50% 50% 1px;
					background: linear-gradient(
						to left,
						transparent,
						var(--group-header-border-color) 100%
					);
				}

				&:has(> h1.empty) {
					&::after,
					&::before {
						border-radius: 0;
					}
				}

				h1 {
					--header-cap-radius: 16px 16px 0 0;
					--header-cap-height: calc(50% + 1px);
					border-radius: var(--header-cap-radius);
					padding: 4px 12px 0;
					font: caption;
					font-weight: 600;
					font-size: 13px;
					font-family: system-ui, sans-serif;

					&.empty {
						z-index: unset;
						margin: 0;
						padding: 8px 0;
						width: 0;
						height: 0;
					}

					.grabber::before {
						display: none;
					}

					span.smaller {
						color: color-mix(
							in srgb,
							var(--newtab-bm--foreground-color) 50%,
							transparent
						);
						font-weight: 500;
						font-size: 12px;
					}

					&:has(> span)::before,
					> .handle[draggable='true']::before {
						position: absolute;
						inset-inline: -1px;
						top: 0;
						border-radius: var(--header-cap-radius);
						height: var(--header-cap-height);
						content: '';
					}

					&:has(> span)::before {
						z-index: -2;
						border: solid 1px var(--group-header-border-color);
						border-bottom: 0;
					}

					> .handle[draggable='true'] {
						padding-inline-end: calc(var(--grabber-width) + var(--grabber-gap));

						/* Extend the hit area through the cap and into the gap below without reflow. */
						&::before,
						&::after {
							z-index: -3;
						}

						&::after {
							position: absolute;
							inset: var(--header-cap-height) -1px -4px;
							content: '';
						}
					}
				}
			}

			&:not(.show-header) {
				margin: 0;
				height: 0;

				h1 {
					margin: 0;
					padding: 0;
					font-size: 0;
					line-height: 0;
				}
			}
		}
	}

	.popup-header {
		cursor: default;
		contain: inline-size;
		padding-inline-start: calc(var(--space-medium) + var(--space-small));
		width: 100%;

		&.move-popup {
			cursor: grab;
			touch-action: none;

			&:active {
				cursor: grabbing;
			}
		}

		h1 {
			display: flex;
			justify-content: center;
			align-items: center;
			gap: 6px;

			> span {
				flex: 1;
				min-width: 0;
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: nowrap;
			}
		}
	}

	:global(section.drag-source) .edit-group {
		visibility: hidden;
	}
</style>
