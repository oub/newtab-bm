<script lang="ts">
	import EditIcon from './icons/EditIcon.svelte';

	interface Props {
		label: string;
		onedit: () => void;
	}

	let { label, onedit }: Props = $props();
</script>

<button
	type="button"
	class="pencil"
	aria-label={label}
	title="Edit"
	onclick={(event) => {
		event.preventDefault();
		event.stopPropagation();
		onedit();
	}}
>
	<EditIcon />
</button>

<style>
	/* Sits under the tile, in place of its label, while the item is hovered */
	.pencil {
		all: unset;
		display: flex;
		position: absolute;
		top: calc(var(--col-width) + var(--space-small));
		right: calc((var(--col-width) - var(--button-size-icon)) / 2);
		justify-content: center;
		align-items: center;
		opacity: 0;
		z-index: 3;
		transition:
			opacity 100ms ease-out,
			background-color 100ms ease-out;

		@media (prefers-reduced-motion: no-preference) {
			transition:
				opacity 100ms ease-out,
				background-color 100ms ease-out,
				right 100ms ease-out;
		}
		cursor: pointer;
		box-sizing: border-box;
		border-radius: 50%;
		background: var(--button-background-color-primary);
		padding: 3px;
		width: var(--button-size-icon);
		height: var(--button-size-icon);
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
			outline: 2px solid dodgerblue;
			outline-offset: 2px;
		}
	}

	:global(li:not(.drag-source):is(:hover, :has(:focus-visible))) .pencil {
		opacity: 1;
	}
	:global(li.drag-source) .pencil {
		display: none;
	}
</style>
