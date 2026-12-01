<script module>
	import { type FaviconedBookmark } from './bookmarks';
	import { colorScheme } from './colors';
	import { tryToGetFavicon } from './favicons';

	interface Props {
		bookmark: FaviconedBookmark;
	}

	const srcFallback = 'favicons/globe.svg';
</script>

<script lang="ts">
	let { bookmark }: Props = $props();

	let src = $state(srcFallback);

	const themeClasses = $derived({
		light: $colorScheme === 'light',
		dark: $colorScheme === 'dark',
	});

	$effect(() => {
		const { favicon, url } = bookmark;
		src = favicon ?? srcFallback;
		if (!url || favicon !== null) return;

		let active = true;
		// No favicon, try to dynamically find an alternative
		tryToGetFavicon(url).then((favicon) => {
			if (active && favicon) src = favicon;
		});
		return () => {
			active = false;
		};
	});
</script>

<div
	class={[
		'favicon',
		themeClasses,
		{
			fallback: src === srcFallback,
		},
	]}
	style:background-image="url({src})"
></div>

<style>
	.favicon {
		display: flex;
		justify-content: center;
		align-items: center;
		opacity: 1;
		border-radius: inherit;
		background-size: contain;
		width: 100%;
		height: 100%;
		text-align: center;

		&.fallback {
			opacity: 0.05;

			&.dark {
				filter: invert(1);
			}
			&:not(.light):not(.dark) {
				@media (prefers-color-scheme: dark) {
					filter: invert(1);
				}
			}
		}
	}
</style>
