<script module>
	import 'the-new-css-reset/css/reset.css';
	import Bookmarks from './lib/Bookmarks.svelte';
	import BookmarkManager from './lib/BookmarkManager.svelte';
	import Theme from './lib/Theme.svelte';
</script>

<script lang="ts">
	let editing = $state(false);
</script>

<Theme>
	<BookmarkManager bind:editing>
		<Bookmarks />
	</BookmarkManager>
</Theme>
