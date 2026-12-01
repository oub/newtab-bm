import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig(({ command }) => ({
	plugins: [svelte()],
	base: './',
	resolve: {
		alias:
			command === 'serve'
				? {
						'webextension-polyfill': fileURLToPath(
							new URL('./src/lib/browser-mock.ts', import.meta.url)
						),
					}
				: undefined,
	},
}));
