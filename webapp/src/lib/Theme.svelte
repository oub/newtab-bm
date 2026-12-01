<script module lang="ts">
	import { type Snippet } from 'svelte';
	import Browser from 'webextension-polyfill';
	import { retrieveThemeColors } from './theme';

	interface Props {
		children: Snippet;
	}
</script>

<script lang="ts">
	import { setContext } from 'svelte';
	import { popupLayerContext } from './popup';

	let { children }: Props = $props();
	let popupLayer: HTMLDivElement | null = null;
	setContext(popupLayerContext, () => popupLayer);

	let colors: Awaited<ReturnType<typeof retrieveThemeColors>> | undefined = $state();

	const update = () => retrieveThemeColors().then((c) => (colors = c));
	update();
	Browser.theme?.onUpdated?.addListener(update);
	matchMedia('(prefers-color-scheme: dark)').addEventListener('change', update);
</script>

<css
	style:--firefox--background-color={colors?.backgroundColor}
	style:--firefox--foreground-color={colors?.foregroundColor}
	style:--firefox--card-background-color={colors?.cardBackgroundColor}
>
	{@render children?.()}
	<div class="popup-layer" bind:this={popupLayer}></div>
</css>

<style>
	css {
		--newtab-bm--background-color: var(
			--firefox--background-color,
			var(--newtab-background-color)
		);
		--newtab-background-card: var(
			--firefox--card-background-color,
			var(--background-color-box)
		);
		--card-text-color: var(
			--firefox--foreground-color,
			color-mix(in srgb, var(--newtab-bm--foreground-color) 60%, transparent)
		);
		display: contents;
		background-color: var(--newtab-bm--background-color);
		color: var(--newtab-bm--foreground-color);
		color-scheme: light dark;

		@media (prefers-color-scheme: light) {
			--newtab-bm--foreground-color: var(--firefox--foreground-color, #141414);
			--newtab-bm--border-color: color-mix(
				in srgb,
				var(--newtab-bm--foreground-color) 60%,
				transparent
			);
		}
		@media (prefers-color-scheme: dark) {
			--newtab-bm--foreground-color: var(--firefox--foreground-color, #f9f9f9);
			--newtab-bm--border-color: color-mix(
				in srgb,
				var(--newtab-bm--foreground-color) 80%,
				transparent
			);
		}
	}

	.popup-layer {
		display: contents;
	}
</style>
