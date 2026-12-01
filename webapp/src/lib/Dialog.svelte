<script module>
	import { setContext, type Snippet } from 'svelte';
	import { colorScheme } from './colors';
	import { closePopup, showPopup } from './popup';

	interface Props {
		children?: Snippet;
		fitContent?: boolean;
	}
</script>

<script lang="ts">
	import { getContext, onDestroy } from 'svelte';
	import { editorContext, type BookmarkEditor } from './editor';
	import { popupLayerContext } from './popup';

	let { children, fitContent = false }: Props = $props();

	setContext('inDialog', true);
	setContext('closeDialog', () => close());

	const editor = getContext<BookmarkEditor | undefined>(editorContext);
	const getPopupLayer = getContext<(() => HTMLElement | null) | undefined>(popupLayerContext);
	let dialog: HTMLDialogElement | null = $state(null);

	const themeClasses = $derived({
		light: $colorScheme === 'light',
		dark: $colorScheme === 'dark',
	});

	export const open = (event: MouseEvent) => {
		if (dialog) {
			showPopup(dialog, {
				modal: !editor?.editing,
				host: getPopupLayer?.(),
			});
		}
		event.stopPropagation();
	};

	export const close = () => {
		if (dialog) closePopup(dialog);
	};

	onDestroy(() => {
		if (dialog) closePopup(dialog);
	});
</script>

<dialog bind:this={dialog} class={themeClasses} class:fit-content={fitContent}>
	<div class="dialog-content">
		{@render children?.()}
	</div>
</dialog>

<style>
	dialog {
		position: relative;
		padding: 0;

		&.fit-content {
			width: fit-content;
			min-width: min(calc(3 * var(--col-width)), calc(100vw - 2rem));
		}

		&[open],
		&:popover-open {
			display: flex;
			flex-direction: column;
			overflow: hidden;
		}

		&:focus-within {
			outline: none;
		}

		.dialog-content {
			display: flex;
			flex-direction: column;
			overflow: auto;
		}
	}

	:global(dialog[open]::backdrop) {
		backdrop-filter: blur(4px);
	}

	:global(dialog.light[open]::backdrop) {
		background-color: color-mix(in srgb, var(--newtab-bm--background-color) 50%, #0002);
	}

	:global(dialog.dark[open]::backdrop) {
		background-color: #0005;
	}

	:global(dialog:not(.light):not(.dark)[open]::backdrop) {
		@media (prefers-color-scheme: light) {
			background-color: color-mix(in srgb, var(--newtab-bm--background-color) 50%, #0002);
		}

		@media (prefers-color-scheme: dark) {
			background-color: #0005;
		}
	}
</style>
